# Micro-Templates & Structural Deferral: `@defer` (Lazy Loading on Autopilot)

Imagine you're moving into a new apartment. Instead of hauling your **entire** winter wardrobe, ski gear, and holiday decorations up 5 flights of stairs on Day 1, you leave them in the truck and only carry up the **bed and coffee maker**. You bring the ski gear up *only* when it actually snows.

That's `@defer`. It lets you wrap heavy components in your template and tell Angular: *"Don't even download this JavaScript bundle until the user scrolls near it, hovers over it, or the browser is bored."*

---

## 1. How `@defer` Works Under the Hood

`@defer` isn't just `*ngIf` hiding a component with `display: none`. It's **compiler-driven code splitting**:

1. Angular's compiler sees `@defer { <app-heavy-chart /> }` and **automatically splits** `HeavyChartComponent` (and its dependencies) into a separate lazy-loaded JS chunk.
2. On initial page load, that chunk is **not downloaded** and **not executed**.
3. When the trigger fires, Angular fetches the chunk, instantiates the component, and swaps it into the DOM.

```html
@defer (on viewport) {
  <app-heavy-chart [data]="chartData()" />
} @placeholder (minimum 200ms) {
  <div class="skeleton-box">Chart loading...</div>
} @loading (after 100ms; minimum 300ms) {
  <app-spinner />
} @error {
  <p>Chart failed to load. Blame the Wi-Fi.</p>
}
```

> **💡 Aha! #1: `@placeholder` vs `@loading`**
> - `@placeholder` shows **before** the trigger fires (and while fetching starts).
> - `@loading` shows **only while** the chunk is actively downloading.
> - Adding `after 100ms` to `@loading` prevents a jarring "flash of spinner" on fast connections!

---

## 2. Common Triggers: `on viewport` vs. `on idle`

### `on viewport`
Uses the browser's `IntersectionObserver` under the hood. The chunk is fetched and rendered **only when the `@placeholder` scrolls into view**.
- **Best for:** Below-the-fold content (comments, heavy charts, footers, product reviews).
- **Requirement:** You **must** have a `@placeholder` (or a template ref `#trigger`) so `IntersectionObserver` has a DOM element to watch!

### `on idle`
Uses `requestIdleCallback` (with a `setTimeout` fallback). Angular waits until the browser's main thread is idle after initial rendering, then fetches and renders the block.
- **Best for:** Non-critical UI that should be ready soon (chat widgets, secondary sidebars) without blocking First Contentful Paint (FCP).

> **⚠️ Gotcha: Eager imports break `@defer`!**
> If `HeavyChartComponent` is referenced *anywhere* else in the same file eagerly (e.g., in a `viewChild(HeavyChartComponent)` or another non-deferred template), Angular **cannot** code-split it. It will still render lazily, but the JS stays in the main bundle!

---

## 3. Prefetching: The Best of Both Worlds

You can separate **when to download** (`prefetch`) from **when to render** (`on`):

```html
<!-- Download when browser is idle, render ONLY when scrolled into view -->
@defer (on viewport; prefetch on idle) {
  <app-heavy-chart />
} @placeholder {
  <div class="h-64">Scroll to see chart</div>
}
```

> **💡 Aha! #2: Instant Perceived Performance**
> With `on viewport; prefetch on idle`, the JS is already cached by the time the user scrolls down, so the component snaps into place with **zero** network delay.

---

## 4. When to Use (and Avoid) `@defer`

- **Use it for:** Heavy third-party libraries (charts, rich-text editors, maps), below-the-fold sections, modals/drawers.
- **Avoid it for:** Above-the-fold hero content (hurts LCP), tiny components (the HTTP request overhead isn't worth saving 2KB), or content that needs to be indexed immediately by basic crawlers without hydration.

---

## 5. Comparison: `@defer` Triggers

| Trigger | How It Fires | Needs `@placeholder`? | Best Use Case |
| :--- | :--- | :--- | :--- |
| **`on viewport`** | `IntersectionObserver` sees it | Yes (or `#ref`) | Below-the-fold heavy sections |
| **`on idle`** | `requestIdleCallback` | Optional | Non-critical widgets (chat, analytics) |
| **`on interaction`** | Click / keydown on placeholder | Yes (or `#ref`) | Modals, accordions, edit modes |
| **`on hover`** | Mouseover / focusin | Yes (or `#ref`) | Tooltips, preview cards |
| **`on timer(5s)`** | After `5s` | Optional | Delayed promos, background panels |
