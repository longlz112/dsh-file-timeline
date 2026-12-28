import path from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { statSync } from 'node:fs'

const shell = /^(bash|pwsh|powershell|shell|exec_command|run_command)$/i
const direct =
  /^(?:download|download_file|file_download|http_download|web_download|download_url|download_attachment)$/i
export const supported = (name) => shell.test(name) || direct.test(name)

export function cwdOf(ctx, exec) {
  const s = exec.agent?.session
  const base = s && (ctx.get('workingDirectory')?.get(s) || s.header?.cwd)
  const dir = exec.arguments?.workdir ?? exec.arguments?.cwd
  return dir ? absolute(dir, base) : base
}

export function absolute(file, base) {
  if (!file || typeof file !== 'string' || file === '-' || /[$*?\0<>|\r\n]|%[\w]+%/.test(file)) return
  if (/^~[\\/]/.test(file)) file = path.join(homedir(), file.slice(2))
  if (path.isAbsolute(file)) return path.normalize(file)
  if (base) return path.resolve(base, file)
}

// Never open a target file. The observer needs only its identity, timestamps and size.
export function snapshot(file) {
  if (
    !file ||
    /^[\\/]{2}/.test(file) ||
    /^(?:NUL|CON|AUX|PRN|COM\d|LPT\d)(?:\.|$)/i.test(path.basename(file))
  )
    return
  try {
    const s = statSync(file, { bigint: true })
    if (s.isFile()) return { size: Number(s.size), stamp: [s.ino, s.size, s.mtimeNs, s.ctimeNs].join('/') }
  } catch {
    /* destination may not exist yet */
  }
}

