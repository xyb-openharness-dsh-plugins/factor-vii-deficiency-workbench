import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SCHEMA_DIR = fileURLToPath(new URL('../schema/', import.meta.url))
const MIGRATION_RE = /^(\d{4})_[a-z0-9_]+\.sql$/

export class StoreError extends Error {
  constructor(code, message, options = {}) {
    super(message)
    this.name = new.target.name
    this.code = code
    if (options.cause) this.cause = options.cause
  }
}

export function openDatabase(path = ':memory:') {
  if (typeof path !== 'string' || !path.trim()) {
    throw new StoreError('EMPTY_DB_PATH', '缺少数据库路径')
  }
  let db
  try {
    db = new DatabaseSync(path)
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;')
  } catch (error) {
    throw new StoreError('OPEN_FAILED', `打不开数据库：${path}`, { cause: error })
  }
  return db
}

export function migrate(db, { dir = SCHEMA_DIR, now = () => new Date().toISOString() } = {}) {
  if (!db || typeof db.exec !== 'function') {
    throw new StoreError('NO_DATABASE', '迁移需要一个已打开的数据库')
  }
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TEXT
  )`)
  const applied = new Set(db.prepare('SELECT version FROM schema_migrations').all().map((row) => row.version))
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort((left, right) => Number(left.slice(0, 4)) - Number(right.slice(0, 4)))
  for (const file of files) {
    if (!MIGRATION_RE.test(file)) {
      throw new StoreError('SCHEMA_NAME_INVALID', `schema/ 文件名不合法：${file}`)
    }
    const version = file.slice(0, 4)
    if (applied.has(version)) continue
    const sql = readFileSync(join(dir, file), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(version, now())
      db.exec('COMMIT')
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* preserve the migration error */ }
      throw new StoreError('MIGRATE_FAILED', `schema/${file} 执行失败：${error.message}`, { cause: error })
    }
  }
  return { applied: db.prepare('SELECT version, applied_at FROM schema_migrations ORDER BY version').all() }
}

export function close(db) {
  if (!db) return
  try {
    db.close()
  } catch (error) {
    throw new StoreError('CLOSE_FAILED', '关闭数据库失败，可能有未完成的写入', { cause: error })
  }
}
