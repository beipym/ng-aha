# `@defer` Structural Deferral — Quick-Look Cheatsheet

**Mental Model:** Leave your ski gear in the moving truck until it actually snows. `@defer` splits heavy components into lazy JS chunks automatically.

## Syntax
```html
@defer (on viewport; prefetch on idle) {
  <app-heavy-chart />
} @placeholder {
  <div>Placeholder</div>
} @loading (after 100ms) {
  <app-spinner />
} @error {
  <p>Failed to load.</p>
}
```

## Key Triggers
- **`on viewport`:** Loads when scrolled into view (`IntersectionObserver`). Needs `@placeholder` or `#ref`.
- **`on idle`:** Loads when browser main thread is idle (`requestIdleCallback`).
- **`on interaction` / `on hover`:** Loads when user clicks/hovers.
- **`prefetch on idle`:** Downloads early, renders only when main trigger fires.

## Watch Out
Don't reference the deferred component eagerly (e.g., `viewChild(HeavyComp)`) in the same file, or Angular can't code-split it!
