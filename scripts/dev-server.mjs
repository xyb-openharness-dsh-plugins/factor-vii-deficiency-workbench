#!/usr/bin/env node
import { resolve } from 'node:path'
import { Workbench, workspaceProblems } from '../dsh/workbench.js'
import { startServer } from '../dsh/server.js'
import { version, build, displayVersion } from '../lib/version.js'

const args = process.argv.slice(2)
const valueAfter = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

if (args.includes('--help') || args.includes('-h')) {
  console.log('用法：node scripts/dev-server.mjs --root <应用配置目录> [--port 4173]')
  process.exit(0)
}

const root = valueAfter('--root') || valueAfter('--workspace')
if (!root) {
  console.error('缺少 --root：请提供一个专用应用配置目录')
  process.exit(2)
}
const problems = workspaceProblems(root)
if (problems.length) {
  console.error(`配置目录不可用：${problems.join('；')}`)
  process.exit(2)
}

const workbench = Workbench.open(resolve(root))
const port = Number(valueAfter('--port') || 4173)
const { server, url } = await startServer({ workbench, version, build, port })
console.log(`${displayVersion} · ${workbench.directoryInfo().root}`)
console.log(url)

let closing = false
function shutdown() {
  if (closing) return
  closing = true
  try { workbench.close() } catch (error) { console.error(error.message) }
  server.close(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
