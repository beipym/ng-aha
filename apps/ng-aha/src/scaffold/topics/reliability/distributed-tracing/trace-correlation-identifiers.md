# Trace & Correlation Identifiers (`X-Correlation-ID`, `X-Request-ID`, W3C `traceparent`)

## 1. Mental Model: The Baggage Tag vs. The Flight Leg

Imagine you fly from Tehran to Tokyo with a layover in Dubai.
- **`X-Correlation-ID` (or `trace-id`)** is the **baggage claim tag** strapped to your suitcase for the *entire* trip. Whether your bag is in Tehran, Dubai, or Tokyo, it has the same tag.
- **`X-Request-ID` (or `span-id`)** is the **boarding pass for one specific flight leg** (`Tehran -> Dubai`). The next leg (`Dubai -> Tokyo`) gets a *new* boarding pass.
- **W3C `traceparent`** is the **international standardized barcode** (`00-<trace-id>-<span-id>-<flags>`) that every airline and airport scanner on Earth already knows how to read.

Without these, when a user says *"Checkout broke!"*, your backend logs look like 10,000 strangers shouting in a dark room. With them, you grep one ID and see the exact story from Angular button click to PostgreSQL query.

---

## 2. How It Works Under the Hood

1. **Angular generates the IDs** in an outer `HttpInterceptorFn` (or at the start of a user action):
   - **`X-Correlation-ID`**: One UUID per *user journey/action* (e.g., clicking "Checkout" might fire 3 API calls—all 3 share the same `X-Correlation-ID`).
   - **`X-Request-ID`**: One fresh UUID per *individual HTTP attempt* (including retries!).
   - **`traceparent`** (W3C standard): `00-<32-hex-trace-id>-<16-hex-span-id>-01`.
2. **Backend echoes & propagates:** The API gateway logs it, passes it to microservices, and ideally echoes `X-Correlation-ID` back in the response headers so Angular can display it in an error toast (*"Error ref: `a1b2c3d4`"*).

> **💡 Aha! #1: `X-Request-ID` Changes on Retry; `X-Correlation-ID` Stays the Same**
> If `POST /pay` fails with `503` and retries once, **both** attempts share the same `X-Correlation-ID` (same user action), but each attempt gets its own `X-Request-ID` so you can tell Attempt #1 apart from Attempt #2 in the server logs.

---

## 3. Show, Don't Just Tell

```typescript
export const traceInterceptor: HttpInterceptorFn = (req, next) => {
  const correlationId = inject(TraceContextService).getCurrentCorrelationId();
  const requestId = crypto.randomUUID();
  const traceparent = buildW3CTraceparent(correlationId);

  const tracedReq = req.clone({
    setHeaders: {
      'X-Correlation-ID': correlationId,
      'X-Request-ID': requestId,
      'traceparent': traceparent,
    },
  });

  return next(tracedReq);
};

function buildW3CTraceparent(correlationId: string): string {
  const traceId = correlationId.replace(/-/g, '').padEnd(32, '0').slice(0, 32);
  const spanId = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `00-${traceId}-${spanId}-01`; // version-traceId-spanId-sampled
}
```

> **⚠️ Gotcha: CORS `Access-Control-Allow-Headers` Rejection**
> The moment you add `X-Correlation-ID` or `traceparent` to an Angular `HttpClient` request, the browser triggers a **CORS preflight (`OPTIONS`)** request. If your backend (or third-party API!) doesn't list `X-Correlation-ID, X-Request-ID, traceparent` in `Access-Control-Allow-Headers`, **every single API call will fail with a CORS error**. Always whitelist your trace headers on the server—and *never* attach them to third-party URLs (like S3 presigned URLs or Stripe) that you don't control!

---

## 4. Quick Comparison

| Header | Scope | Changes on Retry? | Standard? |
| :--- | :--- | :--- | :--- |
| **`X-Correlation-ID`** | Entire user flow / multi-call action | ❌ No (same flow) | De facto convention |
| **`X-Request-ID`** | Single HTTP request attempt | ✅ Yes (new per attempt) | De facto convention |
| **`traceparent`** | Distributed trace (`trace-id` + `span-id`) | `span-id` changes | ✅ W3C OpenTelemetry |
