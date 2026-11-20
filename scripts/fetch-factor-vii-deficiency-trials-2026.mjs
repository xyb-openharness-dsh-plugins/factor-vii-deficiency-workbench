#!/usr/bin/env node
/**
 * Factor VII deficiency 2026 trial snapshot.
 *
 * The only search entry is unified-trial-mcp over MCP stdio. The script keeps
 * every source terminal state, separates registry records from fictional UI
 * samples, and counts disease relevance by explicit title/condition phrases.
 */

import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SLUG = 'factor-vii-deficiency'
const OUT_DIR = join(ROOT, 'research', SLUG)
const UTS_CLI =
  process.env.UNIFIED_TRIAL_CLI ??
  '/Users/qinxiaoqiang/Downloads/unified_search_trials/dist/src/cli/main.js'
const SNAPSHOT_DATE = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10)
const DRY = process.argv.includes('--dry-run')
const PER_SOURCE_LIMIT = 200
const SOURCE_IDS = ['chinadrugtrials', 'ctv', 'ictrp', 'chictr_online']

const QUERIES = [
  { keyword: '先天性凝血因子Ⅶ缺乏症', note: '中文完整病名' },
  { keyword: '凝血因子Ⅶ缺乏症', note: '中文常用病名' },
  { keyword: '凝血因子VII缺乏症', note: '中文拉丁字母写法' },
  { keyword: 'factor VII deficiency', note: '英文完整病名' },
  { keyword: 'congenital factor VII deficiency', note: '英文先天性病名' },
  { keyword: 'FVII deficiency', note: 'FVII 缩写与缺乏症' },
  { keyword: 'F7 deficiency', note: 'F7 基因/缩写与缺乏症' },
  { keyword: 'FVII', note: 'FVII 缩写宽检索' },
  { keyword: 'F7', note: 'F7 缩写宽检索' },
]

// Title/condition-only relevance gate. A broad FVII/F7 hit is not counted as
// disease-relevant merely because a coagulation drug name happens to appear.
const RELEVANCE_RULES = [
  /\bfactor\s*(?:vii|7)\s+deficiency\b/i,
  /\bcongenital\s+factor\s*(?:vii|7)\s+deficiency\b/i,
  /\bhypoproconvertinemia\b/i,
  /\bfvii\s+deficiency\b/i,
  /\bf7\s+deficiency\b/i,
  /凝血因子\s*(?:Ⅶ|VII|7)\s*缺乏/iu,
  /因子\s*(?:Ⅶ|VII|7)\s*缺乏/iu,
]

class McpClient {
  constructor() {
    this.nextId = 1
    this.pending = new Map()
    this.buffer = ''
    this.stderr = ''
    this.child = spawn(process.execPath, [UTS_CLI, 'serve'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', (chunk) => this.#onStdout(chunk))
    this.child.stderr.setEncoding('utf8')
    this.child.stderr.on('data', (chunk) => {
      this.stderr = `${this.stderr}${chunk}`.slice(-4000)
    })
    this.child.on('exit', (code, signal) => {
      for (const { reject } of this.pending.values()) {
        reject(new Error(`MCP exited code=${code} signal=${signal}`))
      }
      this.pending.clear()
    })
  }

  #onStdout(chunk) {
    this.buffer += chunk
    let newline
    while ((newline = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, newline).trim()
      this.buffer = this.buffer.slice(newline + 1)
      if (!line) continue
      let message
      try {
        message = JSON.parse(line)
      } catch {
        continue
      }
      if (message.id === undefined || !this.pending.has(message.id)) continue
      const pending = this.pending.get(message.id)
      this.pending.delete(message.id)
      clearTimeout(pending.timer)
      if (message.error) {
        pending.reject(
          new Error(`${message.error.code ?? 'MCP_ERROR'} ${message.error.message ?? 'unknown'}`),
        )
      } else {
        pending.resolve(message.result)
      }
    }
  }

  send(message) {
    this.child.stdin.write(`${JSON.stringify(message)}\n`)
  }

  request(method, params, timeoutMs = 180000) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`MCP timeout: ${method}`))
      }, timeoutMs)
      this.pending.set(id, { resolve, reject, timer })
      this.send({ jsonrpc: '2.0', id, method, params })
    })
  }

  notify(method, params) {
    this.send({ jsonrpc: '2.0', method, params })
  }

  async initialize() {
    await this.request(
      'initialize',
      {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: `${SLUG}-workbench-fetch`, version: '0.1.0' },
      },
      30000,
    )
    this.notify('notifications/initialized', {})
  }

  async callTool(name, args) {
    const response = await this.request('tools/call', { name, arguments: args })
    const text = (response.content ?? [])
      .map((part) => part.text ?? '')
      .join('\n')
      .trim()
    if (response.isError) {
      throw new Error(text || `MCP tool failed: ${name}`)
    }
    return text ? JSON.parse(text) : {}
  }

  close() {
    try {
      this.child.stdin.end()
    } catch {
      // The child may already have exited.
    }
    this.child.kill('SIGTERM')
  }
}

