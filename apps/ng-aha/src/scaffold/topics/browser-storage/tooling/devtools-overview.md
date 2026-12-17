### ⚡ Quick-Look Overview: Browser DevTools (Application Tab, Quota & Eviction)

**The Mental Model:**
Your app doesn't own disk space—it **rents** an origin-scoped bucket from the browser. When disk space gets tight, the browser can evict it.

1. **Application Tab (Your Storage X-Ray):**
   - **Storage:** Usage vs. quota breakdown, **Clear site data** (selectively wipe `Cache Storage` / `Service Workers` without logging yourself out), and **Simulate custom storage quota**.
   - **Service Workers:** `Offline` toggle, `Update on reload`, `Bypass for network`.
   - **IndexedDB / Cache Storage / Local & Session Storage / OPFS:** Inspect raw records, cached `Request`/`Response` pairs, and key-value state.

2. **Quota Inspection (`StorageManager` API):**
   - Use `navigator.storage.estimate()` for `usage` & `quota`, and `navigator.storage.persisted()` to check if your origin is **Best-effort** (evictable) vs. **Persistent** (`navigator.storage.persist()`).
   - **Watch out for opaque (`no-cors`) responses:** Browsers pad their reported `usage` (a 10 KB opaque image can count as several MBs) to prevent size-leak side channels.

3. **Simulating Eviction & Pressure:**
   - **QuotaExceededError:** Enable **Simulate custom storage quota** (e.g., `1–5 MB`) and trigger a write—verify your app catches `DOMException` (`QuotaExceededError`) and prunes/degrades gracefully.
   - **Sudden Eviction:** Click **Clear site data** _without_ refreshing, then interact with your app to ensure in-memory signals/RxJS stores don't crash on missing stores.
