# Network Connectivity Sensing — Overview

> **Mental Model:** `navigator.onLine` is the neon "OPEN" sign on a diner—it doesn't prove the kitchen has power, just that the door isn't bolted.

## The Cheat Sheet

- **Use `fromEvent(window, 'online' | 'offline')` + `toSignal()`** for instant, zero-cost UI banners.
- **Never trust `navigator.onLine === true` blindly:** Captive portals and dead routers still report `true`.
- **Piggyback on `status === 0`:** Let real failed HTTP requests flip your app into "offline/degraded" mode.
- **Optimistic UI:** Update Signals immediately, then roll back in `error` if the server rejects it.

```ts
readonly isOnline = toSignal(
  merge(
    fromEvent(window, 'online').pipe(map(() => true)),
    fromEvent(window, 'offline').pipe(map(() => false))
  ).pipe(startWith(navigator.onLine)),
  { initialValue: navigator.onLine }
);
```
