# Idempotency Key Strategies — Quick Overview

> **Mental Model:** An `Idempotency-Key` is a **coat check ticket** (`#4829`). Wave the same ticket twice, and the attendant hands you the same receipt—no second jacket, no double charge.

## The Golden Rules
1. **Generate at the Intent, Not the Interceptor:** Create `crypto.randomUUID()` in your service/store before `HttpClient` runs—never inside a `retry()` block.
2. **Persist in `sessionStorage`:** Survives network drops, retries, and accidental F5 reloads.
3. **Know When to Burn the Ticket:**
   - `2xx` Success → **Clear key**
   - `4xx` Business/Validation Error → **Clear key** (user will edit payload)
   - `5xx` / `0` Network Error → **Keep key** (outcome unknown, safe to retry/reconcile)
