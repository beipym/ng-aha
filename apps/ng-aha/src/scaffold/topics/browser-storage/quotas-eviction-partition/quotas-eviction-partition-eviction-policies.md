## Eviction Policies (Best-Effort vs Persistent Storage) [Core]

Browsers classify origin storage into two durability tiers: **Best-Effort** (default) and **Persistent**.

### Best-Effort (Default)

- Data persists across browser restarts, **but** the browser may evict it automatically without user consent when:
  1. The device runs low on disk space.
  2. The browser's global storage pool exceeds its threshold.
- **Eviction Unit**: Eviction is **all-or-nothing per origin** (or per storage bucket). The browser deletes an entire origin's IndexedDB, Cache Storage, and OPFS together—never half of an IndexedDB database—to avoid corrupting application state.
- **Eviction Order**: **LRU (Least Recently Used)**—origins the user hasn't visited recently are evicted first.

### Persistent Storage (`navigator.storage.persist()`)

Marks the origin's storage as **exempt from automatic LRU eviction**. Data will only be removed if the user explicitly clears site data in browser settings.

```ts
async function ensurePersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;

  const alreadyPersisted = await navigator.storage.persisted();
  if (alreadyPersisted) return true;

  // Requests persistent storage; returns true if granted
  return await navigator.storage.persist();
}
```

### How Browsers Decide to Grant `persist()`

- **Chromium**: Silent, heuristic-based (no user prompt). Automatically granted if the site is:
  - Installed as a PWA, OR
  - Bookmarked, OR
  - Has notification permissions granted, OR
  - Has high site-engagement score.
- **Firefox**: Prompts the user with a permission dialog ("Allow this site to store data in persistent storage?").
- **Safari / WebKit**:
  - **ITP 7-Day Cap**: Script-writable storage (`localStorage`, `IndexedDB`, `Cache`, `OPFS`) is automatically wiped after **7 days** of no user interaction with the site as a first-party origin.
  - **Exemption**: Sites installed to the Home Screen (PWA) are exempt from the 7-day ITP cap.
