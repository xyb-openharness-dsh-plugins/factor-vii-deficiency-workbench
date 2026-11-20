#!/usr/bin/env node
/**
 * Build the DSH client artifact from src/client.js.
 *
 * The source is a complete module-loader client. Only package identity and the
 * version are injected here so those values cannot drift from package.json and
 * VERSION. Unlike the old starter, this repository no longer asks a missing
 * src/client.js to generate lib/client.js.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { version } from '../lib/version.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SOURCE = join(ROOT, 'src/client.js')
const TARGET = join(ROOT, 'lib/client.js')
const CHECK = process.argv.includes('--check')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const source = readFileSync(SOURCE, 'utf8')

for (const token of ['__PKG_NAME__', '__VERSION__']) {
  if (!source.includes(token)) {
    console.error(`✗ src/client.js 缺少构建令牌 ${token}`)
    process.exit(1)
  }
}

const output = `/* Generated from src/client.js by scripts/build-client.mjs. Do not edit. */
${source
  .replaceAll('__PKG_NAME__', pkg.name)
  .replaceAll('__VERSION__', version)}`

if (CHECK) {
  const current = existsSync(TARGET) ? readFileSync(TARGET, 'utf8') : ''
  if (current !== output) {
    console.error('✗ lib/client.js 与 src/client.js 不同步（运行 npm run build:client）')
    process.exit(1)
  }
  console.log(`✓ lib/client.js 与源同步（${version} · ${output.split('\n').length} 行）`)
  process.exit(0)
}

writeFileSync(TARGET, output)
console.log(`✓ lib/client.js（${version} · ${output.split('\n').length} 行）`)
