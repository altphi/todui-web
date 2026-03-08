import { createSignal, onMount, For, Show } from 'solid-js'
import { selectContext } from '../store/context.ts'
import { token, serverUrl } from '../store/auth.ts'
import styles from './ContextPicker.module.css'

interface ServerContext {
  id: string
  name: string
  created_at: number
}

export function ContextPicker() {
  const [contexts, setContexts] = createSignal<ServerContext[]>([])
  const [loading, setLoading] = createSignal(true)
  const [newName, setNewName] = createSignal('')
  const [creating, setCreating] = createSignal(false)
  const [error, setError] = createSignal('')

  onMount(async () => {
    try {
      const res = await fetch(`${serverUrl()}/contexts`, {
        headers: { Authorization: `Bearer ${token()}` },
      })
      if (res.ok) {
        const data = await res.json() as { contexts: ServerContext[] }
        setContexts(data.contexts)
      } else {
        setError(`${res.status} ${res.statusText}`)
      }
    } catch (e) {
      setError(String(e))
    }
    setLoading(false)
  })

  const handleSelect = (name: string) => {
    selectContext(name)
  }

  const handleCreate = async (e: Event) => {
    e.preventDefault()
    const name = newName().trim()
    if (!name) return
    setCreating(true)
    try {
      const res = await fetch(`${serverUrl()}/contexts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
      })
      if (res.ok) {
        selectContext(name)
      }
    } catch { /* fall through */ }
    setCreating(false)
  }

  return (
    <div class={styles.container}>
      <div class={styles.card}>
        <div class={styles.title}>select context</div>

        <Show when={error()}>
          <div class={styles.error}>{error()}</div>
        </Show>

        <Show when={!loading()} fallback={<div class={styles.hint}>loading...</div>}>
          <Show when={contexts().length > 0}>
            <div class={styles.list}>
              <For each={contexts()}>
                {(ctx) => (
                  <button class={styles.contextBtn} onClick={() => handleSelect(ctx.name)}>
                    {ctx.name}
                  </button>
                )}
              </For>
            </div>
          </Show>

          <div class={styles.divider} />

          <form onSubmit={handleCreate} class={styles.form}>
            <input
              class={styles.input}
              placeholder="new context name"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
            />
            <button type="submit" class={styles.button} disabled={creating()}>
              create
            </button>
          </form>
        </Show>
      </div>
    </div>
  )
}
