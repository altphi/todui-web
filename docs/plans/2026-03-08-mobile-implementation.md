# Mobile-Friendly View Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make todui-web usable on phones with Things app-style drill-down navigation, swipe-to-delete, and touch-friendly sizing.

**Architecture:** CSS-only responsive via `@media (max-width: 768px)` on existing CSS modules. A `mobileView` signal in App.tsx controls which panel is visible. Swipe-to-delete uses touch events on TodoItem. Floating `+` button replaces inline add input on mobile.

**Tech Stack:** SolidJS, CSS Modules, existing component tree (no new frameworks)

---

### Task 1: useIsMobile hook

**Files:**
- Create: `src/lib/useIsMobile.ts`

**Step 1: Create the hook**

```typescript
import { createSignal, onCleanup, onMount } from 'solid-js'

const MOBILE_BREAKPOINT = 768

export function useIsMobile(): () => boolean {
  const [isMobile, setIsMobile] = createSignal(window.innerWidth < MOBILE_BREAKPOINT)

  onMount(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mql.addEventListener('change', handler)
    onCleanup(() => mql.removeEventListener('change', handler))
  })

  return isMobile
}
```

**Step 2: Verify it builds**

Run: `npm run build`
Expected: clean build, no errors

**Step 3: Commit**

```bash
git add src/lib/useIsMobile.ts
git commit -m "feat: add useIsMobile media query hook"
```

---

### Task 2: Mobile navigation state in App.tsx

**Files:**
- Modify: `src/App.tsx`

This task adds the `mobileView` signal and passes props to Sidebar and TodoPane so they know when to show/hide on mobile.

**Step 1: Add mobile state to Main component**

At the top of the `Main` function body (after existing signals), add:

```typescript
import { useIsMobile } from './lib/useIsMobile.ts'

// inside Main():
const isMobile = useIsMobile()
const [mobileView, setMobileView] = createSignal<'lists' | 'items'>('lists')
```

**Step 2: When a sidebar selection happens on mobile, switch to items view**

Wrap the existing `setSelection` calls. The Sidebar's `onSelect` prop currently is `setSelection`. Change it:

```typescript
const handleSelect = (sel: SidebarSelection) => {
  setSelection(sel)
  if (isMobile()) setMobileView('items')
}
```

Pass `onSelect={handleSelect}` to Sidebar instead of `onSelect={setSelection}`.

**Step 3: Add back navigation callback**

```typescript
const handleBack = () => setMobileView('lists')
```

**Step 4: Add data attribute to the `.main` div for CSS targeting**

Change the `.main` div to:

```tsx
<div class={styles.main} data-mobile-view={isMobile() ? mobileView() : undefined}>
```

**Step 5: Pass `isMobile` and `onBack` to TodoPane**

```tsx
<TodoPane
  selection={selection()}
  active={activePane() === 'main'}
  isMobile={isMobile()}
  onBack={handleBack}
  onOpenMoveToList={(ids) => setMoveToListItems(ids)}
  onOpenSearch={() => setSearchOpen(true)}
/>
```

**Step 6: Pass `isMobile` to Sidebar**

```tsx
<Sidebar selected={selection()} onSelect={handleSelect} isMobile={isMobile()} />
```

**Step 7: Verify it builds**

Run: `npm run build`
Expected: Type errors because Sidebar and TodoPane don't accept the new props yet. That's expected — we'll fix them in the next tasks.

**Step 8: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add mobile navigation state to App"
```

---

### Task 3: Responsive CSS — layout switching

**Files:**
- Modify: `src/App.module.css`
- Modify: `src/components/Sidebar.module.css`
- Modify: `src/components/TodoPane.module.css`
- Modify: `src/components/StatusBar.module.css`

**Step 1: App layout — hide panels based on data-mobile-view**

Add to `src/App.module.css`:

```css
@media (max-width: 767px) {
  .main[data-mobile-view="items"] > nav {
    display: none;
  }

  .main[data-mobile-view="lists"] > div:last-child {
    display: none;
  }

  .titleBar {
    padding: 0.4rem 0.75rem;
  }

  .logoutBtn {
    font-size: 0.7rem;
    padding: 0.2rem 0.3rem;
  }

  .syncBadge {
    font-size: 0.65rem;
  }
}
```

**Step 2: Sidebar — full width on mobile**

Add to `src/components/Sidebar.module.css`:

```css
@media (max-width: 767px) {
  .sidebar {
    width: 100%;
    min-width: unset;
    border-right: none;
  }

  .entry {
    padding: 0.6rem 1rem;
    font-size: 0.95rem;
  }

  .sectionLabel {
    padding: 0.4rem 1rem;
    font-size: 0.75rem;
  }

  .newListBtn {
    padding: 0.6rem 1rem;
    font-size: 0.95rem;
  }
}
```

**Step 3: TodoPane — full width on mobile**

Add to `src/components/TodoPane.module.css`:

```css
@media (max-width: 767px) {
  .pane {
    width: 100%;
  }
}
```

**Step 4: StatusBar — hidden on mobile**

Add to `src/components/StatusBar.module.css`:

```css
@media (max-width: 767px) {
  .bar {
    display: none;
  }
}
```

**Step 5: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 6: Commit**

```bash
git add src/App.module.css src/components/Sidebar.module.css src/components/TodoPane.module.css src/components/StatusBar.module.css
git commit -m "feat: responsive CSS for mobile layout switching"
```

---

### Task 4: Update Sidebar and TodoPane props

**Files:**
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/components/TodoPane.tsx`

