#!/usr/bin/node
/**
 * Deterministic copy from prototypes/v0.2 to public/.
 *
 * Only index.html is rewritten: local asset paths move under the packaged UI
 * prefix, the prototype-only banner becomes a truthful deployment banner, and
 * version/build values become server-injected placeholders. JS/CSS/JSON remain
 * byte-identical to their source so UI parity has one source of truth.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SRC = join(ROOT, 'prototypes/v0.2')
const DEMO = join(ROOT, 'demo')
const ASSETS = join(ROOT, 'assets')
export const OUT = join(ROOT, 'public')
const CHECK = process.argv.includes('--check')
export const FILES = [
  'index.html',
  'app.js',
  'style.css',
  'demo-data.js',
  'trial-match.js',
  'primer-data.js',
  'primer.js',
  'primer.css',
  'assets/tokens.css',
]

function sourcePath(name) {
  if (name === 'demo-data.js') return join(DEMO, 'demo-data.js')
  if (name === 'assets/tokens.css') return join(ASSETS, 'tokens.css')
  return join(SRC, name)
}

export function migrateIndex(source) {
  let output = source
    .replace(
      /<title>.*?<\/title>/,
      '<title>小凝宝 · 凝血因子Ⅶ缺乏症工作台</title>\n<meta name="robots" content="noindex,nofollow">',
    )
    .replace(
      /<div class="prototype-banner">.*?<\/div>/,
      '<div class="prototype-banner">开发版 · 本机资料 · 不上传 · 合成示例与自建档案明确分开 · 不作诊断或治疗判断</div>',
    )
    .replace('../../assets/tokens.css', 'assets/tokens.css')
    .replace('../../demo/demo-data.js', 'demo-data.js')
    .replace(/<span class="version-chip">.*?<\/span>/, '<span class="version-chip">__VERSION_DISPLAY__ · 开发版</span>')
    .replace(/v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)? 原型/g, '__VERSION_DISPLAY__ · 开发版')
  if (!output.includes('__VERSION_DISPLAY__')) throw new Error('index.html 版本占位替换失败')
  if (!output.includes('src="primer-data.js"')) throw new Error('index.html 缺 primer-data.js')
  if (!output.includes('src="primer.js"')) throw new Error('index.html 缺 primer.js')
  if (!output.includes('href="primer.css"')) throw new Error('index.html 缺 primer.css')
  return output
}

export function expected(name) {
  const source = readFileSync(sourcePath(name), 'utf8')
  return name === 'index.html' ? migrateIndex(source) : source
}

function check() {
  const problems = []
  for (const file of FILES) {
    const target = join(OUT, file)
    if (!existsSync(target)) {
      problems.push(`public/${file} 缺失（运行 npm run build:public）`)
      continue
    }
    if (readFileSync(target, 'utf8') !== expected(file)) {
      problems.push(`public/${file} 与确定性移植不一致（运行 npm run build:public）`)
    }
  }
  if (problems.length) {
    console.error('✗ public/ 与原型不一致：\n  ' + problems.join('\n  '))
    process.exit(1)
  }
  console.log(`✓ public/ ${FILES.length} 个文件与原型一致（index.html 仅白名单替换）`)
}

function build() {
  mkdirSync(join(OUT, 'assets'), { recursive: true })
  for (const file of FILES) {
    const target = join(OUT, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, expected(file))
  }
  console.log(`✓ public/ 已从 prototypes/v0.2 确定性移植（${FILES.length} 个文件）`)
}

const invoked = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (invoked) {
  if (CHECK) check()
  else build()
}
