# Client-Side Log Aggregation (API Failure Forensics & Timings)

## 1. Mental Model: The Airplane Black Box

When a plane crashes, investigators don't ask the passengers what happened—they pull the **Black Box** (flight data recorder).

In Angular, when a user reports *"The dashboard froze and threw an error"*, `console.error()` only exists on *their* laptop, which they just closed. **Client-Side Log Aggregation** is your app's Black Box: it records structured JSON events (API timings, HTTP status, `X-Correlation-ID`, route, app version) into a small in-memory buffer and ships them in batches to your logging endpoint (Sentry, Datadog, or `/api/logs`).

---

## 2. How It Works Under the Hood

1. **Capture in the Outermost Interceptor:** Measure `performance.now()` before `next(req)` and in `finalize()` / `catchError()`.
2. **Enrich with Context:** Attach `correlationId`, `url` (stripped of sensitive query params!), `method`, `status`, `durationMs`, and `appVersion`.
3. **Buffer & Batch (`bufferTime`):** Never fire a `POST /api/logs` for every single log—you'll DDoS yourself. Buffer logs and flush every 5 seconds or 20 items.
4. **Flush on Tab Close (`navigator.sendBeacon`):** When the user closes the tab, normal `HttpClient` calls get killed by the browser. `navigator.sendBeacon('/api/logs', blob)` survives tab closure.

> **💡 Aha! #1: `0ms` vs `5000ms` Tells You *Where* It Failed**
> If an API call fails with `status: 0` in **`3ms`**, the user's browser blocked it (offline, CORS, or ad-blocker)—it never left the building. If it fails with `status: 0` in **`30,000ms`**, your server or proxy hung. Always log `durationMs`!

---

## 3. Show, Don't Just Tell

```typescript
export const telemetryInterceptor: HttpInterceptorFn = (req, next) => {
  // Never log the log-shipping endpoint itself!
  if (req.url.includes('/api/logs')) return next(req);

  const logger = inject(ClientLogService);
  const start = performance.now();
  const correlationId = req.headers.get('X-Correlation-ID') ?? 'none';

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      logger.record({
        level: 'error',
        event: 'http_failure',
        correlationId,
        method: req.method,
        url: req.url, // Note: sanitize tokens/PII before logging!
        status: err.status,
        durationMs: Math.round(performance.now() - start),
      });
      return throwError(() => err);
    })
  );
};
```

> **⚠️ Gotcha: Logging PII or Auth Tokens**
> Never log `req.headers` (contains `Authorization: Bearer ...`) or raw `req.body` (contains passwords/credit cards) to your log aggregator. Log **metadata** (status, duration, correlationId, sanitized path), not secrets.

---

## 4. Quick Comparison

| Shipping Method | Survives Tab Close? | Bandwidth Efficient? | Best For |
| :--- | :--- | :--- | :--- |
| **`console.log`** | ❌ Local only | N/A | Dev debugging only |
| **Immediate `http.post('/logs')`** | ❌ Killed on close | ❌ Chatty, slows app | Critical fatal crashes only |
| **Batched + `sendBeacon` on `pagehide`** | ✅ Yes | ✅ Yes | Production forensic telemetry |