**Step 1: Add isMobile prop to Sidebar**

In `Sidebar.tsx`, update the interface:

```typescript
interface SidebarProps {
  selected: SidebarSelection
  onSelect: (sel: SidebarSelection) => void
  isMobile?: boolean
}
```

No behavior change needed yet — the CSS handles visibility. The prop is for future use if needed.

**Step 2: Add isMobile and onBack props to TodoPane**

In `TodoPane.tsx`, update the interface:

```typescript
interface TodoPaneProps {
  selection: SidebarSelection
  active: boolean
  isMobile?: boolean
  onBack?: () => void
  onOpenMoveToList: (itemIds: string[]) => void
  onOpenSearch: () => void
}
```

**Step 3: Add back button to TodoPane header (mobile only)**

In the header JSX of `TodoPane.tsx`, add a back button before the title:

```tsx
<div class={styles.header}>
  <Show when={props.isMobile}>
    <button class={styles.backBtn} onClick={props.onBack}>&lt;</button>
  </Show>
  <span class={styles.headerTitle}>{headerTitle()}</span>
  ...
</div>
```

**Step 4: Add backBtn style to TodoPane.module.css**

```css
.backBtn {
  background: none;
  border: none;
  color: var(--accent);
  font-family: inherit;
  font-size: 1.1rem;
  cursor: pointer;
  padding: 0.2rem 0.5rem 0.2rem 0;
  font-weight: 600;
}
```

**Step 5: Disable keyboard handler on mobile**

In the `onMount` keyboard handler in `TodoPane.tsx`, add an early return:

```typescript
const handler = (e: KeyboardEvent) => {
  if (!props.active) return
  if (props.isMobile) return  // no keyboard shortcuts on mobile
  const target = e.target as HTMLElement
  ...
```

**Step 6: Verify it builds**

Run: `npm run build`
Expected: clean build, no errors

**Step 7: Test manually**

Run: `npm run dev`
- Open browser, resize to <768px: should see Sidebar full width
- Click a list: should see TodoPane full width with back button
- Click back: should return to Sidebar
- Resize to >768px: normal desktop two-pane layout

**Step 8: Commit**

```bash
git add src/components/Sidebar.tsx src/components/TodoPane.tsx src/components/TodoPane.module.css
git commit -m "feat: mobile drill-down navigation with back button"
```

---

### Task 5: Touch-friendly item sizing

**Files:**
- Modify: `src/components/TodoItem.module.css`

**Step 1: Add mobile overrides for touch targets**

Add to `src/components/TodoItem.module.css`:

```css
@media (max-width: 767px) {
  .item {
    padding: 0.65rem 1rem;
    min-height: 2.75rem;
    gap: 0.75rem;
  }

  .checkbox {
    width: 1.25rem;
    height: 1.25rem;
    font-size: 0.8rem;
  }

  .title {
    font-size: 0.95rem;
  }

  .tag {
    font-size: 0.75rem;
    padding: 0.15rem 0.4rem;
  }

  .time {
    font-size: 0.75rem;
  }

  .editInput {
    font-size: 0.95rem;
    padding: 0.4rem 0.5rem;
  }
}
```

**Step 2: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 3: Commit**

```bash
git add src/components/TodoItem.module.css
git commit -m "feat: larger touch targets for mobile todo items"
```

---

### Task 6: Swipe-to-delete on TodoItem

**Files:**
- Modify: `src/components/TodoItem.tsx`
- Modify: `src/components/TodoItem.module.css`

**Step 1: Add swipe state and touch handlers to TodoItem**

In `TodoItem.tsx`, add touch tracking signals and handlers. The approach: track touchstart X, on touchmove compute deltaX, apply CSS transform. On touchend, if swiped past threshold, trigger delete.

