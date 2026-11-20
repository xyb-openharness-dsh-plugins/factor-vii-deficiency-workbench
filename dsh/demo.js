import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

let cached

export function demoPayload() {
  if (cached) return cached
  const source = readFileSync(new URL('../demo/demo-data.js', import.meta.url), 'utf8')
  const context = { window: {} }
  runInNewContext(source, context, { timeout: 2000 })
  cached = JSON.parse(JSON.stringify(context.window.FVII_DEMO ?? {}))
  return cached
}

export function hasSubjects(db) {
  return db.prepare('SELECT COUNT(*) AS count FROM subjects').get().count > 0
}
