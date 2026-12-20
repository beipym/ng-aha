# Detaching from Change Detection — Quick-Look Cheatsheet

> **The Vibe:** `cdr.detach()` is putting on **Noise-Canceling Headphones**. Angular can run Change Detection 1,000 times a second, and your component won't hear a thing.

## The 3-Method Toolkit
- **`cdr.detach()`:** Unplugs the component + subtree from Angular's CD.
- **`cdr.detectChanges()`:** Manually flushes updates to the DOM **synchronously right now**.
- **`cdr.reattach()`:** Plugs the component back into normal CD.

## The High-Throughput Recipe
1. `this.cdr.detach()` in `ngOnInit()`.
2. Receive 1,000 updates/sec (ideally inside `ngZone.runOutsideAngular()`).
3. Call `this.cdr.detectChanges()` on a `setInterval` or `requestAnimationFrame` to batch-render!

## Classic Trap
- **`markForCheck()` does NOTHING on a detached view.** You *must* call `detectChanges()` or `reattach()`.
