# Selective Exponential Backoff Retries — Overview

> **Mental Model:** Asking a busy chef *"is my pasta ready?"* (`GET`) and waiting `2s -> 4s -> 8s` between knocks, instead of yelling *"MAKE ME A PASTA!"* (`POST`) 4 times and paying for 4 plates.

## The Cheat Sheet

- **Only retry safe methods:** `GET`, `HEAD`, `OPTIONS` (and `PUT`/`DELETE` *only* if your backend guarantees idempotency).
- **Use RxJS 7+ `retry({ count, delay })`:** `retryWhen` is dead; long live `retry`.
- **Add Jitter:** Add `Math.random() * 500` to your `2^n * 1000` delay so 10,000 users don't retry at the exact same millisecond.
- **Bail early on non-retryables:** Return `throwError(() => error)` inside `delay` to abort immediately.

```ts
// The 10-second copy-paste pattern
retry({
  count: 3,
  delay: (err, attempt) =>
    isRetryable(err)
      ? timer(Math.min(2 ** attempt * 1000 + Math.random() * 500, 10_000))
      : throwError(() => err),
});
```

## Watch Out For
- **Total wait time:** 3 retries + backoff can easily exceed 30s. Cap your max delay!
- **Cold Observables:** `HttpClient` is cold, so re-subscribing fires a new request. Never put `shareReplay(1)` *before* `retry()`.
