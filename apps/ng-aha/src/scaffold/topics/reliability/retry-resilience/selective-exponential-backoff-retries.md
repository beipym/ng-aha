# Selective Exponential Backoff Retries (`retry({ count, delay })` on Safe Requests)

## 1. The Mental Model: Knocking on a Busy Chef's Door

Imagine you're at a chaotic restaurant. You walk up to the kitchen door and ask, *"Hey, is my pasta ready?"* (a `GET` request—asking costs nothing and doesn't cook a second plate).

The chef yells, *"NOT YET, GIVE ME A SEC!"*

What do you do?
- **Bad Retry (Immediate `retry(3)`):** You slam the door open 3 times in 0.001 seconds: *"NOW? NOW? NOW?"* Congratulations, you just DDoS'd the chef.
- **Blind Retry on `POST`:** You yell, *"MAKE ME A PASTA!"* (`POST /orders`), the door jams, so you yell it 3 more times. Now you're paying for 4 plates of pasta.
- **Selective Exponential Backoff:** You only re-ask *"is it ready?"* (`GET`, `HEAD`, `OPTIONS`—safe/idempotent), and you wait **1 second**, then **2 seconds**, then **4 seconds** (plus a tiny bit of random jitter so you and 500 other hungry customers don't knock at the exact same millisecond).

That's `retry({ count, delay })` in RxJS 7+: polite, patient, and strictly for requests that won't accidentally charge someone's credit card twice.

---

## 2. How `retry({ count, delay })` Works Under the Hood

In RxJS 7+, `retryWhen` was deprecated in favor of `retry(config)`. When you pass a `delay` function:

```ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { retry, timer, throwError } from 'rxjs';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  // 1. Gatekeeper: Never blindly retry mutations!
  if (!SAFE_METHODS.has(req.method)) {
    return next(req);
  }

  return next(req).pipe(
    retry({
      count: 3,
      delay: (error: HttpErrorResponse, retryCount: number) => {
        // retryCount starts at 1 on the first failure
        // 2^1 * 1000 = 2000ms, 2^2 * 1000 = 4000ms, 2^3 * 1000 = 8000ms
        const baseDelay = Math.pow(2, retryCount) * 1000;
        const jitter = Math.random() * 500; // 0-500ms random spread
        const waitMs = baseDelay + jitter;

        console.log(`Attempt #${retryCount} failed (${error.status}). Waiting ${Math.round(waitMs)}ms...`);
        return timer(waitMs);
      },
    })
  );
};
```

### What RxJS Actually Does:
1. `next(req)` emits an `error` notification.
2. `retry` catches it and checks `retryCount <= count`.
3. If yes, it calls `delay(error, retryCount)`, which **must return an `ObservableInput`** (usually `timer(ms)` or `throwError(() => error)`).
4. **If `delay` returns `timer(ms)`:** RxJS waits for `timer` to emit, then **re-subscribes** to `next(req)` (which fires a brand-new `HttpClient` XHR/fetch call).
5. **If `delay` returns `throwError(() => error)`:** RxJS aborts retrying immediately and forwards the error downstream.

> **💡 Aha! #1: `HttpClient` Observables are cold!**
> Every time `retry` re-subscribes to `next(req)`, Angular's `HttpClient` executes a fresh HTTP request. If `next(req)` were a hot `Subject` or `shareReplay(1)` stream, retrying would just replay the cached error!

---

## 3. Adding Jitter & `Retry-After` Respect

If 10,000 users hit your API when it's recovering from a hiccup, pure exponential backoff (`2s, 4s, 8s`) means all 10,000 users retry in synchronized waves—a **thundering herd**.

- **Full Jitter:** Randomize between `0` and `baseDelay`, or add `0–25%` random noise.
- **`Retry-After` Header:** If the server sends `429 Too Many Requests` with `Retry-After: 12`, honor it instead of guessing!

```ts
const retryAfter = error.headers?.get('Retry-After');
const serverWaitMs = retryAfter ? Number(retryAfter) * 1000 : null;
const waitMs = serverWaitMs ?? (Math.pow(2, retryCount) * 1000 + Math.random() * 500);
```

> **⚠️ Gotcha: `resetOnSuccess: true` (Default is `false`!)**
> For single-shot `HttpClient` calls, each request completes after 1 emission, so `resetOnSuccess` doesn't matter. **However**, if you ever use `retry` on a long-lived stream (like a WebSocket or SSE), `resetOnSuccess: false` means `count: 3` is a *lifetime* budget, not 3 retries per disconnect!

---

## 4. Edge Cases, Performance & Security

- **Cancellation / Navigation:** If the user navigates away and `takeUntilDestroyed()` or `switchMap` unsubscribes during the `timer(waitMs)` phase, RxJS cancels the timer cleanly. No zombie requests!
- **Timeout Stacking:** If each request has a 10s timeout and you retry 3 times with `2s + 4s + 8s` backoff, the user could wait **44 seconds** before seeing an error. Always cap `waitMs` (e.g., `Math.min(waitMs, 10_000)`) or wrap the whole pipeline in a total `timeout()`.
- **Idempotency Keys:** Need to retry a `POST` (e.g., payment)? Don't just add `POST` to `SAFE_METHODS`. Generate a UUID `Idempotency-Key` header *once* before `retry()`, so the server deduplicates retries.

---

## 5. Quick Comparison

| Strategy | Formula (Attempt `n`) | Thundering Herd Risk | Best For |
| :--- | :--- | :--- | :--- |
| **Immediate** | `0ms` | Extreme (DDoS) | Almost nothing in HTTP |
| **Fixed Delay** | `1000ms` | High | Simple internal polling |
| **Exponential Backoff** | `2^n * 1000ms` | Medium | Single-client resilience |
| **Exponential + Jitter** | `2^n * 1000ms + rand()` | Low | **Production SPAs** |
