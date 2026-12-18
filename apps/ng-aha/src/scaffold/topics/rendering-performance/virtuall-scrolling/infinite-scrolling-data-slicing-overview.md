# Infinite Scrolling & Data Slicing — Quick-Look Cheatsheet

> **The Vibe:** A **Lazy Librarian** (`DataSource<T>`). The viewport (`CollectionViewer`) says *"User is looking at items 40–60,"* and the librarian only fetches that slice.

## The 3-Step Pattern
1. Extend `DataSource<T>` and implement `connect(collectionViewer)` + `disconnect()`.
2. Subscribe to `collectionViewer.viewChange` (emits `{ start, end }`).
3. Fetch missing pages/cursors (deduplicate with a `Set<number>`!), splice them into a `cachedData` array, and `.next()` your `BehaviorSubject`.

## Classic Traps
- **Emitting only the new page:** `*cdkVirtualFor` expects the **full** array (with `undefined` placeholders for unfetched items), not just the 20 new items.
- **Crashing on `undefined`:** While a page is loading, `item` is `undefined`. Use `@if (item) { ... } @else { <skeleton /> }`.
