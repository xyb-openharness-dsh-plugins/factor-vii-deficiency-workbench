import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { Readable, Writable } from 'node:stream'
import { join } from 'node:path'
import { Workbench, workspaceProblems } from '../dsh/workbench.js'
import { createApiHandler } from '../dsh/routes.js'
import { demoPayload } from '../dsh/demo.js'

const root = mkdtempSync(join(process.cwd(), '.tmp-write-api-'))
let workbench

function open() {
  workbench = Workbench.open(root)
  if (!workbench.directoryInfo().selected) workbench.setDirectory(join(root, 'patient-data'))
  return workbench
}

function closeAll() {
  try { workbench?.close() } catch { /* test cleanup */ }
}

test.after(() => {
  closeAll()
  rmSync(root, { recursive: true, force: true })
})

test('demo and generated profiles coexist; all eight record kinds persist', () => {
  const firstLaunch = Workbench.open(root)
  assert.deepEqual(firstLaunch.bootstrap('0.2.0', 'test').profiles, [])
  assert.equal(firstLaunch.directoryInfo().root, null)
  assert.equal(existsSync(join(root, 'patient-data')), false)
  firstLaunch.close()

  const wb = open()
  const seeded = wb.bootstrap('0.2.0', 'test').profiles.filter((profile) => profile.is_demo)
  const sourceDemos = demoPayload().profiles
  assert.deepEqual(
    seeded.map((profile) => Object.keys(profile).sort()),
    sourceDemos.map((profile) => Object.keys(profile).sort()),
  )
  for (const demoProfile of sourceDemos) {
    const storedProfile = seeded.find((profile) => profile.key === demoProfile.key)
    assert.ok(storedProfile, `SQLite 缺少合成档案 ${demoProfile.key}`)
    assert.deepEqual(
      storedProfile.entries.map((entry) => Object.keys(entry).sort()),
      demoProfile.entries.map((entry) => Object.keys(entry).sort()),
    )
  }
  const demos = wb.listSubjects().filter((profile) => profile.isDemo)
  assert.equal(demos.length, 2)
  const created = wb.createProfile({ name: '新建测试档案', tag: '自建' })
  assert.equal(created.isDemo, false)
  const kinds = ['bleed', 'lab', 'treatment', 'question', 'hospital', 'report', 'doc', 'mind']
  for (const kind of kinds) {
    const id = wb.addRecord(created.profileKey, kind, {
      date: '2026-11-20',
      title: `${kind} 测试`,
      text: `${kind} 原文`,
      source: '测试录入',
      private: kind === 'mind',
      rawValue: kind === 'lab' ? '24' : undefined,
      unit: kind === 'lab' ? '%' : undefined,
      method: kind === 'lab' ? '方法 A · 机构甲' : undefined,
      institution: kind === 'lab' ? '机构甲' : undefined,
    })
    assert.ok(id)
  }
  closeAll()
  const reopened = open()
  const profile = reopened.bootstrap('0.2.0', 'test')
    .profiles.find((candidate) => candidate.key === created.profileKey)
  assert.equal(profile.entries.length, 8)
  assert.equal(profile.entries.filter((entry) => entry.kind === 'lab')[0].rawValue, '24')
  assert.equal(new Set(profile.entries.map((entry) => entry.kind)).size, 8)
})

test('record corrections create a new revision and preserve the original fact', () => {
  const wb = open()
  const profile = wb.listSubjects().find((item) => !item.isDemo)
  const original = wb.bootstrap('0.2.0', 'test').profiles
    .find((item) => item.key === profile.profileKey).entries
    .find((entry) => entry.kind === 'report')
  const corrected = wb.updateRecord(profile.profileKey, original.id, {
    title: '报告索引（更正）',
    text: '按原件更正',
    source: '原件第 2 页',
  })
  assert.equal(corrected.title, '报告索引（更正）')
  assert.equal(corrected.revision, original.revision + 1)
  const revisions = wb.db.prepare('SELECT revision,snapshot_json FROM record_revision WHERE record_id=? ORDER BY revision').all(original.id)
  assert.equal(revisions.length, 2)
  assert.match(revisions[0].snapshot_json, /report 测试/)
  assert.match(revisions[1].snapshot_json, /报告索引（更正）/)
  const history = wb.listRecordRevisions(profile.profileKey, original.id)
  assert.equal(history.currentRevision, corrected.revision)
  assert.deepEqual(history.revisions.map((item) => item.revision), [corrected.revision, 1])
  assert.match(history.revisions[0].snapshot.text, /按原件更正/)
  assert.match(history.revisions[1].snapshot.text, /report 原文/)
})

