# Detaching from Change Detection: Pulling the Plug for High-Throughput Batching

## 1. Mental Model First: Noise-Canceling Headphones

Even with `OnPush`, if you have a component receiving 1,000 WebSocket ticks per second (like a crypto order book or a live telemetry dashboard), Angular's Change Detection will still sweat trying to keep up.

`ChangeDetectorRef.detach()` is like putting on **Noise-Canceling Headphones**. You literally unplug the component (and its subtree) from Angular's Change Detection tree. Angular can scream and run `tick()` 10,000 times—this component won't hear a thing. When *you* are ready to batch-update the UI (say, once every 100ms), you either tap the glass (`detectChanges()`) or take the headphones off (`reattach()`).

---

## 2. Under the Hood: `detach()`, `detectChanges()`, and `reattach()`

- **`cdr.detach()`:** Clears the `LViewFlags.Attached` flag on the component's `LView`. Angular's top-down traversal **completely ignores** this view and its children—even if a parent is `Default` or `markForCheck()` is called!
- **`cdr.detectChanges()`:** Manually runs Change Detection **synchronously** on this detached view and its attached children.
- **`cdr.reattach()`:** Sets `LViewFlags.Attached` back on, plugging the component back into Angular's normal CD cycle.

> **💡 Aha! #1: `detach()` + `detectChanges()` lets you batch 1,000 updates into 1 render.**
> Update your component's properties as fast as you want (even mutating in-place!), and only call `cdr.detectChanges()` on a `setInterval(..., 100)` or `requestAnimationFrame`. Zero wasted DOM writes!

> **💡 Aha! #2: `markForCheck()` does NOTHING on a detached view.**
> If you're wearing noise-canceling headphones, someone yelling your name (`markForCheck()`) won't wake you up. You *must* use `detectChanges()` or `reattach()`.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
@Component({
  selector: 'app-ticker',
  template: `<p>Price: {{ price }} | Updates: {{ count }}</p>`
})
export class TickerComponent implements OnInit, OnDestroy {
  price = 0;
  count = 0;
  private cdr = inject(ChangeDetectorRef);
  private timerId?: number;

  ngOnInit() {
    // 1. Unplug from Angular's automatic CD
    this.cdr.detach();

    // 2. High-frequency data (e.g., 100x/sec) - zero DOM thrashing!
    // (Imagine this is a WebSocket stream)
    setInterval(() => {
      this.price = Math.random() * 100;
      this.count++;
    }, 10);

    // 3. Batch-render to the DOM only every 250ms (4fps)
    this.timerId = window.setInterval(() => {
      this.cdr.detectChanges();
    }, 250);
  }

  ngOnDestroy() {
    clearInterval(this.timerId);
    this.cdr.reattach(); // Clean up if needed
  }
}
```

> **⚠️ Gotcha: Don't forget `NgZone.runOutsideAngular()`!**
> `cdr.detach()` stops *this* component from rendering, **but** `setInterval` or WebSocket events inside `NgZone` will still trigger `ApplicationRef.tick()` on the *rest* of your app! For true high-throughput performance, wrap the high-frequency listener in `ngZone.runOutsideAngular(() => ...)` AND `cdr.detach()`.

---

## 4. When to Use vs. When to Avoid

- **Use `detach()`:** Live stock/crypto tickers, 60fps animations, massive data grids, or high-frequency WebSocket streams.
- **Avoid `detach()`:** Normal CRUD forms, standard dashboards, or anywhere `OnPush` + `async` pipe / Signals is already fast enough. Manual CD management is sharp—don't reach for it unless profiling proves you need it.

---

## 5. Quick Comparison Table

| Method | Plugged into CD? | Triggers Render? | Best Used For |
| :--- | :--- | :--- | :--- |
| **`detach()`** | ❌ No | No | Freezing a subtree during high-frequency updates |
| **`detectChanges()`** | (Works either way) | ✅ Yes (Sync, right now) | Batch-flushing a detached view to the DOM |
| **`reattach()`** | ✅ Yes | Next CD tick | Resuming normal Angular CD |
| **`markForCheck()`** | (Ignored if detached) | Next CD tick | Normal `OnPush` updates (not detached!) |
