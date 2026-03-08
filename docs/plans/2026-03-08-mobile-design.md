# Mobile-Friendly View Design

## Goal

Make todui-web usable on phones by adding responsive CSS and minimal JS for touch interactions. Things app-inspired drill-down navigation. No new components beyond what's needed for touch gestures.

## Approach

CSS-only responsive via `@media (max-width: 768px)` on existing CSS modules. A `mobileView` signal in App.tsx controls which view is visible. Existing components gain responsive styles; desktop layout unchanged.

## Navigation

Two views controlled by `mobileView: 'lists' | 'items'` signal:

- **Lists view** (default): Sidebar renders full-width. Tapping a list/tag sets selection and switches to items view.
- **Items view**: TodoPane renders full-width. Back arrow in header returns to lists view.

Instant switch, no transition animation.

## Item Interactions

- **Tap checkbox**: Toggle done. Checkbox touch target min 44px.
- **Swipe left**: Reveals red "delete" button. CSS transform on item row, touch event handlers (touchstart/touchmove/touchend) track horizontal gesture. Release past threshold triggers delete, otherwise snaps back.
- **Tap item title**: Start inline edit (replaces desktop double-click).

## Add Item

Floating `+` button, fixed bottom-right. Tap reveals add input sliding up from bottom. Enter submits, Escape/blur dismisses.

## Layout Changes at 768px Breakpoint

- **Sidebar**: Full width, no border-right
- **TodoPane**: Full width, back button in header
- **Title bar**: Compact — smaller text, sync status as colored dot only
- **StatusBar**: Hidden (keyboard hints irrelevant on mobile)
- **Modals**: Full-width, anchored to bottom instead of vertically centered
- **TodoItem rows**: Taller padding (min 44px height), larger checkboxes (20px)
- **AddItemInput**: Hidden (replaced by floating + button)

## What Stays the Same

- All store/document/sync/persistence code
- Same component files with responsive CSS additions
- Desktop layout completely unchanged above 768px
- Same Automerge CRDT, same WebSocket sync

## Files Modified

- `src/App.tsx` — add `mobileView` signal, `useIsMobile()` hook, pass props
- `src/App.module.css` — media queries for layout switching
- `src/components/Sidebar.tsx` — accept `onDrillDown` callback for mobile nav
- `src/components/Sidebar.module.css` — full-width mobile styles
- `src/components/TodoPane.tsx` — back button, hide keyboard handler on mobile
- `src/components/TodoPane.module.css` — full-width mobile styles
- `src/components/TodoItem.tsx` — swipe-to-delete touch handlers, tap-to-edit
- `src/components/TodoItem.module.css` — larger touch targets, swipe reveal styles
- `src/components/AddItemInput.module.css` — hidden on mobile
- `src/components/StatusBar.module.css` — hidden on mobile
- `src/components/Modal.module.css` — full-width bottom-anchored on mobile
- `src/index.css` — viewport meta tag (already in index.html)

## New Code

- `src/lib/useIsMobile.ts` — `createSignal`-based media query hook
- Floating add button (inline in TodoPane or small new component)
- Touch swipe handler (inline in TodoItem)
