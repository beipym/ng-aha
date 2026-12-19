# Reconnection Replay & Conflict Resolution — Overview

> **Mental Model:** Exiting a train tunnel and replaying your offline edits in strict order—without letting `DELETE` beat `CREATE`, and without silently overwriting your teammate's changes.

## The Cheat Sheet

- **Always drain sequentially with `concatMap`:** Never `mergeMap` or `forkJoin`, or mutations will arrive out of order.
- **Detect conflicts with `version` / `ETag` (`If-Match`):** Server returns `409 Conflict` when your offline data is stale.
- **Never trust client clocks:** `Date.now()` can be wrong; use server `version` numbers.
- **Pick your strategy:** Last-Write-Wins (simple), Server-Wins (safe), or Merge UI (zero data loss).

```ts
from(queuedItems).pipe(
  concatMap(item => this.http.request(item.method, item.url, { body: item.body }))
);
```
