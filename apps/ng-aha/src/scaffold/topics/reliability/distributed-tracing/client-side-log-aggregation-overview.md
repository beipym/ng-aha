# Client-Side Log Aggregation — Quick Overview

> **Mental Model:** Your app's **Airplane Black Box**—records structured forensic events (timings, status, `X-Correlation-ID`) and ships them in batches so you don't have to guess what happened on a user's laptop.

## The Golden Rules
1. **Log `durationMs`:** `status: 0` in `3ms` = CORS/offline/ad-blocker. `status: 0` in `30,000ms` = server/proxy hang.
2. **Batch & `sendBeacon`:** Buffer logs and flush periodically; use `navigator.sendBeacon()` on `pagehide` so logs survive tab closure.
3. **Exclude `/api/logs`:** Never intercept/log your own logging endpoint, or one failure creates an infinite log storm.
4. **Scrub Secrets:** Never log `Authorization` headers, passwords, or PII.
