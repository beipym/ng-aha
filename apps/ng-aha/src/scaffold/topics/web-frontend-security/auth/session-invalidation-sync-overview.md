# Multi-Tab Logout & Session Sync: Quick-Look Cheatsheet

## The TL;DR Analogy
* **`BroadcastChannel`:** A hotel intercom. Tab 1 yells *"WE'RE CHECKING OUT!"* and Tabs 2–5 immediately wipe their state and go to `/login`.
* **`localStorage` `storage` event:** Slapping a sticky note on the shared fridge. Works, but clunkier.

---

## Core Rules of Thumb

> **💡 Aha! #1:** `BroadcastChannel` is fire-and-forget—no stale flags left behind in `localStorage`.

> **⚠️ Gotcha:** Using `localStorage`? The `storage` event **never fires in the tab that wrote it**, and **won't fire at all** if you write the same value twice. Always write `Date.now().toString()`.

> **⚠️ Gotcha #2:** Client-side sync is for **UX & shoulder-surfing protection**. True invalidation requires the backend to clear the `HttpOnly` cookie and revoke the refresh token `familyId`.

---

## The 3-Line `BroadcastChannel` Pattern
```typescript
const ch = new BroadcastChannel('auth_channel');
ch.onmessage = (e) => { if (e.data.type === 'LOGOUT') { clearTokens(); router.navigate(['/login']); } };
// On logout:
ch.postMessage({ type: 'LOGOUT' });
```

---

## At a Glance

| Mechanism | Speed | Payload | Persists? | Role |
| :--- | :--- | :--- | :--- | :--- |
| **`BroadcastChannel`** | Instant | Objects | ❌ No | Primary UI sync |
| **`localStorage` event** | Instant | Strings | ✅ Yes | Legacy fallback |
| **Backend Revocation** | On next API call | N/A | ✅ Yes | **True security** |
