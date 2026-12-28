// Read the job output ring through a private cursor. Never consume the agent's output.
export function monitor(ctx, begin) {
  const active = new Map()
  const key = (id, call) => JSON.stringify([id, call])
  function safe(fn) {
    try {
      return fn()
    } catch {
      ctx.logger?.warn?.('活动面板未能读取这次工具事件')
    }
  }
  function sample(t) {
    if (t.job && t.handle.output) {
      const data = safe(() => ctx.get('jobs')?.readAt(t.job, t.cursor, t.id))
      if (data) {
        t.cursor = data.next
        for (const chunk of data.chunks) t.handle.output(chunk.text, chunk.channel)
      }
    }
    t.handle.tick?.()
  }
  function finish(k, state, value) {
    const t = active.get(k)
    if (!t) return
    active.delete(k)
    clearInterval(t.timer)
    safe(() => sample(t))
    safe(() => t.handle.finish(state, value))
  }
  ctx.on(
    'tools/execute',
    (exec, next) => {
      safe(() => {
        const id = exec.agent?.session?.id
        if (!id || exec.host !== undefined) return
        const k = key(id, exec.callId)
        if (active.has(k)) return
        const handle = begin(exec, id)
        if (!handle) return
        const t = { id, handle, cursor: 0, session: exec.agent.session }
        active.set(k, t)
        if (handle.tick) t.timer = setInterval(() => safe(() => sample(t)), 450).unref()
      })
      return next()
    },
    { global: true },
  )
  ctx.on(
    'session/event',
    (s, event) => {
      if (event.type !== 'job/registered' && event.type !== 'job/settled') return
      const data = event.data
      const k = key(s.id, data.toolCall?.callId)
      const t = active.get(k)
      if (!t || data.owner !== s.id) return
      t.job = data.jobId
      if (event.type === 'job/settled') {
        const nonzero = /exit code:\s*-?[1-9]\d*\b/i.test(data.detail || '')
        const status =
          data.status === 'killed' ? 'cancelled' : data.status === 'completed' && !nonzero ? 'done' : 'failed'
        if (t.detached) finish(k, status)
        else t.settled = status
      }
    },
    { global: true },
  )
  ctx.on(
    'session/disposed',
    (s) => {
      for (const [k, t] of active) if (t.session === s) finish(k, 'interrupted')
    },
    { global: true },
  )
  ctx.on(
    'tools/result',
    (exec, result) => {
      const k = key(exec.agent?.session?.id, exec.callId)
      const t = active.get(k)
      if (!t) return
      const v = result.value
      if (v?.jobId && !result.isError && !t.settled) {
        t.job = v.jobId
        t.detached = true
        return
      }
      const failed = result.isError || v?.timedOut || v?.signal || (v?.exitCode != null && v.exitCode !== 0)
      finish(k, exec.signal?.aborted || v?.aborted ? 'cancelled' : failed ? 'failed' : t.settled || 'done', v)
    },
    { global: true },
  )
  ctx.effect(
    () => () => {
      for (const k of active.keys()) finish(k, 'interrupted')
    },
    'activity: stop observers',
  )
}
