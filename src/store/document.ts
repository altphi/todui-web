import { createSignal } from 'solid-js'
import * as Automerge from '@automerge/automerge'
import { v4 as uuidv4 } from 'uuid'

export interface CrdtItem {
  id: string
  title: string
  done: boolean
  tags: string[]
  time_secs: number
  list_id: string | null
  position: number
  archived: boolean
}

export interface CrdtList {
  id: string
  name: string
  list_type: 'normal' | 'daily'
  last_reset: string | null
  position: number
}

export interface CrdtDocument {
  items: Record<string, CrdtItem>
  lists: Record<string, CrdtList>
}

// Automerge JS creates Text objects for plain strings, but autosurgeon (Rust)
// expects scalar strings. Use RawString to create scalar values.
const raw = (s: string) => new Automerge.RawString(s) as unknown as string
const rawOrNull = (s: string | null) => s === null ? null : raw(s)
const f64 = (n: number) => new Automerge.Float64(n) as unknown as number
const uint = (n: number) => new Automerge.Uint(n) as unknown as number

let doc: Automerge.Doc<CrdtDocument> = Automerge.init()
const [version, setVersion] = createSignal(0)
const [undoStack, setUndoStack] = createSignal<Uint8Array[]>([])
const [redoStack, setRedoStack] = createSignal<Uint8Array[]>([])

const changeCallbacks: Array<() => void> = []

export function onDocChange(cb: () => void): () => void {
  changeCallbacks.push(cb)
  return () => {
    const idx = changeCallbacks.indexOf(cb)
    if (idx !== -1) changeCallbacks.splice(idx, 1)
  }
}

function bump() {
  setVersion((v) => v + 1)
}

function pushUndo() {
  setUndoStack((s) => [...s.slice(-49), Automerge.save(doc)])
  setRedoStack([])
}

function change(fn: (d: CrdtDocument) => void) {
  pushUndo()
  doc = Automerge.change(doc, fn)
  bump()
  for (const cb of changeCallbacks) cb()
}

function toPlain(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj
  if (typeof obj === 'bigint') return Number(obj)
  if (typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map(toPlain)
  const rec = obj as Record<string, unknown>
  if ('val' in rec && Object.keys(rec).length === 1) {
    return toPlain(rec.val)
  }
  const result: Record<string, unknown> = {}
  for (const key of Object.keys(rec)) {
    result[key] = toPlain(rec[key])
  }
  return result
}

export function getDoc(): CrdtDocument {
  version()
  return toPlain(doc) as CrdtDocument
}

export function getDocBytes(): Uint8Array {
  return Automerge.save(doc)
}

export function resetDoc() {
  doc = Automerge.init()
  setUndoStack([])
  setRedoStack([])
  bump()
}

export function loadDocBytes(bytes: Uint8Array) {
  doc = Automerge.load(bytes)
  bump()
}

export function mergeDocBytes(bytes: Uint8Array) {
  const other = Automerge.load<CrdtDocument>(bytes)
  doc = Automerge.merge(doc, other)
  bump()
}

export function initWithInbox() {
  const id = uuidv4()
  doc = Automerge.change(doc, (d) => {
    if (!d.items) (d as CrdtDocument).items = {}
    if (!d.lists) (d as CrdtDocument).lists = {}
    d.lists[id] = {
      id: raw(id), name: raw('Inbox'), list_type: raw('normal'),
      last_reset: null, position: f64(0),
    } as unknown as CrdtList
  })
  bump()
}

export function orderedLists(): CrdtList[] {
  const d = getDoc()
  if (!d.lists) return []
  return Object.values(d.lists).sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  )
}

function sortItems(a: CrdtItem, b: CrdtItem): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  return a.position - b.position || a.id.localeCompare(b.id)
}

export function itemsForList(listId: string): CrdtItem[] {
  const d = getDoc()
  if (!d.items) return []
  return Object.values(d.items)
    .filter((i) => !i.archived && i.list_id === listId)
    .sort(sortItems)
}

export function itemsForTag(tag: string): CrdtItem[] {
  const d = getDoc()
  if (!d.items) return []
  return Object.values(d.items)
    .filter((i) => !i.archived && i.tags?.includes(tag))
    .sort(sortItems)
}

export function unassignedItems(): CrdtItem[] {
  const d = getDoc()
  if (!d.items) return []
  return Object.values(d.items)
    .filter((i) => !i.archived && (i.list_id === null || i.list_id === undefined))
    .sort(sortItems)
}

export function allTags(): string[] {
  const d = getDoc()
  if (!d.items) return []
  const tagSet = new Set<string>()
  for (const item of Object.values(d.items)) {
    if (!item.archived && item.tags) item.tags.forEach((t) => tagSet.add(t))
  }
  return [...tagSet].sort()
}

