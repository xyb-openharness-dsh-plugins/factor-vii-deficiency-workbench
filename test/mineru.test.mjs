/* MinerU 六部件 · workbench 级 E2E（18 号 v2；本仓 schema：import_batch/import_candidate 0001 既有表） */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

async function makeWorkbench() {
  const mod = await import(join(ROOT, 'dsh/workbench.js'))
  const cfgRoot = mkdtempSync(join(tmpdir(), 'f7-mt-'))
  const wb = mod.Workbench.open(cfgRoot)
  const dataRoot = join(ROOT, '.tmp-mineru-data')
  mkdirSync(dataRoot, { recursive: true })
  wb.setDirectory(dataRoot)
  wb.tokenFile = join(ROOT, '.tmp-mineru-token')
  return { wb, cfgRoot, dataRoot }
}

test('mineru：token 保存 → 状态掩码回显（文件来源+路径）', async () => {
  const { wb, cfgRoot } = await makeWorkbench()
  const saved = wb.saveMineruToken({ token: 'unit-test-token-4321' })
  assert.equal(saved.ok, true)
  const st = wb.mineruStatus()
  assert.equal(st.configured, true)
  assert.equal(st.source, 'file')
  assert.match(st.masked, /\*\*\*\d{4}$/)
  assert.ok(st.tokenFile.includes('factor-vii-deficiency-workbench'))
  rmSync(cfgRoot, { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-data'), { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-token'), { force: true })
})

test('mineru：导入→本机抽取→候选核对入库→事实层；重复→拒收不重复', async () => {
  const { wb, cfgRoot } = await makeWorkbench()
  const pk = wb.createProfile({ name: '冒烟档案', tag: 'smoke' }).profileKey
  const imp = wb.mineruImport({ profileKey: pk, files: [{ name: '化验单.txt', size: 300 }] })
  assert.equal(imp.ok, true)
  const text = '化验单 2026-11-21\nFVII:C 12 %\nPT 18 秒\n血红蛋白 Hb 118 g/L'
  const ex = wb.mineruExtractLocal({ batchId: imp.batchId, profileKey: pk, name: '化验单.txt', dateHint: '2026-11-21', text })
  assert.equal(ex.candidates.length, 3, '应出 3 条候选（FVII:C/PT/血红蛋白）')
  const v1 = wb.mineruVerify({ profileKey: pk, acceptIds: ex.candidates.map((c) => c.candidateId) })
  assert.equal(v1.accepted.length, 3)
  const ex2 = wb.mineruExtractLocal({ batchId: imp.batchId, profileKey: pk, name: '化验单.txt', dateHint: '2026-11-21', text })
  const v2 = wb.mineruVerify({ profileKey: pk, acceptIds: ex2.candidates.map((c) => c.candidateId) })
  assert.equal(v2.conflicts.length, 3, '重复候选应全部拒收（同指标同日同值）')
  assert.equal(v2.accepted.length, 0, '不重复入库')
  rmSync(cfgRoot, { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-data'), { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-token'), { force: true })
})

test('mineru：云通道无 token → NO_TOKEN 如实（临时清 env 隔离）', async () => {
  const { wb, cfgRoot } = await makeWorkbench()
  const pk = wb.createProfile({ name: '冒烟档案', tag: 'smoke' }).profileKey
  const imp = wb.mineruImport({ profileKey: pk, files: [{ name: '报告.pdf', size: 10 }] })
  const savedEnv = process.env.MINERU_TOKEN
  delete process.env.MINERU_TOKEN
  try {
    await assert.rejects(
      () => wb.mineruCloudExtract({ batchId: imp.batchId, profileKey: pk, name: '报告.pdf', bytesB64: 'aGVsbG8=' }),
      (e) => e.kind === 'NO_TOKEN',
    )
  } finally {
    if (savedEnv !== undefined) process.env.MINERU_TOKEN = savedEnv
  }
  rmSync(cfgRoot, { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-data'), { recursive: true, force: true })
  rmSync(join(ROOT, '.tmp-mineru-token'), { force: true })
})