// Deliberately small literal-only shell reader. Never evaluate command text, access
// arbitrary environment variables, or execute a command on behalf of the caller.
export function commands(text, root) {
  if (typeof text !== 'string') return []
  const out = []
  const vars = new Map([
    ['home', homedir()],
    ['env:userprofile', homedir()],
    ['env:temp', tmpdir()],
    ['env:tmp', tmpdir()],
  ])
  let args = [],
    base = root
  let budget = 262144
  const expand = (t) =>
    t.replace(/\$(?:\{([\w:]+)\}|((?:env:)?\w+))/gi, (raw, b, a) => {
      const key = (a || b).toLowerCase()
      const value = (key === 'pwd' ? base : vars.get(key)) || raw
      budget -= value.length
      return budget < 0 ? raw : value
    })
  const flush = () => {
    if (!args.length) return
    const tokens = args
    args = []
    // PowerShell allows (Join-Path $dir 'file.zip') as the value of -OutFile.
    for (let i = 0; i < tokens.length; i++) {
      if (!/^\(join-path$/i.test(tokens[i])) continue
      let stop = -1
      for (let j = i + 1; j < tokens.length && j <= i + 5; j++)
        if (tokens[j].endsWith(')')) {
          stop = j
          break
        }
      if (stop === -1) {
        tokens[i] = '$unresolved'
        continue
      }
      const parts = tokens.slice(i + 1, stop + 1)
      parts[parts.length - 1] = parts.at(-1).slice(0, -1)
      const values = parts.filter((v) => v && !/^-(?:path|childpath)$/i.test(v))
      tokens.splice(i, stop - i + 1, values.length === 2 ? path.join(...values) : '$unresolved')
    }
    const first = tokens[0]
    if (/^\$?\w+$/.test(first) && tokens[1] === '=') {
      const key = first.replace(/^\$/, '').toLowerCase()
      const value = tokens.slice(2)
      const joined = /^join-path$/i.test(value[0]) && value.filter((v) => !/^-(?:path|childpath)$/i.test(v))
      const literal =
        joined && joined.length === 3
          ? path.join(joined[1], joined[2])
          : value.length === 1
            ? value[0]
            : undefined
      if (literal && literal.length <= 8192 && !literal.includes('$')) vars.set(key, literal)
      else vars.delete(key)
      return
    }
    let cmd = tokens
      .shift()
      .split(/[\\/]/)
      .pop()
      .toLowerCase()
      .replace(/\.exe$/, '')
    if (['sudo', 'command'].includes(cmd) && tokens.length) cmd = tokens.shift().toLowerCase()
    if (['cd', 'set-location', 'push-location', 'pushd'].includes(cmd)) {
      base = absolute(option(tokens, '-Path', '-LiteralPath') || tokens[0], base)
    } else out.push({ cmd, args: tokens, base })
  }
  const src = text.slice(0, 131072).replace(/(?:\\|\x60)\r?\n/g, ' ')
  const tokens = src.matchAll(/"[^"]*"|'[^']*'|[^\s;"'|&>]+|>>?|[;|&\n]/g)
  let comment = false
  for (const [token] of tokens) {
    if (token === '\n') comment = false
    if (comment) continue
    if (token.startsWith('#')) {
      comment = true
      continue
    }
    if (/^[;|&\n]$/.test(token)) {
      flush()
      continue
    }
    let value = /^['"]/.test(token) ? token.slice(1, -1) : token
    if (!args.length && /^\$?\w+=/.test(value)) {
      const index = value.indexOf('=')
      args.push(value.slice(0, index), '=')
      value = value.slice(index + 1)
      if (!value) continue
    } else if (args.length === 1 && value.startsWith('=') && value.length > 1) {
      args.push('=')
      value = value.slice(1)
    }
    if (token[0] !== "'" && !(args.length === 0 && /^\$\w+$/.test(value))) value = expand(value)
    if (args.at(-1)?.startsWith('--') && args.at(-1).endsWith('=')) args[args.length - 1] += value
    else args.push(value)
  }
  flush()
  return out
}

export function option(args, ...names) {
  for (let i = 0; i < args.length; i++) {
    for (const name of names) {
      const v = name.length > 2 ? args[i].toLowerCase() : args[i]
      const k = name.length > 2 ? name.toLowerCase() : name
      if (v === k) return args[i + 1]
      if (v.startsWith(k + '=') || v.startsWith(k + ':')) return args[i].slice(k.length + 1)
    }
  }
}

// Exclude userinfo, query and fragment before sending metadata to history or the UI.
function source(raw) {
  if (typeof raw !== 'string' || !/^(https?|ftps?):\/\//i.test(raw)) return
  try {
    const u = new URL(raw)
    return u.protocol + '//' + u.host + u.pathname
  } catch {}
}
function remoteName(url) {
  return source(url)?.split('/').pop() || 'index.html'
}

function pythonFiles(code, add) {
  for (const m of code.matchAll(/urlretrieve\(\s*['"]([^'"]+)['"]\s*,\s*r?['"]([^'"]+)['"]/g))
    add(m[1], m[2], 'python')
  const requests = [...code.matchAll(/(?:requests|httpx)\.get\(\s*['"]([^'"]+)['"]/g)]
  const sinks = [
    ...code.matchAll(
      /(?:open\(\s*r?['"]([^'"]+)['"]\s*,\s*['"]wb|Path\(\s*r?['"]([^'"]+)['"]\)\.write_bytes)/g,
    ),
  ]
  if (requests.length === 1 && sinks.length === 1) add(requests[0][1], sinks[0][1] || sinks[0][2], 'python')
}

export function downloads(exec, root) {
  const found = []
  let base = root
  function add(raw, dest, tool, total) {
    const url = source(raw)
    if (!url || !dest || /^(?:-|nul|\/dev\/null)$/i.test(dest)) return
    const file = absolute(dest, base)
    found.push({ url, file, tool, total: Number.isSafeInteger(total) && total > 0 ? total : undefined })
  }
  const a = exec.arguments || {}
  if (direct.test(exec.name)) {
    const raw = a.url || a.uri || a.source_url
    const dir = a.output_dir || a.directory || a.download_dir
    if (dir) base = absolute(dir, root)
    const file =
      a.file_path ||
      a.output_path ||
      a.destination ||
      a.path ||
      a.output ||
      a.save_path ||
      a.filename ||
      (dir && remoteName(raw))
    add(raw, file, exec.name, a.totalBytes ?? a.size_bytes ?? a.content_length)
    return found
  }
  if (!shell.test(exec.name)) return found
  const text = a.command ?? a.cmd
  for (const item of commands(text, root)) {
    const { cmd, args } = item
    base = item.base
    const redirect = option(args, '>', '>>')
    if (cmd === 'curl' || cmd === 'wget') {
      const curl = cmd === 'curl'
      if (
        args.some(
          (v) => ['--head', '--spider', '-I'].includes(v) || (curl && /^-[a-zA-Z]*I[a-zA-Z]*$/.test(v)),
        )
      )
        continue
      const short = curl ? '-o' : '-O'
      const outputs = [],
        urls = []
      for (let i = 0; i < args.length; i++) {
        const v = args[i]
        if (
          [
            '-H',
            '--header',
            '--user',
            '-u',
            '-x',
            '--proxy',
            '--referer',
            '-e',
            '--data',
            '--data-raw',
            '--data-binary',
            '-d',
            '-T',
            '--upload-file',
          ].includes(v)
        ) {
          i++
          continue
        }
        if (v === short || v === (curl ? '--output' : '--output-document') || /^-outfile$/i.test(v))
          outputs.push(args[++i])
        else if (v.startsWith(short) && v.length > 2) outputs.push(v.slice(2))
        else if ((curl && /^-[a-zA-Z]*o$/.test(v)) || (!curl && /^-[a-zA-Z]*O$/.test(v)))
          outputs.push(args[++i])
        else if (!curl && /^-[a-zA-Z]+O./.test(v)) outputs.push(v.slice(v.indexOf('O') + 1))
        else if (/^--output(?:-document)?=/.test(v)) outputs.push(v.slice(v.indexOf('=') + 1))
        else if (v.startsWith('--url=')) urls.push(v.slice(6))
        else if (source(v)) urls.push(v)
      }
      const dir = curl ? option(args, '--output-dir') : option(args, '-P', '--directory-prefix')
      if (dir) base = absolute(dir, base)
      const remote =
        !curl ||
        args.some(
          (v) => /^-[a-zA-Z]*O[a-zA-Z]*$/.test(v) || ['--remote-name', '--remote-name-all'].includes(v),
        )
      for (const [i, url] of urls.entries()) {
        add(url, outputs[i] || redirect || (remote && remoteName(url)), cmd)
      }
    } else if (['iwr', 'invoke-webrequest', 'invoke-restmethod', 'irm', 'start-bitstransfer'].includes(cmd)) {
      const bits = cmd === 'start-bitstransfer'
      const url = option(args, '-Uri', '-Source') || args.find(source)
      const dest =
        option(args, '-OutFile', '-Destination') || redirect || (bits && args[args.indexOf(url) + 1])
      add(url, dest, cmd)
    } else if (cmd === 'aria2c') {
      const dir = option(args, '-d', '--dir')
      if (dir) base = absolute(dir, base)
      const url = args.find(source)
      add(url, option(args, '-o', '--out') || remoteName(url), cmd)
    } else if (cmd === 'certutil' && args.includes('-urlcache')) {
      add(args.find(source), args.at(-1), cmd)
    } else if (/^(python[0-9.]*|py)$/.test(cmd)) {
      pythonFiles(option(args, '-c') || '', add)
    }
  }
  if (typeof text === 'string') {
    base = root
    const script = text.slice(0, 131072)
    if (/pwsh|powershell/i.test(exec.name)) {
      for (const m of script.matchAll(/\.DownloadFile\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/gi))
        add(m[1], m[2], 'WebClient')
      for (const m of script.matchAll(
        /@['"]\r?\n([\s\S]*?)\r?\n['"]@\s*\|\s*(?:python[0-9.]*|py)(?:\.exe)?\s+-\s*(?:$|;)/gi,
      ))
        pythonFiles(m[1], add)
    } else {
      for (const m of script.matchAll(
        /(?:^|[;\n])\s*python[0-9.]*\s+(?:-\s*)?<<\s*['"]?(\w+)['"]?\r?\n([\s\S]*?)\r?\n\1\b/g,
      ))
        pythonFiles(m[2], add)
    }
  }
  return found
}
