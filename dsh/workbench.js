import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { resolveMineruToken, saveMineruToken, MINERU_TOKEN_URL, defaultTokenFile, importFiles, toCandidates, parseLocalText, extractWithMineru, describeMineruFailure } from './mineru.js'
import { extractObservationCandidates } from './extract.js'
import { dirname, join, parse, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { close, migrate, openDatabase } from './store.js'
import { demoPayload, hasSubjects } from './demo.js'
import { queryLiveTrials } from './live-trials.js'

export const DB_FILE = 'patient.sqlite'
const SETTINGS_FILE = 'settings.sqlite'
const BACKUP_DIR = 'backups'
const BACKUP_NAME_RE = /^patient-\d{8}-\d{9}(?:-\d{2})?\.sqlite$/
const DATA_DIR_KEY = 'patient_data_dir'
const KINDS = new Set(['bleed', 'lab', 'treatment', 'question', 'hospital', 'report', 'doc', 'mind'])
const SNAPSHOT_ROOT = new URL('../research/factor-vii-deficiency/', import.meta.url)

function nowIso() {
  return new Date().toISOString()
}

function nowDay() {
  return nowIso().slice(0, 10)
}

function json(value, fallback = null) {
  if (value === null || value === undefined) return fallback
  try { return JSON.parse(value) } catch { return fallback }
}

function normalisePath(input) {
  if (typeof input !== 'string' || !input.trim()) return ''
  return resolve(input)
}

function nearestExisting(path) {
  let cursor = path
  while (!existsSync(cursor)) {
    const parent = dirname(cursor)
    if (parent === cursor) break
    cursor = parent
  }
  return cursor
}

function symlinkSegments(path) {
  const root = parse(path).root
  const found = []
  let cursor = root
  for (const part of path.slice(root.length).split(sep).filter(Boolean)) {
    cursor = join(cursor, part)
    if (!existsSync(cursor)) break
    if (lstatSync(cursor).isSymbolicLink()) found.push(cursor)
  }
  return found
}

function blockedPathReasons(target, home) {
  const problems = []
  const root = parse(target).root
  const homeDir = resolve(home)
  if (target === root) problems.push('不能选择系统根目录')
  if (target === homeDir) problems.push('不能选择主目录本身')
  for (const name of ['Desktop', 'Downloads']) {
    if (target === join(homeDir, name)) problems.push(`不能选择${name}根目录`)
  }
  for (const blocked of ['/tmp', '/private/tmp', '/var/tmp', '/private/var/tmp']) {
    if (target === blocked || target.startsWith(`${blocked}${sep}`)) problems.push('不能选择 tmp 目录')
  }
  for (const blocked of ['/var/folders', '/private/var/folders']) {
    if (target === blocked || target.startsWith(`${blocked}${sep}`)) problems.push('不能选择系统临时目录')
  }
  return problems
}

export function workspaceProblems(input, { home = homedir() } = {}) {
  const target = normalisePath(input)
  if (!target) return ['资料目录不能为空：需要明确选择一个目录']
  const problems = blockedPathReasons(target, home)
  const links = symlinkSegments(target)
  if (links.length) problems.push(`目录路径含符号链接：${links.join('、')}`)
  const existing = nearestExisting(target)
  if (!existsSync(dirname(target))) problems.push(`上级目录不存在：${dirname(target)}`)
  try {
    const canonicalExisting = realpathSync(existing)
    const canonical = resolve(canonicalExisting, relative(existing, target))
    problems.push(...blockedPathReasons(canonical, home))
    if (symlinkSegments(canonical).length) problems.push(`真实路径含符号链接：${canonical}`)
  } catch (error) {
    problems.push(`无法核实真实路径：${error.message}`)
  }
  return [...new Set(problems)]
}

export function assertWorkspacePath(input) {
  const problems = workspaceProblems(input)
  if (problems.length) throw Object.assign(new Error(problems.join('；')), { status: 400 })
  return normalisePath(input)
}

function ensureDemo(db) {
  if (hasSubjects(db)) return { skipped: true }
  const payload = demoPayload()
  const profiles = Array.isArray(payload.profiles) ? payload.profiles : []
  db.exec('BEGIN')
  try {
    for (const profile of profiles) {
      const created = nowIso()
      db.prepare(`INSERT INTO subjects
        (profile_key,name,meta,action_plan,is_demo,created_on,updated_on,revision)
        VALUES (?,?,?,NULL,1,?,?,1)`)
        .run(profile.key, profile.name, JSON.stringify({ tag: profile.tag ?? null }), created, created)
      const sourceId = `demo-source:${profile.key}`
      db.prepare(`INSERT INTO source_document
        (source_id,profile_key,section_title,display_name,relative_path,mime_type,byte_size,sha256,source_kind,is_private,is_confirmed,created_on)
        VALUES (?,?,?,?,NULL,NULL,NULL,NULL,'patient_note',0,1,?)`)
        .run(sourceId, profile.key, '合成示例', '唯一合成演示源', created)
      for (const fact of profile.facts ?? []) {
        db.prepare(`INSERT INTO profile_fact
          (fact_id,profile_key,fact_key,raw_value,source_id,source_on,is_confirmed,is_private,revision,created_on)
          VALUES (?,?,?,?,?,?,?,?,1,?)`)
          .run(randomUUID(), profile.key, fact.key, String(fact.value), sourceId, fact.sourceDate || created.slice(0, 10), fact.confirmed ? 1 : 0, fact.private === true ? 1 : 0, created)
      }
      for (const entry of profile.entries ?? []) insertRecord(db, profile.key, entry.kind, {
        ...entry,
        source: entry.source || '合成示例',
        private: entry.private === true,
        confirmed: true,
        demo: true,
        id: entry.id,
      })
    }
    db.exec('COMMIT')
  } catch (error) {
    try { db.exec('ROLLBACK') } catch { /* preserve the error */ }
    throw error
  }
  return { skipped: false, profiles: profiles.length }
}

function kindSpecific(db, recordId, profileKey, kind, payload) {
  if (kind === 'lab') {
    const rawValue = String(payload.rawValue ?? payload.value ?? payload.text ?? '').trim()
    const numeric = Number(rawValue)
    const code = String(payload.title ?? '检查').trim()
    db.prepare(`INSERT OR IGNORE INTO metric_definition
      (code,display_name,unit_family,category_title,in_use,definition_version)
      VALUES (?,?,?,?,1,1)`).run(code, code, payload.unit ?? null, '检查原值')
    db.prepare(`INSERT INTO metric_point
      (point_id,record_id,profile_key,metric_code,raw_value,value_num,value_text,unit_code,method_text,institution_text,occurred_on,source_id,is_private,is_confirmed,created_on)
      VALUES (?,?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0,?,?)`).run(
      `point:${recordId}`, recordId, profileKey, code, rawValue,
      rawValue && Number.isFinite(numeric) ? numeric : null,
      rawValue && !Number.isFinite(numeric) ? rawValue : null,
      payload.unit ?? null, payload.method ?? null, payload.institution ?? null,
      payload.date || null, payload.sourceId ?? null, payload.confirmed ? 1 : 0, nowIso(),
    )
    return
  }
  if (kind === 'bleed') {
    db.prepare('INSERT INTO bleed_event(record_id,site_text,observed_text,action_text,is_private) VALUES (?,?,?,?,0)')
      .run(recordId, payload.site ?? null, payload.text ?? null, payload.action ?? null)
  } else if (kind === 'treatment') {
    db.prepare('INSERT INTO treatment_fact(record_id,medicine_text,performed_text,prescription_source,is_private) VALUES (?,?,?,?,0)')
      .run(recordId, payload.medicine ?? null, payload.text ?? null, payload.prescriptionSource ?? null)
  } else if (kind === 'mind') {
    db.prepare('INSERT INTO mind_impact(record_id,impact_text,shared_with,is_private) VALUES (?,?,?,1)')
      .run(recordId, payload.text ?? null, payload.sharedWith ?? null)
  }
}

function insertRecord(db, profileKey, kind, payload = {}) {
  if (!KINDS.has(kind)) throw Object.assign(new Error(`不支持的记录类型：${kind}`), { status: 400 })
  const profile = db.prepare('SELECT profile_key,name,is_demo FROM subjects WHERE profile_key=?').get(profileKey)
  if (!profile) throw Object.assign(new Error('档案不存在'), { status: 404 })
  const title = String(payload.title ?? '').trim()
  if (!title) throw Object.assign(new Error('记录标题必填'), { status: 400 })
  const recordId = String(payload.id || randomUUID())
  const stamp = nowIso()
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.date ?? '')) ? String(payload.date) : null
  const sourceId = `source:${recordId}`
  const isPrivate = payload.private === true || payload.is_private === true ? 1 : 0
  const sourceName = String(payload.source || '手工记录').trim().slice(0, 160)
  const rawText = payload.text == null ? null : String(payload.text).slice(0, 16000)
  db.prepare(`INSERT INTO source_document
    (source_id,profile_key,section_title,display_name,relative_path,mime_type,byte_size,sha256,source_kind,is_private,is_confirmed,created_on)
    VALUES (?,?,?,?,NULL,NULL,NULL,NULL,'patient_note',?,1,?)`)
    .run(sourceId, profileKey, title, sourceName, isPrivate, stamp)
  db.prepare(`INSERT INTO patient_record
    (record_id,profile_key,kind,occurred_on,date_precision,title,raw_text,source_name,source_id,is_private,is_confirmed,in_use,revision,created_on,updated_on)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,1,1,?,?)`)
    .run(recordId, profileKey, kind, date, date ? 'day' : 'unknown', title, rawText, sourceName, sourceId, isPrivate, payload.confirmed !== false ? 1 : 0, stamp, stamp)
  kindSpecific(db, recordId, profileKey, kind, {
    ...payload,
    title,
    date,
    sourceId,
    confirmed: payload.confirmed !== false,
  })
  const snapshot = {
    recordId, profileKey, kind, title, date, text: rawText, source: sourceName,
    private: Boolean(isPrivate), fields: payload,
  }
  db.prepare(`INSERT INTO record_revision
    (revision_id,record_id,revision,snapshot_json,is_private,changed_on,change_reason)
    VALUES (?,?,1,?,?,?,?)`)
    .run(randomUUID(), recordId, JSON.stringify(snapshot), isPrivate, stamp, payload.demo ? '合成示例导入' : '首次记录')
  return recordId
}

