import { createSignal } from 'solid-js'
import { mergeDocBytes, getDocBytes, onDocChange } from './document.ts'
import { serverUrl } from './auth.ts'

const [syncConnected, setSyncConnected] = createSignal(false)
export { syncConnected }

let ws: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let backoff = 1000
const MAX_BACKOFF = 60000
let currentToken: string | null = null
let currentContextId: string | null = null
let unsubDocChange: (() => void) | null = null

function wsUrl(token: string, contextId: string): string {
  const base = serverUrl().replace(/^https:/, 'wss:').replace(/^http:/, 'ws:')
  return `${base}/sync/${contextId}?token=${encodeURIComponent(token)}`
}

function connect(token: string, contextId: string) {
  if (ws) return

  const url = wsUrl(token, contextId)
  const socket = new WebSocket(url)
  socket.binaryType = 'arraybuffer'
  ws = socket

  socket.addEventListener('open', () => {
    setSyncConnected(true)
    backoff = 1000
  })

  socket.addEventListener('message', (e) => {
    if (e.data instanceof ArrayBuffer) {
      mergeDocBytes(new Uint8Array(e.data))
    }
  })

  socket.addEventListener('close', () => {
    ws = null
    setSyncConnected(false)
    scheduleReconnect()
  })

  socket.addEventListener('error', () => {
    socket.close()
  })
}

function scheduleReconnect() {
  if (reconnectTimer) return
  if (!currentToken || !currentContextId) return

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    if (currentToken && currentContextId) {
      connect(currentToken, currentContextId)
    }
  }, backoff)

  backoff = Math.min(backoff * 2, MAX_BACKOFF)
}

function sendDoc() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(getDocBytes())
  }
}

export function connectSync(token: string, contextId: string) {
  currentToken = token
  currentContextId = contextId

  if (unsubDocChange) unsubDocChange()
  unsubDocChange = onDocChange(() => {
    sendDoc()
  })

  connect(token, contextId)
}

export function disconnectSync() {
  currentToken = null
  currentContextId = null
  if (unsubDocChange) {
    unsubDocChange()
    unsubDocChange = null
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (ws) {
    ws.close()
    ws = null
  }
  setSyncConnected(false)
}
