import { spawn } from 'node:child_process'
import { version } from '../lib/version.js'

export const LIVE_SOURCE_IDS = ['chinadrugtrials', 'ctv', 'ictrp', 'chictr_online']

const DEFAULT_QUERY = 'factor VII deficiency'
const MAX_MESSAGE_BYTES = 2 * 1024 * 1024
const CALL_TIMEOUT_MS = 45_000

class McpClient {
  constructor(command, args = []) {
    this.nextId = 1
    this.pending = new Map()
    this.buffer = ''
    this.stderr = ''
    this.child = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'] })
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', (chunk) => this.#onStdout(chunk))
    this.child.stderr.setEncoding('utf8')
    this.child.stderr.on('data', (chunk) => {
      this.stderr = `${this.stderr}${chunk}`.slice(-4000)
    })
    this.child.on('error', (error) => this.#rejectAll(error))
    this.child.on('exit', (code, signal) => {
      this.#rejectAll(new Error(`MCP exited code=${code} signal=${signal}`))
    })
  }

  #rejectAll(error) {
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer)
      reject(error)
    }
    this.pending.clear()
  }

  #onStdout(chunk) {
    this.buffer += chunk
    if (Buffer.byteLength(this.buffer) > MAX_MESSAGE_BYTES) {
      this.#rejectAll(new Error('MCP_RESPONSE_TOO_LARGE'))
      this.child.kill('SIGTERM')
      return
    }
    let newline
    while ((newline = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, newline).trim()
      this.buffer = this.buffer.slice(newline + 1)
      if (!line) continue
      let message
      try {
        message = JSON.parse(line)
      } catch {
        continue
      }
      const pending = this.pending.get(message.id)
      if (!pending) continue
      this.pending.delete(message.id)
      clearTimeout(pending.timer)
      if (message.error) {
        pending.reject(new Error(`${message.error.code ?? 'MCP_ERROR'} ${message.error.message ?? 'unknown'}`))
      } else {
        pending.resolve(message.result)
      }
    }
  }

  request(method, params, timeoutMs = CALL_TIMEOUT_MS) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`MCP_TIMEOUT ${method}`))
      }, timeoutMs)
      this.pending.set(id, { resolve, reject, timer })
      this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
    })
  }

  notify(method, params) {
    this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`)
  }

  async callTool(name, args) {
    const response = await this.request('tools/call', { name, arguments: args })
    const text = (response.content ?? []).map((part) => part.text ?? '').join('\n').trim()
    if (response.isError) throw new Error(text || `MCP tool failed: ${name}`)
    return text ? JSON.parse(text) : {}
  }

  close() {
    try { this.child.stdin.end() } catch { /* the process may already be gone */ }
    this.child.kill('SIGTERM')
  }
}

function failedStatuses(reasonCode, attempted) {
  return LIVE_SOURCE_IDS.map((sourceId) => ({
    sourceId,
    state: 'FAILED',
    reasonCode,
    attempted,
    resultCount: null,
  }))
}

export function normalizeSourceStatuses(statuses, missingReason = 'MCP_STATUS_MISSING') {
  const bySource = new Map(
    (Array.isArray(statuses) ? statuses : [])
      .filter((status) => status && LIVE_SOURCE_IDS.includes(status.sourceId))
      .map((status) => [status.sourceId, status]),
  )
  return LIVE_SOURCE_IDS.map((sourceId) => {
    const status = bySource.get(sourceId)
    if (!status) {
      return {
        sourceId,
        state: 'FAILED',
        reasonCode: missingReason,
        attempted: true,
        resultCount: null,
      }
    }
    return {
      sourceId,
      state: status.state ?? 'FAILED',
      reasonCode: status.reasonCode ?? null,
      attempted: status.attempted === true,
      resultCount: Number.isInteger(status.resultCount) ? status.resultCount : null,
    }
  })
}

export async function queryLiveTrials(query = {}, { env = process.env } = {}) {
  const command = String(env.UNIFIED_TRIAL_CLI ?? '').trim()
  if (!command) {
    return {
      mode: 'online',
      state: 'FAILED',
      attempted: false,
      reasonCode: 'UNIFIED_TRIAL_CLI_NOT_CONFIGURED',
      statuses: failedStatuses('UNIFIED_TRIAL_CLI_NOT_CONFIGURED', false),
      records: [],
      message: '在线通道未配置。本机快照结果不等同于在线查询；FAILED 不算查过。',
    }
  }

  const keyword = String(query.keyword || query.condition || DEFAULT_QUERY).trim()
  const client = new McpClient(process.execPath, [command, 'serve'])
  try {
    await client.request('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'factor-vii-deficiency-workbench', version },
    })
    client.notify('notifications/initialized', {})
    const response = await client.callTool('search_trials', {
      keyword,
      sourceIds: LIVE_SOURCE_IDS,
      limit: 200,
    })
    const statuses = normalizeSourceStatuses(response.statuses)
    return {
      mode: 'online',
      state: statuses.every((status) => status.state === 'FAILED') ? 'FAILED' : 'RECEIVED',
      attempted: statuses.some((status) => status.attempted),
      reasonCode: null,
      statuses,
      records: Array.isArray(response.records) ? response.records : [],
      totalRecords: Number(response.totalRecords ?? response.records?.length ?? 0),
      message: '在线结果已按来源透传；FAILED 来源不计为查过，登记状态仍需回官方页面核对。',
    }
  } catch (error) {
    return {
      mode: 'online',
      state: 'FAILED',
      attempted: true,
      reasonCode: error?.code || 'UNIFIED_TRIAL_MCP_FAILED',
      statuses: failedStatuses(error?.code || 'UNIFIED_TRIAL_MCP_FAILED', true),
      records: [],
      message: `在线通道失败：${String(error?.message ?? error).slice(0, 300)}。本地快照结果仍单独呈现。`,
    }
  } finally {
    client.close()
  }
}