Add inside `TodoItemRow` function body:

```typescript
let startX = 0
let currentX = 0
const [swiping, setSwiping] = createSignal(false)
const [swipeX, setSwipeX] = createSignal(0)

const SWIPE_THRESHOLD = 80

const onTouchStart = (e: TouchEvent) => {
  startX = e.touches[0].clientX
  currentX = startX
  setSwiping(true)
}

const onTouchMove = (e: TouchEvent) => {
  if (!swiping()) return
  currentX = e.touches[0].clientX
  const delta = Math.min(0, currentX - startX)
  setSwipeX(delta)
}

const onTouchEnd = () => {
  if (!swiping()) return
  setSwiping(false)
  if (swipeX() < -SWIPE_THRESHOLD) {
    props.onDelete()
  } else {
    setSwipeX(0)
  }
}
```

**Step 2: Add touch handlers and transform to the item div**

Update the item `<div>` to include touch handlers and inline style:

```tsx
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
```

**Step 3: Add delete reveal background**

Wrap the item in a container that shows the red delete background behind. Update the return JSX:

```tsx
return (
  <div class={styles.swipeContainer}>
    <div class={styles.swipeReveal}>delete</div>
    <div
      class={`${styles.item} ...`}
      ...touch handlers...
    >
      ...existing children...
    </div>
  </div>
)
```

**Step 4: Add swipe CSS**

Add to `TodoItem.module.css`:

```css
.swipeContainer {
  position: relative;
  overflow: hidden;
}

.swipeReveal {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 80px;
  background: var(--red);
  color: var(--bg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 600;
}

.item {
  /* add to existing */
  position: relative;
  background: var(--bg);
  transition: transform 0.15s ease-out;
}
```

Note: The `transition` only applies when snapping back (swipeX goes to 0). During active swiping, the inline style overrides continuously so no visible transition lag.

**Step 5: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 6: Test manually**

Run: `npm run dev`
- Open browser dev tools, toggle device toolbar (phone mode)
- Navigate to a list with items
- Swipe left on an item: red "delete" background should appear
- Swipe past threshold: item should be deleted
- Swipe less than threshold and release: item should snap back

**Step 7: Commit**

```bash
git add src/components/TodoItem.tsx src/components/TodoItem.module.css
git commit -m "feat: swipe-to-delete on mobile todo items"
```

---

### Task 7: Floating add button

**Files:**
- Modify: `src/components/TodoPane.tsx`
- Modify: `src/components/TodoPane.module.css`
- Modify: `src/components/AddItemInput.module.css`

**Step 1: Hide inline AddItemInput on mobile**

Add to `src/components/AddItemInput.module.css`:

```css
@media (max-width: 767px) {
  .container {
    display: none;
  }
}
```

**Step 2: Add floating add button and mobile add input state to TodoPane**

In `TodoPane.tsx`, add a signal for the mobile add input:

```typescript
const [mobileAdding, setMobileAdding] = createSignal(false)
let mobileAddRef: HTMLInputElement | undefined
```

**Step 3: Add floating button and mobile input JSX**

After the existing `<Show when={props.selection.type !== 'tag'}>` block (the AddItemInput), add:

```tsx
<Show when={props.isMobile && props.selection.type !== 'tag'}>
  <Show when={mobileAdding()}>
    <div class={styles.mobileAddOverlay} onClick={() => setMobileAdding(false)}>
      <div class={styles.mobileAddSheet} onClick={(e) => e.stopPropagation()}>
        <AddItemInput listId={listIdForAdd()} ref={(el: HTMLInputElement) => { mobileAddRef = el }} />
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
```

Note: We need to also import `Show` (already imported) and `AddItemInput` (already imported).

**Step 4: Add FAB and mobile add sheet styles**

Add to `src/components/TodoPane.module.css`:

```css
.fab {
  display: none;
}

.mobileAddOverlay {
  display: none;
}

@media (max-width: 767px) {
  .fab {
    display: flex;
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 50%;
    background: var(--accent);
    color: var(--bg);
    border: none;
    font-size: 1.8rem;
    font-weight: 300;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
    z-index: 50;
    font-family: inherit;
    line-height: 1;
    padding-bottom: 0.15rem;
  }

  .fab:active {
    transform: scale(0.93);
  }

  .mobileAddOverlay {
    display: flex;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    align-items: flex-end;
    z-index: 60;
  }

  .mobileAddSheet {
    width: 100%;
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
    padding: 0.5rem 0;
  }

  .mobileAddSheet .container {
    display: block !important;
  }
}
```