function readRecord(db, profileKey, row) {
  const base = {
    id: row.record_id,
    kind: row.kind,
    date: row.occurred_on,
    datePrecision: row.date_precision,
    title: row.title,
    text: row.raw_text,
    source: row.source_name,
    private: row.is_private === 1,
    confirmed: row.is_confirmed === 1,
    revision: row.revision,
  }
  if (row.kind === 'lab') {
    const point = db.prepare('SELECT * FROM metric_point WHERE record_id=?').get(row.record_id)
    if (point) return {
      ...base,
      rawValue: point.raw_value,
      value: point.value_num,
      unit: point.unit_code,
      method: point.method_text,
      institution: point.institution_text,
    }
  }
  if (row.kind === 'bleed') {
    const event = db.prepare('SELECT * FROM bleed_event WHERE record_id=?').get(row.record_id)
    return { ...base, site: event?.site_text ?? null, action: event?.action_text ?? null }
  }
  if (row.kind === 'treatment') {
    const treatment = db.prepare('SELECT * FROM treatment_fact WHERE record_id=?').get(row.record_id)
    return {
      ...base,
      medicine: treatment?.medicine_text ?? null,
      prescriptionSource: treatment?.prescription_source ?? null,
    }
  }
  if (row.kind === 'mind') {
    const mind = db.prepare('SELECT * FROM mind_impact WHERE record_id=?').get(row.record_id)
    return { ...base, sharedWith: mind?.shared_with ?? null }
  }
  return base
}

