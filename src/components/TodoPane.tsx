import { For, Show, createSignal, onMount, onCleanup } from 'solid-js'
import {
  itemsForList, itemsForTag, unassignedItems, orderedLists,
  deleteItem, toggleItem, archiveCompleted, reorderItem,
  type CrdtItem,
} from '../store/document.ts'
import type { SidebarSelection } from './Sidebar.tsx'
import { TodoItemRow } from './TodoItem.tsx'
import { AddItemInput } from './AddItemInput.tsx'
import styles from './TodoPane.module.css'

interface TodoPaneProps {
  selection: SidebarSelection
  active: boolean
  isMobile?: boolean
  onBack?: () => void
  onOpenMoveToList: (itemIds: string[]) => void
  onOpenSearch: () => void
}

export function TodoPane(props: TodoPaneProps) {
  const [selectedIdx, setSelectedIdx] = createSignal(0)
  const [multiSelected, setMultiSelected] = createSignal<Set<string>>(new Set())
  let addInputRef: HTMLInputElement | undefined
  let mobileAddRef: HTMLInputElement | undefined
  let itemsRef: HTMLDivElement | undefined
  const [mobileAdding, setMobileAdding] = createSignal(false)

  const items = (): CrdtItem[] => {
    const sel = props.selection
    if (sel.type === 'list') return itemsForList(sel.id)
    if (sel.type === 'tag') return itemsForTag(sel.name)
    return unassignedItems()
  }

  const listIdForAdd = (): string | null => {
    const sel = props.selection
    return sel.type === 'list' ? sel.id : null
  }

  const headerTitle = (): string => {
    const sel = props.selection
    if (sel.type === 'list') {
      const list = orderedLists().find((l) => l.id === sel.id)
      return list?.name ?? 'Unknown'
    }
    if (sel.type === 'tag') return `@${sel.name}`
    return 'Unassigned'
  }

  const listNameForItem = (item: CrdtItem): string | undefined => {
    const sel = props.selection
    if (sel.type === 'list') return undefined
    if (!item.list_id) return undefined
    return orderedLists().find((l) => l.id === item.list_id)?.name
  }

  const toggleMultiSelect = (id: string) => {
    setMultiSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const clearSelection = () => setMultiSelected(new Set<string>())

  const deleteSelected = () => {
    for (const id of multiSelected()) deleteItem(id)
    clearSelection()
  }

  const toggleDoneSelected = () => {
    for (const id of multiSelected()) toggleItem(id)
    clearSelection()
  }

  const moveSelected = () => {
    const ids = [...multiSelected()]
    if (ids.length === 0) {
      const list = items()
      const idx = selectedIdx()
      if (list[idx]) props.onOpenMoveToList([list[idx].id])
    } else {
      props.onOpenMoveToList(ids)
    }
  }

  const handleArchive = () => {
    archiveCompleted(listIdForAdd())
    clearSelection()
  }

  const selectedItem = () => items()[selectedIdx()]

  const clampIdx = (idx: number) => Math.max(0, Math.min(idx, items().length - 1))

  onMount(() => {
    const handler = (e: KeyboardEvent) => {
      if (!props.active) return
      if (props.isMobile) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIdx((i) => clampIdx(i + 1))
          break
        case 'k':
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIdx((i) => clampIdx(i - 1))
          break
        case ' ': {
          e.preventDefault()
          if (multiSelected().size > 0) {
            toggleDoneSelected()
          } else {
            const item = selectedItem()
            if (item) toggleItem(item.id)
          }
          break
        }
        case 'a':
          e.preventDefault()
          addInputRef?.focus()
          break
        case 'e': {
          e.preventDefault()
          const item = selectedItem()
          if (item) {
            const el = itemsRef?.querySelector(`[data-item-id="${item.id}"]`) as HTMLElement | null
            el?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
          }
          break
        }
        case 'Delete': {
          e.preventDefault()
          if (multiSelected().size > 0) {
            deleteSelected()
          } else {
            const item = selectedItem()
            if (item) deleteItem(item.id)
          }
          setSelectedIdx((i) => clampIdx(i))
          break
        }
        case 'x': {
          e.preventDefault()
          const item = selectedItem()
          if (item) toggleMultiSelect(item.id)
          break
        }
        case 'm':
          e.preventDefault()
          moveSelected()
          break
        case 'J': {
          if (props.selection.type === 'tag') break
          e.preventDefault()
          const list = items()
          const idx = selectedIdx()
          if (idx < list.length - 1 && list[idx].done === list[idx + 1].done) {
            const itemId = list[idx].id
            const afterId = list[idx + 1].id
            reorderItem(itemId, afterId, list[idx].list_id)
            setSelectedIdx(idx + 1)
          }
          break
        }
        case 'K': {
          if (props.selection.type === 'tag') break
          e.preventDefault()
          const list = items()
          const idx = selectedIdx()
          if (idx > 0 && list[idx].done === list[idx - 1].done) {
            const itemId = list[idx].id
            const afterId = idx >= 2 && list[idx - 2].done === list[idx].done ? list[idx - 2].id : null
            reorderItem(itemId, afterId, list[idx].list_id)
            setSelectedIdx(idx - 1)
          }
          break
        }
      }
    }
    window.addEventListener('keydown', handler)
    onCleanup(() => window.removeEventListener('keydown', handler))
  })

  return (
    <div class={styles.pane}>
      <div class={styles.header}>
        <Show when={props.isMobile}>
          <button class={styles.backBtn} onClick={props.onBack}>&lt;</button>
        </Show>
        <span class={styles.headerTitle}>{headerTitle()}</span>
        <div class={styles.headerActions}>
          <button class={styles.headerBtn} onClick={handleArchive} title="Archive completed">
            archive done
          </button>
        </div>
      </div>

      <div class={styles.items} ref={itemsRef}>
        <Show when={items().length > 0} fallback={<div class={styles.empty}>no items</div>}>
          <For each={items()}>
            {(item, idx) => (
              <TodoItemRow
                item={item}
                selected={props.active && selectedIdx() === idx()}
                multiSelected={multiSelected().has(item.id)}
                showListName={listNameForItem(item)}
                onSelect={() => setSelectedIdx(idx())}
                onMultiToggle={() => toggleMultiSelect(item.id)}
                onDelete={() => deleteItem(item.id)}
                onMoveToList={() => props.onOpenMoveToList([item.id])}
              />
            )}
          </For>
        </Show>
      </div>

      <Show when={multiSelected().size > 0}>
        <div class={styles.selectionBar}>
          <span>{multiSelected().size} selected</span>
          <button class={styles.selectionBarBtn} onClick={toggleDoneSelected}>toggle done</button>
          <button class={styles.selectionBarBtn} onClick={moveSelected}>move</button>
          <button class={styles.selectionBarBtn} onClick={deleteSelected}>delete</button>
          <button class={styles.selectionBarBtn} onClick={clearSelection}>clear</button>
        </div>
      </Show>

      <Show when={!props.isMobile && props.selection.type !== 'tag'}>
        <AddItemInput listId={listIdForAdd()} ref={(el: HTMLInputElement) => { addInputRef = el }} />
      </Show>

      <Show when={props.isMobile && props.selection.type !== 'tag'}>
        <Show when={mobileAdding()}>
          <div class={styles.mobileAddOverlay} onClick={() => setMobileAdding(false)}>
            <div class={styles.mobileAddSheet} onClick={(e: MouseEvent) => e.stopPropagation()}>
              <AddItemInput
                listId={listIdForAdd()}
                mobile
                onDone={() => setMobileAdding(false)}
                ref={(el: HTMLInputElement) => { mobileAddRef = el }}
              />
            </div>
          </div>
        </Show>
        <button
          class={styles.fab}
          onClick={() => {
            setMobileAdding(true)
            setTimeout(() => mobileAddRef?.focus(), 0)
          }}
        >
          +
        </button>
      </Show>
    </div>
  )
}
