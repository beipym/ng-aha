### ⚡ Quick-Look Overview: Production Telemetry (Quota & Storage Failures)

**The Mental Model:**
DevTools shows what happens on _your_ machine; production telemetry shows what happens on **low-end mobile devices with 1 GB free**.

1. **What to Measure:**
   - **Quota Utilization (`usage / quota`):** Alert if p95 > 80% (bucket into `<50%`, `50–80%`, `80–95%`, `>95%`).
   - **Persisted Status (`persisted()`):** Tracks how many users actually have eviction protection.
   - **Storage Error Rate & Degraded Mode:** Count `QuotaExceededError`, `UnknownError`, `SecurityError` by `operation` (`read`/`write`/`open`) and `store` (`localStorage`/`indexedDB`/`cacheStorage`), plus % of sessions falling back to in-memory mode.
   - **Privacy Rule:** Never log raw keys or values—only error name, operation, store, and quota bucket.

2. **How to Sample Without Hurting Performance:**
   - Run `navigator.storage.estimate()` **once on boot** inside `requestIdleCallback` (or on storage error), never on every write.
   - Send events with `navigator.sendBeacon()` so telemetry survives tab closes without blocking navigation.

3. **Detecting Silent Eviction (Canary Pattern):**
   - Browsers don't fire an `onEvict` event. Write a tiny canary key (e.g., `ng_storage_canary = "1"`) to `localStorage`/`IndexedDB`; if a **returning user** is missing the canary, **eviction occurred**.