test('summary export excludes private and unconfirmed records', () => {
  const wb = open()
  const created = wb.createProfile({ name: '摘要边界测试' })
  wb.addRecord(created.profileKey, 'report', { title: '可导出已确认', text: '公开事实', confirmed: true })
  wb.addRecord(created.profileKey, 'report', { title: '私密事实', text: '不得导出', private: true, confirmed: true })
  wb.addRecord(created.profileKey, 'report', { title: '未确认事实', text: '候选不得导出', confirmed: false })
  const summary = wb.exportSummary(created.profileKey)
  assert.match(summary.content, /可导出已确认/)
  assert.doesNotMatch(summary.content, /私密事实|不得导出|未确认事实|候选不得导出/)
  assert.equal(summary.includedRecords, 1)
})

test('symlinked workspace paths are rejected', () => {
  const real = join(root, 'real-data-dir')
  const link = join(root, 'linked-data-dir')
  mkdirSync(real)
  symlinkSync(real, link, 'dir')
  assert.ok(workspaceProblems(link).some((problem) => problem.includes('符号链接')))
})

test('privacy updates persist a revision and mirrored source state', () => {
  const wb = open()
  const profile = wb.listSubjects().find((item) => !item.isDemo)
  const record = wb.bootstrap('0.2.0', 'test').profiles
    .find((item) => item.key === profile.profileKey).entries
    .find((item) => item.kind === 'bleed')
  const changed = wb.setPrivacy(profile.profileKey, record.id, true)
  assert.equal(changed.private, true)
  const row = wb.db.prepare('SELECT is_private,revision,source_id FROM patient_record WHERE record_id=?').get(record.id)
  assert.equal(row.is_private, 1)
  assert.equal(row.revision, record.revision + 1)
  const source = wb.db.prepare('SELECT is_private FROM source_document WHERE source_id=?').get(row.source_id)
  assert.equal(source.is_private, 1)
  const revision = wb.db.prepare('SELECT * FROM record_revision WHERE record_id=? ORDER BY revision DESC LIMIT 1').get(record.id)
  assert.equal(revision.revision, record.revision + 1)
  assert.equal(revision.is_private, 1)
})

test('demo profiles reject correction and privacy mutations', () => {
  const wb = open()
  const demo = wb.listSubjects().find((item) => item.isDemo)
  const record = wb.bootstrap('0.2.0', 'test').profiles
    .find((item) => item.key === demo.profileKey).entries[0]
  assert.throws(() => wb.updateRecord(demo.profileKey, record.id, { title: '不得覆盖' }), /合成示例档案不可修改/)
  assert.throws(() => wb.setPrivacy(demo.profileKey, record.id, false), /合成示例档案不可修改/)
})

test('directory setting survives reopen and failed switch keeps old data', () => {
  const wb = open()
  const oldRoot = wb.directoryInfo().root
  const alternate = join(root, 'alternate-patient-data')
  const info = wb.setDirectory(alternate)
  assert.equal(info.root, alternate)
  closeAll()
  const reopened = open()
  assert.equal(reopened.directoryInfo().root, alternate)
  const before = reopened.directoryInfo().root
  assert.throws(() => reopened.setDirectory(join(process.cwd(), 'missing-parent', 'child')))
  assert.equal(reopened.directoryInfo().root, before)
  assert.notEqual(before, oldRoot)
})

