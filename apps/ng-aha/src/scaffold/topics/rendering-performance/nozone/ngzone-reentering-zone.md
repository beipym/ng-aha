# Re-entering the Zone (`NgZone.run()`): Waking Angular Up When It Actually Matters

So you used `NgZone.runOutsideAngular()` to dodge 60fps Change Detection during a drag-and-drop or scroll. Awesome! Your app is silky smooth.

Now the user **drops the item** or **crosses a scroll threshold**, and you actually *want* Angular to update the UI (`showBackToTop = true` or `droppedItem = item`). If you just set `this.showBackToTop = true` while still outside the zone, Angular stays fast asleep.

`NgZone.run()` is the **airhorn** you blow to wake Angular up for that one finalized UI update.

---

## 1. How `NgZone.run()` Works Under the Hood

When you call `this.ngZone.run(() => { ... })`:

1. `Zone.js` switches the active execution context back into the **Angular Zone**.
2. Your callback runs (mutating component state, updating signals/properties, etc.).
3. When the callback finishes and the microtask queue empties, `NgZone` emits `onMicrotaskEmpty`, which triggers Angular's **Change Detection** (`ApplicationRef.tick()`).

```typescript
private ngZone = inject(NgZone);
showBackToTop = false;

ngOnInit() {
  this.ngZone.runOutsideAngular(() => {
    window.addEventListener('scroll', () => {
      const shouldShow = window.scrollY > 300;

      // ✅ Only wake Angular up when the boolean ACTUALLY flips!
      if (shouldShow !== this.showBackToTop) {
        this.ngZone.run(() => {
          this.showBackToTop = shouldShow;
        });
      }
    });
  });
}
```

> **💡 Aha! #1: Guard before you `run()`!**
> Never call `this.ngZone.run()` unconditionally inside a `scroll` or `mousemove` handler—that defeats the entire purpose of `runOutsideAngular()`. Always check `if (newValue !== oldValue)` first so you only re-enter the zone on state transitions.

---

## 2. Edge Cases & Classic Dev Traps

### Trap A: `NgZone.run()` vs. `ChangeDetectorRef.detectChanges()`
- `NgZone.run()` triggers a **full application-wide** Change Detection cycle (top-down from `ApplicationRef`).
- `ChangeDetectorRef.detectChanges()` runs Change Detection **only** on the current component and its children.
- If you only need to update the current component's template, `cdr.detectChanges()` is even faster than `ngZone.run()`.

### Trap B: Signals Inside `runOutsideAngular()`
> **⚠️ Gotcha: Signals don't bypass Zone-based CD!**
> In a Zone-based Angular app, updating a `signal()` while outside the zone marks the view dirty, but **Angular still won't schedule a tick** until `NgZone.run()` (or another zoned event) fires! (In **Zoneless** Angular, signals schedule their own tick automatically.)

---

## 3. When to Use (and Avoid) `NgZone.run()`

- **Use it for:** Finalizing a drag-and-drop, crossing a scroll threshold, or receiving a callback from a 3rd-party library (e.g., a Google Maps `markerClick` or WebSocket message initialized outside the zone).
- **Avoid it for:** Every frame of an animation, or inside `OnPush` components where `cdr.markForCheck()` / `cdr.detectChanges()` is cleaner.

---

## 4. Comparison: `NgZone.run()` vs. `cdr.detectChanges()`

| Feature | `NgZone.run()` | `cdr.detectChanges()` |
| :--- | :--- | :--- |
| **Scope of CD** | Entire app (top-down) | Current component & children only |
| **Enters Angular Zone?** | ✅ Yes | ❌ No (runs CD synchronously) |
| **Best for** | General state updates affecting multiple components | Localized, high-performance component updates |
