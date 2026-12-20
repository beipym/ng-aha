# Service Workers & Background Sync — Overview

> **Mental Model:** A night-shift butler. Even after you close the browser tab, the butler stays behind to serve your cached App Shell and mail your IndexedDB Outbox the second Wi-Fi returns.

## The Cheat Sheet

- **App Shell (`@angular/pwa`):** `ngsw-worker.js` caches your HTML/JS/CSS so the app boots offline.
- **Background Sync (`SyncManager`):** Register `reg.sync.register('outbox-sync')` from Angular, handle `self.addEventListener('sync', ...)` in your SW.
- **Always use `event.waitUntil(promise)`:** Keeps the SW alive until the Outbox finishes draining.
- **Safari/iOS Warning:** `SyncManager` is Chromium-only! Always keep an in-app `online` fallback.

```ts
// Register sync from Angular:
const reg = await navigator.serviceWorker.ready;
await (reg as any).sync.register('outbox-sync');
```
