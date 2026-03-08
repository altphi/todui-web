import { createSignal } from 'solid-js'

const SERVER_URL = 'https://todui-server.beck-2a4.workers.dev'

const [token, setToken] = createSignal(localStorage.getItem('todui_token'))

export { token }

export function logout() {
  localStorage.removeItem('todui_token')
  setToken(null)
}

export async function login(email: string): Promise<string> {
  const res = await fetch(`${SERVER_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) throw new Error('Login failed')
  const data = await res.json() as { poll_id: string }
  return data.poll_id
}

export function pollForToken(
  pollId: string,
  onStatus: (status: string) => void,
): () => void {
  let stopped = false

  const poll = async () => {
    while (!stopped) {
      try {
        const res = await fetch(
          `${SERVER_URL}/auth/poll?poll_id=${pollId}`,
        )
        if (!res.ok) {
          onStatus('error')
          return
        }
        const data = await res.json() as { status: string; token?: string }
        onStatus(data.status)
        if (data.status === 'verified' && data.token) {
          localStorage.setItem('todui_token', data.token)
          setToken(data.token)
          return
        }
        if (data.status === 'expired') return
      } catch {
        onStatus('error')
        return
      }
      await new Promise((r) => setTimeout(r, 2000))
    }
  }

  poll()
  return () => { stopped = true }
}

export function serverUrl(): string {
  return SERVER_URL
}
