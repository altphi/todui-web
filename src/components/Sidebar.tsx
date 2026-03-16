import { For, Show, createSignal, onMount, onCleanup } from 'solid-js'
import { orderedLists, unassignedItems, allTags, addList, renameList, deleteList, reorderList, type CrdtList } from '../store/document.ts'
import styles from './Sidebar.module.css'

export type SidebarSelection =
  | { type: 'list'; id: string }
  | { type: 'unassigned' }
  | { type: 'tag'; name: string }

interface SidebarProps {
  selected: SidebarSelection
  onSelect: (sel: SidebarSelection) => void
  active?: boolean
  isMobile?: boolean
}

export function Sidebar(props: SidebarProps) {
  const [renaming, setRenaming] = createSignal<string | null>(null)
  const [renameValue, setRenameValue] = createSignal('')
  const [addingList, setAddingList] = createSignal(false)
  const [newListName, setNewListName] = createSignal('')

  const flatEntries = (): SidebarSelection[] => {
    const entries: SidebarSelection[] = []
    for (const list of orderedLists()) entries.push({ type: 'list', id: list.id })
    entries.push({ type: 'unassigned' })
    for (const tag of allTags()) entries.push({ type: 'tag', name: tag })
    return entries
  }

  const selectedIdx = (): number => {
    const s = props.selected
    const entries = flatEntries()
    return entries.findIndex((e) => {
      if (e.type !== s.type) return false
      if (e.type === 'list' && s.type === 'list') return e.id === s.id
      if (e.type === 'tag' && s.type === 'tag') return e.name === s.name
      return true
    })
  }

  onMount(() => {
    const handler = (e: KeyboardEvent) => {
      if (!props.active) return
      if (props.isMobile) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      const entries = flatEntries()
      const idx = selectedIdx()

      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault()
          if (idx < entries.length - 1) props.onSelect(entries[idx + 1])
          break
        case 'k':
        case 'ArrowUp':
          e.preventDefault()
          if (idx > 0) props.onSelect(entries[idx - 1])
          break
        case 'J': {
          const sel = props.selected
          if (sel.type !== 'list') break
          e.preventDefault()
          const lists = orderedLists()
          const listIdx = lists.findIndex((l) => l.id === sel.id)
          if (listIdx >= 0 && listIdx < lists.length - 1) {
            reorderList(sel.id, lists[listIdx + 1].id)
          }
          break
        }
        case 'K': {
          const sel = props.selected
          if (sel.type !== 'list') break
          e.preventDefault()
          const lists = orderedLists()
          const listIdx = lists.findIndex((l) => l.id === sel.id)
          if (listIdx > 0) {
            const afterId = listIdx >= 2 ? lists[listIdx - 2].id : null
            reorderList(sel.id, afterId)
          }
          break
        }
        case 'a':
          e.preventDefault()
          setAddingList(true)
          break
      }
    }
    window.addEventListener('keydown', handler)
    onCleanup(() => window.removeEventListener('keydown', handler))
  })

  const isSelected = (sel: SidebarSelection) => {
    const s = props.selected
    if (s.type !== sel.type) return false
    if (s.type === 'list' && sel.type === 'list') return s.id === sel.id
    if (s.type === 'tag' && sel.type === 'tag') return s.name === sel.name
    return true
  }

  const startRename = (list: CrdtList) => {
    setRenaming(list.id)
    setRenameValue(list.name)
  }

  const commitRename = () => {
    const id = renaming()
    if (id && renameValue().trim()) {
      renameList(id, renameValue().trim())
    }
    setRenaming(null)
  }

  const handleDeleteList = (id: string) => {
    deleteList(id)
    props.onSelect({ type: 'unassigned' })
  }

  const commitAddList = () => {
    const name = newListName().trim()
    if (name) {
      const id = addList(name)
      props.onSelect({ type: 'list', id })
    }
    setAddingList(false)
    setNewListName('')
  }

  return (
    <nav class={styles.sidebar}>
      <div class={styles.section}>
        <div class={styles.sectionLabel}>Lists</div>
        <For each={orderedLists()}>
          {(list) => (
            <Show
              when={renaming() !== list.id}
              fallback={
                <div class={styles.entry}>
                  <input
                    class={styles.renameInput}
                    value={renameValue()}
                    onInput={(e) => setRenameValue(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename()
                      if (e.key === 'Escape') setRenaming(null)
                    }}
                    onBlur={commitRename}
                    autofocus
                  />
                </div>
              }
            >
              <div
                class={`${styles.entry} ${isSelected({ type: 'list', id: list.id }) ? styles.entrySelected : ''}`}
                onClick={() => props.onSelect({ type: 'list', id: list.id })}
                onDblClick={() => startRename(list)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  if (confirm(`Delete list "${list.name}"? Items will be unassigned.`)) {
                    handleDeleteList(list.id)
                  }
                }}
              >
                <span class={styles.entryName}>{list.name}</span>
                <Show when={list.list_type === 'daily'}>
                  <span class={styles.dailyIndicator} title="Daily list">d</span>
                </Show>
              </div>
            </Show>
          )}
        </For>

        <Show when={addingList()}>
          <div class={styles.entry}>
            <input
              class={styles.renameInput}
              placeholder="list name"
              value={newListName()}
              onInput={(e) => setNewListName(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitAddList()
                if (e.key === 'Escape') { setAddingList(false); setNewListName('') }
              }}
              onBlur={commitAddList}
              autofocus
            />
          </div>
        </Show>

        <button class={styles.newListBtn} onClick={() => setAddingList(true)}>
          + new list
        </button>
      </div>

      <div class={styles.divider} />

      <div class={styles.section}>
        <div
          class={`${styles.entry} ${styles.unassigned} ${isSelected({ type: 'unassigned' }) ? styles.entrySelected : ''}`}
          onClick={() => props.onSelect({ type: 'unassigned' })}
        >
          <span class={styles.entryName}>Unassigned</span>
          <Show when={unassignedItems().length > 0}>
            <span class={styles.entryBadge}>{unassignedItems().length}</span>
          </Show>
        </div>
      </div>

      <Show when={allTags().length > 0}>
        <div class={styles.divider} />
        <div class={styles.section}>
          <div class={styles.sectionLabel}>Tags</div>
          <For each={allTags()}>
            {(tag) => (
              <div
                class={`${styles.entry} ${styles.tag} ${isSelected({ type: 'tag', name: tag }) ? styles.entrySelected : ''}`}
                onClick={() => props.onSelect({ type: 'tag', name: tag })}
              >
                <span class={styles.entryName}>@{tag}</span>
              </div>
            )}
          </For>
        </div>
      </Show>
    </nav>
  )
}
