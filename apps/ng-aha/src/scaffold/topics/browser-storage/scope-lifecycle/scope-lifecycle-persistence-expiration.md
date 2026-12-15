## Persistence & Expiration [Core]

### Cookie Expiration: Session vs Persistent

- **Session Cookie**: No `Max-Age` and no `Expires` attribute. Deleted when the browser session ends.
  - _Caveat_: Browser "Continue where you left off" / session restore features often preserve session cookies across restarts.
- **Persistent Cookie**: Has `Max-Age` (seconds, relative) or `Expires` (HTTP-date, absolute).
  - `Max-Age` takes precedence over `Expires` if both are present.
  - `Max-Age=0` or a past `Expires` date immediately deletes the cookie.
  - **Browser Caps**: Chrome caps `Max-Age` / `Expires` at **400 days** from creation/update. Safari caps script-set (`document.cookie`) cookies at **7 days** (or 24 hours if link-decoration tracking is detected).

### Web Storage & Quota-Managed Storage (`IndexedDB`, `Cache`, `OPFS`)

- **`sessionStorage`**: Strictly tied to the top-level browsing context (tab/window). Survives reloads and same-tab navigations; destroyed on tab close.
- **`localStorage`**: No built-in expiration. Survives browser restarts. Subject to Safari ITP 7-day eviction if the user does not interact with the origin as a first-party site.
- **Quota-Managed Storage (`IndexedDB`, `Cache`, `OPFS`)**:
  - **Best-Effort (Default)**: Persists across sessions, but the browser may evict the **entire origin's** quota-managed storage (LRU order) under disk pressure.
  - **Persistent (`navigator.storage.persist()`)**: Marks the origin as exempt from automatic LRU eviction.