function unique(items) {
  return [...new Set(items)]
}

function registryKeys(record) {
  const keys = []
  for (const registryNumber of record.registryNumbers ?? []) {
    const value = registryNumber?.value?.trim?.()
    if (value) keys.push(`${registryNumber.registry}:${value}`.toUpperCase())
  }
  return unique(keys)
}

function relevanceText(record) {
  return [
    record.title,
    record.publicTitle,
    ...(record.conditionOrDisease ?? []),
    record.studyType,
  ]
    .filter(Boolean)
    .join('\n')
}

function relevanceReason(record) {
  const text = relevanceText(record)
  return RELEVANCE_RULES.some((rule) => rule.test(text)) ? 'TITLE_OR_CONDITION_MATCH' : null
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function safeMessage(error) {
  return String(error?.message ?? error).slice(0, 500)
}

function normalizeStatus(status) {
  return {
    sourceId: status.sourceId ?? null,
    state: status.state ?? 'FAILED',
    reasonCode: status.reasonCode ?? null,
    explanation: status.explanation ?? null,
    attempted: status.attempted === true,
    resultCount: Number.isInteger(status.resultCount) ? status.resultCount : null,
    truncated: status.truncated === true,
    freshness: status.freshness ?? null,
    coverage: status.coverage ?? null,
    completeness: status.completeness ?? null,
  }
}

async function fetchRecords() {
  const client = new McpClient()
  await client.initialize()
  try {
    const sourceStatus = await client.callTool('get_source_status', {})
    if (DRY) {
      console.log(
        JSON.stringify(
          {
            dryRun: true,
            cli: UTS_CLI,
            sourceIds: SOURCE_IDS,
            queries: QUERIES,
            perSourceLimit: PER_SOURCE_LIMIT,
            snapshotDate: SNAPSHOT_DATE,
            sourceStatus,
          },
          null,
          2,
        ).slice(0, 12000),
      )
      return null
    }

    const recordsByHandle = new Map()
    const perQuery = []
    for (const query of QUERIES) {
      process.stdout.write(`search ${query.keyword} ... `)
      try {
        const response = await client.callTool('search_trials', {
          keyword: query.keyword,
          sourceIds: SOURCE_IDS,
          limit: PER_SOURCE_LIMIT,
        })
        const statuses = (response.statuses ?? []).map(normalizeStatus)
        perQuery.push({
          ...query,
          totalRecords: response.totalRecords ?? (response.records ?? []).length,
          statuses,
          error: null,
        })
        for (const record of response.records ?? []) {
          if (record?.recordId && !recordsByHandle.has(record.recordId)) {
            recordsByHandle.set(record.recordId, record)
          }
        }
        console.log(
          `${(response.records ?? []).length} rows; ${statuses
            .map((status) => `${status.sourceId}:${status.state}`)
            .join(' ')}`,
        )
      } catch (error) {
        const message = safeMessage(error)
        perQuery.push({
          ...query,
          totalRecords: null,
          statuses: SOURCE_IDS.map((sourceId) => ({
            sourceId,
            state: 'FAILED',
            reasonCode: 'MCP_CALL_FAILED',
            explanation: message,
            attempted: true,
            resultCount: null,
            truncated: false,
            freshness: null,
            coverage: null,
            completeness: null,
          })),
          error: message,
        })
        console.log(`FAILED: ${message}`)
      }
    }
    return { sourceStatus, perQuery, recordsByHandle }
  } finally {
    client.close()
  }
}

function mergeRecords(recordsByHandle) {
  const byRegistryKey = new Map()
  const entries = []
  for (const [handle, record] of recordsByHandle) {
    const keys = registryKeys(record)
    const existing = keys.map((key) => byRegistryKey.get(key)).find(Boolean)
    if (existing) {
      existing.mergedSources = unique([...existing.mergedSources, handle])
      for (const key of keys) byRegistryKey.set(key, existing)
      continue
    }
    const entry = { recordId: handle, mergedSources: [handle], record }
    entries.push(entry)
    for (const key of keys) byRegistryKey.set(key, entry)
  }
  entries.sort((left, right) => left.recordId.localeCompare(right.recordId))
  return entries.map(({ recordId, mergedSources, record }) => {
    const sourceId = record.source?.id ?? recordId.split(':')[0] ?? null
    return {
      recordId,
      mergedSources,
      sourceId,
      title: record.title ?? null,
      publicTitle: record.publicTitle ?? null,
      conditionOrDisease: record.conditionOrDisease ?? null,
      interventions: record.interventions ?? null,
      studyType: record.studyType ?? null,
      recruitmentStatus: record.recruitmentStatus ?? null,
      phase: record.phase ?? null,
      sponsor: record.sponsorOrInstitution ?? null,
      countries: record.countries ?? null,
      registryNumbers: record.registryNumbers ?? null,
      dates: record.dates ?? null,
      sourceUrl: record.sourceUrl ?? null,
      retrievedAt: record.provenance?.retrievedAt ?? null,
      relevance: relevanceReason(record) ? 'relevant' : 'not_matched_by_title_or_condition',
      relevanceReason: relevanceReason(record),
      statusNote: '登记状态，未核实',
      snapshotDate: SNAPSHOT_DATE,
    }
  })
}

function summariseChannels(perQuery) {
  return SOURCE_IDS.map((sourceId) => {
    const rows = perQuery.flatMap((query) =>
      query.statuses.filter((status) => status.sourceId === sourceId),
    )
    const states = unique(rows.map((status) => status.state))
    const queried = rows.filter((row) => ['SUCCESS', 'NO_RESULTS'].includes(row.state)).length
    return {
      sourceId,
      states,
      terminalState: states.length === 1 ? states[0] : 'MIXED',
      queriedCalls: queried,
      callCount: rows.length,
      reasonCodes: unique(rows.map((row) => row.reasonCode).filter(Boolean)),
      freshness: rows.find((row) => row.freshness)?.freshness ?? null,
      coverage: rows.find((row) => row.coverage)?.coverage ?? null,
      completeness: rows.find((row) => row.completeness)?.completeness ?? null,
    }
  })
}

function writeSnapshot({ sourceStatus, perQuery, recordsByHandle }) {
  mkdirSync(OUT_DIR, { recursive: true })
  const records = mergeRecords(recordsByHandle)
  const relevant = records.filter((record) => record.relevance === 'relevant')
  const lines = records.map((record) => JSON.stringify(record))
  const jsonlPath = join(OUT_DIR, 'trials-2026.jsonl')
  writeFileSync(jsonlPath, lines.length ? `${lines.join('\n')}\n` : '')

  const dbPath = join(OUT_DIR, `${SLUG}_trials_2026.sqlite`)
  if (existsSync(dbPath)) rmSync(dbPath)
  const db = new DatabaseSync(dbPath)
  db.exec(`
    CREATE TABLE trials (
      record_id TEXT PRIMARY KEY,
      merged_sources TEXT NOT NULL,
      source_id TEXT NOT NULL,
      title TEXT,
      public_title TEXT,
      conditions TEXT,
      interventions TEXT,
      study_type TEXT,
      recruitment_status TEXT,
      phase TEXT,
      sponsors TEXT,
      countries TEXT,
      registry_numbers TEXT,
      dates TEXT,
      source_url TEXT,
      retrieved_at TEXT,
      relevance TEXT NOT NULL,
      relevance_reason TEXT,
      status_note TEXT NOT NULL,
      snapshot_date TEXT NOT NULL
    );
    CREATE INDEX idx_trials_source ON trials(source_id);
    CREATE INDEX idx_trials_relevance ON trials(relevance);
    CREATE TABLE source_statuses (
      query TEXT NOT NULL,
      query_note TEXT NOT NULL,
      source_id TEXT,
      state TEXT,
      reason_code TEXT,
      explanation TEXT,
      attempted INTEGER NOT NULL,
      result_count INTEGER,
      truncated INTEGER NOT NULL,
      freshness TEXT,
      coverage TEXT,
      completeness TEXT,
      total_records INTEGER,
      query_error TEXT
    );
    CREATE INDEX idx_status_source ON source_statuses(source_id, state);
  `)

  const insertTrial = db.prepare(`
    INSERT INTO trials (
      record_id, merged_sources, source_id, title, public_title, conditions,
      interventions, study_type, recruitment_status, phase, sponsors, countries,
      registry_numbers, dates, source_url, retrieved_at, relevance,
      relevance_reason, status_note, snapshot_date
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `)
  const insertStatus = db.prepare(`
    INSERT INTO source_statuses (
      query, query_note, source_id, state, reason_code, explanation, attempted,
      result_count, truncated, freshness, coverage, completeness, total_records,
      query_error
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `)

  const json = (value) => (value === null || value === undefined ? null : JSON.stringify(value))
  db.exec('BEGIN IMMEDIATE')
  try {
    for (const record of records) {
      insertTrial.run(
        record.recordId,
        JSON.stringify(record.mergedSources),
        record.sourceId,
        record.title,
        record.publicTitle,
        json(record.conditionOrDisease),
        json(record.interventions),
        record.studyType,
        record.recruitmentStatus,
        json(record.phase),
        json(record.sponsor),
        json(record.countries),
        json(record.registryNumbers),
        json(record.dates),
        record.sourceUrl,
        record.retrievedAt,
        record.relevance,
        record.relevanceReason,
        record.statusNote,
        record.snapshotDate,
      )
    }
    for (const query of perQuery) {
      for (const status of query.statuses) {
        insertStatus.run(
          query.keyword,
          query.note,
          status.sourceId,
          status.state,
          status.reasonCode,
          status.explanation,
          status.attempted ? 1 : 0,
          status.resultCount,
          status.truncated ? 1 : 0,
          json(status.freshness),
          json(status.coverage),
          json(status.completeness),
          query.totalRecords,
          query.error,
        )
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  const dbCount = db.prepare('SELECT COUNT(*) AS n FROM trials').get().n
  const statusRows = db.prepare('SELECT COUNT(*) AS n FROM source_statuses').get().n
  const dbRelevantCount = db.prepare(
    "SELECT COUNT(*) AS n FROM trials WHERE relevance='relevant'",
  ).get().n
  db.close()

  const channels = summariseChannels(perQuery)
  const manifest = {
    topic: SLUG,
    year: 2026,
    snapshotDate: SNAPSHOT_DATE,
    tool: `unified-trial-mcp @ ${UTS_CLI}`,
    sourceIds: SOURCE_IDS,
    queries: QUERIES,
    perSourceLimit: PER_SOURCE_LIMIT,
    recordCount: records.length,
    relevantCount: relevant.length,
    relevantRecordIds: relevant.map((record) => record.recordId),
    relevanceRule:
      'Only title/publicTitle/conditionOrDisease/studyType matching an explicit factor VII/FVII/F7 deficiency phrase counts as relevant; a broad FVII or F7 query hit alone does not.',
    dbCount,
    dbRelevantCount,
    sourceStatusRows: statusRows,
    channels,
    sourceDiagnostics: sourceStatus,
    perQuery,
    honesty: {
      statusWording:
        '登记状态，未核实；登记不等于有效、安全或可入组，收藏仅是本机候选线索。',
      zeroResults:
        '相关 0 仅表示标题/疾病字段未命中，不等于没有研究；本快照只覆盖检索词命中和通道返回值。',
      failures: 'FAILED, TIMEOUT, NEEDS_SETUP and other non-query states are not counted as queried.',
      mergeRule: 'Only records sharing at least one normalized registry number are merged.',
    },
    files: {},
  }
  manifest.files['trials-2026.jsonl'] = { sha256: sha256(jsonlPath) }
  manifest.files[`${SLUG}_trials_2026.sqlite`] = { sha256: sha256(dbPath) }
  writeFileSync(join(OUT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

  const channelText = channels
    .map((channel) => `${channel.sourceId}: ${channel.terminalState}`)
    .join('; ')
  const readme = `# ${SLUG} · 临床试验快照四件套（M4，${SNAPSHOT_DATE}）

| 件 | 内容 |
| --- | --- |
| manifest.json | 采集词、逐通道终态、相关条数、文件 SHA-256 |
| trials-2026.jsonl | ${records.length} 条去重登记；其中标题或疾病字段相关 ${relevant.length} 条 |
| ${SLUG}_trials_2026.sqlite | trials ${dbCount} 行 + source_statuses ${statusRows} 行 |
| README.md | 本文件 |

## 通道终态

${channelText}

逐查询终态和 reason code 见 manifest.json 与 SQLite source_statuses。FAILED/TIMEOUT 等状态没有计入“查过”。

## 一致性与口径

- manifest.recordCount = jsonl 行数 = sqlite trials 行数 = ${records.length}。
- manifest.relevantCount = sqlite relevance='relevant' 行数 = ${relevant.length}。
- 相关判据只读标题、公开标题、疾病字段和研究类型；单独的 FVII/F7 宽检索命中不算相关。
- 相关 0 不等于没有研究；本快照只代表检索词命中与当时可用通道返回。
- 状态一律“登记状态，未核实”；登记不等于有效、安全或可入组。
- 仅同一登记号合并来源；其余记录并排保留。

重新采集：\`node scripts/fetch-${SLUG}-trials-2026.mjs\`。
`
  writeFileSync(join(OUT_DIR, 'README.md'), readme)

  if (
    manifest.recordCount !== lines.length ||
    manifest.dbCount !== records.length ||
    manifest.relevantCount !== dbRelevantCount
  ) {
    throw new Error(
      `snapshot consistency failed: manifest=${manifest.recordCount}, jsonl=${lines.length}, sqlite=${dbCount}, relevant=${manifest.relevantCount}/${dbRelevantCount}`,
    )
  }
  return manifest
}

async function main() {
  const fetched = await fetchRecords()
  if (!fetched) return
  const manifest = writeSnapshot(fetched)
  console.log(
    `complete: records=${manifest.recordCount}, relevant=${manifest.relevantCount}, statuses=${manifest.sourceStatusRows}`,
  )
  console.log(
    `channels: ${manifest.channels
      .map((channel) => `${channel.sourceId}:${channel.terminalState}`)
      .join(' ')}`,
  )
}

main().catch((error) => {
  console.error(safeMessage(error))
  process.exitCode = 1
})
