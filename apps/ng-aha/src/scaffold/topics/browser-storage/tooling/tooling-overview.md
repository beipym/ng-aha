### ⚡ Quick-Look Overview: Debugging, Tooling & Telemetry

#### 1. Browser DevTools (Application Tab)

Your command center for inspecting and stress-testing client storage:

- **Storage Inspection:** View `localStorage`, `sessionStorage`, `IndexedDB` (records, indexes, versions), `Cache Storage`, and `OPFS` in one place.
- **Quota & Usage:** Under **Application → Storage**, see exact usage vs. available quota, and click **"Clear site data"** to test cold-start behavior.
- **Simulating Eviction & Limits:** Use **"Simulate custom storage quota"** (in Chrome DevTools Storage pane) to artificially cap storage (e.g., to `5 MB`) and trigger `QuotaExceededError` on demand.

---

#### 2. Storage Error Handling (`QuotaExceededError` & Corruption)

Storage can fail silently or throw—treat it like an unreliable network call:

- **`QuotaExceededError`:** Catch it on `localStorage.setItem()`, `IndexedDB` transactions, or `Cache.put()`.
  - _Recovery:_ Run an **eviction pass** (e.g., delete oldest LRU cache entries or non-critical drafts) and retry once; if still full, degrade gracefully (in-memory fallback + user warning).
- **Corruption / Schema Mismatch:** `JSON.parse()` on corrupted `localStorage` or blocked/broken `IndexedDB` upgrades (`onblocked`, `onerror`).
  - _Recovery:_ Wrap `JSON.parse` in `try/catch` (wipe & reset corrupted keys), and if `IndexedDB` fails to open, fall back to in-memory/network-only mode rather than crashing the app.

---

#### 3. Production Telemetry

You can't fix storage issues you can't see—especially on low-end mobile devices:

- **Measure Quota Usage:** Use `navigator.storage.estimate()` (`usage` and `quota`) to log storage pressure (e.g., `usage / quota > 0.8`) and `navigator.storage.persisted()` to see if the browser granted persistent storage.
- **Track Failures:** Log `QuotaExceededError`, `IndexedDB` `onerror`/`onabort`, and **unexpected eviction** (e.g., missing expected cache/IDB keys on startup) to your telemetry (Sentry, Datadog, etc.) with browser/OS metadata.
