import { createSignal } from 'solid-js'
import { addItem } from '../store/document.ts'
import { extractTags } from '../lib/tags.ts'
import styles from './AddItemInput.module.css'

interface AddItemInputProps {
  listId: string | null
  ref?: (el: HTMLInputElement) => void
}

export function AddItemInput(props: AddItemInputProps) {
  const [value, setValue] = createSignal('')

  const handleSubmit = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      (e.target as HTMLInputElement).blur()
      return
    }
    if (e.key !== 'Enter') return
    const text = value().trim()
    if (!text) return
    const { title, tags } = extractTags(text)
    addItem(title, tags, props.listId)
    setValue('')
  }

  return (
    <div class={styles.container}>
      <input
        ref={props.ref}
        class={styles.input}
        placeholder="add item... (trailing @tag for tags)"
        value={value()}
        onInput={(e) => setValue(e.currentTarget.value)}
        onKeyDown={handleSubmit}
      />
    </div>
  )
}
