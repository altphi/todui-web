import { createSignal, onCleanup, Show } from 'solid-js'
import { login, pollForToken } from '../store/auth.ts'
import styles from './LoginScreen.module.css'

export function LoginScreen() {
  const [email, setEmail] = createSignal('')
  const [status, setStatus] = createSignal<'idle' | 'sending' | 'polling' | 'verified' | 'expired' | 'error'>('idle')
  let stopPolling: (() => void) | undefined

  onCleanup(() => stopPolling?.())

  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    const addr = email().trim()
    if (!addr) return

    setStatus('sending')
    try {
      const pollId = await login(addr)
      setStatus('polling')
      stopPolling = pollForToken(pollId, (s) => {
        if (s === 'verified') setStatus('verified')
        else if (s === 'expired') setStatus('expired')
        else if (s === 'error') setStatus('error')
      })
    } catch {
      setStatus('error')
    }
  }

  return (
    <div class={styles.container}>
      <div class={styles.card}>
        <div class={styles.title}>todui</div>
        <div class={styles.subtitle}>terminal todos, everywhere</div>

        <Show when={status() === 'idle' || status() === 'error'}>
          <form onSubmit={handleSubmit} class={styles.form}>
            <input
              type="email"
              placeholder="email"
              value={email()}
              onInput={(e) => setEmail(e.currentTarget.value)}
              class={styles.input}
              autofocus
            />
            <button type="submit" class={styles.button}>
              log in
            </button>
            <Show when={status() === 'error'}>
              <div class={styles.error}>something went wrong. try again.</div>
            </Show>
          </form>
        </Show>

        <Show when={status() === 'sending'}>
          <div class={styles.status}>sending link...</div>
        </Show>

        <Show when={status() === 'polling'}>
          <div class={styles.status}>
            <span class={styles.blink}>_</span> check your email for the login link
          </div>
        </Show>

        <Show when={status() === 'expired'}>
          <div class={styles.error}>
            link expired.{' '}
            <button class={styles.link} onClick={() => setStatus('idle')}>
              try again
            </button>
          </div>
        </Show>
      </div>
    </div>
  )
}
