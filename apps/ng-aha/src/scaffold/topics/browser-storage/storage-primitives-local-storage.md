## `localStorage` [Core]

`localStorage` provides a synchronous, origin-scoped key-value store persisted across browser sessions.

### Internals & Constraints

- **Synchronous & Blocking**: Every `getItem`, `setItem`, `removeItem`, and `clear` call blocks the main thread. Reading/writing large payloads (e.g., >100 KiB) causes measurable frame drops and UI jank.
- **UTF-16 String-Only**: Both keys and values are stored as UTF-16 DOMStrings. Non-string values are coerced via `.toString()`. Objects require `JSON.stringify()` / `JSON.parse()`, which adds CPU overhead and fails on circular references, `BigInt`, `Map`, `Set`, `Date` (becomes ISO string), and `undefined`.
- **Quota**: Typically **5 MiB** (or 10 MiB depending on engine/UTF-16 encoding: 5M UTF-16 code units = 10 MB in memory/disk). Exceeding it throws `QuotaExceededError` (`DOMException`).
- **Storage Partitioning**: Modern browsers partition `localStorage` by **top-level site + origin** (e.g., an `<iframe>` from `a.com` embedded in `b.com` gets a separate `localStorage` than `a.com` embedded in `c.com`) to prevent cross-site tracking.

### Cross-Tab Synchronization (`storage` event)

When `localStorage` is modified in one tab, the `storage` event fires on `window` in **all other tabs** of the same origin (never the tab that made the change):

```ts
window.addEventListener('storage', (event: StorageEvent) => {
  // event.key, event.oldValue, event.newValue, event.url, event.storageArea
  if (event.key === 'auth_token' && event.newValue === null) {
    // Handle logout across tabs
  }
});
```

### Security

- **XSS Vulnerability**: Any JavaScript executing in the origin (including third-party scripts) has full read/write access. Never store sensitive bearer tokens or PII if XSS risk exists; prefer `HttpOnly` cookies.
