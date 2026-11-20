import { createReadStream, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API_PREFIX, UI_PREFIX, createApiHandler } from './routes.js'

const PUBLIC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

function safeJoin(root, urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const rel = clean.replace(/^\/+/, '')
  const full = resolve(root, rel || 'index.html')
  return full === root || full.startsWith(`${root}${sep}`) ? full : null
}

export function servePublic(req, res, urlPath, { version = '', build = '' } = {}) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' })
    res.end()
    return true
  }
  const file = safeJoin(PUBLIC_DIR, urlPath)
  try {
    if (!file) throw new Error('unsafe path')
    const stat = statSync(file)
    if (!stat.isFile()) throw new Error('not a file')
    const inject = extname(file).toLowerCase() === '.html'
      ? readFileSync(file, 'utf8')
        .replaceAll('__VERSION_DISPLAY__', version ? `v${version}` : '')
        .replaceAll('__BUILD_DATE__', build)
      : null
    res.writeHead(200, {
      'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
      'content-length': inject == null ? stat.size : Buffer.byteLength(inject),
      'cache-control': 'no-cache',
    })
    if (req.method === 'HEAD') res.end()
    else if (inject == null) createReadStream(file).pipe(res)
    else res.end(inject)
    return true
  } catch {
    return false
  }
}

export function createHandler({ workbench, version, build, auth = null, failure = null }) {
  const api = createApiHandler({ workbench, version, build, failure })
  return function handle(req, res) {
    if (auth) {
      const rejection = auth(req)
      if (rejection !== undefined) {
        res.writeHead(rejection, { 'content-type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: 'Authentication required' }))
        return
      }
    }
    const url = new URL(req.url, 'http://127.0.0.1')
    const path = url.pathname
    if (path === API_PREFIX || path.startsWith(`${API_PREFIX}/`)) {
      if (path === UI_PREFIX || path.startsWith(`${UI_PREFIX}/`)) {
        const rel = path.slice(UI_PREFIX.length) || '/'
        if (!servePublic(req, res, rel, { version, build })) {
          res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
          res.end('UI asset not found')
        }
        return
      }
      void api(req, res)
      return
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  }
}

export function startServer({ workbench, version, build, port = 4173, host = '127.0.0.1', auth = null }) {
  const server = createServer(createHandler({ workbench, version, build, auth }))
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      const actual = server.address().port
      resolvePromise({ server, port: actual, host, url: `http://${host}:${actual}${UI_PREFIX}/` })
    })
  })
}
