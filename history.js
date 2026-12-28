import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'

// Subagent operations belong in both the child and the conversation that delegated them.
// A fork, in contrast, has a separate history starting at its own first operation.
export function owners(ctx, session) {
  const result = new Map()
  let current = session
  while (current?.id && !result.has(current.id)) {
    result.set(current.id, current)
    const { origin, parentSession } = current.header || {}
    if (origin !== 'subagent' || !parentSession || result.has(parentSession)) break
    current = ctx.get('sessions')?.get(parentSession)
    if (!current) result.set(parentSession, undefined)
  }
  return result
}

// Append-only metadata. A later checkpoint replaces an earlier one only by event UUID.
export function history(ctx, name) {
  const root = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'activity', name)
  const cache = new Map()
  const key = (id) => join(root, createHash('sha256').update(id).digest('hex') + '.jsonl')
  function open(id) {
    let s = cache.get(id)
    if (!s) {
      s = { rows: new Map(), epoch: randomUUID(), rev: 0, recent: [], warning: false, running: new Set() }
      try {
        for (const line of readFileSync(key(id), 'utf8').split('\n')) {
          if (!line) continue
          try {
            const row = JSON.parse(line)
            if (typeof row?.id !== 'string' || !Number.isFinite(row.at)) {
              s.warning = true
              continue
            }
            if (row.state === 'running') {
              row.state = 'interrupted'
              row.speed = 0
            }
            s.rows.set(row.id, row)
          } catch {
            s.warning = true
          }
        }
      } catch (e) {
        if (e.code !== 'ENOENT') s.warning = true
      }
    }
    cache.delete(id)
    cache.set(id, s)
    if (cache.size > 24) {
      for (const [k, v] of cache) {
        if (cache.size <= 24) break
        if (k !== id && !v.unsaved && !v.running.size) cache.delete(k)
      }
    }
    return s
  }
  ctx.inject(['webServer'], (web) => {
    web.effect(
      () =>
        web.webServer.register({
          kind: 'exact',
          path: '/api/' + name,
          async resource(req, peer) {
            if (peer?.principal?.kind !== 'owner') return new Response(null, { status: 403 })
            const params = new URL(req.url).searchParams
            const id = params.get('session')
            if (!id || id.length > 512) return new Response(null, { status: 400 })
            const s = open(id)
            const rev = s.epoch + '.' + s.rev
            const since = params.get('rev') || ''
            const headers = { 'cache-control': 'private, no-store' }
            if (since === rev) return new Response(null, { status: 204, headers })
            // Transfer only changed entries to a mounted view. A fresh client or a stale
            // cursor (including after restart) receives a complete session snapshot.
            const [epoch, offset] = since.split('.')
            const count = s.rev - Number(offset)
            const delta =
              epoch === s.epoch && Number.isInteger(count) && count > 0 && count <= s.recent.length
            const rows = delta
              ? [...new Set(s.recent.slice(-count))].map((k) => s.rows.get(k))
              : [...s.rows.values()]
            return Response.json({ rev, rows, delta, warning: s.warning }, { headers })
          },
        }),
      name + ': history',
    )
  })
  return (id, row, save = true) => {
    const s = open(id)
    s.rows.set(row.id, { ...row })
    if (row.state === 'running') s.running.add(row.id)
    else s.running.delete(row.id)
    s.rev++
    s.recent.push(row.id)
    if (s.recent.length > 512) s.recent.splice(0, 256)
    if (!save) return
    try {
      mkdirSync(root, { recursive: true, mode: 0o700 })
      appendFileSync(key(id), '\n' + JSON.stringify(row), { mode: 0o600 })
    } catch {
      if (!s.unsaved) ctx.logger?.warn?.(name + ': 无法写入本地历史')
      s.warning = s.unsaved = true
    }
  }
}
