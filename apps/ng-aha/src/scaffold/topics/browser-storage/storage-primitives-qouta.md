## Quotas, Eviction & Persistence (`StorageManager`)

IndexedDB, Cache Storage, and OPFS share a unified **origin storage quota** (typically 60%–80% of available disk space, varying by browser).

```ts
if (navigator.storage?.estimate) {
  const { usage, quota } = await navigator.storage.estimate();
  console.log(`Used: ${(usage! / 1e6).toFixed(2)} MB / ${(quota! / 1e6).toFixed(2)} MB`);
}

// Request durable storage (prevents automatic LRU eviction under disk pressure)
const isPersisted = await navigator.storage?.persist();
```

### Eviction Rules

- **Best-Effort (Default)**: The browser may evict an entire origin's data (LRU) when the device runs low on disk space.
- **Persistent (`persist()`)**: Granted automatically in Chrome/Firefox based on engagement heuristics (installed PWA, notifications, bookmarks) or user prompt.
- **Safari / WebKit ITP**: Script-writable storage (`localStorage`, `IndexedDB`, `Cache`, `OPFS`) is subject to a **7-day cap** if the user does not interact with the site as a first-party origin (exempt if installed to Home Screen as a PWA).
