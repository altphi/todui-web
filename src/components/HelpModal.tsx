import { onMount, onCleanup } from 'solid-js'
import styles from './HelpModal.module.css'

interface HelpModalProps {
  onClose: () => void
}

export function HelpModal(props: HelpModalProps) {
  onMount(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === '?') props.onClose()
    }
    window.addEventListener('keydown', handler)
    onCleanup(() => window.removeEventListener('keydown', handler))
  })

  return (
    <div class={styles.overlay} onClick={props.onClose}>
      <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div class={styles.title}>Keyboard Shortcuts</div>

        <div class={styles.section}>Navigation</div>
        <div class={styles.row}><span class={styles.key}>j / k</span><span>Move down / up</span></div>
        <div class={styles.row}><span class={styles.key}>h / l</span><span>Switch to sidebar / main</span></div>
        <div class={styles.row}><span class={styles.key}>Tab</span><span>Toggle pane</span></div>

        <div class={styles.section}>Todos</div>
        <div class={styles.row}><span class={styles.key}>Space</span><span>Toggle done</span></div>
        <div class={styles.row}><span class={styles.key}>a</span><span>Add new todo</span></div>
        <div class={styles.row}><span class={styles.key}>e</span><span>Edit selected todo</span></div>
        <div class={styles.row}><span class={styles.key}>x</span><span>Toggle multi-select</span></div>
        <div class={styles.row}><span class={styles.key}>Delete</span><span>Delete todo</span></div>
        <div class={styles.row}><span class={styles.key}>m</span><span>Move to list</span></div>
        <div class={styles.row}><span class={styles.key}>J / K</span><span>Reorder up / down</span></div>

        <div class={styles.section}>General</div>
        <div class={styles.row}><span class={styles.key}>/</span><span>Search</span></div>
        <div class={styles.row}><span class={styles.key}>Ctrl+Z</span><span>Undo</span></div>
        <div class={styles.row}><span class={styles.key}>Ctrl+Shift+Z</span><span>Redo</span></div>
        <div class={styles.row}><span class={styles.key}>?</span><span>Toggle help</span></div>
        <div class={styles.row}><span class={styles.key}>Esc</span><span>Close</span></div>
      </div>
    </div>
  )
}
