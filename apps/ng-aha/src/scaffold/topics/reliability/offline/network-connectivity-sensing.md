# Network Connectivity Sensing (`navigator.onLine`, Events & Optimistic UI)

## 1. The Mental Model: The "Open" Sign on a Diner Door

Imagine walking up to a diner. The neon **"OPEN"** sign is glowing (`navigator.onLine === true`). Does that guarantee the kitchen has food, the grill works, and your order will go through? **Nope.** The power could be out in the kitchen, or the chef could be locked in the walk-in freezer.

`navigator.onLine` only tells you if your device is connected to *a* network (like your home router or a café Wi-Fi with a captive portal). It does **not** guarantee actual internet reachability.

---

## 2. How It Works in Angular (Signals + RxJS)

You can wrap `online` / `offline` window events into a clean Angular Signal service:

```ts
import { Injectable, signal } from '@angular/core';
import { fromEvent, merge, map, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

@Injectable({ providedIn: 'root' })
export class ConnectivityService {
  private readonly online$ = merge(
    fromEvent(window, 'online').pipe(map(() => true)),
    fromEvent(window, 'offline').pipe(map(() => false))
  ).pipe(startWith(navigator.onLine));

  readonly isOnline = toSignal(this.online$, { initialValue: navigator.onLine });
}
```

> **💡 Aha! #1: `navigator.onLine === true` can still mean "no internet"!**
> Connected to Wi-Fi with no ISP? Hotel captive portal? VPN dropped? `navigator.onLine` is still `true`! Only a real HTTP failure (`status === 0` or a lightweight `/health` ping) proves you're truly offline.

> **⚠️ Gotcha: Don't poll `/health` every 2 seconds!**
> Polling drains mobile batteries and hammers your backend. Instead, **combine** `navigator.onLine` with your HTTP interceptor: if any request fails with `status === 0`, flip a `reachability` signal to `false` and only then run a gentle backoff ping.

---

## 3. Optimistic UI: Lying Politely to the User

When the user clicks **"Like"** or **"Save Note"** while offline (or on flaky 3G):
1. **Update the UI immediately** (add the item to your Signal/Store with `pending: true`).
2. **Fire the HTTP request** (or stage it in an Outbox).
3. **If it fails permanently** (e.g., `403` or `422`), **roll back** the state and show a toast.

```ts
// Optimistic update + rollback
toggleLike(postId: string) {
  const prev = this.posts();
  this.posts.update(list => list.map(p => p.id === postId ? { ...p, liked: !p.liked } : p));

  this.http.post(`/api/posts/${postId}/like`, {}).subscribe({
    error: () => {
      this.posts.set(prev); // Rollback!
      this.toast.error('Could not save like.');
    },
  });
}
```

---

## 4. Comparison: Sensing Strategies

| Method | Accuracy | Battery / Network Cost | Best Use |
| :--- | :--- | :--- | :--- |
| **`navigator.onLine` + events** | Low-Medium (LAN only) | Zero | Instant offline banner |
| **HTTP `status === 0` detection** | High | Zero (piggybacks on real calls) | Triggering offline mode |
| **Periodic `/health` ping** | High | High if frequent | Only *after* `status === 0` |
