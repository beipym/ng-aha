# Memory Lifecycle & Stream Teardown: Stop Hoarding Ghost DOM Nodes

Imagine checking out of a hotel, but you **leave your luggage in the room, keep the keycard, and leave the faucet running**. Eventually, the hotel runs out of rooms and floods.

In Angular, when a component is destroyed (`ngOnDestroy`), its DOM is removed—**unless** something still holds a reference to it (an unsubscribed RxJS stream, a `window` event listener, a global cache, or a circular reference). That creates **detached DOM nodes**: invisible zombie trees sitting in RAM forever.

---

## 1. `takeUntilDestroyed()`: The Modern Teardown Standard

Before Angular 16, you had to write the `private destroy$ = new Subject<void>()` boilerplate in every component. Now, `takeUntilDestroyed()` from `@angular/core/rxjs-interop` does it automatically.

```typescript
@Component({ ... })
export class LiveTickerComponent {
  private http = inject(HttpClient);

  constructor() {
    // ✅ Automatically unsubscribes when LiveTickerComponent is destroyed
    interval(1000).pipe(
      takeUntilDestroyed()
    ).subscribe(tick => console.log(tick));
  }
}
```

> **💡 Aha! #1: Calling `takeUntilDestroyed()` outside the constructor**
> `takeUntilDestroyed()` needs an **injection context** (like the constructor or field initializer). If you call it inside `ngOnInit()` or a click handler, you **must** pass `DestroyRef` explicitly:
> ```typescript
> private destroyRef = inject(DestroyRef);
>
> ngOnInit() {
>   this.stream$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
> }
> ```

---

## 2. The 4 Classic Memory Leak Culprits

### 1. Unsubscribed Streams & `window` Listeners
If `fromEvent(window, 'resize')` or `interval(1000)` isn't torn down, the callback's closure keeps `this` (the entire component + its DOM) alive forever.

### 2. Unbounded Caches (`Map` / `Set` / Arrays)
A service with `private cache = new Map<string, any>()` that never evicts entries will grow until the tab crashes.
- **Fix:** Use a bounded LRU cache, or `WeakMap` / `WeakSet` when keying by object references so garbage collection can still reclaim unused keys.

### 3. Detached DOM Nodes
Holding a reference to `ElementRef` or a DOM node in a service/closure *after* the component is removed from the DOM prevents the browser from garbage-collecting that entire DOM subtree.

### 4. Circular References in Closures / Callbacks
While modern JS Garbage Collectors handle simple circular object references (`a.ref = b; b.ref = a`), **closures** inside long-lived objects (like global event buses or `setInterval`) that capture `this` will pin the entire component graph in memory.

> **⚠️ Gotcha: `async` pipe & `toSignal()`**
> Both the `async` pipe in templates and `toSignal()` in components **automatically unsubscribe** when the component is destroyed. You don't need `takeUntilDestroyed()` with them!

---

## 3. Comparison: Teardown Strategies

| Strategy | Auto-Unsubscribes? | Needs Injection Context? | Best For |
| :--- | :--- | :--- | :--- |
| **`takeUntilDestroyed()`** | ✅ Yes | Yes (or pass `DestroyRef`) | Imperative `.subscribe()` calls |
| **`toSignal()`** | ✅ Yes | Yes (or pass `Injector`) | Bridging RxJS streams to Signals |
| **`async` pipe** | ✅ Yes | N/A (template-managed) | Direct template bindings |
| **`DestroyRef.onDestroy()`** | ✅ Yes | Yes (inject `DestroyRef`) | Cleaning up `addEventListener`, timers, 3rd-party libs |