function nextPositionForList(listId: string): number {
  const items = itemsForList(listId)
  if (items.length === 0) return 0
  return items[items.length - 1].position + 1
}

function nextPositionUnassigned(): number {
  const items = unassignedItems()
  if (items.length === 0) return 0
  return items[items.length - 1].position + 1
}

export function nextListPosition(): number {
  const lists = orderedLists()
  if (lists.length === 0) return 0
  return lists[lists.length - 1].position + 1
}

export function addItem(title: string, tags: string[], listId: string | null) {
  const id = uuidv4()
  const position = listId ? nextPositionForList(listId) : nextPositionUnassigned()
  change((d) => {
    if (!d.items) d.items = {}
    d.items[id] = {
      id: raw(id), title: raw(title), done: false,
      tags: tags.map(raw) as unknown as string[],
      time_secs: uint(0), list_id: rawOrNull(listId), position: f64(position),
      archived: false,
    } as unknown as CrdtItem
  })
  return id
}

export function updateItem(id: string, updates: Partial<Pick<CrdtItem, 'title' | 'done' | 'tags' | 'list_id'>>) {
  change((d) => {
    const item = d.items[id]
    if (!item) return
    if (updates.title !== undefined) item.title = raw(updates.title) as unknown as string
    if (updates.done !== undefined) item.done = updates.done
    if (updates.tags !== undefined) {
      item.tags.splice(0, item.tags.length)
      updates.tags.forEach((t) => item.tags.push(raw(t) as unknown as string))
    }
    if ('list_id' in updates) {
      const newListId = updates.list_id ?? null
      if (newListId !== item.list_id) {
        item.list_id = rawOrNull(newListId) as unknown as string | null
        item.position = f64(newListId
          ? nextPositionForList(newListId)
          : nextPositionUnassigned()) as unknown as number
      }
    }
  })
}

export function deleteItem(id: string) {
  change((d) => {
    delete d.items[id]
  })
}

export function toggleItem(id: string) {
  change((d) => {
    const item = d.items[id]
    if (item) item.done = !item.done
  })
}

export function moveItem(id: string, targetListId: string | null) {
  moveItems([id], targetListId)
}

export function moveItems(ids: string[], targetListId: string | null) {
  const basePos = targetListId ? nextPositionForList(targetListId) : nextPositionUnassigned()
  change((d) => {
    for (let i = 0; i < ids.length; i++) {
      const item = d.items[ids[i]]
      if (!item) continue
      item.list_id = rawOrNull(targetListId) as unknown as string | null
      item.position = f64(basePos + i) as unknown as number
    }
  })
}

export function archiveCompleted(listId: string | null) {
  const plain = getDoc()
  const toArchive = Object.keys(plain.items).filter((id) => {
    const item = plain.items[id]
    return item.done && !item.archived && (listId === null ? !item.list_id : item.list_id === listId)
  })
  if (toArchive.length === 0) return
  change((d) => {
    for (const id of toArchive) {
      if (d.items[id]) d.items[id].archived = true
    }
  })
}

export function addList(name: string, listType: 'normal' | 'daily' = 'normal'): string {
  const id = uuidv4()
  const position = nextListPosition()
  change((d) => {
    if (!d.lists) d.lists = {}
    d.lists[id] = {
      id: raw(id), name: raw(name), list_type: raw(listType),
      last_reset: null, position: f64(position),
    } as unknown as CrdtList
  })
  return id
}

export function renameList(id: string, name: string) {
  change((d) => {
    if (d.lists[id]) d.lists[id].name = raw(name) as unknown as string
  })
}

export function deleteList(id: string) {
  change((d) => {
    delete d.lists[id]
    for (const itemId of Object.keys(d.items)) {
      if (d.items[itemId]?.list_id === id) {
        d.items[itemId].list_id = null
      }
    }
  })
}

export function reorderList(id: string, afterId: string | null) {
  const lists = orderedLists()
  const withoutList = lists.filter((l) => l.id !== id)

  let targetIdx: number
  if (afterId === null) {
    targetIdx = 0
  } else {
    const afterIdx = withoutList.findIndex((l) => l.id === afterId)
    targetIdx = afterIdx === -1 ? withoutList.length : afterIdx + 1
  }

  const moved = lists.find((l) => l.id === id)
  if (!moved) return
  withoutList.splice(targetIdx, 0, moved)

  change((d) => {
    for (let i = 0; i < withoutList.length; i++) {
      if (d.lists[withoutList[i].id]) {
        d.lists[withoutList[i].id].position = f64(i) as unknown as number
      }
    }
  })
}

