window.__ModuleLoader__.load({
  id: 'dsh-file-timeline',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useEffect, useMemo } = React
    const name = 'dsh-file-timeline'
    const css = ".dsh-file-timeline { flex: 0 0 auto; display: flex; flex-direction: column; --ink: var(--dsw-alias-label-primary, inherit); --edge: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 14%, transparent)); --accent: var(--dsw-alias-state-business-primary, #3578dc); color: var(--ink); font: normal 13px/1.55 system-ui, sans-serif; min-width: 0; width: calc(100% - var(--dsh-composer-side-clearance, 16px) - var(--dsh-composer-side-clearance, 16px)); max-width: var(--dsh-composer-card-max-width, 720px); margin: 0 auto; box-sizing: border-box; background: var(--dsw-alias-bg-layer-1, Canvas); border: 1px solid var(--edge); border-radius: 12px; overflow: hidden; font-variant-numeric: tabular-nums; } .dsh-file-timeline * { box-sizing: border-box; } .dsh-file-timeline .act-header, .dsh-file-timeline summary { display: flex; align-items: center; gap: 8px; text-align: left; cursor: pointer; width: 100%; color: inherit; background: none; border: 0; padding: 7px 12px; font: inherit; } .dsh-file-timeline .act-header:hover, .dsh-file-timeline summary:hover { background: color-mix(in srgb, currentColor 5%, transparent); } .dsh-file-timeline .act-header:focus-visible, .dsh-file-timeline summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; } .dsh-file-timeline .act-header svg { flex: none; } .dsh-file-timeline .act-header svg:first-child { color: var(--accent); } .dsh-file-timeline .act-header svg:last-child { opacity: 0.7; } .dsh-file-timeline .act-header strong { white-space: nowrap; } .dsh-file-timeline .act-meta { font-size: 12px; opacity: 0.72; overflow-wrap: anywhere; } .dsh-file-timeline .act-spacer { flex: 1; } .dsh-file-timeline .act-body { overflow: auto; overscroll-behavior: contain; max-height: min(25vh, 275px); border-top: 1px solid var(--edge); scrollbar-width: thin; } .dsh-file-timeline .act-item { padding: 8px 13px; overflow-wrap: anywhere; user-select: text; } .dsh-file-timeline .act-item + .act-item, .dsh-file-timeline .act-body > details + details { border-top: 1px solid var(--edge); } .dsh-file-timeline .act-line { display: flex; align-items: center; gap: 8px; min-width: 0; } .dsh-file-timeline .act-line > b, .dsh-file-timeline summary > b { flex: 1; min-width: 0; overflow-wrap: anywhere; font-weight: 550; } .dsh-file-timeline .act-state { flex: none; color: var(--accent); font-size: 12px; } .dsh-file-timeline [data-state='done'] .act-state { color: #188561; } .dsh-file-timeline [data-state='failed'] .act-state { color: #cf4343; } .dsh-file-timeline progress { width: 100%; appearance: none; height: 6px; display: block; accent-color: var(--accent); margin: 6px 0; border: 0; border-radius: 4px; overflow: hidden; } .dsh-file-timeline progress::-webkit-progress-bar { background: var(--edge); border-radius: 4px; } .dsh-file-timeline progress::-webkit-progress-value { background: var(--accent); border-radius: 4px; } .dsh-file-timeline [data-state='done'] progress::-webkit-progress-value { background: #199469; } @keyframes activity-pending { to { background-position: -200% 0; } } .dsh-file-timeline .act-header progress { width: 18%; max-width: 120px; } .dsh-file-timeline summary::before { content: '›'; width: 10px; display: inline-block; font-size: 17px; line-height: 14px; text-align: center; opacity: 0.7; } .dsh-file-timeline details[open] > summary::before { transform: rotate(90deg); } .dsh-file-timeline details details { margin-left: 20px; border-left: 1px solid var(--edge); } .dsh-file-timeline details details summary { padding-block: 4px; } .dsh-file-timeline .act-event { display: flex; flex-wrap: wrap; gap: 8px; padding: 3px 12px 4px 30px; user-select: text; } .dsh-file-timeline .act-event > span:last-child { margin-left: auto; } .dsh-file-timeline .act-path { display: grid; grid-template-columns: 46px minmax(0, 1fr); font-size: 12px; line-height: 1.65; } .dsh-file-timeline .act-path > span:first-child { opacity: 0.65; } .dsh-file-timeline .act-item > .act-meta { padding-bottom: 5px; flex-wrap: wrap; gap: 2px; } .dsh-file-timeline time { white-space: nowrap; } .dsh-file-timeline .act-tools { display: flex; gap: 4px; align-items: center; padding: 6px 10px; } .dsh-file-timeline .act-tools input, .dsh-file-timeline .act-tools button { font: inherit; font-size: 12px; padding: 4px 8px; color: inherit; background: transparent; border: 1px solid transparent; border-radius: 6px; min-width: 0; } .dsh-file-timeline .act-tools input { flex: 1; border-color: var(--edge); margin-right: 4px; user-select: text; } .dsh-file-timeline .act-tools button { flex: none; cursor: pointer; } .dsh-file-timeline .act-tools [aria-pressed='true'] { color: var(--accent); background: color-mix(in srgb, var(--accent) 11%, transparent); } .dsh-file-timeline .act-body > .act-event { padding: 7px 12px; border-top: 1px solid var(--edge); opacity: 1; } .dsh-file-timeline .act-body > .act-event > span:first-child { flex: 1 1 45%; overflow-wrap: anywhere; } .dsh-file-timeline .act-body > .act-event > time, .dsh-file-timeline .act-body > .act-event > span:last-child { opacity: 0.72; } .dsh-file-timeline .act-event > span:last-child { min-width: 50px; text-align: right; } .dsh-file-timeline .act-event:nth-child(even) { background: color-mix(in srgb, currentColor 3%, transparent); } .dsh-file-timeline summary::-webkit-details-marker { display: none; } .dsh-file-timeline summary::marker { content: ''; } .dsh-file-timeline summary > .act-meta { max-width: 45%; text-align: right; } @media (max-width: 550px) { .dsh-file-timeline .act-header, .dsh-file-timeline summary { gap: 5px; padding-inline: 8px; } .dsh-file-timeline .act-event { padding-left: 9px; gap: 4px; } .dsh-file-timeline details details { margin-left: 12px; } .dsh-file-timeline .act-tools { padding-inline: 6px; } .dsh-file-timeline .act-header progress { max-width: 42px; } .dsh-file-timeline .act-header .act-meta { font-size: 11px; } } @media (max-height: 600px) { .dsh-file-timeline .act-body { max-height: 19vh; } .dsh-file-timeline .act-header { padding-block: 4px; } } .dsh-file-timeline .act-header[aria-expanded='true'] { background: color-mix(in srgb, var(--accent) 4%, transparent); } .dsh-file-timeline .act-header[aria-expanded='true']:hover { background: color-mix(in srgb, var(--accent) 7%, transparent); } .dsh-file-timeline progress:indeterminate { background: linear-gradient(90deg, var(--edge) 25%, var(--accent), var(--edge) 75%); background-size: 200% 100%; animation: activity-pending 1.7s linear infinite; } .dsh-file-timeline progress:indeterminate::-webkit-progress-bar { background: transparent; animation: none; } @media (prefers-reduced-motion: reduce) { .dsh-file-timeline progress:indeterminate { animation: none; } } .dsh-file-timeline .act-path > span:last-child { overflow-wrap: anywhere; } .dsh-file-timeline .act-body > details summary { user-select: none; } .dsh-file-timeline .act-body > details summary:hover { color: var(--accent); } .dsh-file-timeline .act-header > .act-meta { display: flex; align-items: center; min-width: 0; gap: 14px; white-space: nowrap; } .dsh-file-timeline .act-header .act-last { min-width: 0; overflow: hidden; text-overflow: ellipsis; } .dsh-file-timeline .act-header { container-type: inline-size; } @container (max-width:420px) { .dsh-file-timeline .act-last { display: none; } .dsh-file-timeline .act-header > .act-meta { white-space: normal; } } .dsh-file-timeline details details[open] > summary { color: var(--accent); } .dsh-file-timeline .act-tools { position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1, Canvas); border-bottom: 1px solid var(--edge); } .dsh-file-timeline .act-body:has(details details[open]) { max-height: min(33vh, 330px); scroll-padding-top: 42px; } @media (max-height: 600px) { .dsh-file-timeline .act-body:has(details details[open]) { max-height: 26vh; } } "
    const stamp = new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
    function time(t, precise = false) {
      const d = new Date(t)
      return stamp.format(d) + (precise ? '.' + String(d.getMilliseconds()).padStart(3, '0') : '')
    }
    function split(file) {
      const i = Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\'))
      const drive = i === 2 && file[1] === ':'
      return [i < 0 ? '当前目录' : file.slice(0, drive ? i + 1 : i) || file[0], file.slice(i + 1)]
    }
    function useRecords(id) {
      const [data, set] = useState({ rows: [] })
      useEffect(() => {
        if (!id) return
        let stopped = false,
          busy = false,
          timer,
          rev = '',
          delay = 1150
        const records = new Map()
        const ctl = new AbortController()
        async function poll() {
          if (stopped || busy || document.hidden) return
          busy = true
          clearTimeout(timer)
          try {
            const q = new URLSearchParams({ session: id, rev })
            const r = await fetch('./api/' + name + '?' + q, { signal: ctl.signal, cache: 'no-store' })
            if (stopped) return
            if (r.status === 403) {
              set({ rows: [] })
              stopped = true
              return
            }
            if (!r.ok) throw Error()
            if (r.status !== 204) {
              const next = await r.json()
              if (stopped) return
              if (!next.delta) records.clear()
              for (const row of next.rows) records.set(row.id, row)
              const rows = [...records.values()]
              rev = next.rev
              delay = rows.some((x) => x.state === 'running') ? 470 : 1150
              set({ rows, warning: next.warning })
            }
          } catch {
            if (stopped) return
            rev = ''
            delay = 3500
            set((d) => ({ ...d, offline: true }))
          } finally {
            busy = false
            if (!stopped && !document.hidden) timer = setTimeout(poll, delay)
          }
        }
        document.addEventListener('visibilitychange', poll)
        poll()
        return () => {
          stopped = true
          ctl.abort()
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', poll)
        }
      }, [id])
      return data
    }
    function icon(d, size = 16) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d }),
      )
    }
    function frame(data, title, detail, open, setOpen, body, mini) {
      return h(
        'section',
        { className: name, 'aria-label': title },
        h('style', null, css),
        h(
          'button',
          { type: 'button', className: 'act-header', onClick: () => setOpen(!open), 'aria-expanded': open },
          icon("M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM8 13h8m-8 3h5"),
          h('strong', null, title),
          h('span', { className: 'act-meta' }, detail),
          mini,
          h('span', { className: 'act-spacer' }),
          data.warning && h('span', null, '历史读写异常'),
          data.offline && h('span', null, '正在重连'),
          icon(open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 14),
        ),
        open && h('div', { className: 'act-body' }, body),
      )
    }
    function group(rows) {
      const groups = new Map()
      let count = 0
      for (const r of [...rows].reverse()) {
        const [dir, file] = split(r.file)
        const win = /^(?:[a-z]:|\\\\)/i.test(r.file)
        const key = win ? dir.toLowerCase().replaceAll('\\', '/') : dir
        const fk = win ? file.toLowerCase() : file
        if (!groups.has(key)) groups.set(key, { dir, files: new Map(), total: 0 })
        const g = groups.get(key)
        if (!g.files.has(fk)) {
          g.files.set(fk, { file, events: [] })
          count++
        }
        g.files.get(fk).events.push(r)
        g.total++
      }
      return { groups, count }
    }
    function Branch({ label, meta, auto = false, children }) {
      const [choice, set] = useState()
      const show = choice?.auto === auto ? choice.open : auto
      function flip(e) {
        e.preventDefault()
        const node = e.currentTarget.parentElement
        set({ auto, open: !show })
        if (!show)
          requestAnimationFrame(() => {
            // Keep the newly expanded records visible within this panel only.
            const box = node.closest('.act-body')
            if (!box || !node.open) return
            const top = node.getBoundingClientRect().top - box.getBoundingClientRect().top
            const overflow = top + node.offsetHeight - box.clientHeight
            const header = box.querySelector('.act-tools')?.offsetHeight || 0
            if (overflow > 0) box.scrollTop += Math.max(0, Math.min(top - header, overflow))
          })
      }
      return h(
        'details',
        { open: show },
        h(
          'summary',
          { onClick: flip, 'aria-expanded': !!show },
          h('b', null, label),
          h('span', { className: 'act-meta' }, meta),
        ),
        show && children(),
      )
    }
    function event(r, label) {
      const source =
        {
          write: '写入',
          edit: '编辑',
          apply_patch: '补丁',
          str_replace_editor: '编辑器',
          pwsh: 'PowerShell',
          bash: 'Bash',
        }[r.tool] || r.tool
      return h(
        'div',
        { className: 'act-event act-meta', key: r.id },
        h('span', null, label),
        h('time', null, time(r.at, true)),
        h('span', null, r.child ? '子任务 · ' : '', source),
      )
    }
    function Panel({ id }) {
      const data = useRecords(id)
      const [open, toggle] = useState(false)
      const [filter, search] = useState('')
      const [ordered, order] = useState(false)
      const { groups, count } = useMemo(() => group(data.rows), [data.rows])
      if (!data.rows.length) return null
      const query = filter.trim().toLowerCase().replaceAll('\\', '/')
      const match = (r) => r.file.toLowerCase().replaceAll('\\', '/').includes(query)
      function fileView([key, { file, events }]) {
        return h(Branch, { key, label: file, meta: events.length + ' 次 · ' + time(events[0].at) }, () =>
          events.map((r, i) => event(r, '第 ' + (events.length - i) + ' 次')),
        )
      }
      function folder([key, g]) {
        const files = [...g.files].filter(([, f]) => match(f.events[0]))
        if (!files.length) return null
        return h(
          Branch,
          { key, label: g.dir, meta: g.files.size + ' 个文件 · ' + g.total + ' 次', auto: !!query },
          () => files.map(fileView),
        )
      }
      const items =
        open &&
        (ordered
          ? [...data.rows]
              .reverse()
              .filter(match)
              .map((r) => event(r, r.file))
          : [...groups].map(folder).filter(Boolean))
      const total = groups.size + ' 个目录 · ' + count + ' 个文件 · ' + data.rows.length + ' 次'
      const last = data.rows.at(-1).file
      const detail = h(
        React.Fragment,
        null,
        total,
        !open && h('span', { className: 'act-last', title: last }, '最近　' + split(last)[1]),
      )
      return frame(
        data,
        '文件修改',
        detail,
        open,
        toggle,
        open &&
          h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'act-tools' },
              h('input', {
                type: 'search',
                value: filter,
                placeholder: '搜索目录或文件名',
                'aria-label': '搜索目录或文件名',
                onChange: (e) => search(e.target.value),
              }),
              h('button', { type: 'button', 'aria-pressed': !ordered, onClick: () => order(false) }, '按目录'),
              h('button', { type: 'button', 'aria-pressed': ordered, onClick: () => order(true) }, '按时间'),
            ),
            items.length ? items : h('div', { className: 'act-item' }, '没有匹配的文件'),
          ),
      )
    }
    function Dock({ activitySession }) {
      return h(Panel, { key: activitySession, id: activitySession })
    }
    function apply(ctx) {
      ctx.slots.inject('conversation.input.dock', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.dock',
            id: name,
            order: 7,
            inject: (sessionId) => ({ activitySession: sessionId }),
          },
          Dock,
        ),
      )
    }
    return { apply, inject: ['slots'] }
  },
})
