### ⚡ Quick-Look Overview: Offline Patterns & Data Sync

#### 1. Offline Caching Strategies (Service Worker / Cache API)

How your app decides between speed, freshness, and offline resilience:

- **Cache-First:** Check cache → if found, return immediately; otherwise fetch from network and cache it.
  - _Best for:_ Static assets (fonts, images, versioned JS/CSS).
- **Network-First:** Try network → if it succeeds, update cache and return; if offline/timeout, fall back to cache.
  - _Best for:_ Frequently changing data where freshness matters (user profile, live feed, API reads).
- **Stale-While-Revalidate (SWR):** Return cached version _immediately_ for instant UI, while fetching an update in the background for next time.
  - _Best for:_ Avatars, non-critical lists, dashboards where "fast + eventually fresh" is ideal.

---

#### 2. Background Sync & the Outbox Pattern

Handling **writes** (POST/PUT/DELETE) when the user is offline:

- **The Outbox Pattern:** Instead of firing a `fetch()` directly and failing, save the intended mutation (payload, endpoint, timestamp, idempotency key) into **`IndexedDB`** as a local "outbox" queue.
- **Background Sync (`SyncManager`):** Register a sync tag (`registration.sync.register('sync-outbox')`). Even if the user closes the tab, the browser wakes the Service Worker once connectivity returns to drain the queue.
- **Key Gotcha:** Always use **idempotency keys** on the server so retries don't create duplicate records, and handle permanent failures (e.g., `400`/`401`) separately from transient network errors.

---

#### 3. Conflict Resolution & CRDTs

What happens when two devices edit the same data offline and then sync:

- **Last-Write-Wins (LWW):** Simplest approach—compare timestamps and keep the newest. _Risk:_ Clock skew and silent data loss if two people edit different fields of the same record.
- **Server-Authoritative / Operational Merge:** Server rejects stale versions (e.g., `409 Conflict` via `ETag` or version numbers) and asks the client to rebase or prompt the user.
- **CRDTs (Conflict-free Replicated Data Types):** Data structures (e.g., **Yjs**, **Automerge**) mathematically designed so concurrent edits from any number of offline devices **always merge deterministically** without a central coordinator.
  - _Best for:_ Collaborative text/canvas editing, shared notes, or local-first apps where "never lose an edit" is non-negotiable.
