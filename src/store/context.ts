import { createSignal } from 'solid-js'

const STORAGE_KEY = 'todui_context'

const [contextId, setContextId] = createSignal(
  localStorage.getItem(STORAGE_KEY) || '',
)

export { contextId }

export function selectContext(id: string) {
  localStorage.setItem(STORAGE_KEY, id)
  setContextId(id)
}

export function clearContext() {
  localStorage.removeItem(STORAGE_KEY)
  setContextId('')
}
