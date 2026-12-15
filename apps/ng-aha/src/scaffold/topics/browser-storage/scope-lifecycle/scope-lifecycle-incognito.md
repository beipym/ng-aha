## Incognito / Private Mode Behavior [Core]

Private browsing guarantees that **no browsing state persists to disk after the private session closes** (all private windows closed).

### Behavioral Differences

- **In-Memory / Ephemeral Backing**:
  - `localStorage`, `sessionStorage`, `IndexedDB`, `Cache Storage`, and `OPFS` are all **enabled** in modern browsers' private modes, backed by an in-memory or temporary encrypted store that is wiped when the last private tab/window closes.
  - _Historical note_: Older Safari versions threw `QuotaExceededError` on `localStorage.setItem()` in Private Mode; modern Safari allocates an ephemeral quota.
- **Reduced Quotas**:
  - `navigator.storage.estimate()` reports a significantly smaller `quota` (e.g., a fraction of available RAM/temp disk) to prevent fingerprinting and memory exhaustion.
  - `navigator.storage.persist()` always returns `false` in private mode.
- **Cookie & Session Isolation**:
  - Private windows start with an empty cookie jar, completely isolated from the normal profile.
  - Multiple private tabs/windows within the same browser session **share** the same private profile's cookies and `localStorage` until all private windows are closed.
