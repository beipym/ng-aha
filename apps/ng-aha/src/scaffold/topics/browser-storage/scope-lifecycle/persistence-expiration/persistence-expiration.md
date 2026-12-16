# Persistence & Expiration: How Long Does Browser Data Actually Live?

One of the biggest lies we tell ourselves as web developers is: _"I saved it to `localStorage`, so it'll be there forever."_

Spoiler: **Nothing in the browser is guaranteed to live forever.** Some data dies when you close a tab. Some dies on a timer. Some dies when your laptop's SSD gets full. And some dies because Safari felt like cleaning house after 7 days.

Let's map out the **exact lifespan** of every browser storage mechanism—how **expiration** works, how **persistence** works, and how to stop your users' data from vanishing at the worst possible moment.

---

## 1. The 4 Lifespans of Browser Storage

Think of browser data like food in your kitchen:

1. **Ice Cream on the Counter (`sessionStorage`, Session Cookies):**
   Dies the moment the **tab** (for `sessionStorage`) or **browser session** (for session cookies) closes.
2. **Milk with an Expiration Date (Persistent Cookies with `Expires` / `Max-Age`):**
   Has a built-in self-destruct timer. Once the clock hits zero, the browser throws it out.
3. **Pantry Staples ("Best-Effort" `localStorage`, `IndexedDB`, `OPFS`, `Cache Storage`):**
   No automatic expiration date—it _tries_ to stick around forever, **until** the browser runs low on disk space (eviction) or the user clears site data.
4. **Canned Goods in a Bunker (`navigator.storage.persist()`):**
   Marked **"Persistent"**—the browser promises _not_ to delete it automatically under disk pressure without explicit user action.

---

## 2. Cookies: The Only Storage With Built-In Expiration

`localStorage`, `IndexedDB`, `OPFS`, and `Cache Storage` **do not have a TTL (Time-To-Live) feature**. If you want something in `localStorage` to expire in 1 hour, _you_ have to store a timestamp and check it yourself.

**Cookies** are the only ones with native expiration:

- **Session Cookie (no `Expires` or `Max-Age`):**
  Lives until the browser closes.
  _(Gotcha: Chrome/Firefox "Continue where you left off" session restore can keep session cookies alive across restarts!)_
- **`Max-Age=<seconds>` (Recommended):**
  Relative countdown. `Max-Age=3600` = dies in 1 hour. Immune to the user's system clock being wrong!
- **`Expires=<HTTP-date>`:**
  Absolute timestamp (`Wed, 21 Oct 2026 07:28:00 GMT`). If the user's laptop clock is set to 2099, your cookie expires immediately.

> **Aha! Moment:** Modern browsers **cap** how long a cookie can live! Chrome, for example, caps `Max-Age` / `Expires` at **400 days**. Even if you set `Max-Age=999999999`, the browser quietly clamps it to 400 days.

---

## 3. `sessionStorage` vs. `localStorage`: Tab vs. Forever-ish

- **`sessionStorage`:**
  - Scoped to **one tab** (and one origin).
  - Survives page reloads (`F5`) and even tab crashes/restores.
  - **Dies** when the tab closes.
  - Duplicate a tab? The new tab gets a _copy_ of `sessionStorage`, and then they diverge.
- **`localStorage`:**
  - Survives tab closes, browser restarts, and computer reboots.
  - **Never expires** on its own—unless the user clears browsing data, you call `localStorage.removeItem()`, or the browser evicts the origin.

### DIY Expiration Pattern for `localStorage`

Since `localStorage` has no TTL, wrap it yourself:

```js
function setWithTTL(key, value, ttlMs) {
  const item = {
    value,
    expiresAt: Date.now() + ttlMs,
  };
  localStorage.setItem(key, JSON.stringify(item));
}

function getWithTTL(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;

  const item = JSON.parse(raw);
  if (Date.now() > item.expiresAt) {
    localStorage.removeItem(key); // Clean up expired item
    return null;
  }
  return item.value;
}

// Save for 10 minutes
setWithTTL('promoBannerDismissed', true, 10 * 60 * 1000);
```

---

## 4. `IndexedDB`, `OPFS`, and `Cache Storage`: Best-Effort vs. Persistent

All three share the origin's **StorageManager** bucket, which has two modes:

1. **`"best-effort"` (Default):**
   No expiration date, **but** if the user's disk gets full, the browser can wipe your entire origin's data (in LRU—Least Recently Used—order) without asking.
2. **`"persistent"`:**
   You call `await navigator.storage.persist()`. If granted, the browser **will not** auto-evict your data under disk pressure.

_(For the full deep dive on quotas, LRU eviction, and `StorageManager`, see [storage-manager-guide.md](storage-manager-guide.md).)_

---

## 5. The Plot Twists (Incognito, Safari, and User Clearing)

Even if you do everything right, three things can still wipe your data:

1. **Incognito / Private Browsing:**
   Everything (`cookies`, `localStorage`, `IndexedDB`, `OPFS`, `Cache Storage`) is wiped the moment the last private window closes.
2. **Safari's 7-Day Rule:**
   In Safari (WebKit), if a user doesn't interact with your site for **7 days**, Safari may delete **all script-writable storage** (`localStorage`, `IndexedDB`, `OPFS`, `Cache Storage`)—even if there's plenty of disk space. _(PWAs added to the Home Screen are exempt.)_
3. **The User's "Clear Browsing Data" Button:**
   Users can nuke everything at any time. **Never** treat browser storage as the sole copy of irreplaceable data—always sync to a backend or offer an export.

---

## 6. Quick Cheat Sheet

| Storage                            | Default Lifespan     | Native Expiration?              | Survives Tab Close? | Survives Disk Pressure?         |
| :--------------------------------- | :------------------- | :------------------------------ | :------------------ | :------------------------------ |
| **Session Cookie**                 | Until browser closes | No                              | Depends on browser  | Yes (tiny)                      |
| **Persistent Cookie**              | Up to 400 days       | **Yes** (`Max-Age` / `Expires`) | Yes                 | Yes (tiny)                      |
| **`sessionStorage`**               | Until tab closes     | No                              | **No**              | N/A                             |
| **`localStorage`**                 | Forever-ish          | No (DIY)                        | Yes                 | Best-effort                     |
| **`IndexedDB` / `OPFS` / `Cache`** | Forever-ish          | No (DIY)                        | Yes                 | Only if **`persist()`** granted |

---

## TL;DR

- **Cookies** are the only storage with built-in expiration (`Max-Age` > `Expires`, capped at 400 days).
- **`sessionStorage`** dies with the tab; **`localStorage`** has no TTL (build your own wrapper if you need one).
- **`IndexedDB`, `OPFS`, and `Cache Storage`** are `"best-effort"` by default—call `navigator.storage.persist()` if you need them to survive disk pressure.
- **Incognito** wipes everything on close, and **Safari** may wipe script-writable storage after 7 days of inactivity.