function readProfile(db, profileKey) {
  const subject = db.prepare('SELECT * FROM subjects WHERE profile_key=?').get(profileKey)
  if (!subject) return null
  const entries = db.prepare('SELECT * FROM patient_record WHERE profile_key=? AND in_use=1 ORDER BY rowid').all(profileKey)
    .map((row) => readRecord(db, profileKey, row))
  const facts = db.prepare('SELECT * FROM profile_fact WHERE profile_key=? AND is_confirmed=1 ORDER BY rowid').all(profileKey)
    .map((row) => ({
      key: row.fact_key,
      value: row.raw_value,
      confirmed: true,
      source: '患者已确认字段',
      sourceDate: row.source_on,
      private: row.is_private === 1,
    }))
  const tag = json(subject.meta, {})?.tag ?? null
  return {
    key: subject.profile_key,
    id: subject.profile_key,
    name: subject.name,
    tag,
    is_demo: subject.is_demo === 1,
    facts,
    entries,
  }
}

export function snapshotManifest(root = SNAPSHOT_ROOT) {
  const path = new URL('manifest.json', root)
  try {
    const manifest = JSON.parse(readFileSync(path, 'utf8'))
    if (!Number.isInteger(manifest.recordCount) || manifest.recordCount < 0 || !Array.isArray(manifest.channels)) {
      throw new Error('manifest 缺少 recordCount 或 channels')
    }
    return {
      snapshotDate: manifest.snapshotDate ?? null,
      loaded: Number(manifest.recordCount ?? 0),
      relevant: Number(manifest.relevantCount ?? 0),
      channels: (manifest.channels ?? []).map((channel) => ({
        id: channel.sourceId,
        state: channel.terminalState,
        reasonCodes: channel.reasonCodes ?? [],
      })),
      recordCount: Number(manifest.recordCount ?? 0),
      queryCount: Array.isArray(manifest.queries) ? manifest.queries.length : 0,
    }
  } catch (cause) {
    throw Object.assign(
      new Error(`临床试验快照 manifest 不可用：${cause.message}`),
      { code: 'snapshot_manifest_unavailable', status: 503 },
    )
  }
}

export function trialRows(root = SNAPSHOT_ROOT) {
  const path = new URL('trials-2026.jsonl', root)
  try {
    return readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).map((line, index) => {
      try { return JSON.parse(line) } catch (cause) {
        throw new Error(`第 ${index + 1} 行不是合法 JSON：${cause.message}`)
      }
    })
  } catch (cause) {
    throw Object.assign(
      new Error(`临床试验快照 JSONL 不可用：${cause.message}`),
      { code: 'snapshot_jsonl_unavailable', status: 503 },
    )
  }
}

export function searchTrialRows(source, manifest, query = {}, online = null) {
  if (!Array.isArray(source) || !Number.isInteger(manifest?.recordCount)) {
    throw Object.assign(new Error('临床试验快照结构不可用'), {
      code: 'snapshot_unavailable',
      status: 503,
    })
  }
  if (source.length !== manifest.recordCount) {
    throw Object.assign(
      new Error(`临床试验快照计数不一致：manifest=${manifest.recordCount} jsonl=${source.length}`),
      { code: 'snapshot_count_mismatch', status: 503 },
    )
  }
  const text = String(query.keyword ?? '').trim().toLowerCase()
  const condition = String(query.condition ?? '').trim().toLowerCase()
  const status = String(query.status ?? '').trim().toLowerCase()
  const phase = String(query.phase ?? '').trim().toLowerCase()
  const region = String(query.region ?? '').trim().toLowerCase()
  const target = String(query.target ?? '').trim().toLowerCase()
  const sort = String(query.sort ?? '').trim()
  const rows = source.filter((trial) => {
    const haystack = `${trial.title ?? ''} ${trial.publicTitle ?? ''} ${(trial.conditionOrDisease ?? []).join(' ')} ${(trial.interventions ?? []).join(' ')}`.toLowerCase()
    if (text && !haystack.includes(text)) return false
    if (condition && !(trial.conditionOrDisease ?? []).join(' ').toLowerCase().includes(condition)) return false
    if (status && !String(trial.recruitmentStatus ?? '').toLowerCase().includes(status)) return false
    if (phase && !(trial.phase ?? []).join(' ').toLowerCase().includes(phase)) return false
    if (region && !(trial.countries ?? []).join(' ').toLowerCase().includes(region)) return false
    if (target && !(trial.interventions ?? []).join(' ').toLowerCase().includes(target)) return false
    return true
  })
  const fieldOf = {
    status: (trial) => String(trial.recruitmentStatus ?? ''),
    phase: (trial) => (trial.phase ?? []).join(' '),
    region: (trial) => (trial.countries ?? []).join(' '),
    title: (trial) => String(trial.publicTitle ?? trial.title ?? ''),
  }
  if (fieldOf[sort]) rows.sort((left, right) => fieldOf[sort](left).localeCompare(fieldOf[sort](right), 'zh-CN'))
  return {
    total: manifest.loaded,
    returned: rows.length,
    relevant: manifest.relevant,
    snapshotDate: manifest.snapshotDate,
    channels: manifest.channels,
    records: rows,
    local: {
      total: manifest.loaded,
      returned: rows.length,
      records: rows,
    },
    online,
    honestyNote: '登记状态未核实；快照会过期；检索词命中才进池，FAILED 不算查过。',
    notEligibility: '不是入组资格',
  }
}

function openPatientDb(path) {
  const target = assertWorkspacePath(path)
  if (!existsSync(target)) mkdirSync(target, { recursive: true })
  const db = openDatabase(join(target, DB_FILE))
  try {
    migrate(db)
    ensureDemo(db)
    return { db, root: target }
  } catch (error) {
    close(db)
    throw error
  }
}

function assertProfile(db, profileKey) {
  const row = db.prepare('SELECT profile_key FROM subjects WHERE profile_key=?').get(String(profileKey ?? ''))
  if (!row) throw Object.assign(new Error('档案不存在'), { status: 404 })
  return row.profile_key
}

export class Workbench {
  #configRoot = null
  #settingsDb = null
  #db = null
  #dataRoot = null

