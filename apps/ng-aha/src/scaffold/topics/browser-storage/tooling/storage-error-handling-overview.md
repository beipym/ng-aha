### ⚡ Quick-Look Overview: Storage Error Handling (`QuotaExceededError` & Corruption)

**The Mental Model:**
Browser storage is **unreliable external I/O**, just like a network call. Treat every `localStorage`, `IndexedDB`, and `CacheStorage` operation as fallible.

1. **`QuotaExceededError` (Evict → Retry → Degrade):**
   - **Detect cross-browser:** Check `err.name === 'QuotaExceededError'` / `'NS_ERROR_DOM_QUOTA_REACHED'` or `err.code === 22` / `1014`.
   - **Recover:** Prune oldest LRU/expired entries → retry the write once → if still full, fall back to an **in-memory `Map` / Angular `signal`** so the app doesn't crash.

2. **Corruption Recovery:**
   - **`localStorage` (`SyntaxError` / bad schema):** Always wrap `JSON.parse()` in `try/catch` + validate the shape. If corrupted, delete the bad key and return a safe default.
   - **`IndexedDB` (`VersionError` / `UnknownError` / `onblocked`):**
     - Set `db.onversionchange = () => db.close()` so other tabs don't block upgrades.
     - For **cache-only** DBs, if `open()` fails with `VersionError` or `UnknownError`, `deleteDatabase()` and recreate cleanly.

3. **The Golden Rule:**
   - **Cache/derived data** → safe to wipe and re-fetch.
   - **Unsynced user-authored data** → never silently wipe; degrade to memory and warn the user.
