# Reconciliation After Client-Side Timeouts — Quick Overview

> **Mental Model:** The phone call dropped right as the pizza shop said *"Hitting charge now—"* (HTTP `0` or `504`). Don't call back and place a second order—call back and ask: *"Did order `#4829` go through?"*

## The Golden Rules
1. **`504` != Failed:** It just means the gateway/proxy got tired of waiting; your backend might still be finishing the job.
2. **Never Blind-Retry `POST` on `0` / `504` / `TimeoutError`:** Switch to polling a read-only `GET /status/:idempotencyKey` endpoint.
3. **Cap Your Polling:** Use `timer(0, 2000)` + `filter(done)` + `take(1)` + `timeout(12000)` so you don't poll forever.
