### ⚡ Quick-Look Overview: Background Sync & Outbox Pattern

**The Mental Model (The Mailbox Outside the Post Office):**
When a user submits a mutation offline, don't let `fetch()` fail and lose it:

- **Outbox Pattern (`IndexedDB`):** Drop the mutation into a local `IndexedDB` queue and show **Optimistic UI** ("Saved locally").
- **Background Sync (`SyncManager`):** The postal carrier—wakes the Service Worker when connectivity returns to drain the Outbox, **even if the user closed the tab**.

**The 4-Step Flow:**

1. **Queue:** Save `{ id: crypto.randomUUID(), url, body, createdAt }` to `IndexedDB` (which both Angular and the Service Worker can access—unlike `localStorage`).
2. **Register:** Call `reg.sync.register('outbox-sync')` (when `SyncManager` is supported).
3. **Wake & Drain:** On the SW `'sync'` event, `event.waitUntil(drainOutbox())` POSTs each item and deletes it on success.
4. **Retry:** If `fetch()` fails, **throw** so the browser retries with exponential backoff.

**3 Crucial Gotchas:**

- **Idempotency Keys Are Mandatory:** Always send `Idempotency-Key: <uuid>` so retries don't duplicate orders/charges.
- **Chromium-Only `SyncManager`:** Safari & Firefox don't support Background Sync—always pair it with a fallback flush on `window` `'online'` and app startup (`provideAppInitializer`).
- **Expired Auth Tokens:** Queued requests sitting offline for hours may hit `401`—refresh the token or pause the outbox until re-authenticated.