Note: The `.mobileAddSheet .container` override is needed because AddItemInput's container is `display: none` on mobile. Inside the sheet, we need it visible. Since CSS Modules scopes `.container`, we'll need to handle this differently — use an inline style or a prop. Simpler approach: add a `forceShow` class.

Actually, the cleaner approach: don't hide AddItemInput via CSS. Instead, control its visibility via JSX. Change AddItemInput.module.css to NOT have the mobile hiding. Instead, in TodoPane.tsx, wrap the desktop AddItemInput in a `<Show when={!props.isMobile}>`:

```tsx
<Show when={!props.isMobile && props.selection.type !== 'tag'}>
  <AddItemInput listId={listIdForAdd()} ref={(el: HTMLInputElement) => { addInputRef = el }} />
</Show>
```

And remove the `@media` hide from AddItemInput.module.css (skip Step 1).

**Step 5: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 6: Test manually**

Run: `npm run dev`
- Phone mode in dev tools
- Navigate to a list: should see floating + button, no inline input
- Tap +: bottom sheet with input should appear, input focused
- Type and hit Enter: item added, sheet stays open for rapid entry
- Tap outside sheet: sheet dismisses
- Desktop mode: normal inline input, no + button

**Step 7: Commit**

```bash
git add src/components/TodoPane.tsx src/components/TodoPane.module.css src/components/AddItemInput.module.css
git commit -m "feat: floating add button with bottom sheet on mobile"
```

---

### Task 8: Mobile-friendly modals

**Files:**
- Modify: `src/components/Modal.module.css`

**Step 1: Make modals full-width and bottom-anchored on mobile**

Add to `src/components/Modal.module.css`:

```css
@media (max-width: 767px) {
  .overlay {
    padding-top: 0;
    align-items: flex-end;
  }

  .modal {
    max-width: 100%;
    max-height: 70vh;
    border-left: none;
    border-right: none;
    border-bottom: none;
    border-radius: 0;
  }

  .searchInput {
    font-size: 1rem;
    padding: 0.8rem 1rem;
  }

  .result {
    padding: 0.6rem 1rem;
    font-size: 0.95rem;
  }
}
```

**Step 2: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 3: Commit**

```bash
git add src/components/Modal.module.css
git commit -m "feat: bottom-anchored full-width modals on mobile"
```

---

### Task 9: Tap-to-edit on mobile

**Files:**
- Modify: `src/components/TodoItem.tsx`

On mobile, double-click doesn't exist. Change item title tap to start editing (single tap on the title text, not the whole row).

**Step 1: Add tap-to-edit handler on title span**

In `TodoItem.tsx`, update the title `<span>` to handle tap-to-edit. We need to distinguish between "tap checkbox" (toggle done) and "tap title" (edit).

Update the title span inside the `<Show when={!editing()}>` block:

```tsx
<span
  class={`${styles.title} ${props.item.done ? styles.titleDone : ''}`}
  onClick={(e) => {
    e.stopPropagation()
    startEdit()
  }}
>
  {props.item.title}
</span>
```

This means tapping the title starts editing on both mobile and desktop. Desktop still has double-click on the whole row as well. This is a reasonable UX for both.

**Step 2: Verify it builds**

Run: `npm run build`
Expected: clean build

**Step 3: Commit**

```bash
git add src/components/TodoItem.tsx
git commit -m "feat: tap title to edit on mobile"
```

---

### Task 10: Final verification and polish

**Files:**
- Modify: `src/index.css` (if needed)

**Step 1: Full build**

Run: `npm run build`
Expected: clean build

**Step 2: Manual testing checklist**

Run: `npm run dev`

Test at 375px width (iPhone SE) in browser dev tools:

- [ ] Lists view shows full-width sidebar
- [ ] Tapping a list drills into items view
- [ ] Back button returns to lists view
- [ ] Items have large touch targets (44px+ height)
- [ ] Tapping checkbox toggles done
- [ ] Swiping left reveals delete
- [ ] Swiping past threshold deletes
- [ ] Swiping less than threshold snaps back
- [ ] Floating + button is visible
- [ ] Tapping + opens bottom sheet with input
- [ ] Typing and Enter adds item
- [ ] Tapping outside sheet dismisses it
- [ ] Tapping item title starts inline edit
- [ ] / search opens bottom-anchored modal
- [ ] Status bar is hidden
- [ ] Desktop layout (>768px) is unchanged

Test at 768px width (iPad):

- [ ] Mobile layout active

Test at 769px width:

- [ ] Desktop layout active

**Step 3: Fix any issues found**

Address any visual or interaction issues discovered during testing.

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: mobile-friendly responsive layout complete"
```
