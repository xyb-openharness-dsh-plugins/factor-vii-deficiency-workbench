export const API_PREFIX = '/api/factor-vii-deficiency'
export const UI_PREFIX = `${API_PREFIX}/ui`
const MAX_BODY = 64 * 1024

function sendJson(res, status, body) {
  const buf = Buffer.from(JSON.stringify(body), 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': buf.length,
    'cache-control': 'no-store',
  })
  res.end(buf)
}

function readJson(req, limitBytes = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let overflow = false
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limitBytes) { overflow = true; req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (overflow) return resolve({ __overflow: true })
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(Object.assign(new Error('请求体不是合法 JSON'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

function errorResponse(res, error) {
  return sendJson(res, error?.status ?? 500, {
    error: error?.code || error?.kind || 'request_failed',
    kind: error?.kind ?? null,
    message: String(error?.message ?? error),
  })
}

function method(res, expected) {
  return sendJson(res, 405, { error: 'method_not_allowed', allow: expected })
}

export function createApiHandler({ workbench, version, build, failure = null }) {
  return async function handle(req, res) {
    const url = new URL(req.url, 'http://127.0.0.1')
    const path = url.pathname

    if (path === `${API_PREFIX}/health`) {
      if (req.method !== 'GET') return method(res, 'GET')
      return sendJson(res, failure ? 503 : 200, {
        ok: !failure,
        version,
        build,
        apiVersion: 'v1',
        ui: UI_PREFIX,
        capabilities: ['bootstrap', 'directory', 'backups', 'subjects', 'records', 'record-revisions', 'summary-export', 'trials', 'trial-online-search', 'saved-trials', 'trial-follow-state'],
        dataRootConfigured: !failure && Boolean(workbench?.directoryInfo().root),
        error: failure || undefined,
      })
    }

    if (failure) return sendJson(res, 503, { error: 'data_unavailable', message: failure })

    try {
      if (path === `${API_PREFIX}/bootstrap`) {
        if (req.method !== 'GET') return method(res, 'GET')
        return sendJson(res, 200, workbench.bootstrap(version, build))
      }

      if (path === `${API_PREFIX}/settings/directory`) {
        if (req.method === 'GET') return sendJson(res, 200, workbench.directoryInfo())
        if (req.method !== 'PUT' && req.method !== 'POST') return method(res, 'GET, PUT')
        const body = await readJson(req)
        return sendJson(res, 200, { ok: true, ...workbench.setDirectory(body?.dir) })
      }

      if (path === `${API_PREFIX}/settings/backups`) {
        if (req.method === 'GET') return sendJson(res, 200, { items: workbench.listBackups() })
        if (req.method === 'POST') return sendJson(res, 200, { ok: true, backup: workbench.createBackup() })
        return method(res, 'GET, POST')
      }

      if (path === `${API_PREFIX}/settings/backups/restore`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req)
        return sendJson(res, 200, { ok: true, ...workbench.restoreBackup(body?.name) })
      }

      /* ---------- MinerU 六部件（18 号 v2）：状态/密钥/导入/抽取/候选/核对 ---------- */
      if (path === `${API_PREFIX}/mineru/status`) {
        if (req.method !== 'GET') return method(res, 'GET')
        return sendJson(res, 200, workbench.mineruStatus())
      }
      if (path === `${API_PREFIX}/mineru/token`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req)
        if (body.__overflow) return sendJson(res, 413, { error: '请求体过大' })
        return sendJson(res, 200, workbench.saveMineruToken(body))
      }
      if (path === `${API_PREFIX}/mineru/import`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req)
        if (body.__overflow) return sendJson(res, 413, { error: '请求体过大' })
        return sendJson(res, 200, workbench.mineruImport(body))
      }
      if (path === `${API_PREFIX}/mineru/extract-local`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req, 8 * 1024 * 1024)
        if (body.__overflow) return sendJson(res, 413, { error: '文本过大（本机抽取上限 8MB）' })
        return sendJson(res, 200, workbench.mineruExtractLocal(body))
      }
      if (path === `${API_PREFIX}/mineru/cloud`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req, 32 * 1024 * 1024)
        if (body.__overflow) return sendJson(res, 413, { error: '文件过大（云解析单件上限约 20MB）' })
        return sendJson(res, 200, await workbench.mineruCloudExtract(body))
      }
      if (path === `${API_PREFIX}/mineru/verify`) {
        if (req.method !== 'POST') return method(res, 'POST')
        const body = await readJson(req)
        if (body.__overflow) return sendJson(res, 413, { error: '请求体过大' })
        return sendJson(res, 200, workbench.mineruVerify(body))
      }

      if (path === `${API_PREFIX}/subjects`) {
        if (req.method === 'GET') {
          return sendJson(res, 200, { profiles: workbench.listSubjects() })
        }
        if (req.method !== 'POST') return method(res, 'GET, POST')
        const body = await readJson(req)
        return sendJson(res, 200, { ok: true, ...workbench.createProfile(body) })
      }

      const exportSummary = path.match(/^\/api\/factor-vii-deficiency\/subjects\/([^/]+)\/export$/)
      if (exportSummary) {
        if (req.method !== 'GET') return method(res, 'GET')
        return sendJson(res, 200, workbench.exportSummary(decodeURIComponent(exportSummary[1])))
      }

      if (path === `${API_PREFIX}/trials`) {
        if (req.method !== 'GET') return method(res, 'GET')
        return sendJson(res, 200, await workbench.searchTrials({
          keyword: url.searchParams.get('keyword') || '',
          condition: url.searchParams.get('condition') || '',
          status: url.searchParams.get('status') || '',
          phase: url.searchParams.get('phase') || '',
          region: url.searchParams.get('region') || url.searchParams.get('country') || '',
          target: url.searchParams.get('target') || '',
          sort: url.searchParams.get('sort') || '',
        }))
      }

      const revisions = path.match(/^\/api\/factor-vii-deficiency\/subjects\/([^/]+)\/records\/([^/]+)\/revisions$/)
      if (revisions) {
        if (req.method !== 'GET') return method(res, 'GET')
        return sendJson(res, 200, workbench.listRecordRevisions(
          decodeURIComponent(revisions[1]),
          decodeURIComponent(revisions[2]),
        ))
      }

      const records = path.match(/^\/api\/factor-vii-deficiency\/subjects\/([^/]+)\/records(?:\/([^/]+))?(?:\/(privacy))?$/)
      if (records) {
        const profileKey = decodeURIComponent(records[1])
        const recordId = records[2] ? decodeURIComponent(records[2]) : null
        const action = records[3] || null
        if (!recordId && req.method === 'GET') {
          const profile = workbench.bootstrap(version, build).profiles.find((item) => item.key === profileKey)
          if (!profile) return sendJson(res, 404, { error: 'profile_not_found', profileKey })
          return sendJson(res, 200, { records: profile.entries })
        }
        if (!recordId && req.method === 'POST') {
          const body = await readJson(req)
          return sendJson(res, 200, { ok: true, ...workbench.addRecord(profileKey, String(body?.kind ?? ''), body) })
        }
        if (recordId && action === 'privacy' && (req.method === 'PATCH' || req.method === 'PUT')) {
          const body = await readJson(req)
          return sendJson(res, 200, { ok: true, ...workbench.setPrivacy(profileKey, recordId, body?.private === true) })
        }
        if (recordId && req.method === 'PATCH') {
          const body = await readJson(req)
          return sendJson(res, 200, { ok: true, record: workbench.updateRecord(profileKey, recordId, body) })
        }
        return method(res, recordId ? 'PATCH' : 'GET, POST')
      }

      const saved = path.match(/^\/api\/factor-vii-deficiency\/subjects\/([^/]+)\/saved-trials(?:\/([^/]+)\/([^/]+))?$/)
      if (saved) {
        const profileKey = decodeURIComponent(saved[1])
        if (req.method === 'GET') return sendJson(res, 200, { items: workbench.listSavedTrials(profileKey) })
        if (req.method === 'POST') {
          const body = await readJson(req)
          return sendJson(res, 200, { ok: true, items: workbench.saveTrial(profileKey, body) })
        }
        if (req.method === 'PATCH' && saved[2] && saved[3]) {
          const body = await readJson(req)
          return sendJson(res, 200, {
            ok: true,
            items: workbench.updateSavedTrialState(
              profileKey,
              decodeURIComponent(saved[2]),
              decodeURIComponent(saved[3]),
              String(body?.followState ?? ''),
            ),
          })
        }
        if (req.method === 'DELETE' && saved[2] && saved[3]) {
          return sendJson(res, 200, {
            ok: true,
            items: workbench.removeSavedTrial(profileKey, decodeURIComponent(saved[2]), decodeURIComponent(saved[3])),
          })
        }
        return method(res, 'GET, POST, PATCH, DELETE')
      }

      return sendJson(res, 404, { error: 'not_found', path })
    } catch (error) {
      return errorResponse(res, error)
    }
  }
}
