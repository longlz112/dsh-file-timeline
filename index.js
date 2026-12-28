import { randomUUID } from 'node:crypto'
import { watch } from 'node:fs'
import path from 'node:path'
import { history, owners } from './history.js'
import { monitor } from './monitor.js'
import { cwdOf, downloads, commands, absolute, snapshot, option, supported } from './commands.js'

export const inject = ['tools']
export const name = 'dsh-file-timeline'
const key = (file) => (process.platform === 'win32' ? file.toLowerCase().replaceAll('\\', '/') : file)

// Only check explicitly named targets. A general directory watcher would also report
// unrelated writes from the user's editor, other conversations and background services.
function targets(exec, root) {
  const files = new Map()
  const add = (file) => {
    if (!file || /^[\\/]{2}/.test(file) || files.size >= 512) return
    const id = key(file)
    if (files.has(id)) files.get(id).count++
    else files.set(id, { file, count: 1 })
  }
  const transfers = downloads(exec, root)
  for (const x of transfers) add(x.file)
  for (const { cmd, args, base } of commands(exec.arguments?.command ?? exec.arguments?.cmd, root)) {
    const target = (f) => add(absolute(f, base))
    if (!['curl', 'wget', 'iwr', 'irm', 'invoke-webrequest', 'invoke-restmethod'].includes(cmd))
      target(option(args, '>', '>>'))
    if (
      /^(set-content|add-content|out-file|new-item|remove-item|clear-content|sc|ac|del|tee-object)$/.test(cmd)
    ) {
      const p = option(args, '-Path', '-LiteralPath', '-FilePath') || args[0]
      const n = cmd === 'new-item' && option(args, '-Name')
      target(n && p ? path.join(p, n) : p)
    } else if (/^(cp|mv|copy-item|move-item|rename-item|copy|move)$/.test(cmd)) {
      const src = option(args, '-Path', '-LiteralPath') || args[0]
      const dest = option(args, '-Destination', '-NewName') || args.at(-1)
      target(
        cmd === 'rename-item' && src && dest && !path.isAbsolute(dest)
          ? path.join(path.dirname(src), dest)
          : dest,
      )
      if (/^(mv|move|move-item|rename-item)$/.test(cmd)) target(src)
    } else if (/^(rm|touch|tee|unlink|chmod)$/.test(cmd)) {
      for (const arg of args) if (!arg.startsWith('-')) target(arg)
    } else if (cmd === 'sed' && args.some((a) => a.startsWith('-i'))) target(args.at(-1))
    else if (/^(python[0-9.]*|py|node)$/.test(cmd)) {
      const code = option(args, '-c', '-e') || ''
      for (const m of code.matchAll(
        /(?:open\(\s*r?['"]([^'"]+)['"]\s*,\s*['"][wax+]|Path\(\s*r?['"]([^'"]+)['"]\)\.write_|(?:write|append)File(?:Sync)?\(['"]([^'"]+)['"])/g,
      ))
        target(m[1] || m[2] || m[3])
    }
  }
  for (const { file } of transfers) {
    if (file && files.has(key(file))) files.get(key(file)).count = 1
  }
  return files
}

// Multiple commands targeting the same path in one shell invocation may produce
// separate observable versions. Delay only empty/truncated intermediate versions,
// so rapid successive appends do not get combined into a single event.
function trackTarget({ file, count }, record) {
  let stamp = snapshot(file)?.stamp
  let pending,
    watcher,
    noted = 0
  function check(snap = snapshot(file)) {
    const current = snap?.stamp
    if (current !== stamp && noted < count) {
      noted++
      stamp = current
      record(file)
    }
  }
  if (count > 1) {
    try {
      const basename = key(path.basename(file))
      watcher = watch(path.dirname(file), { persistent: false }, (_event, entry) => {
        if (noted >= count || !entry || key(entry) !== basename) return
        clearTimeout(pending)
        const now = snapshot(file)
        if (now?.size) check(now)
        else pending = setTimeout(check, 15)
      })
      watcher.on('error', () => watcher.close())
    } catch {
      /* compare start and end versions when the parent doesn't exist yet */
    }
  }
  return () => {
    watcher?.close()
    clearTimeout(pending)
    check()
  }
}

export function apply(ctx) {
  const put = history(ctx, name)
  const seen = new WeakMap()
  const observed = new WeakSet()
  function record(s, file, tool) {
    if (!s?.id || !file || typeof file !== 'string') return
    const row = { id: randomUUID(), at: Date.now(), file, tool }
    for (const [id, session] of owners(ctx, s)) {
      if (session) {
        const set = seen.get(session) || new Set()
        if (tool === '工作区汇总' && set.has(key(file))) continue
        set.add(key(file))
        seen.set(session, set)
      }
      put(id, id === s.id ? row : { ...row, child: true })
    }
  }
  ctx.on(
    'fs/observed',
    (target, obs, exec) => {
      if (!exec?.agent?.session) return
      const editor =
        exec.name === 'str_replace_editor' &&
        ['create', 'insert', 'str_replace'].includes(exec.arguments?.command)
      if (!editor && !['write', 'edit', 'apply_patch'].includes(exec.name)) return
      if (obs.kind === 'absent' && exec.name !== 'apply_patch') return
      let file = target.displayPath
      if (exec.host === undefined) {
        try {
          file = ctx.get('fs')?.processPath(target) || file
        } catch {}
      }
      if (!file) return
      observed.add(exec)
      record(exec.agent.session, file, exec.name)
    },
    { global: true },
  )
  ctx.on(
    'tools/result',
    (exec, result) => {
      if (observed.has(exec) || result.isError || !exec.agent?.session) return
      if (['write', 'edit'].includes(exec.name)) record(exec.agent.session, result.value?.path, exec.name)
      if (exec.name === 'apply_patch') {
        for (const op of result.value?.outcomes || []) {
          for (const change of op.changes || []) record(exec.agent.session, change.path, exec.name)
        }
      }
    },
    { global: true },
  )
  ctx.on(
    'session/event',
    (s, e) => {
      if (e.type === 'turn/start') seen.set(s, new Set())
      // The provider stores its summary just after session.append returns.
      if (e.type === 'workspace/changes')
        queueMicrotask(() => {
          try {
            const summary = ctx.get('workspaceChanges')?.summary(s.id, e.seq)
            for (const f of summary?.files || [])
              record(s, absolute(f.path, summary.cwd) || f.path, '工作区汇总')
          } catch {
            ctx.logger?.warn?.('文件修改记录未能读取工作区汇总')
          }
        })
    },
    { global: true },
  )
  monitor(ctx, (exec) => {
    if (!supported(exec.name)) return
    const files = targets(exec, cwdOf(ctx, exec))
    if (!files.size) return
    const done = [...files.values()].map((t) =>
      trackTarget(t, (file) => record(exec.agent.session, file, exec.name)),
    )
    return {
      finish() {
        for (const end of done) end()
      },
    }
  })
}
