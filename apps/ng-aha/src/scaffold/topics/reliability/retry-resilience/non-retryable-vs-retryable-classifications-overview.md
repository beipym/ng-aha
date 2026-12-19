# Non-Retryable vs. Retryable Classifications — Overview

> **Mental Model:** If the bouncer says *"hold on, we're full"* (`429`/`503`), wait and ask again. If the bouncer says *"you're banned"* (`403`), asking 3 more times won't get you in.

## The Cheat Sheet

- **Retryable (`0`, `408`, `429`, `502`, `503`, `504`):** Transient network/server hiccups.
- **Non-Retryable (`400`, `401`, `403`, `404`, `422`):** Client bugs, bad payloads, or permission denials.
- **Mutations (`POST`, `PUT`, `PATCH`, `DELETE`):** **Do not retry** by default. Duplicate charges/records are way worse than an error toast.
- **Need to retry a `POST` (e.g. search)?** Use `HttpContextToken` (`ALLOW_RETRY`), never a custom HTTP header (avoids CORS preflights).

```ts
const RETRYABLE = new Set([0, 408, 429, 502, 503, 504]);
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

const canRetry = SAFE.has(req.method) && RETRYABLE.has(err.status);
```
