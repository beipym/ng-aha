# Viewport Metrics & Buffering: The Runway Ahead of the Train

## 1. Mental Model First: Laying Track Ahead of a Moving Train

Imagine a cartoon train speeding down the tracks while a crew furiously lays down wooden rails right in front of it.
- If they only lay **10 pixels** of track ahead (`minBufferPx` too small), the slightest scroll flick sends the train flying off the rails into **blank white space** before Angular can render the next batch.
- If they lay **10,000 pixels** of track ahead (`maxBufferPx` too huge), they're building half a continent's worth of DOM nodes—defeating the entire point of virtual scrolling!

**`minBufferPx`** and **`maxBufferPx`** are your track-laying thresholds.

---

## 2. Under the Hood: How `minBufferPx` and `maxBufferPx` Work

CDK Virtual Scroll doesn't re-render on *every single pixel* you scroll. Instead, it renders a **buffer** above and below the visible viewport:

- **`minBufferPx` (default: `100`):** The minimum amount of pre-rendered content (in pixels) that must exist *outside* the visible viewport (top and bottom).
  - As soon as you scroll close enough to the edge that the remaining buffer drops **below `minBufferPx`**, CDK triggers a new render!
- **`maxBufferPx` (default: `200`):** When CDK *does* trigger that new render, it doesn't just render `minBufferPx`—it renders all the way up to `maxBufferPx` ahead so it doesn't have to re-render again on the very next scroll event.

> **💡 Aha! #1: `maxBufferPx` MUST be `>= minBufferPx`!**
> If `maxBufferPx` is smaller than `minBufferPx`, CDK will re-render on *every single scroll frame* because the buffer immediately drops below `minBufferPx` again.

> **💡 Aha! #2: Fast scrolling vs. Heavy rows**
> If your rows are **heavy** (complex components, images) and users flick-scroll fast, bump `minBufferPx="400"` and `maxBufferPx="800"` to eliminate white flashes. If your rows are **super light** text, the defaults (`100` / `200`) keep DOM size tiny.

---

## 3. Show, Don't Just Tell: Code & Surprises

```html
<!-- Viewport is 500px tall, each item is 50px (10 visible items) -->
<cdk-virtual-scroll-viewport
  itemSize="50"
  minBufferPx="250"
  maxBufferPx="500"
  class="viewport">
  <div *cdkVirtualFor="let item of items" class="row">{{ item }}</div>
</cdk-virtual-scroll-viewport>
```

What's actually in the DOM at `scrollTop = 1000px`?
- Visible window: `1000px` to `1500px` (10 items).
- Plus up to `500px` (`maxBufferPx`) above and `500px` below = **~30 items** in the DOM.
- You can scroll `250px` (`500 - 250`) before CDK even *thinks* about touching the DOM again!

> **⚠️ Gotcha: `maxBufferPx` too large = sluggish initial render**
> Setting `minBufferPx="2000" maxBufferPx="4000"` on a 50px-item list forces Angular to render ~170 DOM nodes on boot. Always tune based on `viewportHeight` and `itemSize`.

---

## 4. Quick Comparison Table

| Setting | Default | Too Small | Too Large | Sweet Spot |
| :--- | :--- | :--- | :--- | :--- |
| **`minBufferPx`** | `100px` | White flash on fast scroll | Triggers late? No, wastes DOM | `0.5x – 1x` viewport height |
| **`maxBufferPx`** | `200px` | Re-renders every scroll frame | Bloats DOM, slow boot | `1.5x – 2x` `minBufferPx` |
