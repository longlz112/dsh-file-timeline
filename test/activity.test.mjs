import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import * as files from '../index.js'

const dir = mkdtempSync(path.join(tmpdir(), 'dsh-activity-test-'))
const oldHome = process.env.DSH_HOME
process.env.DSH_HOME = dir
after(() => {
  if (oldHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = oldHome
  if (path.dirname(dir) === path.resolve(tmpdir()) && path.basename(dir).startsWith('dsh-activity-test-'))
    rmSync(dir, { recursive: true })
})
function setup(t) {
  const routes = new Map(),
    hooks = new Map(),
    cleanups = [],
    sessions = new Map()
  const services = { sessions }
  const host = {
    on(name, fn) {
      if (!hooks.has(name)) hooks.set(name, [])
      hooks.get(name).push(fn)
    },
    inject(names, fn) {
      fn(host)
    },
    effect(fn) {
      cleanups.push(fn())
    },
    webServer: {
      register(route) {
        routes.set(route.path, route.resource)
        return () => routes.delete(route.path)
      },
    },
    get(name) {
      return services[name]
    },
    logger: { warn() {} },
  }
  files.apply(host)
  function session(id = randomUUID(), extra = {}) {
    const s = { id, header: { cwd: dir, ...extra } }
    sessions.set(id, s)
    return s
  }
  function emit(name, ...args) {
    for (const fn of hooks.get(name) || []) fn(...args)
  }
  function start(s, name, args, options = {}) {
    const exec = {
      agent: { session: s },
      name,
      arguments: args,
      callId: randomUUID(),
      signal: new AbortController().signal,
      ...options,
    }
    const chain = hooks.get('tools/execute') || []
    let invoked = 0
    chain.reduceRight(
      (next, fn) => () => fn(exec, next),
      () => {
        invoked++
      },
    )()
    assert.equal(invoked, 1)
    return exec
  }
  function finish(exec, value = {}, isError = false) {
    emit('tools/result', exec, { value, isError })
  }
  function request(pkg, s, rev = '', kind = 'owner') {
    const url = new URL('http://localhost/api/' + pkg.name)
    url.searchParams.set('session', s.id)
    url.searchParams.set('rev', rev)
    return routes.get(url.pathname)(new Request(url), { principal: { kind } })
  }
  const load = async (...args) => (await request(...args)).json()
  const close = () => {
    while (cleanups.length) cleanups.pop()?.()
  }
  t.after(close)
  return { emit, session, start, finish, request, load, close, services }
}

test('同一文件的重复变更全保留，过滤只读、失败和重复结果', async (t) => {
  const h = setup(t),
    s = h.session(),
    p = path.join(dir, 'index.js')
  const observe = (e, kind = 'present') => h.emit('fs/observed', { displayPath: p }, { kind }, e)
  for (const name of ['write', 'edit', 'edit', 'apply_patch']) {
    const e = h.start(s, name, { file_path: p, content: 'do-not-save' })
    observe(e)
    if (name === 'apply_patch') observe(e)
    h.finish(e, { path: p, content: 'do-not-save' })
  }
  observe(h.start(s, 'read', {}))
  observe(h.start(s, 'str_replace_editor', { command: 'view' }))
  h.finish(h.start(s, 'edit', {}), {}, true)
  const partial = h.start(s, 'apply_patch', {})
  observe(partial, 'absent')
  h.finish(partial, {}, true)
  const rows = (await h.load(files, s)).rows
  assert.equal(rows.length, 6)
  assert.equal(new Set(rows.map((r) => r.id)).size, 6)
  assert.ok(!JSON.stringify(rows).includes('do-not-save'))
  assert.equal((await h.load(files, h.session())).rows.length, 0)
})

test('工作区汇总仅补充本轮未出现过的路径', async (t) => {
  const h = setup(t),
    s = h.session()
  h.services.workspaceChanges = { summary: () => ({ cwd: dir, files: [{ path: 'a' }, { path: 'b' }] }) }
  h.emit('session/event', s, { type: 'turn/start' })
  h.finish(h.start(s, 'write', {}), { path: path.join(dir, 'a') })
  h.emit('session/event', s, { type: 'workspace/changes', seq: 1 })
  await Promise.resolve()
  h.emit('session/event', s, { type: 'workspace/changes', seq: 2 })
  await Promise.resolve()
  assert.deepEqual(
    (await h.load(files, s)).rows.map((r) => r.tool),
    ['write', '工作区汇总'],
  )
  h.emit('session/event', s, { type: 'turn/start' })
  h.emit('session/event', s, { type: 'workspace/changes', seq: 3 })
  await Promise.resolve()
  assert.equal((await h.load(files, s)).rows.length, 4)
})

test('子任务汇入主对话，分叉对话和其他会话保持独立', async (t) => {
  const h = setup(t),
    s = h.session(),
    child = h.session(undefined, { origin: 'subagent', parentSession: s.id })
  const fork = h.session(undefined, { origin: 'fork', parentSession: s.id })
  h.finish(h.start(child, 'write', {}), { path: path.join(dir, 'child') })
  h.finish(h.start(fork, 'edit', {}), { path: path.join(dir, 'other') })
  assert.equal((await h.load(files, fork)).rows.length, 1)
  assert.equal((await h.load(files, s)).rows.length, 1)
  assert.equal((await h.load(files, s)).rows[0].child, true)
  assert.equal((await h.load(files, child)).rows[0].child, undefined)
})

test('本地 Shell 写入在重启后可见，访客不能读取记录', async (t) => {
  const h = setup(t)
  const s = h.session()
  assert.equal((await h.request(files, s, '', 'guest')).status, 403)
  const e = h.start(s, 'pwsh', { command: 'Set-Content -LiteralPath note.txt -Value updated' })
  writeFileSync(path.join(dir, 'note.txt'), 'updated')
  h.finish(e, { exitCode: 0 })
  const before = (await h.load(files, s)).rows
  assert.equal(before.length, 1)
  assert.equal(before[0].file, path.join(dir, 'note.txt'))
  h.close()
  const restored = setup(t)
  assert.deepEqual((await restored.load(files, s)).rows, before)
})

test('缓存淘汰及长历史仍能按原始顺序恢复全部记录', async (t) => {
  const h = setup(t),
    s = h.session()
  const before = await h.load(files, s)
  for (let n = 0; n < 600; n++) h.finish(h.start(s, 'edit', {}), { path: path.join(dir, n + '.txt') })
  const full = await h.load(files, s, before.rev)
  assert.equal(full.delta, false)
  assert.equal(full.rows.length, 600)
  for (let n = 0; n < 30; n++) await h.load(files, h.session())
  assert.deepEqual((await h.load(files, s)).rows, full.rows)
})