export function resetDailyLists() {
  const today = new Date().toISOString().slice(0, 10)
  const lists = orderedLists().filter((l) => l.list_type === 'daily' && l.last_reset !== today)
  if (lists.length === 0) return

  change((d) => {
    for (const list of lists) {
      if (!d.lists[list.id]) continue
      d.lists[list.id].last_reset = raw(today) as unknown as string | null
      for (const item of Object.values(d.items)) {
        if (item.list_id === list.id) {
          item.done = false
        }
      }
    }
  })
}

function applyTargetState(d: CrdtDocument, target: CrdtDocument) {
  const targetItems = target.items ?? {}
  if (!d.items) (d as CrdtDocument).items = {}

  for (const id of Object.keys(d.items)) {
    if (!(id in targetItems)) delete d.items[id]
  }

  for (const [id, t] of Object.entries(targetItems)) {
    if (!(id in d.items)) {
      d.items[id] = {
        id: raw(id), title: raw(t.title), done: t.done,
        tags: t.tags.map(raw) as unknown as string[],
        time_secs: uint(t.time_secs), list_id: rawOrNull(t.list_id),
        position: f64(t.position), archived: t.archived ?? false,
      } as unknown as CrdtItem
    } else {
      const cur = d.items[id]
      cur.title = raw(t.title) as unknown as string
      cur.done = t.done
      cur.tags.splice(0, cur.tags.length)
      t.tags.forEach((tag) => cur.tags.push(raw(tag) as unknown as string))
      cur.time_secs = uint(t.time_secs) as unknown as number
      cur.list_id = rawOrNull(t.list_id) as unknown as string | null
      cur.position = f64(t.position) as unknown as number
      cur.archived = t.archived ?? false
    }
  }

  const targetLists = target.lists ?? {}
  if (!d.lists) (d as CrdtDocument).lists = {}

  for (const id of Object.keys(d.lists)) {
    if (!(id in targetLists)) delete d.lists[id]
  }

  for (const [id, t] of Object.entries(targetLists)) {
    if (!(id in d.lists)) {
      d.lists[id] = {
        id: raw(id), name: raw(t.name), list_type: raw(t.list_type),
        last_reset: t.last_reset ? raw(t.last_reset) : null,
        position: f64(t.position),
      } as unknown as CrdtList
    } else {
      const cur = d.lists[id]
      cur.name = raw(t.name) as unknown as string
      cur.list_type = raw(t.list_type) as unknown as 'normal' | 'daily'
      cur.last_reset = (t.last_reset ? raw(t.last_reset) : null) as unknown as string | null
      cur.position = f64(t.position) as unknown as number
    }
  }
}

function applySnapshot(bytes: Uint8Array) {
  const target = toPlain(Automerge.load<CrdtDocument>(bytes)) as CrdtDocument
  doc = Automerge.change(doc, (d) => {
    applyTargetState(d, target)
  })
  bump()
  for (const cb of changeCallbacks) cb()
}

export function undo() {
  const stack = undoStack()
  if (stack.length === 0) return
  setRedoStack((r) => [...r, Automerge.save(doc)])
  const prev = stack[stack.length - 1]
  setUndoStack((s) => s.slice(0, -1))
  applySnapshot(prev)
}

export function redo() {
  const stack = redoStack()
  if (stack.length === 0) return
  setUndoStack((u) => [...u, Automerge.save(doc)])
  const next = stack[stack.length - 1]
  setRedoStack((s) => s.slice(0, -1))
  applySnapshot(next)
}

export function canUndo(): boolean {
  return undoStack().length > 0
}

export function canRedo(): boolean {
  return redoStack().length > 0
}

export function reorderItem(id: string, afterId: string | null, listId: string | null) {
  const plain = getDoc()
  const item = plain.items[id]
  if (!item) return

  const allInList = Object.values(plain.items)
    .filter((i) => !i.archived
      && (listId === null ? !i.list_id : i.list_id === listId))
    .sort(sortItems)

  const withoutItem = allInList.filter((i) => i.id !== id)

  let targetIdx: number
  if (afterId === null) {
    targetIdx = item.done ? withoutItem.findIndex((i) => i.done) : 0
    if (targetIdx === -1) targetIdx = withoutItem.length
  } else {
    const afterIdx = withoutItem.findIndex((i) => i.id === afterId)
    targetIdx = afterIdx === -1 ? withoutItem.length : afterIdx + 1
  }

  withoutItem.splice(targetIdx, 0, item)

  change((d) => {
    for (let i = 0; i < withoutItem.length; i++) {
      if (d.items[withoutItem[i].id]) {
        d.items[withoutItem[i].id].position = f64(i) as unknown as number
      }
    }
    if (d.items[id]) {
      d.items[id].list_id = rawOrNull(listId) as unknown as string | null
    }
  })
}
