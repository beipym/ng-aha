# Non-Retryable vs. Retryable Classifications (`0/503/429` vs. `POST` & `403`)

## 1. The Mental Model: The Bouncer vs. The Broken Intercom

Imagine trying to get into a club:
- **Retryable (`0`, `502`, `503`, `504`, `429`):** The intercom crackles with static (`0` = network drop), or the bouncer says, *"Hold on, we're at capacity, ask again in a minute"* (`429`/`503`). Waiting and trying again actually makes sense.
- **Non-Retryable (`400`, `401`, `403`, `404`, `422`):** The bouncer looks at your ID, laughs, and says, *"You're banned (`403`)"* or *"You're not on the list (`404`)."* Asking the exact same question 3 more times won't change the answer—it just makes you annoying.

---

## 2. The Classification Matrix

| Status Code | Meaning | Retryable? | Why? |
| :--- | :--- | :--- | :--- |
| **`0`** | Network error / CORS / Offline | **Yes** (with caution) | Client-side drop or flaky Wi-Fi; might recover. |
| **`408`** | Request Timeout | **Yes** | Server didn't finish in time; transient. |
| **`429`** | Too Many Requests | **Yes** (honor `Retry-After`) | Rate-limited; wait longer before retrying. |
| **`500`** | Internal Server Error | **Maybe / Usually No** | Often a deterministic bug (null pointer). Retrying can hammer a crashing server. |
| **`502 / 503 / 504`** | Bad Gateway / Unavailable / Gateway Timeout | **Yes** | Load balancer/upstream hiccup or rolling deploy. |
| **`400 / 422`** | Bad Request / Validation Error | **No** | Your payload is broken. Fix the form, don't retry. |
| **`401`** | Unauthorized | **No** (unless refreshing token) | Handled by an auth-refresh flow, not blind `retry()`. |
| **`403`** | Forbidden | **No** | You lack permissions. Retrying is futile. |
| **`404`** | Not Found | **No** | The resource isn't there. |

---

## 3. Writing a Bulletproof `isRetryable` Predicate

```ts
import { HttpErrorResponse, HttpRequest } from '@angular/common/http';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const RETRYABLE_STATUSES = new Set([0, 408, 429, 502, 503, 504]);

export function shouldRetry(req: HttpRequest<unknown>, error: unknown): boolean {
  // 1. Only retry actual HTTP errors
  if (!(error instanceof HttpErrorResponse)) {
    return false;
  }

  // 2. Never retry mutations (POST, PATCH, etc.) unless explicitly opted in
  if (!SAFE_METHODS.has(req.method)) {
    return false;
  }

  // 3. Check status code
  return RETRYABLE_STATUSES.has(error.status);
}
```

> **💡 Aha! #1: Status `0` is a shapeshifter!**
> In Angular, `error.status === 0` doesn't *just* mean "user is offline." It also fires for **CORS errors**, **SSL cert failures**, and **ad-blockers**. Retrying a CORS error 3 times won't fix CORS, but since `0` is also flaky mobile Wi-Fi, 1–2 quick retries on `GET` is usually worth it.

> **⚠️ Gotcha: Retrying `401` in the wrong order**
> If you have both a `retryInterceptor` and an `authRefreshInterceptor`, **never** let `retryInterceptor` retry `401`. Let `authRefreshInterceptor` catch `401`, refresh the JWT once, and replay the request.

---

## 4. Opting In for Specific `POST` Requests

Sometimes a `POST` *is* safe to retry—like `POST /api/search` (a complex query sent in a body) or a payment with an `Idempotency-Key`. Use Angular's `HttpContext`!

```ts
export const ALLOW_RETRY = new HttpContextToken<boolean>(() => false);

// In your service:
this.http.post('/api/search', filters, {
  context: new HttpContext().set(ALLOW_RETRY, true),
});

// In shouldRetry():
const isSafe = SAFE_METHODS.has(req.method) || req.context.get(ALLOW_RETRY);
```

> **💡 Aha! #2: `HttpContext` beats custom headers!**
> Unlike custom headers (e.g., `X-Allow-Retry: true`), `HttpContext` never leaves the browser, never triggers a CORS preflight (`OPTIONS`) request, and is 100% type-safe.
