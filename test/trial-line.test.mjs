import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  searchTrialRows,
  snapshotManifest,
  trialRows,
} from '../dsh/workbench.js'
import { normalizeSourceStatuses, queryLiveTrials } from '../dsh/live-trials.js'

const root = mkdtempSync(join(process.cwd(), '.tmp-trial-line-'))

test.after(() => rmSync(root, { recursive: true, force: true }))

function loadMatch() {
  const source = readFileSync(new URL('../prototypes/v0.2/trial-match.js', import.meta.url), 'utf8')
  const sandbox = {}
  return new Function('window', 'globalThis', `${source}\nreturn globalThis.FVIITrialMatch`)(sandbox, sandbox)
}

function loadTrialHelpers() {
  const source = readFileSync(new URL('../prototypes/v0.2/trial-match.js', import.meta.url), 'utf8')
  const sandbox = {}
  return new Function('window', 'globalThis', `${source}\nreturn globalThis`)(sandbox, sandbox)
}

test('unconfirmed disease field blocks the entire ranking', () => {
  const match = loadMatch()
  const trial = {
    criteria: [
      { category: 'condition', label: '疾病', required: 'factor vii deficiency', hard: true },
      { category: 'region', label: '地区', required: 'china' },
      { category: 'target', label: '靶点', required: 'factor vii' },
    ],
  }
  const blocked = match(trial, [{ key: 'condition', value: 'factor vii deficiency', confirmed: true }])
  assert.equal(blocked.rankingBlocked, true)
  assert.equal(blocked.pct, null)
  assert.match(blocked.tier, /整页不排名/)

  const ranked = match(trial, [
    { key: 'condition', value: 'factor vii deficiency', confirmed: true, sourceDate: '2026-11-20' },
    { key: 'region', value: 'china', confirmed: true, sourceDate: '2026-11-20' },
  ])
  assert.equal(ranked.rankingBlocked, false)
  assert.equal(ranked.pct, 100)
  assert.equal(ranked.compared, 2)
  assert.equal(ranked.evidence.some((item) => item.category === 'target'), false)
})

test('no online CLI reports four explicit FAILED channels without removing local rows', async () => {
  const online = await queryLiveTrials({ keyword: 'factor vii deficiency' }, { env: {} })
  assert.equal(online.state, 'FAILED')
  assert.equal(online.attempted, false)
  assert.equal(online.records.length, 0)
  assert.deepEqual(online.statuses.map((item) => item.sourceId), ['chinadrugtrials', 'ctv', 'ictrp', 'chictr_online'])
  assert.ok(online.statuses.every((item) => item.state === 'FAILED' && item.attempted === false))

  const source = [
    { registry: 'NCT', registryId: 'LOCAL-1', title: 'Factor VII local hit', conditionOrDisease: ['Factor VII deficiency'] },
    { registry: 'NCT', registryId: 'LOCAL-2', title: 'Unrelated local row', conditionOrDisease: ['other'] },
  ]
  const manifest = {
    loaded: 2,
    relevant: 1,
    recordCount: 2,
    snapshotDate: '2026-11-20',
    channels: [],
  }
  const result = searchTrialRows(source, manifest, { keyword: 'factor vii' }, online)
  assert.equal(result.local.records.length, 1)
  assert.equal(result.local.records[0].registryId, 'LOCAL-1')
  assert.equal(result.online.state, 'FAILED')
  assert.equal(result.online.records.length, 0)
})

test('online source statuses always retain all four channels', () => {
  const statuses = normalizeSourceStatuses([
    { sourceId: 'ctv', state: 'RECEIVED', attempted: true, resultCount: 1 },
    { sourceId: 'unknown', state: 'RECEIVED', attempted: true, resultCount: 9 },
  ])
  assert.deepEqual(statuses.map((item) => item.sourceId), ['chinadrugtrials', 'ctv', 'ictrp', 'chictr_online'])
  assert.equal(statuses.find((item) => item.sourceId === 'ctv').state, 'RECEIVED')
  assert.deepEqual(
    statuses.filter((item) => item.sourceId !== 'ctv'),
    ['chinadrugtrials', 'ictrp', 'chictr_online'].map((sourceId) => ({
      sourceId,
      state: 'FAILED',
      reasonCode: 'MCP_STATUS_MISSING',
      attempted: true,
      resultCount: null,
    })),
  )
})

test('unstructured trial criteria stay visible and out of the comparison denominator', () => {
  const match = loadMatch()
  const result = match({
    criteria: [
      { category: 'condition', label: '疾病', required: 'factor vii deficiency', hard: true },
      { category: 'region', label: '地区', required: 'china' },
      { category: 'dose', label: '既往剂量窗口', required: '具体剂量须读方案', hard: true },
    ],
  }, [
    { key: 'condition', value: 'factor vii deficiency', confirmed: true, sourceDate: '2026-11-20' },
    { key: 'region', value: 'china', confirmed: true, sourceDate: '2026-11-20' },
  ])
  assert.equal(result.compared, 2)
  assert.equal(result.pct, 100)
  assert.deepEqual(result.unstructured.map((item) => item.category), ['dose'])
  assert.match(result.unstructured[0].note, /条目无法结构化，需人工核对/)
})

test('missing center count is never coerced from null to zero', () => {
  const helpers = loadTrialHelpers()
  assert.equal(helpers.FVIITrialCenterCount({ centerCount: null }), '未提供')
  assert.equal(helpers.FVIITrialCenterCount({ center_count: undefined }), '未提供')
  assert.equal(helpers.FVIITrialCenterCount({ centers: [] }), '0')
  assert.equal(helpers.FVIITrialCenterCount({ centerCount: 3 }), '3')
  assert.equal(helpers.FVIITrialCenterCount({ centerCount: '2' }), '2')
})

test('manifest, JSONL and count failures fail closed', () => {
  const corruptDir = mkdtempSync(join(root, 'corrupt-'))
  writeFileSync(join(corruptDir, 'manifest.json'), JSON.stringify({ recordCount: '1', channels: [] }))
  writeFileSync(join(corruptDir, 'trials-2026.jsonl'), '')
  assert.throws(() => snapshotManifest(pathToFileURL(`${corruptDir}/`)), /recordCount 或 channels/)

  const jsonlDir = mkdtempSync(join(root, 'jsonl-'))
  writeFileSync(join(jsonlDir, 'manifest.json'), JSON.stringify({ recordCount: 1, relevantCount: 1, channels: [] }))
  writeFileSync(join(jsonlDir, 'trials-2026.jsonl'), '{bad json}\n')
  assert.throws(() => trialRows(pathToFileURL(`${jsonlDir}/`)), /不是合法 JSON/)

  assert.throws(
    () => searchTrialRows([{ title: 'one' }], { recordCount: 2, loaded: 2, channels: [] }),
    /计数不一致/,
  )
})
