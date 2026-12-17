# Storage Error Handling (`QuotaExceededError` & Corruption Recovery)

> **The `ng-aha` Mental Model**
> Browser storage is **unreliable external I/O**, just like a network call. Disks fill up, tabs crash mid-write, and schemas drift. Treat every `localStorage`, `IndexedDB`, or `CacheStorage` call as fallible—never assume a write succeeds or a read returns valid data.

---

## 1. The Error Taxonomy

| Error / Failure Mode                  | Where It Happens                            | Root Cause                                                                             |
| :------------------------------------ | :------------------------------------------ | :------------------------------------------------------------------------------------- |
| `QuotaExceededError` (`DOMException`) | `localStorage`, `IndexedDB`, `CacheStorage` | Origin quota exhausted or disk full                                                    |
| `SyntaxError`                         | `JSON.parse()` on `localStorage`            | Truncated write, manual user edit, or corrupted string                                 |
| `VersionError` / `AbortError`         | `IndexedDB`                                 | Schema downgrade, blocked upgrade, or transaction aborted mid-flight                   |
| `UnknownError` / `InvalidStateError`  | `IndexedDB`                                 | Underlying browser DB corruption, private/incognito restrictions, or closed connection |
| `SecurityError`                       | `localStorage` / `IndexedDB`                | Third-party iframe context or strict privacy settings blocking storage                 |

---

## 2. Handling `QuotaExceededError`

### Why It Happens

- `localStorage` has a hard ~5–10 MB limit per origin.
- `IndexedDB` / `CacheStorage` share the origin's dynamic quota.
- **Cross-browser gotcha:** Safari/WebKit and older Firefox/Chrome versions may report quota errors differently, so check both `err.name` and `err.code`.

```typescript
export function isQuotaExceededError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || // Firefox
    err.code === 22 ||
    err.code === 1014
  );
}
```

### Recovery Strategy: Evict → Retry → Degrade

1. **Evict (LRU / TTL):** Delete oldest or expired cache entries.
2. **Retry once:** Re-attempt the write after freeing space.
3. **Degrade:** Fall back to in-memory state (`Map` / Angular `signal`) so the app keeps working without crashing.

```typescript
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ResilientKvStore {
  private memoryFallback = new Map<string, string>();
  readonly storageDegraded = signal(false);

  setItem(key: string, value: string, pruneOldest?: () => void): void {
    try {
      localStorage.setItem(key, value);
      this.storageDegraded.set(false);
    } catch (err) {
      if (isQuotaExceededError(err) && pruneOldest) {
        pruneOldest();
        try {
          localStorage.setItem(key, value);
          return;
        } catch {
          // Still full -> degrade
        }
      }
      this.storageDegraded.set(true);
      this.memoryFallback.set(key, value);
    }
  }

  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key) ?? this.memoryFallback.get(key) ?? null;
    } catch {
      return this.memoryFallback.get(key) ?? null;
    }
  }
}
```

---

## 3. Corruption Recovery

### A. `localStorage` JSON & Schema Corruption

Never call `JSON.parse()` without a `try/catch` and a structural check. If data is corrupted, **quarantine or delete** the bad key and return a safe default.

```typescript
export function readSafeJson<T>(key: string, validate: (data: unknown) => data is T, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;

    const parsed: unknown = JSON.parse(raw);
    if (!validate(parsed)) {
      localStorage.removeItem(key);
      return fallback;
    }
    return parsed;
  } catch {
    // Corrupted JSON or SecurityError
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore if storage itself is blocked
    }
    return fallback;
  }
}
```

> **Aha! Moment:**
> Deleting a corrupted cache key is almost always better than crashing the app on boot. If the data is **derived/cached** (e.g., API responses, UI preferences), wipe and re-fetch. Only preserve/quarantine if it's **unsynced user-authored data**.

### B. `IndexedDB` Corruption & Blocked Upgrades

`IndexedDB` can fail during `open()` (`VersionError`, `UnknownError`) or mid-transaction (`AbortError`).

**Recovery Pattern:**

1. Wrap `indexedDB.open()` with an error handler.
2. If `open()` fails with `UnknownError` or `VersionError` on a **cache-only** DB, delete the database (`indexedDB.deleteDatabase(name)`) and recreate it cleanly.
3. Always handle `onblocked` (another tab holds an older connection) by closing connections on `onversionchange`.

```typescript
export function openResilientDb(dbName: string, version: number, onUpgrade: (db: IDBDatabase) => void, isCacheOnly = true): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, version);

    req.onupgradeneeded = () => onUpgrade(req.result);

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close(); // Prevent blocking other tabs
      resolve(db);
    };

    req.onerror = () => {
      const err = req.error;
      if (isCacheOnly && err && (err.name === 'VersionError' || err.name === 'UnknownError')) {
        const delReq = indexedDB.deleteDatabase(dbName);
        delReq.onsuccess = () => {
          openResilientDb(dbName, version, onUpgrade, false).then(resolve, reject);
        };
        delReq.onerror = () => reject(err);
        return;
      }
      reject(err);
    };
  });
}
```

---

## 4. RxJS Integration for Angular Services

When wrapping storage in observables, isolate storage failures so they don't terminate long-lived streams (like `switchMap` pipelines):

```typescript
import { catchError, from, of } from 'rxjs';

function safeStorageOp$<T>(op: () => Promise<T>, fallback: T) {
  return from(op()).pipe(
    catchError((err) => {
      if (isQuotaExceededError(err)) {
        // Trigger background cache eviction
      }
      return of(fallback);
    }),
  );
}
```

---

## 5. Quick Checklist

- **Never** let `localStorage.setItem` or `JSON.parse` run unguarded.
- **Always** distinguish **cache data** (safe to wipe & re-fetch) from **unsynced user state** (degrade to memory + warn user).
- **Test** both `QuotaExceededError` (via DevTools custom quota) and corrupted JSON strings before shipping.
