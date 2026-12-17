## `bfcache` (Back/Forward Cache) Interactions [Next]

The **Back/Forward Cache (`bfcache`)** is an in-memory snapshot of an entire page (DOM, JS heap, scroll position, pending timers) preserved when the user navigates away, enabling instant back/forward navigation.

### How Storage APIs Block or Break `bfcache`

1. **Open `IndexedDB` Connections / Locks**:
   - Holding an open `IDBDatabase` connection when another tab triggers a `versionchange` (e.g., schema upgrade) will **evict** the `bfcache`d page (or block the upgrade if not handled).
   - **Best Practice**: Listen for `onversionchange` and close the connection:
     ```ts
     db.onversionchange = () => {
       db.close();
     };
     ```
2. **Active `navigator.locks` (Web Locks API)**:
   - Holding an exclusive Web Lock when navigating away prevents the page from entering `bfcache` (or causes eviction) because a frozen page cannot release the lock.
3. **OPFS `SyncAccessHandle`**:
   - An open `FileSystemSyncAccessHandle` in a Dedicated Worker holds an exclusive file lock. Close it on `pagehide` if the worker may be frozen, or manage it carefully.
4. **Deprecated `unload` Listeners**:
   - Registering an `unload` event listener disables `bfcache` in most browsers. Always use `pagehide` and `pageshow` (`event.persisted === true`) instead.
5. **Stale State on Restore**:
   - When a page is restored from `bfcache` (`pageshow` with `event.persisted`), `localStorage`, `IndexedDB`, or cookies may have been modified by other tabs while the page was frozen. Re-sync critical state (e.g., auth status) in `pageshow`.
