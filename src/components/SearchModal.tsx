import { createSignal, createMemo, For, Show, onMount, onCleanup } from 'solid-js'
import { orderedLists, allTags, type CrdtItem } from '../store/document.ts'
import type { SidebarSelection } from './Sidebar.tsx'
import styles from './Modal.module.css'

type SearchResult =
  | { type: 'list'; id: string; name: string }
  | { type: 'tag'; name: string }
  | { type: 'item'; item: CrdtItem }

interface SearchModalProps {
  allItems: () => CrdtItem[]
  onSelect: (sel: SidebarSelection, itemId?: string) => void
  onClose: () => void
}

export function SearchModal(props: SearchModalProps) {
  const [query, setQuery] = createSignal('')
  const [selectedIdx, setSelectedIdx] = createSignal(0)

  const results = createMemo((): SearchResult[] => {
    const q = query().toLowerCase().trim()
    if (!q) return []

    const res: SearchResult[] = []

    for (const list of orderedLists()) {
      if (list.name.toLowerCase().includes(q)) {
        res.push({ type: 'list', id: list.id, name: list.name })
      }
    }

    for (const tag of allTags()) {
      if (tag.toLowerCase().includes(q)) {
        res.push({ type: 'tag', name: tag })
      }
    }

    for (const item of props.allItems()) {
      if (item.title.toLowerCase().includes(q) || item.tags.some((t) => t.toLowerCase().includes(q))) {
        res.push({ type: 'item', item })
      }
    }

    return res.slice(0, 20)
  })

  const selectResult = (r: SearchResult) => {
    if (r.type === 'list') {
      props.onSelect({ type: 'list', id: r.id })
    } else if (r.type === 'tag') {
      props.onSelect({ type: 'tag', name: r.name })
    } else {
      const listId = r.item.list_id
      if (listId) {
        props.onSelect({ type: 'list', id: listId }, r.item.id)
      } else {
        props.onSelect({ type: 'unassigned' }, r.item.id)
      }
    }
    props.onClose()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      props.onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(i + 1, results().length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      const r = results()[selectedIdx()]
      if (r) selectResult(r)
    }
  }

  onMount(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose()
    }
    window.addEventListener('keydown', handler)
    onCleanup(() => window.removeEventListener('keydown', handler))
  })

  return (
    <div class={styles.overlay} onClick={props.onClose}>
      <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
        <input
          ref={(el) => setTimeout(() => el.focus(), 0)}
          class={styles.searchInput}
          placeholder="search lists, tags, items..."
          value={query()}
          onInput={(e) => { setQuery(e.currentTarget.value); setSelectedIdx(0) }}
          onKeyDown={handleKeyDown}
        />
        <div class={styles.results}>
          <Show when={results().length > 0} fallback={
            <Show when={query().trim()}>
              <div class={styles.noResults}>no results</div>
            </Show>
          }>
            <For each={results()}>
              {(r, idx) => (
                <div
                  class={`${styles.result} ${selectedIdx() === idx() ? styles.resultSelected : ''}`}
                  onClick={() => selectResult(r)}
                  onMouseEnter={() => setSelectedIdx(idx())}
                >
                  <span class={styles.resultType}>
                    {r.type === 'list' ? 'list' : r.type === 'tag' ? 'tag' : 'item'}
                  </span>
                  <span class={styles.resultLabel}>
                    {r.type === 'list' ? r.name : r.type === 'tag' ? `@${r.name}` : r.item.title}
                  </span>
                </div>
              )}
            </For>
          </Show>
        </div>
      </div>
    </div>
  )
}
