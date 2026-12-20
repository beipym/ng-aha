# Hybrid Interoperability: The Bilingual Translator (`toSignal` & `toObservable`)

## 1. Mental Model First: The Bilingual Translator

Your Angular app speaks two languages: **RxJS** (streams over time: HTTP, WebSockets, `debounceTime`) and **Signals** (synchronous, glitch-free state).

**`toSignal()`** and **`toObservable()`** from `@angular/core/rxjs-interop` are your **Bilingual Translators**:
- `toSignal(obs$)` listens to an Observable and turns its latest emission into a Signal.
- `toObservable(sig)` watches a Signal and turns its changes into an Observable stream.

---

## 2. Under the Hood: Injection Context, Cancellation & Memory Safety

1. **`toSignal(obs$, options?)`:**
   - **Auto-unsubscribes** when the component/service is destroyed (via `DestroyRef`)! Zero `takeUntilDestroyed()` needed.
   - **Initial Value:** Observables don't always emit synchronously. Without `initialValue`, `toSignal(obs$)` has type `Signal<T | undefined>`! Pass `{ initialValue: [] }` (or `{ requireSync: true }` for `BehaviorSubject`) to avoid `undefined`.
   - **Injection Context:** Must be called in a constructor/field initializer (or pass `{ injector }`).
2. **`toObservable(sig, options?)`:**
   - Uses an **`effect()`** under the hood!
   - **Asynchronous & Batched:** Because it uses `effect()`, if you call `sig.set(1); sig.set(2);` synchronously, `toObservable(sig)` only emits **`2`**!

> **💡 Aha! #1: `toSignal()` subscribes IMMEDIATELY, not lazily!**
> Even if nobody reads the signal in a template, `toSignal(http.get(...))` fires the HTTP request right away.

> **💡 Aha! #2: `toObservable()` skips intermediate synchronous `.set()` calls!**
> Since it's backed by `effect()`, rapid synchronous updates coalesce into a single emission. Don't use `toObservable()` if you need every synchronous intermediate value.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
// ✅ Clean RxJS -> Signal (auto-unsubscribes on destroy!)
users = toSignal(this.http.get<User[]>('/api/users'), { initialValue: [] });

// ✅ Signal -> RxJS (great for debounceTime + switchMap!)
search = signal('');
results = toSignal(
  toObservable(this.search).pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(q => this.api.search(q)) // Cancels previous HTTP request!
  ),
  { initialValue: [] }
);
```

> **⚠️ Gotcha: Calling `toSignal()` inside `ngOnInit()`**
> `toSignal()` requires an **injection context**. Calling it inside `ngOnInit()` throws `NG0203` unless you pass `{ injector: this.injector }`. Always declare it as a **class field** or in the `constructor()`.

---

## 4. Quick Comparison Table

| Helper | Direction | Auto-Cleanup? | Sync or Async? |
| :--- | :--- | :--- | :--- |
| **`toSignal(obs$)`** | Observable → Signal | ✅ Yes (`DestroyRef`) | Subscribes immediately |
| **`toObservable(sig)`** | Signal → Observable | ✅ Yes (`effect` cleanup) | **Async** (batched via `effect()`) |
