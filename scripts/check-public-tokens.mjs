#!/usr/bin/env node
/**
 * Packaged UI token check for the current dynamic API-base contract.
 *
 * Older family workbenches injected a literal API placeholder into app.js.
 * This workbench derives the API prefix from location.pathname and only the
 * server injects the display version into index.html. The checker therefore
 * verifies those two actual contracts and rejects stale executable tokens.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(process.argv[2] || dirname(dirname(fileURLToPath(import.meta.url))))
const app = join(root, 'public/app.js')
const index = join(root, 'public/index.html')
const fails = []

if (!existsSync(app)) {
  fails.push('public/app.js 不存在（先运行 npm run build:public）')
} else {
  const source = readFileSync(app, 'utf8')
  if (!/function\s+apiBase\s*\(\s*\)\s*\{/.test(source) ||
      !/location\.pathname\.match\(/.test(source) ||
      !/\/ui/.test(source)) {
    fails.push('public/app.js 缺 location.pathname 推导 /ui API base 的实际实现')
  }
  if (!/fetch\(base\s*\+\s*path/.test(source)) {
    fails.push('public/app.js 的 API 请求未使用推导出的 base')
  }
  if (/__API_BASE__/.test(source)) {
    fails.push('public/app.js 仍含陈旧 __API_BASE__ 令牌')
  }
}

if (!existsSync(index)) {
  fails.push('public/index.html 不存在')
} else {
  const source = readFileSync(index, 'utf8')
  if (!source.includes('__VERSION_DISPLAY__')) {
    fails.push('public/index.html 缺服务端 __VERSION_DISPLAY__ 注入点')
  }
  if (/window\.__VERSION[A-Z0-9_]*__/.test(source)) {
    fails.push('public/index.html 出现会被替换成非法 JS 的版本令牌')
  }
}

if (fails.length) {
  console.error(`✗ public 令牌与动态 API base 契约失败：\n  ${fails.join('\n  ')}`)
  process.exit(1)
}
console.log('✓ public 令牌契约：动态 /ui API base 与版本注入点一致，无陈旧可执行令牌')
