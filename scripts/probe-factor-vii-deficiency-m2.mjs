#!/usr/bin/env node
/* Browser probe for the real Factor VII prototype. Every leaf route is named
 * below so check-probe-coverage can fail when a page is added without coverage. */
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const argOf = (name, fallback) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : fallback
}
const PORT = Number(argOf('--port', '8148'))
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  return [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) || null
}

const server = createServer(async (req, res) => {
  let pathname = ''
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = normalize(join(ROOT, pathname))
    if (!file.startsWith(ROOT)) throw new Error('unsafe')
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    if (pathname !== '/favicon.ico') console.error('[probe-serve 404]', pathname)
    res.writeHead(204); res.end()
    if (pathname !== '/favicon.ico') console.error('[probe-serve miss]', pathname)
  }
})

const results = []
function assert(id, condition, detail) {
  results.push({ id, pass: Boolean(condition), detail })
  console.log(`${condition ? 'PASS' : 'FAIL'} ${id}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 1200)}`)
}

async function main() {
  const chrome = findChrome()
  if (!chrome) throw new Error('找不到 Chrome；可设置 CHROME_PATH')
  let puppeteer
  try {
    puppeteer = require('puppeteer-core')
  } catch {
    const familyRequire = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')
    puppeteer = familyRequire('puppeteer-core')
  }
  await new Promise((resolvePromise) => server.listen(PORT, '127.0.0.1', resolvePromise))
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text() + (message.location()?.url ? ' @ ' + message.location().url : '')) })
  await page.setViewport({ width: 1280, height: 860 })
  const url = `http://127.0.0.1:${PORT}/prototypes/v0.2/index.html`
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => window.fviiApp && document.querySelectorAll('#nav button').length >= 8)

  const LEAF_ROUTES = ['home', 'records', 'chart', 'clinical/match', 'clinical/search', 'clinical/saved', 'mind', 'nutrition', 'continuity', 'savedreview', 'settings/workspace', 'settings/mineru', 'settings/clinical']
  const routes = [
    ['home', ''],
    ['records', ''],
    ['one-chart', ''],
    ['clinical', 'match'],
    ['clinical', 'search'],
    ['clinical', 'saved'],
    ['mind-burden', ''],
    ['nutrition', ''],
    ['continuity', ''],
    ['savedreview', ''],
    ['settings', 'workspace'],
    ['settings', 'mineru'],
    ['settings', 'clinical'],
  ]
  const coverage = await page.evaluate((pages) => {
    const app = window.fviiApp
    const empty = []
    for (const [route, sub] of pages) {
      app.state.route = route
      app.state.sub = sub
      app.render()
      if (document.querySelector('#main').innerText.trim().length <= 20) empty.push(`${route}/${sub}`)
    }
    app.state.route = 'home'
    app.state.sub = ''
    app.render()
    return { total: pages.length, empty, exported: app.ROUTES.length }
  }, routes)
  assert('ROUTES', coverage.exported === routes.length && coverage.empty.length === 0, coverage)

  const visual = await page.evaluate(() => {
    const app = window.fviiApp
    app.state.profileKey = 'demo-a'; app.state.route = 'home'; app.state.sub = ''; app.render()
    const banner = document.querySelector('.prototype-banner')
    const h1 = document.querySelector('.page-head h1')
    const status = document.querySelector('.status-count')
    return {
      bannerParts: banner?.children.length || 0,
      bannerText: banner?.innerText || '',
      h1Px: Number.parseFloat(getComputedStyle(h1).fontSize),
      statusPx: Number.parseFloat(getComputedStyle(status).fontSize),
      actionBand: Boolean(document.querySelector('.action-band')),
      quickCards: document.querySelectorAll('.story-card').length,
      navSvg: document.querySelectorAll('#nav .nav-icon').length,
      familyFooter: document.querySelector('.footer')?.innerText.includes('小X宝家族') || false,
    }
  })
  assert(
    '首页视觉层级',
    visual.bannerParts === 2 && visual.bannerText.includes('全部为模拟') && visual.bannerText.includes('未接入') &&
      visual.h1Px >= 27 && visual.statusPx >= 34 && visual.actionBand && visual.quickCards === 3 &&
      visual.navSvg >= 8 && visual.familyFooter,
    visual,
  )

  const profiles = await page.evaluate(async () => {
    const app = window.fviiApp
    app.state.profileKey = 'demo-a'; app.render()
    const a = app.records().length
    app.state.profileKey = 'demo-b'; app.render()
    const b = app.records().length
    const key = await app.saveProfile({ name: '探针新建档案', tag: 'browser' })
    app.state.profileKey = key
    app.render()
    return { a, b, key, empty: app.records().length, demo: app.profile().is_demo }
  })
  assert('档案切换', profiles.a === 2 && profiles.b === 13 && profiles.empty === 0 && profiles.demo === false, profiles)

  const created = await page.evaluate(async () => {
    const app = window.fviiApp
    const kinds = ['bleed', 'lab', 'treatment', 'question', 'hospital', 'report', 'doc', 'mind']
    for (const kind of kinds) {
      await app.saveRecord({
        kind,
        title: kind + ' 浏览器探针',
        text: '探针原文',
        source: '浏览器探针',
        date: '2026-11-20',
        rawValue: kind === 'lab' ? '24' : undefined,
        value: kind === 'lab' ? 24 : undefined,
        unit: kind === 'lab' ? '%' : undefined,
        method: kind === 'lab' ? '方法 A · 机构甲' : undefined,
        institution: kind === 'lab' ? '机构甲' : undefined,
      })
    }
    app.render()
    return {
      count: app.records().length,
      kinds: [...new Set(app.records().map((entry) => entry.kind))].length,
    }
  })
  assert('八类记录', created.count === 8 && created.kinds === 8, created)

  const clinical = await page.evaluate(() => {
    const app = window.fviiApp
    app.state.route = 'clinical'; app.state.sub = 'search'; app.render()
    const text = document.querySelector('#main').innerText
    return {
      segments: /①/.test(text) || /建档/.test(text),
      search: text.includes('检索快照'),
      pool: text.includes('已载 0 条') && text.includes('不是全库扫描'),
      failed: text.includes('FAILED') && text.includes('FAILED 不算查过'),
      target: Boolean(document.querySelector('[data-filter="target"]')),
      sort: Boolean(document.querySelector('[data-filter-sort]')),
      noScore: !text.includes('%'),
    }
  })
  assert('临床检索口径', clinical.search && clinical.pool && clinical.failed && clinical.target && clinical.sort && clinical.noScore, clinical)

  const trialCard = await page.evaluate(() => {
    const app = window.fviiApp
    app.state.profileKey = 'demo-b'; app.state.route = 'clinical'; app.state.sub = 'match'; app.render()
    const card = document.querySelector('.trial-card')
    const text = card?.innerText || ''
    return {
      cards: document.querySelectorAll('.trial-card').length,
      score: Boolean(card?.querySelector('.score-box')),
      denominator: text.includes('项对得上') && text.includes('项待确认'),
      hardTags: Boolean(card?.querySelector('.hard-tags')),
      disclaimer: text.includes('不是入组资格') && text.includes('入排标准请到官方登记页核对'),
    }
  })
  assert('试验匹配卡四件套', trialCard.cards > 0 && trialCard.score && trialCard.denominator && trialCard.hardTags && trialCard.disclaimer, trialCard)

  const chart = await page.evaluate(() => {
    const app = window.fviiApp
    app.state.profileKey = 'demo-b'; app.state.route = 'one-chart'; app.state.sub = ''; app.render()
    return {
      rail: Boolean(document.querySelector('.chart-rail')),
      groups: document.querySelectorAll('.rail-group').length,
      checks: document.querySelectorAll('[data-chart-metric]').length,
      transformable: document.querySelectorAll('.mcard-inner').length > 0,
    }
  })
  assert('一图秀分组 rail', chart.rail && chart.groups >= 2 && chart.checks >= 2 && chart.transformable, chart)

  const settings = await page.evaluate(() => {
    const app = window.fviiApp
    const found = {}
    for (const sub of ['workspace', 'mineru', 'clinical']) {
      app.state.route = 'settings'; app.state.sub = sub; app.render()
      found[sub] = document.querySelector('#main').innerText
    }
    return {
      tabs: document.querySelectorAll('[data-settings-tab]').length === 3,
      directory: found.workspace.includes('资料目录') && found.workspace.includes('tmp'),
      storageTiles: (found.workspace.match(/原件区/g) || []).length === 1 && found.workspace.includes('派生文件') && found.workspace.includes('数据库体积'),
      privacy: found.mineru.includes('勾选与保存不联网'),
      clinical: found.clinical.includes('FAILED') && found.clinical.includes('不算查过'),
    }
  })
  assert('设置三 tab', settings.tabs && settings.directory && settings.storageTiles && settings.privacy && settings.clinical, settings)

  const primer = await page.evaluate(() => {
    const app = window.fviiApp
    app.state.route = 'home'; app.state.sub = ''; app.render()
    document.querySelector('[data-primer-open][data-primer-entry="top"]')?.click()
    const panel = document.querySelector('#disease-primer')
    const ids = panel ? [...panel.querySelectorAll('[data-dp-section]')].map((node) => node.dataset.dpSection) : []
    const text = panel?.innerText || ''
    return {
      opened: Boolean(panel),
      ids,
      ordered: text.indexOf('定义') >= 0 && text.indexOf('医学资料规范和指南情况') > text.indexOf('定义') && text.indexOf('目前治疗全景概要') > text.indexOf('医学资料规范和指南情况') && text.indexOf('发展趋势') > text.indexOf('目前治疗全景概要'),
    }
  })
  assert('疾病概要', primer.opened && primer.ids.join(',') === 'definition,evidence,landscape,trend' && primer.ordered, primer)

  const widths = []
  for (const width of [1180, 900, 600]) {
    await page.setViewport({ width, height: 860 })
    const widthCheck = await page.evaluate((viewportWidth) => {
      const app = window.fviiApp
      app.state.profileKey = 'demo-b'; app.state.route = 'home'; app.state.sub = ''; app.render()
      return {
        width: viewportWidth,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }
    }, width)
    widths.push(widthCheck)
  }
  assert('三档宽窄无横向溢出', widths.every((item) => item.scrollWidth <= item.clientWidth), widths)

  assert('页面错误', errors.length === 0, errors.slice(0, 3))
  await browser.close()
  const passed = results.filter((result) => result.pass).length
  console.log(`\n汇总：${passed}/${results.length} 通过 · ${url}`)
  process.exit(passed === results.length ? 0 : 1)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => server.close())
