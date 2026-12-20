# RxJS Queueing & Replay Flow (`BehaviorSubject`, `filter`, `take(1)`, `switchMap`)

## 1. Mental Model: The Airport Gate & Boarding Pass

Think of `BehaviorSubject<string | null>` as an **airport departure board** at Gate 42:
- `null` on the board means: *"Plane is still fueling. Sit down and wait."*
- A string (`"eyJhbG..."`) on the board means: *"Boarding now! Grab your pass and get on the plane."*

When a delayed passenger (`401` request) walks up to the gate:
1. They look at the board (`BehaviorSubject` immediately emits its current value upon subscription).
2. `filter(token => token !== null)` is them ignoring `"Fueling..."` and only standing up when a real boarding pass appears.
3. `take(1)` is them walking through the gate **once** and never coming back to listen to future announcements.
4. `switchMap(token => next(req))` is them handing over the new pass and actually boarding the retry flight.

---

## 2. How It Works Under the Hood

Why this exact quartet of operators? Every single one has a non-negotiable job:

1. **`BehaviorSubject<string | null>(null)`**: Unlike a plain `Subject`, a `BehaviorSubject` **holds state** and replays the latest value to late subscribers. If Request #3 arrives 2ms *after* the refresh already finished, `BehaviorSubject` still hands it the fresh token immediately.
2. **`filter((t): t is string => t !== null)`**: Blocks `null` emissions. While `isRefreshing` is `true`, the subject holds `null`, so waiting requests stay paused here.
3. **`take(1)`**: **Crucial!** Without `take(1)`, the Observable stays subscribed to `refreshTokenSubject` *forever*. Five minutes later, when the next token refresh happens, your old `GET /profile` request would **replay itself out of nowhere**. `take(1)` completes the inner stream immediately after receiving one token.
4. **`switchMap(token => next(clonedReq))`**: Maps the emitted token string into a new `Observable<HttpEvent<unknown>>` (the retried HTTP request).

> **💡 Aha! #1: Why `filter` + `take(1)` Order Matters**
> Always put `filter` **before** `take(1)`. If you write `take(1), filter(t => t !== null)`, and the current value is `null`, `take(1)` grabs `null`, completes the stream, `filter` drops `null`, and your HTTP request **completes silently without ever firing**.

---

## 3. Show, Don't Just Tell

Watch what happens with the wrong operator order vs. the right one:

```typescript
const token$ = new BehaviorSubject<string | null>(null);

// ❌ WRONG: take(1) before filter()
token$.pipe(
  take(1),
  filter((t): t is string => t !== null)
).subscribe({
  next: (t) => console.log('Got token:', t),
  complete: () => console.log('Completed! (Wait, nothing happened?!)')
});
// Output immediately:
// Completed! (Wait, nothing happened?!)

// ✅ RIGHT: filter() before take(1)
token$.pipe(
  filter((t): t is string => t !== null),
  take(1),
  switchMap((t) => {
    console.log('Retrying request with:', t);
    return of('200 OK');
  })
).subscribe(res => console.log('Result:', res));

// 50ms later, refresh finishes:
token$.next('new-jwt-123');
// Output:
// Retrying request with: new-jwt-123
// Result: 200 OK
```

> **⚠️ Gotcha: The Stale Token Trap**
> Suppose a refresh succeeded 10 minutes ago, so `refreshTokenSubject` still holds `'old-jwt'`. Now a *new* `401` happens. If Request #1 forgets to call `refreshTokenSubject.next(null)` *before* starting the refresh, Request #2 will subscribe, immediately receive `'old-jwt'`, `take(1)` will complete, and Request #2 will retry with the **expired** token!

---

## 4. Edge Cases & Performance

* **`switchMap` vs `mergeMap` vs `concatMap`:** Because `take(1)` guarantees the outer stream emits **at most once**, `switchMap`, `mergeMap`, and `concatMap` behave identically here. `switchMap` is the idiomatic choice.
* **Memory leaks:** `take(1)` auto-completes the subscription as soon as the token arrives. If the user navigates away and Angular cancels the HTTP observable before the token arrives, RxJS tears down the `filter`/`take(1)` subscription automatically.
* **Alternative (`shareReplay`):** Instead of `BehaviorSubject` + `isRefreshing`, you can store the in-flight `refresh$: Observable<string>` directly using `shareReplay(1)` and clear it in `finalize(() => this.refresh$ = null)`. Both are valid mutexes; `BehaviorSubject` is often easier to debug.

---

## 5. Quick Comparison

| Operator | Job in the Mutex Pattern | What Breaks If You Remove It |
| :--- | :--- | :--- |
| `BehaviorSubject(null)` | Holds current state (`null` = busy, `string` = ready) | Late subscribers miss the token |
| `filter(t => t !== null)` | Pauses waiters while refresh is in flight | Waiters retry with `null` as the Bearer token |
| `take(1)` | Unsubscribes after 1 retry | Old HTTP requests replay on *future* refreshes |
| `switchMap(t => next(...))` | Fires the retried HTTP request | You emit a raw token string instead of `HttpEvent` |
