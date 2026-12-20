# Viewport Metrics & Buffering — Quick-Look Cheatsheet

> **The Vibe:** Laying train tracks ahead of a moving train. Too little track = white-screen derailment. Too much track = you're building half a continent.

## The Two Knobs
- **`minBufferPx` (default `100`):** "Panic threshold." When remaining off-screen buffer drops below this, CDK renders more items.
- **`maxBufferPx` (default `200`):** "Batch target." When CDK renders, it fills up to this many pixels ahead so it can chill for a bit.

## Golden Rules
- **`maxBufferPx` must be `>= minBufferPx`** (ideally `1.5x–2x` bigger).
- **Seeing white flashes on fast scroll?** Bump them up (e.g., `minBufferPx="400" maxBufferPx="800"`).
