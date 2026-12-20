# Reconnection Replay & Conflict Resolution

## 1. The Mental Model: Two Chefs Editing the Same Recipe

You're offline on a train and change a recipe's salt from `1 tsp` to `2 tsp`. Meanwhile, your co-chef (online) changes it to `0 tsp` and saves.

When your train exits the tunnel and your Outbox replays:
- If you blindly overwrite, you silently erase your co-chef's edit (**Lost Update**).
- If you fire all queued requests in parallel (`forkJoin`), `DELETE /note/5` might arrive *before* `POST /note/5` (**Out-of-Order Chaos**).

---

## 2. Sequential Replay with `concatMap`

Never use `mergeMap` or `forkJoin` to drain an Outbox! Use **`concatMap`** so request #2 waits for request #1 to finish:

```ts
import { from, concatMap, tap, catchError, EMPTY } from 'rxjs';

replayOutbox() {
  return from(getAllQueued()).pipe(
    concatMap((items) => from(items)),
    concatMap((item) =>
      this.http.request(item.method, item.url, { body: item.body }).pipe(
        tap(() => removeQueued(item.id!)), // Remove ONLY on success
        catchError((err) => {
          if (err.status === 409) {
            this.handleConflict(item, err); // Let user/strategy resolve
            return EMPTY; // Keep moving or pause queue
          }
          throw err; // Stop replay on network drop
        })
      )
    )
  );
}
```

> **💡 Aha! #1: `concatMap` = strict FIFO!**
> `concatMap` subscribes to the next inner Observable **only after** the previous one completes. Your `CREATE -> UPDATE -> DELETE` sequence stays 100% intact.

---

## 3. Handling `409 Conflict` & Stale Timestamps

How does the server know your offline edit is stale?
- **Optimistic Concurrency Control (ETags / `version`):** Every record has `version: 3` (or an `ETag` header). Your `PUT` sends `If-Match: "3"` (or `version: 3`). If the server is now at `version: 4`, it rejects with **`409 Conflict`**!

### Three Resolution Strategies:
1. **Last-Write-Wins (LWW):** Compare `updatedAt` timestamps; newest wins. Simple, but can silently lose data.
2. **Server-Wins (Discard):** Drop the local edit and refresh from server. Safe for critical data.
3. **Manual Merge UI:** Show a side-by-side diff (*"Your offline edit vs. Server version"*) and let the user pick.

> **⚠️ Gotcha: Client Clocks Lie!**
> Never trust `Date.now()` from the user's device for Last-Write-Wins—their laptop clock could be 5 minutes fast or set to 1999. Always use **server-generated `version` numbers or `ETag`s** for conflict detection.

---

## 4. Comparison: Replay & Conflict Strategies

| Strategy | Data Loss Risk | UX Complexity | Best For |
| :--- | :--- | :--- | :--- |
| **Last-Write-Wins** | Medium | Low | User preferences, likes |
| **Server-Wins** | High (local) | Low | Financial/inventory records |
| **ETag / `409` + Merge UI** | **None** | High | Collaborative docs, CRMs |
