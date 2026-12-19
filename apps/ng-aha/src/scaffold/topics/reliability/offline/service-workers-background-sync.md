# Service Workers & Background Sync (App Shell & `SyncManager`)

## 1. The Mental Model: The Night-Shift Butler

Normally, when you close a browser tab, your Angular app **dies**. Any pending `Outbox` items have to wait until the user remembers to reopen the app.

A **Service Worker** is a night-shift butler living in a separate background thread.
- **App Shell Caching:** Even if the internet is completely dead, the butler hands you the cached HTML/JS/CSS (`ngsw-config.json`) so the app boots instantly.
- **Background Sync (`SyncManager`):** You hand the butler a note (*"Send this when Wi-Fi comes back"*) and close the tab. Even with the tab closed, the browser wakes the butler up the moment connectivity returns!

---

## 2. App Shell Caching in Angular (`@angular/pwa`)

Angular's built-in `ngsw-worker.js` caches your app shell automatically via `ngsw-config.json`:
- **`installMode: "prefetch"`**: Downloads JS/CSS bundles in the background immediately (great for the App Shell).
- **`installMode: "lazy"`**: Caches assets (like images) only when first requested.

---

## 3. Background Sync (`SyncManager` API)

When a mutation fails offline and you've saved it to IndexedDB, register a sync tag:

```ts
// In your Angular service:
async scheduleBackgroundSync() {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    const reg = await navigator.serviceWorker.ready;
    await (reg as any).sync.register('outbox-sync');
  }
}
```

Then, inside your custom Service Worker (`sw.js`):

```ts
self.addEventListener('sync', (event: any) => {
  if (event.tag === 'outbox-sync') {
    // event.waitUntil keeps the SW alive until the Promise resolves!
    event.waitUntil(drainIndexedDBOutbox());
  }
});
```

> **💡 Aha! #1: `event.waitUntil()` is mandatory!**
> Browsers aggressively kill idle Service Workers to save RAM. Wrapping your replay in `event.waitUntil(promise)` tells the browser: *"Don't shoot the butler yet, he's still mailing the letters!"*

> **⚠️ Gotcha: Browser Support & `ngsw-worker.js`**
> 1. **`SyncManager` is Chromium-only** (Chrome, Edge, Android). **Safari/iOS does NOT support Background Sync.** Always keep an in-app `online` event listener as a fallback!
> 2. Angular's default `ngsw-worker.js` does **not** include custom `sync` event handlers—you'd need a wrapper SW (`importScripts('ngsw-worker.js')`) or Workbox.

---

## 4. Comparison: In-App Replay vs. Background Sync

| Feature | In-App `online` Replay | Service Worker `SyncManager` |
| :--- | :--- | :--- |
| **Works if tab is closed?** | No | **Yes** |
| **Browser Support** | 100% (All browsers) | Chromium only (No Safari/iOS) |
| **Setup Complexity** | Low | High (Custom SW + IndexedDB) |