test('database backup restore keeps a safety copy and rolls data back', () => {
  const wb = open()
  const created = wb.createProfile({ name: '备份恢复测试' })
  wb.addRecord(created.profileKey, 'report', { title: '备份前记录' })
  const backup = wb.createBackup()
  wb.addRecord(created.profileKey, 'report', { title: '备份后记录' })
  const restored = wb.restoreBackup(backup.name)
  assert.equal(restored.restored, backup.name)
  assert.match(restored.safetyBackup, /^patient-\d{8}-\d{9}(?:-\d{2})?\.sqlite$/)
  const profile = wb.bootstrap('0.2.0', 'test').profiles.find((item) => item.key === created.profileKey)
  assert.deepEqual(profile.entries.map((item) => item.title), ['备份前记录'])
  assert.ok(wb.listBackups().some((item) => item.name === restored.safetyBackup))
})

test('backups created in the same instant remain distinct and restorable', () => {
  const wb = open()
  const first = wb.createBackup()
  const second = wb.createBackup()
  assert.notEqual(first.name, second.name)
  assert.equal(wb.listBackups().filter((item) => item.name === first.name).length, 1)
  assert.equal(wb.restoreBackup(first.name).restored, first.name)
})

test('cross-profile writes are rejected and empty snapshot rejects fictional saves', () => {
  const wb = open()
  const generated = wb.createProfile({ name: '跨档案测试' })
  const demo = wb.listSubjects().find((item) => item.isDemo)
  const record = wb.addRecord(generated.profileKey, 'bleed', { title: '跨档案测试记录' })
  assert.throws(
    () => wb.setPrivacy(demo.profileKey, record.id, true),
    /合成示例档案不可修改|记录不存在/,
  )
  assert.throws(
    () => wb.saveTrial(demo.profileKey, {
      registry: 'fictional',
      registryId: 'DEMO-001',
      snapshotId: '2026-11-20',
      title: '虚构示例',
    }),
    /不在当前真实快照/,
  )
  assert.deepEqual(wb.listSavedTrials(demo.profileKey), [])
})

test('HTTP API rejects malformed JSON and persists a new subject', async () => {
  const wb = open()
  const api = createApiHandler({
    workbench: wb,
    version: '0.2.0',
    build: 'test',
  })
  async function call(path, body, method = 'POST') {
    const chunks = []
    const req = Readable.from(body == null ? [] : [Buffer.from(body)])
    req.method = method
    req.url = `/api/factor-vii-deficiency${path}`
    req.headers = { 'content-type': 'application/json' }
    const res = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(Buffer.from(chunk))
        callback()
      },
    })
    res.writeHead = (status) => { res.statusCode = status }
    await api(req, res)
    const text = Buffer.concat(chunks).toString('utf8')
    return { status: res.statusCode, body: text ? JSON.parse(text) : null }
  }

  const malformed = await call('/subjects', '{bad')
  assert.equal(malformed.status, 400)
  const created = await call('/subjects', JSON.stringify({ name: 'HTTP 新档案' }))
  assert.equal(created.status, 200)
  assert.equal(created.body.isDemo, false)
  const bootstrap = await call('/bootstrap', null, 'GET')
  const profile = bootstrap.body.profiles.find((item) => item.key === created.body.profileKey)
  assert.equal(profile.is_demo, false)
  assert.deepEqual(profile.entries, [])

  const added = await call(
    `/subjects/${encodeURIComponent(created.body.profileKey)}/records`,
    JSON.stringify({ kind: 'report', date: '2026-11-20', title: '原始报告', text: '旧版原文', source: '原件' }),
  )
  assert.equal(added.status, 200)
  const corrected = await call(
    `/subjects/${encodeURIComponent(created.body.profileKey)}/records/${encodeURIComponent(added.body.id)}`,
    JSON.stringify({ title: '更正报告', text: '新版原文', source: '原件第 2 页' }),
    'PATCH',
  )
  assert.equal(corrected.status, 200)
  const revisions = await call(
    `/subjects/${encodeURIComponent(created.body.profileKey)}/records/${encodeURIComponent(added.body.id)}/revisions`,
    null,
    'GET',
  )
  assert.equal(revisions.status, 200)
  assert.equal(revisions.body.currentRevision, 2)
  assert.deepEqual(revisions.body.revisions.map((item) => item.revision), [2, 1])
  assert.match(revisions.body.revisions[0].snapshot.text, /新版原文/)
  assert.match(revisions.body.revisions[1].snapshot.text, /旧版原文/)
})
