import Schema from '@deepseek-ai/schemastery'
import { Workbench } from './workbench.js'
import { createHandler } from './server.js'
import { API_PREFIX } from './routes.js'
import { version, build } from '../lib/version.js'

export const name = 'factor-vii-deficiency-main'
export const inject = ['webServer', 'connection']
export const Config = Schema.object({ root: Schema.string().required() })
export { API_PREFIX }

export function apply(ctx, config = {}) {
  if (!ctx.webServer?.register) throw new Error('Desktop webServer.register is unavailable')
  let workbench = null
  let failure = null
  try {
    workbench = Workbench.open(config.root)
  } catch (error) {
    failure = String(error?.message ?? error)
  }

  const handler = createHandler({
    workbench,
    version,
    build,
    failure,
    auth: (req) => {
      if (typeof ctx.connection?.requestRejection !== 'function') return 503
      return ctx.connection.requestRejection(req)
    },
  })

  // A failed data source still serves /health with the failure reason. Other
  // routes are rejected by the API layer rather than silently showing demo data.
  const guarded = (req, res) => {
    if (failure) {
      const url = new URL(req.url, 'http://127.0.0.1')
      if (url.pathname !== `${API_PREFIX}/health`) {
        const buf = Buffer.from(JSON.stringify({ error: 'data_unavailable', message: failure }))
        res.writeHead(503, {
          'content-type': 'application/json; charset=utf-8',
          'content-length': buf.length,
          'cache-control': 'no-store',
        })
        res.end(buf)
        return
      }
    }
    handler(req, res)
  }

  ctx.effect(() => {
    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler: guarded,
    })
    return () => {
      try { dispose?.() } catch { /* preserve host teardown */ }
      if (workbench) {
        try { workbench.close() } catch { /* preserve host teardown */ }
      }
    }
  }, 'factor-vii-deficiency ui + api')
}
