# Reconciliation After Client-Side Timeouts (HTTP `0` / `504`)

## 1. Mental Model: The Dropped Phone Call at a Pizza Shop

You call a pizza shop, read your credit card number, and right as they say *"Okay, I'm hitting—"*, **the call drops** (HTTP `0` or `504 Gateway Timeout`).

Did they charge your card and put the pizza in the oven? Or did the call drop *before* they hit the button?

If you **blindly call back and place the order again**, you might end up with **two pizzas and two charges**. Instead, you call back and ask:
> *"Hey, I just got disconnected—did order `#4829` go through?"*

That's **Reconciliation**: when a mutating request fails with an **ambiguous** status (`0`, `504`, `502`, or client `TimeoutError`), you **poll a read-only status endpoint** using your `Idempotency-Key` (or `orderId`) instead of blindly retrying the `POST`.

---

## 2. How It Works Under the Hood

1. **Client sends `POST /api/payments`** with `Idempotency-Key: abc-123`.
2. **Ambiguous Failure occurs:**
   - `status === 0`: Network dropped, CORS/proxy cut off, or browser offline.
   - `status === 504`: Gateway/Load Balancer timed out waiting for the backend, *even though the backend might still be finishing the transaction!*
   - `TimeoutError`: RxJS `timeout(10000)` fired on the client.
3. **Switch to Reconciliation (`GET /api/payments/status?key=abc-123`):**
   - Poll every 2–3 seconds (with a max attempt limit, e.g. 5 tries).
   - If status is `COMPLETED` → Treat as success!
   - If status is `PENDING` → Keep polling.
   - If status is `NOT_FOUND` or `FAILED` → Now you *know* it didn't go through; safe to let the user retry.

> **💡 Aha! #1: `504 Gateway Timeout` Means "I Stopped Listening," Not "I Stopped Working"**
> Nginx/Cloudflare/ALB often has a 30s–60s timeout. If your backend payment processor takes 35s, the gateway returns `504` to Angular at 30s, **while the backend finishes charging the card at 35s**. Blindly retrying `POST` is a classic production incident.

---

## 3. Show, Don't Just Tell

```typescript
submitPayment(payload: PaymentDto): Observable<PaymentStatus> {
  const key = this.getOrCreateKey();

  return this.http.post<PaymentStatus>('/api/payments', payload, {
    headers: { 'Idempotency-Key': key }
  }).pipe(
    timeout(15_000),
    catchError((err) => {
      const isAmbiguous =
        err.name === 'TimeoutError' ||
        err.status === 0 ||
        err.status === 502 ||
        err.status === 504;

      if (isAmbiguous) {
        // Don't blindly retry POST! Ask the server what happened.
        return this.reconcilePayment(key);
      }
      return throwError(() => err);
    })
  );
}

private reconcilePayment(key: string): Observable<PaymentStatus> {
  return timer(0, 2000).pipe( // Poll immediately, then every 2s
    switchMap(() => this.http.get<PaymentStatus>(`/api/payments/status/${key}`)),
    filter((res) => res.state === 'COMPLETED' || res.state === 'FAILED'),
    take(1),
    timeout(12_000) // Give up polling after 12s and show "Check your email/orders"
  );
}
```

> **⚠️ Gotcha: Polling Forever on a Dead Network**
> If the user's Wi-Fi is completely off (`status === 0`), `reconcilePayment` will also fail with `status === 0`. Wrap the polling `http.get` in `retry({ count: 3, delay: 2000 })` or check `navigator.onLine` so you don't crash on the first poll.

---

## 4. Quick Comparison

| Failure Type | Meaning | Action |
| :--- | :--- | :--- |
| **`400` / `422` / `402`** | Server rejected it | **Stop.** Show error to user, clear key. |
| **`503` (Service Unavailable)** | Server is overloaded, didn't process | **Retry `POST`** with same `Idempotency-Key`. |
| **`0` / `504` / `TimeoutError`** | Outcome unknown! | **Reconcile** via `GET /status/:key` polling. |
