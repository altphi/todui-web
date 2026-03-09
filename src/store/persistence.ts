import { get, set, del } from 'idb-keyval'
import { getDocBytes, loadDocBytes, initWithInbox, resetDoc } from './document.ts'
import { contextId } from './context.ts'

const SCHEMA_VERSION = 2
let saveTimer: ReturnType<typeof setTimeout> | null = null

function docKey(): string {
  return `todui_doc_${contextId() || 'default'}`
}

function versionKey(): string {
  return `todui_schema_${contextId() || 'default'}`
}

export async function loadFromStorage() {
  resetDoc()

  const storedVersion = await get<number>(versionKey())
  if (storedVersion !== SCHEMA_VERSION) {
    await del(docKey())
    await set(versionKey(), SCHEMA_VERSION)
  }

  const bytes = await get<Uint8Array>(docKey())
  if (bytes) {
    loadDocBytes(bytes)
  } else {
    initWithInbox()
  }
}

export function cancelSave() {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
}

export function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  const ctx = contextId()
  const key = docKey()
  saveTimer = setTimeout(async () => {
    saveTimer = null
    if (contextId() === ctx) {
      const bytes = getDocBytes()
      await set(key, bytes)
    }
  }, 500)
}

export async function saveNow() {
  if (saveTimer) clearTimeout(saveTimer)
  const bytes = getDocBytes()
  await set(docKey(), bytes)
}

export async function clearLocalData() {
  cancelSave()
  await del(docKey())
  await del(versionKey())
  resetDoc()
}
