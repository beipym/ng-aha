# `NgZone.runOutsideAngular()`: Sneaking Past Angular's Overly Eager Security Guard

Imagine an airport security guard who **strips down and re-scans every passenger in the entire terminal** every time someone taps their foot. That's `Zone.js` in Angular.

`Zone.js` monkey-patches browser APIs (`addEventListener`, `setTimeout`, `requestAnimationFrame`, `Promise`). Every time an async event fires inside Angular's zone, `NgZone` notifies Angular: *"Hey, something happened! Run Change Detection across the component tree!"*

For a button click, that's great. For `mousemove`, `scroll`, or `requestAnimationFrame` firing **60–120 times per second**, that's a performance catastrophe. `NgZone.runOutsideAngular()` is your VIP backdoor: it lets you run high-frequency code **without** waking up the security guard.

---

## 1. How `runOutsideAngular()` Works Under the Hood

When you wrap code inside `this.ngZone.runOutsideAngular(() => { ... })`:

1. `Zone.js` temporarily switches the active zone from the **Angular Zone** to the **Root Zone** (the unpatched browser context).
2. Any event listeners (`addEventListener`), timers (`setTimeout`), or `requestAnimationFrame` registered **inside** that callback are bound to the Root Zone.
3. When those events fire later, `NgZone.onMicrotaskEmpty` does **not** emit, so Angular's `ApplicationRef.tick()` (Change Detection) **never runs**.

```typescript
private ngZone = inject(NgZone);
private el = inject(ElementRef);

ngOnInit() {
  // ✅ Listener is registered OUTSIDE Angular's zone
  this.ngZone.runOutsideAngular(() => {
    this.el.nativeElement.addEventListener('mousemove', (e: MouseEvent) => {
      // Runs 60+ times/sec with ZERO Angular Change Detection!
      this.el.nativeElement.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    });
  });
}
```

> **💡 Aha! #1: You only need `runOutsideAngular()` when *registering* the listener**
> You don't wrap the *body* of an existing Angular `(mousemove)` template binding. Template bindings like `(mousemove)="onMove($event)"` are **already** inside the Angular zone. To bypass CD, you must register the `addEventListener` (or `fromEvent` / `requestAnimationFrame`) *inside* `runOutsideAngular()`.

---

## 2. Edge Cases & Classic Dev Traps

### Trap A: Updating Bound Properties Outside the Zone
If you mutate a component property (`this.x = e.clientX`) inside `runOutsideAngular()`, **the template will NOT update** until something else (like a random click or HTTP call) triggers Change Detection.
- **Direct DOM manipulation** (`nativeElement.style...`, `Renderer2`, Canvas/WebGL) works immediately without CD.
- **Template bindings** (`{{ x }}`) will look "frozen" until you re-enter the zone with `NgZone.run()`.

### Trap B: Third-Party Libraries (Charts, Maps, Drag-and-Drop)
Libraries like D3, Three.js, Leaflet, or Chart.js attach their own `mousemove` / `wheel` / `requestAnimationFrame` listeners. If you initialize them normally inside `ngAfterViewInit()`, every animation frame triggers Angular Change Detection!

```typescript
ngAfterViewInit() {
  this.ngZone.runOutsideAngular(() => {
    // ✅ D3 / Chart.js / Three.js animations won't thrash Angular CD
    this.initHeavyCanvasLibrary();
  });
}
```

> **⚠️ Gotcha: Memory Leaks Still Apply!**
> Running outside Angular doesn't magically clean up `addEventListener`. Always pair it with `removeEventListener` in `DestroyRef.onDestroy()` (or use RxJS `fromEvent` + `takeUntilDestroyed()`).

---

## 3. When to Use (and Avoid) It

- **Use it for:** `scroll`, `mousemove`, `pointermove`, `touchmove`, `requestAnimationFrame` loops, WebSocket high-frequency streams, and 3rd-party canvas/map/chart libraries.
- **Avoid it for:** Normal clicks, form inputs, or apps already running **Zoneless** (`provideExperimentalZonelessChangeDetection()` / Angular 18+ zoneless), where `Zone.js` isn't patching events anyway.

---

## 4. Comparison: Inside Zone vs. `runOutsideAngular()`

| Behavior | Normal (Inside Angular Zone) | `NgZone.runOutsideAngular()` |
| :--- | :--- | :--- |
| **Triggers Change Detection?** | ✅ Yes, on every event | ❌ Never |
| **Template `{{ prop }}` updates?** | ✅ Immediately | ❌ Frozen until next CD |
| **Direct DOM / Canvas updates?** | ✅ Works (with CD overhead) | ✅ Works (zero CD overhead) |
| **Best for** | Clicks, inputs, HTTP | `scroll`, `mousemove`, `rAF`, 3rd-party libs |
