# Idempotency Key Strategies (Generating & Persisting `Idempotency-Key` UUIDs)

## 1. Mental Model: The Coat Check Ticket

Imagine you hand your jacket to a coat check attendant and get ticket `#4829`. Five minutes later, the power flickers, you forget if you already handed it over, and you walk up waving ticket `#4829` again.

If you **generate a brand-new ticket** every time you ask, the attendant thinks you're checking a *second* jacket (double charge!). If you **keep waving the same ticket `#4829`**, the attendant looks at their rack and says: *"Oh, `#4829` is already hung up. Here's your exact receipt from earlier—no second charge."*

An **`Idempotency-Key`** (usually a UUIDv4) is that coat check ticket for mutating HTTP requests (`POST`, `PATCH`, `DELETE`).

---

## 2. How It Works Under the Hood

1. **Generate Once per User Intent:** Create `crypto.randomUUID()` when the user *initiates* an action (e.g., opens the checkout form or clicks "Pay" for a specific cart state)—**never** inside an `HttpInterceptor` retry loop!
2. **Persist Across Retries & Reloads:** Store the key in `sessionStorage` (keyed by action/cart ID) or component/store state so if the network drops or the user hits F5 mid-flight, the **same** key is reused.
3. **Server Deduplication:** The backend stores `(Idempotency-Key, request_hash) -> response` in Redis/DB for 24h.
   - Same key + same payload = returns cached `200/201` without re-executing.
   - Same key + *different* payload = returns `422/409` (prevents accidental key reuse!).
4. **Rotate on Success (or Intentional New Action):** Once the request succeeds (or the user edits the cart), clear/regenerate the key.

> **💡 Aha! #1: Never Generate `Idempotency-Key` Inside an Interceptor's `retry()`**
> If you put `req.clone({ setHeaders: { 'Idempotency-Key': crypto.randomUUID() } })` *inside* an interceptor that retries on `503`, every retry gets a **new** UUID. Congratulations—you just built a double-charge machine. Generate it in the **service/action layer** before `HttpClient` ever sees it.

---

## 3. Show, Don't Just Tell

```typescript
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private http = inject(HttpClient);
  private readonly STORAGE_KEY = 'pending_payment_idempotency_key';

  getOrCreateKey(): string {
    let key = sessionStorage.getItem(this.STORAGE_KEY);
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem(this.STORAGE_KEY, key);
    }
    return key;
  }

  submitPayment(payload: PaymentDto): Observable<PaymentResult> {
    const idempotencyKey = this.getOrCreateKey();

    return this.http.post<PaymentResult>('/api/payments', payload, {
      headers: { 'Idempotency-Key': idempotencyKey }
    }).pipe(
      // Safe to retry! Same key is reused on every attempt.
      retry({ count: 2, delay: 1000 }),
      tap(() => {
        // Success! Burn the ticket so the next payment gets a fresh one.
        sessionStorage.removeItem(this.STORAGE_KEY);
      })
    );
  }
}
```

> **⚠️ Gotcha: The "Edited Cart, Same Key" Trap**
> Suppose a user's payment fails with `402 Card Declined`, they go back, **add another item** to their cart, and hit Pay again. If you didn't clear/rotate the `Idempotency-Key` when the cart changed, the server sees the old key + new payload and rejects it with `422 Unprocessable Entity` (payload mismatch). Tie the key to a **cart/intent hash**, or clear it on any `4xx` business error.

---

## 4. Edge Cases, Security & Performance

* **`crypto.randomUUID()`:** Built into all modern browsers (and Node 19+)—no need to bundle `uuid` just for v4.
* **`sessionStorage` vs `localStorage`:** Prefer `sessionStorage` so a key doesn't haunt a different tab, unless you specifically need cross-tab recovery.
* **4xx vs 5xx Rotation:** Clear the key on `2xx` (done) and `4xx` (bad input/declined card—user must fix something). **Keep** the key on `5xx` or network `0` (ambiguous outcome—must retry/reconcile with the same key).

---

## 5. Quick Comparison

| Where Key Is Generated | Survives `retry()`? | Survives Page Reload (F5)? | Double-Charge Risk |
| :--- | :--- | :--- | :--- |
| **Inside `HttpInterceptor`** | ❌ New key per retry | ❌ No | 🔴 High |
| **Component / Service field** | ✅ Yes | ❌ Lost on F5 | 🟡 Medium |
| **`sessionStorage` (per intent)** | ✅ Yes | ✅ Yes | 🟢 Minimal |
