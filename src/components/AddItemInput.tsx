import { createSignal, Show } from 'solid-js'
import { addItem } from '../store/document.ts'
import { extractTags } from '../lib/tags.ts'
import styles from './AddItemInput.module.css'

interface AddItemInputProps {
  listId: string | null
  ref?: (el: HTMLInputElement) => void
  mobile?: boolean
  onDone?: () => void
}

export function AddItemInput(props: AddItemInputProps) {
  const [value, setValue] = createSignal('')

  const submit = () => {
    const text = value().trim()
    if (!text) return
    const { title, tags } = extractTags(text)
    addItem(title, tags, props.listId)
    setValue('')
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      (e.target as HTMLInputElement).blur()
      props.onDone?.()
      return
    }
    if (e.key !== 'Enter') return
    submit()
  }

  return (
    <div class={styles.container}>
      <div class={styles.inputRow}>
        <input
          ref={props.ref}
          class={styles.input}
          placeholder="add item... (@tag for tags)"
          value={value()}
          onInput={(e) => setValue(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
        <Show when={props.mobile}>
          <button class={styles.addBtn} onClick={submit}>Add</button>
        </Show>
      </div>
    </div>
  )
}
