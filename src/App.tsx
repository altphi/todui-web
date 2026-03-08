import { Show, createSignal, onMount, onCleanup, createEffect } from 'solid-js'
import { token, logout } from './store/auth.ts'
import { contextId, clearContext } from './store/context.ts'
import { getDoc, onDocChange, resetDailyLists, undo, redo, type CrdtItem } from './store/document.ts'
import { loadFromStorage, scheduleSave } from './store/persistence.ts'
import { connectSync, disconnectSync, syncConnected } from './store/sync.ts'
import { useIsMobile } from './lib/useIsMobile.ts'
import { LoginScreen } from './components/LoginScreen.tsx'
import { ContextPicker } from './components/ContextPicker.tsx'
import { Sidebar, type SidebarSelection } from './components/Sidebar.tsx'
import { TodoPane } from './components/TodoPane.tsx'
import { StatusBar } from './components/StatusBar.tsx'
import { SearchModal } from './components/SearchModal.tsx'
import { MoveToListModal } from './components/MoveToListModal.tsx'
import styles from './App.module.css'

function Main() {
  const [selection, setSelection] = createSignal<SidebarSelection>({ type: 'list', id: '' })
  const [searchOpen, setSearchOpen] = createSignal(false)
  const [moveToListItems, setMoveToListItems] = createSignal<string[] | null>(null)
  const [loaded, setLoaded] = createSignal(false)
  const [activePane, setActivePane] = createSignal<'sidebar' | 'main'>('main')
  const isMobile = useIsMobile()
  const [mobileView, setMobileView] = createSignal<'lists' | 'items'>('lists')

  onMount(async () => {
    await loadFromStorage()
    resetDailyLists()

    const doc = getDoc()
    const lists = Object.values(doc.lists ?? {}).sort(
      (a, b) => a.position - b.position || a.id.localeCompare(b.id),
    )
    if (lists.length > 0) {
      setSelection({ type: 'list', id: lists[0].id })
    } else {
      setSelection({ type: 'unassigned' })
    }
    setLoaded(true)

    onDocChange(() => {
      scheduleSave()
    })

    const t = token()
    const ctx = contextId()
    if (t && ctx) connectSync(t, ctx)
  })

  onCleanup(() => disconnectSync())

  const allItems = (): CrdtItem[] => {
    const d = getDoc()
    if (!d.items) return []
    return Object.values(d.items)
  }

  const handleSelect = (sel: SidebarSelection) => {
    setSelection(sel)
    if (isMobile()) setMobileView('items')
  }

  const handleBack = () => setMobileView('lists')

  const handleSearchSelect = (sel: SidebarSelection, _itemId?: string) => {
    setSelection(sel)
    if (isMobile()) setMobileView('items')
  }

  const handleSwitchContext = () => {
    disconnectSync()
    clearContext()
  }

  createEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setSearchOpen(true)
      }

      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setActivePane((p) => p === 'main' ? 'sidebar' : 'main')
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    onCleanup(() => window.removeEventListener('keydown', handleKeyDown))
  })

  return (
    <Show when={loaded()}>
      <div class={styles.layout}>
        <div class={styles.titleBar}>
          <span>
            <span class={styles.titleText}>todui</span>
            <span class={styles.contextName} onClick={handleSwitchContext} title="Switch context">
              /{contextId()}
            </span>
            <span class={syncConnected() ? styles.syncBadge : `${styles.syncBadge} ${styles.syncBadgeOff}`}>
              [{syncConnected() ? 'sync' : 'offline'}]
            </span>
          </span>
          <button class={styles.logoutBtn} onClick={logout}>logout</button>
        </div>

        <div class={styles.main} data-mobile-view={isMobile() ? mobileView() : undefined}>
          <Sidebar selected={selection()} onSelect={handleSelect} isMobile={isMobile()} />
          <TodoPane
            selection={selection()}
            active={activePane() === 'main'}
            isMobile={isMobile()}
            onBack={handleBack}
            onOpenMoveToList={(ids) => setMoveToListItems(ids)}
            onOpenSearch={() => setSearchOpen(true)}
          />
        </div>

        <StatusBar syncConnected={syncConnected()} />

        <Show when={searchOpen()}>
          <SearchModal
            allItems={allItems}
            onSelect={handleSearchSelect}
            onClose={() => setSearchOpen(false)}
          />
        </Show>

        <Show when={moveToListItems()}>
          <MoveToListModal
            itemIds={moveToListItems()!}
            onClose={() => setMoveToListItems(null)}
          />
        </Show>
      </div>
    </Show>
  )
}

function App() {
  return (
    <Show when={token()} fallback={<LoginScreen />}>
      <Show when={contextId()} fallback={<ContextPicker />}>
        <Main />
      </Show>
    </Show>
  )
}

export default App
