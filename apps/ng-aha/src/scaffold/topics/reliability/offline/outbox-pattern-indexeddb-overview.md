# Outbox Pattern with IndexedDB — Overview

> **Mental Model:** A physical Outbox tray on your desk. When the mailroom is closed (offline), you stack letters in order; even if you close the tab and come back tomorrow, they're still there.

## The Cheat Sheet

- **Use IndexedDB, never `localStorage`:** `localStorage` is synchronous (blocks UI) and capped at ~5MB.
- **Free FIFO:** Use `{ keyPath: 'id', autoIncrement: true }` so `getAll()` returns items in exact insertion order.
- **Delete only after server `2xx`:** Never pop from the queue before the replay succeeds.
- **No `FormData`:** Store `Blob`/`File` + JSON metadata, then rebuild `FormData` on replay.

```ts
// Enqueue on offline mutation:
await db.add('queue', { url: req.url, method: req.method, body: req.body, createdAt: Date.now() });
```
