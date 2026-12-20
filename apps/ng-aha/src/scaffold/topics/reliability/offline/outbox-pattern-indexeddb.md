# Outbox Pattern with IndexedDB (Durable FIFO Queue)

## 1. The Mental Model: The Physical Outbox Tray on Your Desk

When the mailroom is closed (you're offline), you don't throw your letters in the trash, and you don't hold them in your hand until your arm falls off (in-memory array). You drop them into the **Outbox tray** on your desk—in order, with a timestamp.

Even if you go home for the night (close the browser tab), the letters are still sitting in that tray tomorrow morning when the mailroom opens. That's **IndexedDB**: durable, asynchronous, survives tab refreshes, and holds way more than `localStorage`'s measly 5MB.

---

## 2. Why IndexedDB (and Not `localStorage`)?

- **`localStorage` is synchronous:** Calling `JSON.stringify` on a big queue freezes the main thread (janky UI).
- **IndexedDB is async & structured:** Stores objects, blobs, and `autoIncrement` keys natively—perfect for a **FIFO (First-In, First-Out)** queue.

```ts
export interface OutboxItem {
  id?: number; // autoIncrement key = natural FIFO order!
  url: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body: unknown;
  createdAt: number;
}
```

---

## 3. Staging Offline Requests in Angular

Using a tiny wrapper (like `idb` or raw `indexedDB`), your interceptor or service stages mutations when offline:

```ts
import { openDB } from 'idb';

const dbPromise = openDB('app-outbox', 1, {
  upgrade(db) {
    db.createObjectStore('queue', { keyPath: 'id', autoIncrement: true });
  },
});

export async function enqueueRequest(item: Omit<OutboxItem, 'id'>): Promise<number> {
  const db = await dbPromise;
  return db.add('queue', item); // Returns auto-incremented ID
}

export async function getAllQueued(): Promise<OutboxItem[]> {
  const db = await dbPromise;
  return db.getAll('queue'); // Ordered by keyPath 'id' ascending = FIFO!
}

export async function removeQueued(id: number): Promise<void> {
  const db = await dbPromise;
  await db.delete('queue', id);
}
```

> **💡 Aha! #1: `autoIncrement` gives you FIFO for free!**
> Because `id` increments (`1, 2, 3...`), `db.getAll('queue')` always returns items in exact insertion order. No manual sorting needed!

> **⚠️ Gotcha: Don't store `FormData` or `File` blindly without testing!**
> IndexedDB *can* store `Blob`/`File` objects via structured clone, but it **cannot** store `FormData` or functions. If you upload files offline, store the `File` + metadata separately and reconstruct `FormData` during replay.

---

## 4. Security & Storage Limits

- **Sensitive Data:** IndexedDB is plain-text on disk per origin. Don't stage raw credit card numbers or unencrypted secrets.
- **Quota Eviction:** Browsers can evict IndexedDB under severe disk pressure unless you request `navigator.storage.persist()`.

---

## 5. Comparison: Storage Options for Offline Queues

| Storage | Async? | Max Size | Survives Refresh? | Good for Outbox? |
| :--- | :--- | :--- | :--- | :--- |
| **In-Memory Array** | Yes | RAM | No | Only for short-lived retries |
| **`localStorage`** | **No (Blocks UI)** | ~5 MB | Yes | No |
| **IndexedDB** | **Yes** | 100s of MB+ | **Yes** | **Yes (Gold Standard)** |
