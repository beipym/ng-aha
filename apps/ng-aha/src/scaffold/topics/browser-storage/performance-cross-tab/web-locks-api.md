# Web Locks API (`navigator.locks`)

_(Subject: Performance & Cross-Tab Coordination)_

## 1. The Mental Model: The Single Bathroom Key at a Coffee Shop

Imagine 4 browser tabs open to the same app (`app.example.com`). All 4 tabs suddenly realize the user's **auth access token** expired and want to call `/refresh-token` at the exact same millisecond.

Without coordination, all 4 tabs fire `/refresh-token` simultaneously—causing a **race condition** (and if your backend uses refresh-token rotation, 3 of those tabs will get `401 Unauthorized` and log the user out!).

- **The Web Locks API (`navigator.locks`)** is the **single physical bathroom key** hanging behind the counter.
- **Exclusive Lock (`'exclusive'`):** Only **one** tab (or Worker) can hold the key at a time. Everyone else waits in line until the holder finishes and returns the key.
- **Shared Lock (`'shared'`):** Multiple tabs can **read** at the same time, but if someone requests an **exclusive** lock to **write**, they wait for all readers to finish first.

> **💡 Aha! #1: The lock automatically releases if the tab crashes or closes.**
> Unlike DIY `localStorage` mutexes (which get stuck forever if a tab is force-closed), Web Locks are **managed by the browser**. If the tab holding the lock closes or crashes, the browser immediately releases the lock to the next tab in line.

---

## 2. How It Works (`navigator.locks.request`)

The API is Promise-based. You pass a **lock name** and an `async` callback. The lock is held **for as long as the Promise returned by your callback is pending**.

```js
await navigator.locks.request('auth-token-refresh', async (lock) => {
  // Only ONE tab across the entire origin can be inside this block at a time!
  const currentToken = localStorage.getItem('access_token');
  if (isTokenStillValid(currentToken)) {
    return currentToken; // Another tab already refreshed it while we waited!
  }

  const newToken = await fetch('/api/refresh-token', { method: 'POST' }).then((r) => r.json());
  localStorage.setItem('access_token', newToken);
  return newToken;
});
// Lock is automatically released here when the async callback resolves (or rejects)
```

---

## 3. Key Options & Modes

### 1. `mode: 'exclusive'` (default) vs `'shared'`

- **`'exclusive'`**: Only 1 holder at a time. Use for **writes**, **token refreshes**, or **leader election**.
- **`'shared'`**: Multiple holders simultaneously, as long as no `'exclusive'` lock is held. Use for **concurrent reads** of shared `IndexedDB` state.

### 2. `ifAvailable: true` (Non-Blocking Check)

Don't wait in line—if the lock is already taken, `lock` is `null` immediately.

```js
await navigator.locks.request('sync-job', { ifAvailable: true }, async (lock) => {
  if (!lock) {
    console.log('Another tab is already syncing. Skipping.');
    return;
  }
  await runBackgroundSync();
});
```

### 3. `steal: true` (Force Takeover)

Breaks any currently held lock with that name and grants it immediately (rarely needed; use with caution).

### 4. `signal: AbortSignal` (Timeout / Cancellation)

Cancel waiting for a lock if it takes too long:

```js
const controller = new AbortController();
setTimeout(() => controller.abort(), 3000);

await navigator.locks.request('db-write', { signal: controller.signal }, async () => {
  // ...
});
```

> **💡 Aha! #2: Leader Election in 5 Lines of Code.**
> Want only ONE tab to maintain a WebSocket connection or run a polling interval? Request an `'exclusive'` lock and return a **Promise that never resolves** (`new Promise(() => {})`). That tab stays the leader until it closes, at which point the browser automatically hands the lock to the next waiting tab!

---

## 4. Angular Pattern: Safe Token Refresh Interceptor

In an Angular `HttpInterceptorFn`, wrapping your refresh logic in `navigator.locks.request` prevents multi-tab token-rotation races:

```ts
async function refreshAccessTokenSafely(): Promise<string> {
  return navigator.locks.request('ng-auth-refresh', async () => {
    // Double-check if another tab already refreshed while we were queued
    const latest = localStorage.getItem('access_token');
    if (latest && !isExpired(latest)) {
      return latest;
    }

    const res = await fetch('/api/auth/refresh', { method: 'POST' });
    const { accessToken } = await res.json();
    localStorage.setItem('access_token', accessToken);
    return accessToken;
  });
}
```

---

## 5. Summary

- **`navigator.locks.request(name, callback)`** coordinates async work across **tabs, iframes (same partition), and Web Workers**.
- **Zero-cleanup safety:** If a tab crashes or closes, the browser releases its locks automatically.
- **Best use cases:** Token refresh deduplication, `IndexedDB` read/write coordination, and single-tab leader election.
