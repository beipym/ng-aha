# Background Sync & Outbox Pattern

_(Subject: Offline & Caching)_

## 1. The Mental Model: The Physical Mailbox Outside the Post Office

When a user clicks **"Send Message"** or **"Save Order"** while offline (on a train or in an elevator), a normal `fetch()`/`HttpClient.post()` fails immediately. If the user closes the tab, that mutation is lost forever.

- **The Outbox Pattern (`IndexedDB`):** Instead of sending the letter directly, you **drop it into a local Outbox (`IndexedDB` queue)** and immediately show the user a **Pending / Optimistic UI** state.
- **Background Sync API (`registration.sync.register`):** The **postal carrier** who watches the mailbox. Even if the user **closes the tab**, the browser's Service Worker wakes up the moment connectivity returns, empties the Outbox, and sends the requests to your server.

> **💡 Aha! #1: Background Sync is NOT for periodic polling—it's for _deferred one-shot retries_ when the network comes back.**
> And because **Safari/Firefox don't support the Background Sync API**, you always pair the **Outbox Pattern (`IndexedDB`)** with a **fallback** (retry on `window` `'online'` event + app startup).

---

## 2. How the Outbox + Background Sync Flow Works

```text
[User Clicks Save (Offline)]
        │
        ▼
[1. Write mutation to IndexedDB Outbox]  ──► Optimistic UI ("Saved locally")
        │
        ▼
[2. Register Sync: sw.sync.register('outbox-sync')]
        │
   (User can even close the tab!)
        │
        ▼
[3. Network returns → Service Worker 'sync' event fires]
        │
        ▼
[4. SW reads IndexedDB Outbox → POSTs to API → deletes from Outbox]
```

### Step 1: Queue in `IndexedDB` (Angular Service)

Store each pending mutation with a unique **idempotency key** (`crypto.randomUUID()`), URL, method, payload, and timestamp:

```ts
// In your Angular OfflineOutboxService
async enqueue(url: string, body: unknown): Promise<void> {
  const item = {
    id: crypto.randomUUID(), // Idempotency key!
    url,
    body,
    createdAt: Date.now(),
  };
  await this.idb.put('outbox', item);

  // Ask Service Worker to sync when online (if supported)
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    const reg = await navigator.serviceWorker.ready;
    await (reg as any).sync.register('outbox-sync');
  }
}
```

### Step 2: Drain the Outbox in the Service Worker

```js
self.addEventListener('sync', (event) => {
  if (event.tag === 'outbox-sync') {
    event.waitUntil(drainOutbox());
  }
});
```

If `fetch()` fails inside `drainOutbox()`, **throw an error**—that tells the browser the sync failed so it will automatically retry with exponential backoff.

---

## 3. Crucial Gotchas

1. **Idempotency Keys Are Mandatory:** If a request succeeds on the server but the response drops before reaching the Service Worker, the SW will retry. Your backend **must** deduplicate using `Idempotency-Key: <uuid>` so the user isn't charged twice.
2. **Browser Support (Chromium-only for `SyncManager`):** Safari and Firefox do **not** implement `registration.sync`. Always run `drainOutbox()` on:
   - `window.addEventListener('online', ...)`
   - Angular app startup (`provideAppInitializer`)
3. **Auth Tokens Expire:** If a queued request sits offline for 2 hours, the `access_token` may be expired when the SW wakes up. Handle `401` by refreshing or pausing the outbox until the user re-authenticates.

> **💡 Aha! #2: `IndexedDB` is the bridge between your Angular app and the Service Worker.**
> Service Workers cannot access `localStorage` or Angular's in-memory services, but **both** your Angular app and the Service Worker can read/write the same `IndexedDB` database.

---

## 4. Summary

- **Outbox Pattern** = Persist failed/offline mutations in **`IndexedDB`** with an **idempotency key** and show optimistic UI.
- **Background Sync** = Service Worker `'sync'` event retries the Outbox even after the tab closes (Chromium).
- **Cross-Browser Fallback** = Always also flush the `IndexedDB` Outbox on `'online'` and app boot for Safari/Firefox.
