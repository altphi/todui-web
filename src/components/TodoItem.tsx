import { Show, createSignal } from 'solid-js'
import { toggleItem, updateItem, type CrdtItem } from '../store/document.ts'
import { extractTags } from '../lib/tags.ts'
import { formatTime } from '../lib/time.ts'
import styles from './TodoItem.module.css'

interface TodoItemProps {
  item: CrdtItem
  selected: boolean
  multiSelected: boolean
  showListName?: string
  onSelect: () => void
  onMultiToggle: () => void
  onDelete: () => void
  onMoveToList: () => void
}

export function TodoItemRow(props: TodoItemProps) {
  const [editing, setEditing] = createSignal(false)
  const [editValue, setEditValue] = createSignal('')
  const [swipeX, setSwipeX] = createSignal(0)

  let startX = 0
  let swiping = false
  const SWIPE_THRESHOLD = 80

  const onTouchStart = (e: TouchEvent) => {
    startX = e.touches[0].clientX
    swiping = true
  }

  const onTouchMove = (e: TouchEvent) => {
    if (!swiping) return
    const delta = Math.min(0, e.touches[0].clientX - startX)
    setSwipeX(delta)
  }

  const onTouchEnd = () => {
    if (!swiping) return
    swiping = false
    if (swipeX() < -SWIPE_THRESHOLD) {
      props.onDelete()
    } else {
      setSwipeX(0)
    }
  }

  const startEdit = () => {
    const tagStr = props.item.tags.length > 0
      ? ' ' + props.item.tags.map((t) => `@${t}`).join(' ')
      : ''
    setEditValue(props.item.title + tagStr)
    setEditing(true)
  }

  const commitEdit = () => {
    const val = editValue().trim()
    if (val) {
      const { title, tags } = extractTags(val)
      updateItem(props.item.id, { title, tags })
    }
    setEditing(false)
  }

  const timeStr = () => formatTime(props.item.time_secs)

  return (
    <div class={styles.swipeContainer}>
      <div class={styles.swipeReveal}>delete</div>
      <div
        class={`${styles.item} ${props.selected ? styles.itemSelected : ''} ${props.multiSelected ? styles.itemMultiSelected : ''}`}
        data-item-id={props.item.id}
        onClick={props.onSelect}
        onDblClick={startEdit}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{ transform: swipeX() !== 0 ? `translateX(${swipeX()}px)` : undefined }}
      >
        <div
          class={`${styles.checkbox} ${props.item.done ? styles.checkboxChecked : ''} ${props.multiSelected ? styles.checkboxMulti : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            toggleItem(props.item.id)
          }}
        >
          <Show when={props.item.done}>✓</Show>
          <Show when={props.multiSelected && !props.item.done}>◆</Show>
        </div>

        <Show
          when={!editing()}
          fallback={
            <input
              class={styles.editInput}
              value={editValue()}
              onInput={(e) => setEditValue(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit()
                if (e.key === 'Escape') setEditing(false)
              }}
              onBlur={commitEdit}
              autofocus
              onClick={(e) => e.stopPropagation()}
            />
          }
        >
          <span
            class={`${styles.title} ${props.item.done ? styles.titleDone : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              startEdit()
            }}
          >
            {props.item.title}
          </span>
        </Show>

        <Show when={!editing()}>
          <Show when={timeStr()}>
            <span class={styles.time}>{timeStr()}</span>
          </Show>

          <Show when={props.item.tags.length > 0}>
            <span class={styles.tags}>
              {props.item.tags.map((t) => (
                <span class={`${styles.tag} ${props.item.done ? styles.tagDone : ''}`}>@{t}</span>
              ))}
            </span>
          </Show>

          <Show when={props.showListName}>
            <span class={styles.listName}>— {props.showListName}</span>
          </Show>
        </Show>
      </div>
    </div>
  )
}
