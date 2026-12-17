# Cross-Tab Communication (`storage` Event & `BroadcastChannel`)

_(Subject: Performance & Cross-Tab Coordination)_

## 1. The Mental Model: The Shared Bulletin Board vs. The Walkie-Talkie

Imagine you have **three browser tabs** open to the same app (`app.example.com`). They are three separate rooms in the same building.

- **`storage` Event (`localStorage`):** A **shared bulletin board** in the hallway. When Tab A pins a note (`localStorage.setItem`), **Tab B and Tab C** get notified that the board changed—but **Tab A itself does not**. Also, you can only pin **text** (`string`) on the board, and it stays pinned even after everyone leaves.
- **`BroadcastChannel`:** A **walkie-talkie** tuned to a specific channel name (e.g., `'auth-sync'`). When Tab A speaks (`channel.postMessage`), every _other_ tab tuned to `'auth-sync'` hears it **immediately in memory**—no disk write, no `JSON.stringify` required, and nothing is persisted.

> **💡 Aha! #1: Neither mechanism notifies the sender tab.**
> Both `window.addEventListener('storage', ...)` and `BroadcastChannel.onmessage` **only fire in _other_ tabs** of the same origin—never in the tab that initiated the write or `postMessage`.

---

## 2. The `storage` Event (`localStorage`)

### How It Works

Whenever any tab modifies `localStorage` (`setItem`, `removeItem`, `clear`), the browser fires a `storage` event on `window` in **all other same-origin tabs**.

```js
// Tab A (Sender)
localStorage.setItem('auth_event', JSON.stringify({ type: 'LOGOUT', ts: Date.now() }));

// Tab B & Tab C (Receivers)
window.addEventListener('storage', (event) => {
  if (event.key === 'auth_event' && event.newValue) {
    const payload = JSON.parse(event.newValue);
    if (payload.type === 'LOGOUT') {
      // Redirect to login
    }
  }
});
```

### Gotchas & Quirks

1. **No-Op Writes Are Ignored:** If `localStorage.getItem('theme')` is already `'dark'` and you call `localStorage.setItem('theme', 'dark')`, **no `storage` event fires**. That's why people often append a timestamp (`ts: Date.now()`) for event-style messages.
2. **Synchronous I/O + String-Only:** Every message hits `localStorage` (synchronous disk/storage I/O) and requires `JSON.stringify` / `JSON.parse`.
3. **`sessionStorage` Does NOT Trigger Cross-Tab Events:** `sessionStorage` is isolated per tab.

---

## 3. `BroadcastChannel`

### How It Works

`BroadcastChannel` creates an in-memory pub/sub bus scoped to the **origin** (and **storage partition**).

```js
// In any tab (Tab A, Tab B, Tab C)
const channel = new BroadcastChannel('app-sync');

// Send a message (Structured Clone: objects, Maps, Sets, Blobs, etc.)
channel.postMessage({ type: 'CART_UPDATED', itemCount: 3 });

// Receive messages from OTHER tabs
channel.onmessage = (event) => {
  console.log('Received from another tab:', event.data);
};

// Always clean up when the component/service is destroyed
channel.close();
```

### Why `BroadcastChannel` Usually Wins

- **No Disk I/O:** Purely in-memory messaging.
- **Structured Clone:** Send plain objects, `Map`, `Set`, `Date`, `ArrayBuffer`, etc., without `JSON.stringify`.
- **Named Channels:** Separate concerns cleanly (`'auth-channel'`, `'cart-channel'`, `'sw-updates'`).

> **💡 Aha! #2: `BroadcastChannel` is fire-and-forget.**
> If Tab B isn't open _when_ Tab A sends the message, Tab B will **never** see it. Use `BroadcastChannel` for live signals, and `IndexedDB` / `localStorage` for state that newly opened tabs need to read on startup.

---

## 4. Angular Pattern: Cross-Tab Sync Service

In Angular, wrap `BroadcastChannel` in a singleton service (`providedIn: 'root'`) and clean it up with `DestroyRef` (or `ngOnDestroy`):

```ts
import { Injectable, DestroyRef, inject } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CrossTabService {
  private channel = new BroadcastChannel('ng-app-sync');
  private messages$ = new Subject<{ type: string; payload?: unknown }>();

  readonly onMessage$ = this.messages$.asObservable();

  constructor() {
    this.channel.onmessage = (event) => {
      this.messages$.next(event.data);
    };

    inject(DestroyRef).onDestroy(() => {
      this.channel.close();
      this.messages$.complete();
    });
  }

  broadcast(type: string, payload?: unknown): void {
    this.channel.postMessage({ type, payload });
  }
}
```

---

## 5. Comparison & When to Use Which

| Feature               | `storage` Event (`localStorage`)               | `BroadcastChannel`                                  |
| :-------------------- | :--------------------------------------------- | :-------------------------------------------------- |
| **Transport**         | Persisted disk/storage write                   | In-memory pub/sub                                   |
| **Data Types**        | `string` only (`JSON` required)                | Structured Clone (objects, `Map`, `Blob`, etc.)     |
| **Persistence**       | Persists after tabs close                      | Ephemeral (live tabs only)                          |
| **Same-Tab Delivery** | No                                             | No                                                  |
| **Performance**       | Slower (sync I/O + JSON)                       | Fast (async, no disk I/O)                           |
| **Best For**          | State that must survive reload + notify others | Real-time signals (`LOGOUT`, `REFETCH`, `TAB_PING`) |

---

## 6. Summary

- Use **`BroadcastChannel`** for fast, real-time cross-tab signals without touching disk.
- Use **`storage` events** only when you already need the value persisted in `localStorage`—and remember that identical values won't re-trigger the event.
- Remember **Storage Partitioning**: both `localStorage` and `BroadcastChannel` are isolated per `(Top-Level Site, Origin)` in 3rd-party iframes.
