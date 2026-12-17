# Browser DevTools: Application Tab, Quota Inspection & Simulating Eviction

> **The `ng-aha` Mental Model**
> Treat the **Application** tab like an X-ray of your app's local persistence layer. Your Angular app doesn't "own" disk space—it **rents** an origin-scoped bucket from the browser. When the browser runs low on disk space, it can evict that bucket without asking.

---

## 1. The Application Tab: Your Storage Control Center

Open DevTools (`F12` or `Ctrl+Shift+I`) → **Application** tab. Everything here is scoped to the **origin** (`scheme + host + port`).

### Key Sections to Know

| Section                                         | What It Shows                                                                                             | When You Use It                                                    |
| :---------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| **Application → Storage**                       | Total usage vs. quota, pie chart breakdown, **Clear site data** button, **Simulate custom storage quota** | Checking if you're leaking storage or testing `QuotaExceededError` |
| **Application → Service Workers**               | Active/waiting SWs, `Offline` toggle, `Update on reload`, `Bypass for network`                            | Debugging PWA caching, stale bundles, or offline sync              |
| **Storage → Local / Session Storage**           | Key-value string pairs                                                                                    | Inspecting auth tokens, feature flags, UI state                    |
| **Storage → IndexedDB**                         | Databases, object stores, indexes, and raw records                                                        | Inspecting structured offline data, RxDB/Dexie/NgRx-offline caches |
| **Storage → Cache Storage**                     | `Request` / `Response` pairs stored by Service Workers or `caches.open()`                                 | Verifying cached API responses or static assets                    |
| **Storage → Origin Private File System (OPFS)** | High-performance sandboxed files (inspectable via extensions or DevTools)                                 | Debugging large binary/SQLite-WASM workloads                       |

> **Aha! Moment:**
> **Clear site data** in the **Storage** pane is not the same as a normal page reload. You can selectively uncheck `Cookies` or `IndexedDB` if you only want to wipe `Cache Storage` and `Service Workers` while keeping your login session intact.

---

## 2. Quota Inspection: How Much Space Do You Actually Have?

Browsers allocate storage **per origin** dynamically based on available disk space (typically a percentage of free disk, e.g., up to ~60% of total disk in Chrome, shared across origins, with per-origin caps).

### A. Visual Inspection in DevTools

1. Go to **Application → Storage**.
2. Look at the **Usage** bar:
   - Shows **total used** out of **available quota**.
   - Breaks down usage by **IndexedDB**, **Cache Storage**, **Service Workers**, **Local Storage**, etc.
3. Check the **Persisted** status:
   - **Best-effort** (default): Browser can evict your origin's data under disk pressure (LRU — Least Recently Used).
   - **Persistent**: Browser will not evict without explicit user action.

### B. Programmatic Inspection (`StorageManager` API)

In the **Console** or inside an Angular service, use `navigator.storage.estimate()`:

```typescript
import { Injectable } from '@angular/core';

export interface StorageReport {
  usedMB: number;
  quotaMB: number;
  percentUsed: number;
  persisted: boolean;
}

@Injectable({ providedIn: 'root' })
export class StorageMonitorService {
  async getReport(): Promise<StorageReport | null> {
    if (!navigator.storage?.estimate) return null;

    const [{ usage = 0, quota = 0 }, persisted] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.() ?? Promise.resolve(false)]);

    const toMB = (bytes: number) => +(bytes / (1024 * 1024)).toFixed(2);

    return {
      usedMB: toMB(usage),
      quotaMB: toMB(quota),
      percentUsed: quota > 0 ? +((usage / quota) * 100).toFixed(2) : 0,
      persisted,
    };
  }

  async requestPersistence(): Promise<boolean> {
    if (!navigator.storage?.persist) return false;
    return navigator.storage.persist();
  }
}
```

> **Aha! Moment:**
> `usage` in `estimate()` is **padded** for cross-origin opaque responses (e.g., `no-cors` fetches cached in `Cache Storage`). A 10 KB opaque image can count as several MBs toward your quota to prevent side-channel size leaks. Always use CORS-enabled responses when caching.

---

## 3. Simulating Eviction & Storage Pressure

You don't need to fill your actual SSD to test how your Angular app behaves when storage runs out or gets wiped.

### Technique 1: Simulate Custom Storage Quota (Chrome/Edge DevTools)

1. Open **Application → Storage**.
2. Check **Simulate custom storage quota**.
3. Enter a tight limit (e.g., `5` MB or `1` MB).
4. Trigger a write in your app (e.g., saving to IndexedDB or `Cache Storage`).
5. **Result:** The browser throws a `DOMException` with `name === 'QuotaExceededError'`.

### Technique 2: Simulate Sudden Eviction

1. Write state to **IndexedDB** and **Cache Storage**.
2. In **Application → Storage**, click **Clear site data** (or delete specific object stores in **IndexedDB**).
3. **Without** refreshing, trigger an action in your running Angular app.
4. **Result:** You immediately see if your in-memory signals/RxJS stores crash when they try to read/sync against a missing IndexedDB store.

### Technique 3: Handling `QuotaExceededError` in Angular

Never let a storage write fail silently or crash your stream:

```typescript
import { catchError, from, of } from 'rxjs';

function safeCacheWrite<T>(writeFn: () => Promise<T>, fallbackValue: T) {
  return from(writeFn()).pipe(
    catchError((err: unknown) => {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        // 1. Prune old cache entries (LRU)
        // 2. Notify user or degrade to in-memory only
        console.warn('Storage quota exceeded. Falling back to memory.');
      }
      return of(fallbackValue);
    }),
  );
}
```

---

## 4. Quick Debugging Checklist

- **Data disappears after restart?** Check if **Persisted** is `false` or if Incognito/ephemeral profile is active.
- **Quota unexpectedly huge?** Check **Cache Storage** for opaque (`no-cors`) responses.
- **Old app version stuck?** **Application → Service Workers → Update on reload** + **Clear site data** (with `Unregister service workers` checked).
- **Testing offline + low disk?** Combine **Network → Offline** with **Application → Storage → Simulate custom storage quota**.
