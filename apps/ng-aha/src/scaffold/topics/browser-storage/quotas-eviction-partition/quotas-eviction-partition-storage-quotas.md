## Storage Quotas & `navigator.storage.estimate()` [Core]

Modern browsers manage **IndexedDB**, **Cache Storage**, and **OPFS** under a unified **StorageManager** quota pool per origin (or per storage bucket/partition).

### How Quotas Are Calculated

Quotas are dynamic and depend on available disk space, browser engine, and mode (normal vs incognito):

| Browser                    | Normal Mode Origin Quota                                                                                                                                        | Incognito / Private Mode                                                                                |
| :------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ |
| **Chromium (Chrome/Edge)** | Up to **60% of total disk space** per origin (shared pool across all origins up to ~80% of disk).                                                               | Significantly smaller ephemeral in-memory/temp quota (typically a few hundred MiB to ~10% of RAM/disk). |
| **Firefox**                | Up to **50% of free disk space** (global limit), with an origin group (eTLD+1) cap of **20% of global limit** (min 10 MiB, max 2 GiB–10 GiB depending on disk). | Ephemeral in-memory quota.                                                                              |
| **Safari (WebKit)**        | Up to **60% of total disk space** for browser-wide quota; individual origins can use up to ~60% in first-party contexts (smaller in third-party frames).        | Ephemeral in-memory quota.                                                                              |

_Note: `localStorage` and `sessionStorage` are **not** part of this unified pool—they have their own separate ~5–10 MiB per-origin cap._

### `navigator.storage.estimate()`

Returns a `StorageEstimate` object with `usage` (bytes currently used) and `quota` (bytes available to the origin):

```ts
if (navigator.storage?.estimate) {
  const { usage = 0, quota = 0, usageDetails } = await navigator.storage.estimate();
  const percentUsed = ((usage / quota) * 100).toFixed(2);
  console.log(`Using ${(usage / 1e6).toFixed(2)} MB of ${(quota / 1e6).toFixed(2)} MB (${percentUsed}%)`);
  // Note: usageDetails (e.g., { indexedDB, caches, serviceWorkerRegistrations }) is non-standard (Chromium-only)
}
```

### Important Caveats

- **Estimates, Not Exact Counts**: Values are intentionally **rounded/obfuscated** by browsers to prevent fingerprinting and side-channel disk-size inference.
- **Opaque Response Padding**: Caching a cross-origin `no-cors` response in the Cache Storage API adds **padding** (often ~7 MiB+ per opaque response) to `usage` so attackers cannot infer the exact byte size of cross-origin resources.
- **Handling `QuotaExceededError`**:
  - Always wrap `IndexedDB` writes, `Cache.put()`, and `OPFS` writes in `try/catch` for `DOMException` with `name === 'QuotaExceededError'`.
  - Implement graceful degradation: prune old cache entries, evict stale offline records, or prompt the user.

---

## 2. Eviction Policies (Best-Effort vs Persistent Storage) [Core]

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

---

## 3. Storage Partitioning (3rd-Party Context Isolation) [Advanced]

Historically, browser storage was keyed only by **Origin**. If `tracker.com` was embedded via an `<iframe>` on `news.com` and `shop.com`, both frames shared the exact same `localStorage`, `IndexedDB`, and `Cache Storage`, enabling cross-site tracking.

### How Partitioning Works

Modern browsers (Chrome, Firefox, Safari) now key storage by a **Storage Key** consisting of:

```
Storage Key = (Top-Level Site, Frame Origin, [Ancestor Chain Bit])
```

- **Top-Level Site**: The eTLD+1 (scheme + registrable domain) of the top-level tab URL.
- **Frame Origin**: The `(scheme, host, port)` of the embedded `<iframe>`.
- **Ancestor Chain Bit** (in Chromium): Distinguishes whether a same-origin frame is nested inside a cross-site frame (`a.com` -> `b.com` -> `a.com` is partitioned differently from `a.com` -> `a.com` to prevent same-origin bypasses).

### What Is Partitioned?

- `localStorage` & `sessionStorage`
- `IndexedDB`
- `Cache Storage`
- `OPFS`
- `BroadcastChannel`, `SharedWorker`, `Web Locks API` (`navigator.locks`)
- Service Workers (registered per partition)

### Impact on Real-World Apps

1. **Embedded Auth / Widgets**: An OAuth widget or payment `<iframe>` (`auth.provider.com`) embedded on `app1.com` cannot read the `localStorage` or `IndexedDB` session it wrote when embedded on `app2.com` or visited directly at `auth.provider.com`.
2. **Cookies & CHIPS**:
   - Standard third-party cookies are blocked or partitioned.
   - **`Partitioned` attribute (CHIPS)**: `Set-Cookie: sid=abc; Secure; SameSite=None; Partitioned` explicitly opts a cookie into per-top-level-site partitioning.
3. **Storage Access API (`document.requestStorageAccess()`)**:
   - Allows an embedded cross-site `<iframe>` (with user gesture/interaction) to request unpartitioned access to its first-party cookies/storage when legitimately needed (e.g., federated login).
