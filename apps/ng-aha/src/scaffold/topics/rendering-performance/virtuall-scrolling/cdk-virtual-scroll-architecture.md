# CDK Virtual Scroll Architecture: The Conveyor Belt Stage Show

## 1. Mental Model First: The Conveyor Belt Stage Show

Imagine you're directing a play with **100,000 actors** in the cast. If you put all 100,000 actors on stage at once (`*ngFor`), the stage collapses and the fire marshal shuts you down (your browser tab crashes).

**CDK Virtual Scroll** is a **Conveyor Belt Stage Show**:
- The **`cdk-virtual-scroll-viewport`** is the **tiny stage window** the audience can actually see (say, 500px tall).
- **`*cdkVirtualFor`** is the **stage manager** who only puts ~15 actors on stage at a time—just enough to fill the window plus a few waiting in the wings.
- Behind the scenes, a giant invisible **spacer div** tricks the browser's scrollbar into thinking all 100,000 actors are standing in line, while `translateY(...)` slides the active 15 actors into the exact right spot.

---

## 2. Under the Hood: `cdk-virtual-scroll-viewport`, `*cdkVirtualFor`, and `itemSize` vs. `autosize`

1. **`cdk-virtual-scroll-viewport`**:
   - Measures its own height/width, listens to `scroll` events (outside `NgZone` for performance!), and calculates which slice of items (`ListRange`: `{ start, end }`) should be rendered.
   - Sets `min-height` / `height` on an internal spacer element (`cdk-virtual-scroll-spacer`) so the scrollbar thumb looks accurate.
2. **`*cdkVirtualFor`**:
   - Subscribes to the viewport's `renderedRangeStream` and only stamps `EmbeddedViewRef`s for the items in `[start, end]`.
   - Uses `transform: translateY(offsetPx)` on the content wrapper (`cdk-virtual-scroll-content-wrapper`) to position those 15 items at the right scroll offset.
3. **`itemSize` (Fixed Size) vs. `autosize` (Experimental Variable Size)**:
   - **`itemSize="50"` (`FixedSizeVirtualScrollStrategy`):** O(1) math! `totalHeight = items.length * 50`, `startIndex = Math.floor(scrollTop / 50)`. Blazingly fast, zero DOM measurements needed.
   - **`autosize` (`AutoSizeVirtualScrollStrategy` from `@angular/cdk-experimental/scrolling`):** Measures actual rendered DOM heights and averages them to estimate total height. Great for variable-height chat bubbles, but heavier and can cause scrollbar thumb jitter as estimates refine.

> **💡 Aha! #1: `cdk-virtual-scroll-viewport` MUST have an explicit height (or flex height)!**
> If you don't give `<cdk-virtual-scroll-viewport>` a CSS `height` (e.g., `height: 400px` or `flex: 1`), its height is `0px`, so it renders **0 items** and you'll stare at a blank screen wondering why Angular hates you.

> **💡 Aha! #2: `*cdkVirtualFor` supports `trackBy` and `templateCacheSize`!**
> Just like `*ngFor`, always pass `trackBy` if your data updates, and tune `templateCacheSize` (default `20`) to control how many off-screen DOM nodes CDK keeps in a recycling pool.

---

## 3. Show, Don't Just Tell: Code & Surprises

```html
<!-- ❌ TRAP: Missing height on viewport -> renders NOTHING! -->
<cdk-virtual-scroll-viewport itemSize="50">
  <div *cdkVirtualFor="let item of items">{{ item }}</div>
</cdk-virtual-scroll-viewport>

<!-- ✅ FIX: Explicit height + matching CSS item height -->
<cdk-virtual-scroll-viewport itemSize="50" class="viewport">
  <div *cdkVirtualFor="let item of items; trackBy: trackById" class="row">
    {{ item.name }}
  </div>
</cdk-virtual-scroll-viewport>
```

```css
.viewport {
  height: 500px; /* Required! */
  width: 100%;
}
.row {
  height: 50px; /* Must match itemSize="50" for FixedSize! */
}
```

> **⚠️ Gotcha: Mismatched `itemSize` and CSS `height`**
> If `itemSize="50"` but your `.row` CSS is `height: 60px`, the math drifts! By item #1,000, the viewport thinks you're at `50,000px` while the DOM is at `60,000px`, leaving a giant blank void at the bottom.

---

## 4. Quick Comparison Table

| Strategy | Math / Measurement | Performance | Best For |
| :--- | :--- | :--- | :--- |
| **`itemSize` (Fixed)** | $O(1)$ pure math | ⚡ Blazingly fast | Tables, logs, uniform lists |
| **`autosize` (Experimental)** | Measures DOM + averages | 🐢 Heavier (reflows) | Variable-height chat/feeds |
| **Standard `*ngFor`** | Renders all $N$ items | 💥 Crashes on large $N$ | Small lists (< 100 items) |
