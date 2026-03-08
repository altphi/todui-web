import { createSignal, createMemo, For, Show } from 'solid-js'
import { orderedLists, moveItem } from '../store/document.ts'
import styles from './Modal.module.css'

interface MoveToListModalProps {
  itemIds: string[]
  onClose: () => void
}

export function MoveToListModal(props: MoveToListModalProps) {
  const [filter, setFilter] = createSignal('')
  const [selectedIdx, setSelectedIdx] = createSignal(0)

  const filteredLists = createMemo(() => {
    const q = filter().toLowerCase().trim()
    const lists = orderedLists()
    if (!q) return lists
    return lists.filter((l) => l.name.toLowerCase().includes(q))
  })

  const handleMove = (listId: string) => {
    for (const id of props.itemIds) {
      moveItem(id, listId)
    }
    props.onClose()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      props.onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(i + 1, filteredLists().length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      const list = filteredLists()[selectedIdx()]
      if (list) handleMove(list.id)
    }
  }

  return (
    <div class={styles.overlay} onClick={props.onClose}>
      <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
        <input
          class={styles.searchInput}
          placeholder="move to list..."
          value={filter()}
          onInput={(e) => { setFilter(e.currentTarget.value); setSelectedIdx(0) }}
          onKeyDown={handleKeyDown}
          autofocus
        />
        <div class={styles.results}>
          <Show when={filteredLists().length > 0} fallback={
            <div class={styles.noResults}>no lists</div>
          }>
            <For each={filteredLists()}>
              {(list, idx) => (
                <div
                  class={`${styles.result} ${selectedIdx() === idx() ? styles.resultSelected : ''}`}
                  onClick={() => handleMove(list.id)}
                  onMouseEnter={() => setSelectedIdx(idx())}
                >
                  <span class={styles.resultLabel}>{list.name}</span>
                </div>
              )}
            </For>
          </Show>
        </div>
      </div>
    </div>
  )
}
