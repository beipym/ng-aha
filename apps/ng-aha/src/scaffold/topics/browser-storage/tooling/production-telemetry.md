# Production Telemetry: Measuring Quota Usage & Storage Failures

> **The `ng-aha` Mental Model**
> DevTools tells you what happens on **your** machine. Production telemetry tells you what happens on **low-end Android phones with 1 GB free**. If you don't measure `QuotaExceededError` and eviction rates in production, you are flying blind.

---

## 1. What to Measure (And What Not to)

| Metric                                  | Why It Matters                                                                                    | Target / Alert Signal                                        |
| :-------------------------------------- | :------------------------------------------------------------------------------------------------ | :----------------------------------------------------------- |
| **Quota Utilization (`usage / quota`)** | Predicts impending eviction or `QuotaExceededError`                                               | Alert if p95 > 80%                                           |
| **`usageDetails` breakdown**            | Shows _which_ store is leaking (`indexedDB`, `caches`, `serviceWorkerRegistrations`)              | Sudden spike in `caches` or `indexedDB`                      |
| **Persisted status (`persisted()`)**    | Tracks how many users actually have eviction protection                                           | Low % on mobile = high eviction risk                         |
| **Storage Error Rate**                  | Counts `QuotaExceededError`, `UnknownError`, `SecurityError` by operation (`read`/`write`/`open`) | Any spike after a release                                    |
| **Degraded Mode Rate**                  | % of sessions running on in-memory fallback                                                       | > 1% indicates broken persistence or incognito-heavy traffic |

> **Aha! Moment:**
> Never log raw `localStorage` keys, values, or IndexedDB records to telemetry—they often contain tokens or PII. Log **error name**, **operation type** (`read` | `write` | `open`), **store name**, and **quota bucket** (e.g., `80-90%`).

---

## 2. Sampling Quota Usage in Angular

Running `navigator.storage.estimate()` on every write is wasteful. Sample it **once on app boot** (idle time) or **on storage error**.

```typescript
import { Injectable, inject } from '@angular/core';

export interface StorageTelemetryEvent {
  type: 'storage_snapshot' | 'storage_error';
  usedMB?: number;
  quotaMB?: number;
  percentUsed?: number;
  persisted?: boolean;
  errorName?: string;
  operation?: 'read' | 'write' | 'open' | 'delete';
  store?: 'localStorage' | 'indexedDB' | 'cacheStorage';
}

@Injectable({ providedIn: 'root' })
export class StorageTelemetryService {
  // Replace with your analytics/Sentry/OpenTelemetry client
  private send(event: StorageTelemetryEvent): void {
    navigator.sendBeacon('/api/telemetry', JSON.stringify(event));
  }

  async captureSnapshot(): Promise<void> {
    if (!navigator.storage?.estimate) return;

    try {
      const [{ usage = 0, quota = 0 }, persisted] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.() ?? Promise.resolve(false)]);

      const toMB = (b: number) => +(b / (1024 * 1024)).toFixed(2);
      const percentUsed = quota > 0 ? +((usage / quota) * 100).toFixed(1) : 0;

      this.send({
        type: 'storage_snapshot',
        usedMB: toMB(usage),
        quotaMB: toMB(quota),
        percentUsed,
        persisted,
      });
    } catch {
      // Telemetry must never throw
    }
  }

  reportError(err: unknown, operation: StorageTelemetryEvent['operation'], store: StorageTelemetryEvent['store']): void {
    const errorName = err instanceof DOMException ? err.name : 'UnknownError';
    this.send({
      type: 'storage_error',
      errorName,
      operation,
      store,
    });
  }
}
```

---

## 3. Detecting Silent Eviction in Production

Browsers don't fire an `onEvict` event when they wipe your origin's data. You detect it **indirectly** using a **canary key**:

1. On first successful boot, write a small canary (e.g., `app_storage_canary = "1"`) to `localStorage` or `IndexedDB`.
2. Also store a lightweight flag in a separate, longer-lived place if available (e.g., a non-essential cookie or server-side session flag indicating the user has visited before).
3. If the user is a returning user **and** the canary is missing → **eviction occurred**.

```typescript
export function checkEvictionCanary(isReturningUser: boolean): boolean {
  const CANARY_KEY = 'ng_storage_canary';
  try {
    const exists = localStorage.getItem(CANARY_KEY) !== null;
    if (!exists) {
      localStorage.setItem(CANARY_KEY, '1');
      return isReturningUser; // True => previously stored data was wiped
    }
    return false;
  } catch {
    return false;
  }
}
```

---

## 4. Production Best Practices

- **Use `requestIdleCallback`** (with a `setTimeout` fallback) to run `captureSnapshot()` so it never competes with Angular's initial hydration/rendering.
- **Use `navigator.sendBeacon`** for error/snapshot reporting—it survives tab closes without blocking navigation.
- **Bucket percentages** (`<50%`, `50-80%`, `80-95%`, `>95%`) in dashboards so you can spot quota pressure before `QuotaExceededError` spikes.
- **Correlate with `deviceMemory` / `navigator.userAgent`**: `QuotaExceededError` on 2 GB RAM devices usually means disk pressure, not a code bug.