  static open(configRoot) {
    const root = normalisePath(configRoot)
    if (!root) throw new Error('config.root 未配置')
    mkdirSync(root, { recursive: true })
    const workbench = new Workbench()
    workbench.#configRoot = root
    workbench.#settingsDb = openDatabase(join(root, SETTINGS_FILE))
    migrate(workbench.#settingsDb)
    const saved = workbench.#settingsDb.prepare('SELECT setting_value FROM app_setting WHERE setting_key=?').get(DATA_DIR_KEY)?.setting_value
    // First launch keeps only the settings database.  Creating a guessed
    // patient-data directory here would silently choose a location before the
    // user has used the host's directory picker.
    if (saved) {
      const opened = openPatientDb(saved)
      workbench.#db = opened.db
      workbench.#dataRoot = opened.root
    }
    return workbench
  }

  get db() { return this.#db }

  #requireDb() {
    if (!this.#db) {
      throw Object.assign(new Error('尚未选择资料目录；先点「配置目录」再写入患者资料'), { status: 409 })
    }
    return this.#db
  }

  directoryInfo() {
    if (!this.#dataRoot) {
      return {
        root: null,
        file: null,
        configRoot: this.#configRoot,
        selected: false,
        writable: false,
      }
    }
    const file = join(this.#dataRoot, DB_FILE)
    return {
      root: this.#dataRoot,
      file,
      configRoot: this.#configRoot,
      selected: true,
      writable: existsSync(file),
      fileBytes: existsSync(file) ? statSync(file).size : 0,
    }
  }

  storageUsage() {
    if (!this.#dataRoot) {
      return { originalsBytes: null, derivedBytes: null, databaseBytes: null, selected: false }
    }
    const treeBytes = (path) => {
      if (!existsSync(path)) return 0
      let total = 0
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const child = join(path, entry.name)
        if (entry.isDirectory()) total += treeBytes(child)
        else if (entry.isFile()) total += statSync(child).size
      }
      return total
    }
    const database = join(this.#dataRoot, DB_FILE)
    return {
      selected: true,
      originalsBytes: treeBytes(join(this.#dataRoot, 'originals')),
      derivedBytes: treeBytes(join(this.#dataRoot, 'derived')),
      databaseBytes: existsSync(database) ? statSync(database).size : 0,
    }
  }

  setDirectory(path) {
    const target = assertWorkspacePath(path)
    // Open and validate the candidate before changing the active source. If
    // opening or persisting fails, the old directory remains usable.
    const opened = target === this.#dataRoot ? { db: this.#db, root: this.#dataRoot } : openPatientDb(target)
    const stamp = nowIso()
    try {
      this.#settingsDb.prepare(`INSERT INTO app_setting(setting_key,setting_value,updated_on)
        VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_on=excluded.updated_on`)
        .run(DATA_DIR_KEY, opened.root, stamp)
    } catch (error) {
      if (opened.db !== this.#db) close(opened.db)
      throw error
    }
    const previous = this.#db
    this.#db = opened.db
    this.#dataRoot = opened.root
    if (previous && previous !== this.#db) close(previous)
    return this.directoryInfo()
  }

  listSubjects() {
    if (!this.#db) return []
    return this.#requireDb().prepare('SELECT profile_key,name,is_demo FROM subjects ORDER BY is_demo DESC,rowid').all()
      .map((row) => ({ profileKey: row.profile_key, name: row.name, isDemo: row.is_demo === 1 }))
  }

  bootstrap(version, build) {
    const profiles = this.#db ? this.#requireDb().prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC,rowid').all()
      .map((row) => ({
        ...readProfile(this.#requireDb(), row.profile_key),
        savedTrials: this.listSavedTrials(row.profile_key),
      }))
      .filter(Boolean) : []
    return {
      version,
      build,
      profiles,
      snapshot: snapshotManifest(),
      trials: trialRows(),
      directory: this.directoryInfo(),
      backups: this.#db ? this.listBackups() : [],
      storageUsage: this.storageUsage(),
      capabilities: ['directory', 'backups', 'subjects', 'records', 'record-revisions', 'summary-export', 'trials', 'trial-online-search', 'saved-trials', 'trial-follow-state'],
    }
  }

  createProfile(input = {}) {
    const db = this.#requireDb()
    const name = String(input.name ?? '').trim()
    if (!name) throw Object.assign(new Error('档案名称必填'), { status: 400 })
    const key = `p${Date.now()}${Math.floor(Math.random() * 1000)}`
    const stamp = nowIso()
    const meta = JSON.stringify({ tag: String(input.tag ?? '').trim() || null })
    db.exec('BEGIN IMMEDIATE')
    try {
      db.prepare(`INSERT INTO subjects
        (profile_key,name,meta,action_plan,is_demo,created_on,updated_on,revision)
        VALUES (?,?,?,NULL,0,?,?,1)`).run(key, name, meta, stamp, stamp)
      db.exec('COMMIT')
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* preserve error */ }
      throw error
    }
    return { profileKey: key, name, isDemo: false }
  }

  addRecord(profileKey, kind, payload) {
    const db = this.#requireDb()
    const profile = db.prepare('SELECT is_demo FROM subjects WHERE profile_key=?').get(profileKey)
    if (!profile) throw Object.assign(new Error('档案不存在'), { status: 404 })
    db.exec('BEGIN IMMEDIATE')
    try {
      const id = insertRecord(db, profileKey, kind, payload)
      db.exec('COMMIT')
      return { id }
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* preserve error */ }
      throw error
    }
  }

  /* ---------- MinerU 六部件（18 号 v2，移植自 GT 0.2.0；候选走 0001 既有 import_batch/import_candidate） ---------- */
  mineruStatus() {
    const resolved = resolveMineruToken({ env: process.env, tokenFile: this.tokenFile })
    return {
      tokenUrl: MINERU_TOKEN_URL,
      configured: Boolean(resolved),
      source: resolved?.source ?? null,
      masked: resolved ? '****' + String(resolved.token).slice(-4) : null,
      tokenFile: resolved?.source === 'file' ? defaultTokenFile() : null,
      note: resolved
        ? (resolved.source === 'file' ? '已从本机密钥文件读取（路径见 tokenFile）；只显示后 4 位' : '来自环境变量 MINERU_TOKEN（兜底来源）；建议在设置页保存到本机密钥文件')
        : '未配置：设置页可手工填入并保存到本机密钥文件（不进患者库、不进日志明文）',
    }
  }

  saveMineruToken(input = {}) {
    const token = String(input?.token ?? input ?? '').trim()
    const result = saveMineruToken(token, { tokenFile: this.tokenFile })
    if (!result.saved) return { ok: false, error: result.reason === 'empty-token' ? 'Token 为空，未保存' : 'Token 过长，未保存' }
    const after = resolveMineruToken({ env: process.env, tokenFile: this.tokenFile })
    return { ok: true, path: result.path, masked: after ? '****' + String(after.token).slice(-4) : null, note: '已保存到本机密钥文件（0600）；日志与回显只出掩码' }
  }

  mineruImport({ profileKey, files } = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const result = importFiles(files)
    const batchId = 'batch-' + randomUUID()
    db.prepare(`INSERT INTO import_batch
      (batch_id, profile_key, source_id, parser_name, parser_version, started_on, completed_on, status, is_private)
      VALUES (?,?,NULL,'unified-local+mineru','1',?,NULL,?,1)`)
      .run(batchId, profileKey, nowIso(), result.accepted.length ? 'pending' : 'failed')
    return { ok: true, batchId, accepted: result.accepted, rejected: result.rejected }
  }

  #mineruStoreCandidates(db, batchId, profileKey, cands, channel) {
    const ins = db.prepare(`INSERT INTO import_candidate
      (candidate_id,batch_id,profile_key,proposed_kind,proposed_json,source_span,review_state,is_private,created_on)
      VALUES (?,?,?,?,?,?, 'pending', 0, ?)`)
    const out = []
    for (const c of cands) {
      const p = c.payload || {}
      const id = 'cand-' + randomUUID()
      const json = JSON.stringify({
        title: String(p.metricCode || p.title || '未命名指标'),
        rawValue: p.valueRaw ?? null, valueNum: Number.isFinite(p.valueNum) ? p.valueNum : null,
        unit: p.unitRaw ?? null, occurredOn: p.occurredAt ?? null,
        channel, confidence: c.confidence ?? null, sourceText: p.sourceText ?? null,
      }).slice(0, 16000)
      ins.run(id, batchId, profileKey, 'lab', json, p.sourceLocator ?? null, nowIso())
      out.push({ candidateId: id, title: p.metricCode || p.title, valueRaw: p.valueRaw, valueNum: Number.isFinite(p.valueNum) ? p.valueNum : null, unit: p.unitRaw, occurredAt: p.occurredAt, channel, confidence: c.confidence, sourceLocator: p.sourceLocator })
    }
    return out
  }

  mineruExtractLocal({ batchId, profileKey, name, text, dateHint } = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    if (!db.prepare('SELECT 1 FROM import_batch WHERE batch_id=? AND profile_key=?').get(batchId, profileKey)) {
      throw Object.assign(new Error('批次不存在'), { status: 404 })
    }
    const source = String(text || '')
    if (!source.trim()) throw Object.assign(new Error('文本为空，不抽取'), { status: 400 })
    let cands = extractObservationCandidates(source, dateHint ?? null)
    if (!cands.length) {
      cands = toCandidates(parseLocalText(source, { dateHint: dateHint ?? null })).map((c) => ({
        sourceLocator: 'line:' + (c.matchedName ?? ''), confidence: 0.85,
        payload: { metricCode: c.code, valueRaw: c.valueText, valueNum: Number(c.valueText.replace(/[<>≥≤]/g, '')), unitRaw: c.unit, occurredAt: c.date ?? dateHint ?? null, sourceText: (c.matchedName ?? '') + ' ' + c.valueText },
      })).filter((c) => Number.isFinite(c.payload.valueNum))
    }
    const stored = this.#mineruStoreCandidates(db, batchId, profileKey, cands, 'local:' + String(name || ''))
    if (stored.length) db.prepare("UPDATE import_batch SET status='ready' WHERE batch_id=? AND status='pending'").run(batchId)
    return { ok: true, candidates: stored, note: stored.length ? '本机抽取完成：以下为候选，逐条核对后才入库' : '本机抽取 0 条（报告里没有可识别的 FVII 相关指标；不影响原件保留）' }
  }

  async mineruCloudExtract({ batchId, profileKey, name, bytesB64, dateHint } = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    if (!db.prepare('SELECT 1 FROM import_batch WHERE batch_id=? AND profile_key=?').get(batchId, profileKey)) {
      throw Object.assign(new Error('批次不存在'), { status: 404 })
    }
    const fileName = String(name || 'report.pdf')
    const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase()
    const tokenInfo = resolveMineruToken({ env: process.env, tokenFile: this.tokenFile })
    if (!tokenInfo) throw Object.assign(new Error('没有可用的 MinerU Token：请先在设置页保存 Token'), { kind: 'NO_TOKEN', status: 400 })
    let bytes
    try { bytes = Buffer.from(String(bytesB64 || ''), 'base64') } catch { throw Object.assign(new Error('文件内容（base64）无法解码'), { status: 400 }) }
    let markdown = ''
    try {
      markdown = await extractWithMineru(bytes, ext, { token: tokenInfo.token, tokenSource: tokenInfo.source, language: 'ch', fetchImpl: globalThis.fetch })
    } catch (error) {
      error.kind = error.kind ?? (describeMineruFailure(error)?.kind ?? null)
      throw error
    }
    const cands = extractObservationCandidates(markdown, dateHint ?? null)
    const stored = this.#mineruStoreCandidates(db, batchId, profileKey, cands, 'mineru-cloud:' + fileName)
    if (stored.length) db.prepare("UPDATE import_batch SET status='ready' WHERE batch_id=? AND status='pending'").run(batchId)
    return { ok: true, candidates: stored, markdownBytes: Buffer.byteLength(markdown), note: stored.length ? '云解析完成：以下为候选，逐条核对后才入库' : '云解析完成但 0 条候选（报告里没有可识别的 FVII 相关指标）' }
  }

  mineruVerify({ profileKey, acceptIds } = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const ids = Array.isArray(acceptIds) ? acceptIds : []
    const accepted = [], conflicts = [], rejected = []
    for (const id of ids) {
      const row = db.prepare("SELECT * FROM import_candidate WHERE candidate_id=? AND profile_key=? AND review_state='pending'").get(String(id), profileKey)
      if (!row) { rejected.push({ candidateId: id, reason: '候选不存在或已核对' }); continue }
      const payload = JSON.parse(row.proposed_json)
      /* 重复：同档案同指标名同日同值已在事实层 → review_state=rejected，不重复入库 */
      const dup = db.prepare(`SELECT p.record_id FROM patient_record p
        JOIN metric_point m ON m.record_id=p.record_id
        WHERE p.profile_key=? AND p.in_use=1 AND p.title=? AND COALESCE(p.occurred_on,'')=COALESCE(?,'')
          AND (m.value_num IS ? OR m.raw_value=?) LIMIT 1`)
        .get(profileKey, payload.title, payload.occurredOn ?? null, payload.valueNum ?? null, payload.rawValue ?? null)
      if (dup) {
        db.prepare("UPDATE import_candidate SET review_state='rejected',accepted_record_id=NULL WHERE candidate_id=?").run(row.candidate_id)
        conflicts.push({ candidateId: row.candidate_id, kind: 'duplicate', title: payload.title })
        continue
      }
      const recordId = this.addRecord(profileKey, 'lab', {
        title: payload.title, date: payload.occurredOn ?? '', rawValue: payload.rawValue ?? String(payload.valueNum ?? ''),
        value: payload.valueNum, unit: payload.unit ?? '', method: '文档解析（' + String(payload.channel || 'local') + '）',
        institution: '', source: '文档解析候选核对', private: false,
      })
      db.prepare("UPDATE import_candidate SET review_state='accepted',accepted_record_id=? WHERE candidate_id=?").run(recordId.id, row.candidate_id)
      accepted.push({ candidateId: row.candidate_id, recordId: recordId.id, title: payload.title })
    }
    const pending = db.prepare("SELECT COUNT(*) AS n FROM import_candidate WHERE profile_key=? AND review_state='pending'").get(profileKey).n
    if (!pending) db.prepare("UPDATE import_batch SET status='ready' WHERE profile_key=? AND status='partial'").run(profileKey)
    return { ok: true, accepted, conflicts, rejected, note: `已入库 ${accepted.length} 条${conflicts.length ? '；重复 ' + conflicts.length + ' 条已拒（同指标同日同值，不重复写入）' : ''}` }
  }

  setPrivacy(profileKey, recordId, isPrivate) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    if (db.prepare('SELECT is_demo FROM subjects WHERE profile_key=?').get(profileKey)?.is_demo === 1) {
      throw Object.assign(new Error('合成示例档案不可修改'), { status: 409 })
    }
    const stamp = nowIso()
    const privateValue = isPrivate ? 1 : 0
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = db.prepare(`SELECT * FROM patient_record
        WHERE record_id=? AND profile_key=? AND in_use=1`).get(recordId, profileKey)
      if (!current) throw Object.assign(new Error('记录不存在'), { status: 404 })
      const revision = Number(current.revision) + 1
      db.prepare(`UPDATE patient_record
        SET is_private=?,updated_on=?,revision=? WHERE record_id=? AND profile_key=?`)
        .run(privateValue, stamp, revision, recordId, profileKey)
      // patient_record drives mirrored privacy on the extension tables. The
      // source is updated explicitly because it is a separate privacy outlet.
      if (current.source_id) {
        db.prepare('UPDATE source_document SET is_private=? WHERE source_id=? AND profile_key=?')
          .run(privateValue, current.source_id, profileKey)
      }
      const updated = db.prepare(`SELECT * FROM patient_record
        WHERE record_id=? AND profile_key=?`).get(recordId, profileKey)
      const record = readRecord(db, profileKey, updated)
      db.prepare(`INSERT INTO record_revision
        (revision_id,record_id,revision,snapshot_json,is_private,changed_on,change_reason)
        VALUES (?,?,?,?,?,?,?)`)
        .run(randomUUID(), recordId, revision, JSON.stringify(record), privateValue, stamp, '私密状态变更')
      db.exec('COMMIT')
      return { recordId, private: Boolean(privateValue), revision }
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* preserve the original error */ }
      throw error
    }
  }

  updateRecord(profileKey, recordId, payload = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    if (db.prepare('SELECT is_demo FROM subjects WHERE profile_key=?').get(profileKey)?.is_demo === 1) {
      throw Object.assign(new Error('合成示例档案不可修改'), { status: 409 })
    }
    const stamp = nowIso()
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = db.prepare(`SELECT * FROM patient_record
        WHERE record_id=? AND profile_key=? AND in_use=1`).get(recordId, profileKey)
      if (!current) throw Object.assign(new Error('记录不存在'), { status: 404 })
      const kind = current.kind
      if (payload.kind && payload.kind !== kind) {
        throw Object.assign(new Error('记录类型不可修改'), { status: 400 })
      }
      const title = payload.title == null ? current.title : String(payload.title).trim()
      if (!title) throw Object.assign(new Error('记录标题必填'), { status: 400 })
      const rawDate = payload.date === undefined ? current.occurred_on : payload.date
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(rawDate ?? '')) ? String(rawDate) : null
      const rawText = payload.text === undefined
        ? current.raw_text
        : payload.text == null ? null : String(payload.text).slice(0, 16000)
      const sourceName = payload.source === undefined
        ? current.source_name
        : String(payload.source ?? '手工记录').trim().slice(0, 160)
      const confirmed = payload.confirmed === undefined
        ? current.is_confirmed
        : payload.confirmed !== false ? 1 : 0
      const privateValue = current.is_private
      const revision = Number(current.revision) + 1
      db.prepare(`UPDATE patient_record SET occurred_on=?,date_precision=?,title=?,raw_text=?,
        source_name=?,is_confirmed=?,updated_on=?,revision=?
        WHERE record_id=? AND profile_key=?`).run(
        date, date ? 'day' : 'unknown', title, rawText, sourceName, confirmed, stamp, revision,
        recordId, profileKey,
      )
      if (current.source_id) {
        db.prepare(`UPDATE source_document SET display_name=?,is_confirmed=?
          WHERE source_id=? AND profile_key=?`).run(title, confirmed, current.source_id, profileKey)
      }
      const merged = { ...payload, title, date, text: rawText, source: sourceName, confirmed: Boolean(confirmed) }
      if (kind === 'lab') {
        const rawValue = String(merged.rawValue ?? merged.value ?? rawText ?? '').trim()
        if (!rawValue) throw Object.assign(new Error('检查原值必填'), { status: 400 })
        const numeric = Number(rawValue)
        db.prepare(`INSERT INTO metric_definition
          (code,display_name,unit_family,category_title,in_use,definition_version)
          VALUES (?,?,?,?,1,1)
          ON CONFLICT(code) DO UPDATE SET display_name=excluded.display_name,unit_family=excluded.unit_family`)
          .run(title, title, merged.unit ?? null, '检查原值')
        db.prepare(`UPDATE metric_point SET metric_code=?,raw_value=?,value_num=?,value_text=?,unit_code=?,
          method_text=?,institution_text=?,occurred_on=?,is_confirmed=?
          WHERE record_id=? AND profile_key=?`).run(
          title, rawValue, Number.isFinite(numeric) ? numeric : null,
          Number.isFinite(numeric) ? null : rawValue, merged.unit ?? null,
          merged.method ?? null, merged.institution ?? null, date, confirmed, recordId, profileKey,
        )
      } else if (kind === 'bleed') {
        db.prepare(`UPDATE bleed_event SET site_text=?,observed_text=?,action_text=?
          WHERE record_id=?`).run(
          merged.site ?? null, rawText, merged.action ?? null, recordId,
        )
      } else if (kind === 'treatment') {
        db.prepare(`UPDATE treatment_fact SET medicine_text=?,performed_text=?,prescription_source=?
          WHERE record_id=?`).run(
          merged.medicine ?? null, rawText, merged.prescriptionSource ?? null, recordId,
        )
      } else if (kind === 'mind') {
        db.prepare(`UPDATE mind_impact SET impact_text=?,shared_with=? WHERE record_id=?`)
          .run(rawText, merged.sharedWith ?? null, recordId)
      }
      const updated = db.prepare('SELECT * FROM patient_record WHERE record_id=?').get(recordId)
      const record = readRecord(db, profileKey, updated)
      db.prepare(`INSERT INTO record_revision
        (revision_id,record_id,revision,snapshot_json,is_private,changed_on,change_reason)
        VALUES (?,?,?,?,?,?,?)`)
        .run(randomUUID(), recordId, revision, JSON.stringify(record), privateValue, stamp, '记录更正')
      db.exec('COMMIT')
      return record
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* preserve original error */ }
      throw error
    }
  }

  listRecordRevisions(profileKey, recordId) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const record = db.prepare(`SELECT record_id,title,revision FROM patient_record
      WHERE record_id=? AND profile_key=? AND in_use=1`).get(recordId, profileKey)
    if (!record) throw Object.assign(new Error('记录不存在'), { status: 404 })
    const revisions = db.prepare(`SELECT revision,snapshot_json,is_private,changed_on,change_reason
      FROM record_revision WHERE record_id=? ORDER BY revision DESC`).all(recordId)
      .map((row) => ({
        revision: row.revision,
        changedOn: row.changed_on,
        changeReason: row.change_reason,
        private: row.is_private === 1,
        snapshot: json(row.snapshot_json, null),
      }))
    return { recordId, title: record.title, currentRevision: record.revision, revisions }
  }

  async searchTrials(query = {}) {
    const manifest = snapshotManifest()
    const source = trialRows()
    const online = await queryLiveTrials({
      ...query,
      condition: String(query.condition ?? '').trim() || (String(query.keyword ?? '').trim() ? '' : 'factor VII deficiency'),
    })
    return searchTrialRows(source, manifest, query, online)
  }

  listSavedTrials(profileKey) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    return db.prepare(`SELECT saved_id,registry,registry_id,snapshot_id,title_at_save,saved_on,
      follow_state,updated_on,is_private FROM saved_trial WHERE profile_key=? ORDER BY saved_on DESC`)
      .all(profileKey)
      .map((row) => ({
        id: row.saved_id,
        registry: row.registry,
        registryId: row.registry_id,
        snapshotId: row.snapshot_id,
        title: row.title_at_save,
        savedOn: row.saved_on,
        followState: row.follow_state || 'saved',
        updatedOn: row.updated_on || row.saved_on,
        private: row.is_private === 1,
      }))
  }

  saveTrial(profileKey, body = {}) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const registry = String(body.registry ?? '').trim()
    const registryId = String(body.registryId ?? '').trim()
    const snapshotId = String(body.snapshotId ?? snapshotManifest().snapshotDate ?? '').trim()
    const title = String(body.title ?? '').trim()
    if (!registry || !registryId || !snapshotId || !title) {
      throw Object.assign(new Error('收藏需要真实登记号、快照与标题'), { status: 400 })
    }
    const exists = trialRows().some((trial) =>
      String(trial.registry ?? '').trim() === registry &&
      String(trial.registryId ?? trial.id ?? '').trim() === registryId)
    if (!exists) {
      throw Object.assign(new Error('登记号不在当前真实快照中，未收藏'), { status: 409 })
    }
    const id = randomUUID()
    const stamp = nowIso()
    db.prepare(`INSERT INTO saved_trial
      (saved_id,profile_key,registry,registry_id,snapshot_id,title_at_save,saved_on,
       follow_state,updated_on,is_private)
      VALUES (?,?,?,?,?,?,?,'saved',?,0)
      ON CONFLICT(profile_key,registry,registry_id) DO NOTHING`)
      .run(id, profileKey, registry, registryId, snapshotId, title, stamp.slice(0, 10), stamp)
    return this.listSavedTrials(profileKey)
  }

  removeSavedTrial(profileKey, registry, registryId) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    db.prepare('DELETE FROM saved_trial WHERE profile_key=? AND registry=? AND registry_id=?')
      .run(profileKey, registry, registryId)
    return this.listSavedTrials(profileKey)
  }

  updateSavedTrialState(profileKey, registry, registryId, followState) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const allowed = new Set(['saved', 'following', 'preparing', 'archived'])
    if (!allowed.has(followState)) {
      throw Object.assign(new Error('收藏状态必须是 saved/following/preparing/archived'), { status: 400 })
    }
    const result = db.prepare(`UPDATE saved_trial SET follow_state=?,updated_on=?
      WHERE profile_key=? AND registry=? AND registry_id=?`)
      .run(followState, nowIso(), profileKey, registry, registryId)
    if (!result.changes) throw Object.assign(new Error('收藏不存在'), { status: 404 })
    return this.listSavedTrials(profileKey)
  }

  listBackups() {
    this.#requireDb()
    const dir = join(this.#dataRoot, BACKUP_DIR)
    if (!existsSync(dir)) return []
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && BACKUP_NAME_RE.test(entry.name))
      .map((entry) => {
        const path = join(dir, entry.name)
        const stat = statSync(path)
        return {
          name: entry.name,
          path,
          bytes: stat.size,
          modifiedOn: stat.mtime.toISOString(),
        }
      })
      .sort((left, right) => right.modifiedOn.localeCompare(left.modifiedOn))
  }

  createBackup() {
    const db = this.#requireDb()
    const dir = join(this.#dataRoot, BACKUP_DIR)
    mkdirSync(dir, { recursive: true })
    const stamp = nowIso().replace(/\D/g, '').slice(0, 17)
    const base = `patient-${stamp.slice(0, 8)}-${stamp.slice(8, 17)}`
    let name = `${base}.sqlite`
    let path = join(dir, name)
    for (let collision = 1; existsSync(path); collision++) {
      if (collision > 99) throw Object.assign(new Error('同一毫秒备份过多，请稍后重试'), { status: 409 })
      name = `${base}-${String(collision).padStart(2, '0')}.sqlite`
      path = join(dir, name)
    }
    db.exec(`VACUUM INTO '${path.replaceAll("'", "''")}'`)
    return { name, path, bytes: statSync(path).size, modifiedOn: statSync(path).mtime.toISOString() }
  }

  restoreBackup(name) {
    this.#requireDb()
    const clean = String(name ?? '')
    if (clean !== parse(clean).base || !BACKUP_NAME_RE.test(clean)) {
      throw Object.assign(new Error('备份文件名不合法'), { status: 400 })
    }
    const source = join(this.#dataRoot, BACKUP_DIR, clean)
    if (!existsSync(source) || !statSync(source).isFile()) {
      throw Object.assign(new Error('备份不存在'), { status: 404 })
    }
    const candidate = openDatabase(source)
    try {
      const check = candidate.prepare('PRAGMA quick_check').all().map((row) => Object.values(row)[0])
      if (check.length !== 1 || check[0] !== 'ok') throw new Error(`备份完整性检查失败：${check.join('; ')}`)
      migrate(candidate)
    } finally {
      close(candidate)
    }

    const current = join(this.#dataRoot, DB_FILE)
    const safety = this.createBackup()
    const temporary = join(this.#dataRoot, `.restore-${randomUUID()}.sqlite`)
    close(this.#db)
    this.#db = null
    try {
      copyFileSync(source, temporary)
      renameSync(temporary, current)
      const restored = openDatabase(current)
      migrate(restored)
      this.#db = restored
      return { restored: clean, safetyBackup: safety.name, ...this.directoryInfo() }
    } catch (error) {
      try {
        if (this.#db) close(this.#db)
      } catch { /* preserve restore failure */ }
      this.#db = null
      copyFileSync(safety.path, current)
      const restored = openDatabase(current)
      migrate(restored)
      this.#db = restored
      throw error
    } finally {
      try { if (existsSync(temporary)) renameSync(temporary, `${temporary}.discarded`) } catch { /* best effort */ }
    }
  }

  exportSummary(profileKey) {
    const db = this.#requireDb()
    assertProfile(db, profileKey)
    const profile = readProfile(db, profileKey)
    const facts = profile.facts.filter((fact) => fact.confirmed === true && fact.private !== true)
    const entries = profile.entries.filter((entry) => entry.confirmed === true && entry.private !== true)
    const saved = this.listSavedTrials(profileKey).filter((item) => item.private !== true)
    const excludedPrivate = profile.entries.filter((entry) => entry.private).length
    const excludedUnconfirmed = profile.entries.filter((entry) => !entry.private && entry.confirmed !== true).length
    const excludedPrivateFacts = profile.facts.filter((fact) => fact.private).length
    const lines = [
      `# ${profile.name} · 复诊摘要`,
      '',
      `- 生成日期：${nowDay()}`,
      `- 数据口径：只含已确认且非私密的事实；不作诊断或治疗判断`,
      `- 当前档案记录：${profile.entries.length} 条；本摘要收入 ${entries.length} 条`,
      `- 排除：私密记录 ${excludedPrivate} 条、未确认公开记录 ${excludedUnconfirmed} 条、私密建档字段 ${excludedPrivateFacts} 项`,
      '',
      '## 已确认建档字段',
      '',
      ...(facts.length ? facts.map((fact) => `- ${fact.key}：${fact.value}（来源日期 ${fact.sourceDate || '待核'}）`) : ['- 暂无']),
      '',
      '## 事件、检查与治疗事实',
      '',
      ...(entries.length ? entries.map((entry) => {
        const detail = entry.kind === 'lab'
          ? `${entry.rawValue ?? entry.value ?? ''} ${entry.unit || ''}；方法 ${entry.method || '未记录'}；机构 ${entry.institution || '未记录'}`
          : entry.text || '仅有标题'
        return `- ${entry.date || '日期未知'}｜${entry.title}：${detail}（来源：${entry.source || '未记录'}）`
      }) : ['- 暂无']),
      '',
      '## 已收藏登记线索',
      '',
      ...(saved.length ? saved.map((item) => `- ${item.registry} ${item.registryId}：${item.title}（快照 ${item.snapshotId}；状态 ${item.followState}）`) : ['- 暂无']),
      '',
      '> 登记线索不是入组资格。就诊时请带原始报告，并请医生核对。',
      '',
    ]
    return {
      filename: `${profile.name.replace(/[\\/:*?"<>|]/g, '_')}-复诊摘要-${nowDay()}.md`,
      contentType: 'text/markdown; charset=utf-8',
      content: lines.join('\n'),
      includedRecords: entries.length,
      excludedPrivateOrUnconfirmed: excludedPrivate + excludedUnconfirmed + excludedPrivateFacts,
    }
  }

  close() {
    if (this.#db) close(this.#db)
    if (this.#settingsDb) close(this.#settingsDb)
    this.#db = null
    this.#settingsDb = null
  }
}
