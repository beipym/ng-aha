# Quotas, Eviction & Persistence (`StorageManager`): Keeping Your Data From Vanishing

Imagine you've built a gorgeous offline-first app. You used IndexedDB, OPFS, maybe even SQLite-Wasm. Your user saves 500MB of notes, photos, and projects.

Then one day, their laptop's SSD gets full. They open your app and... **everything is gone.** Poof. Wiped clean without a single warning.

Welcome to the unspoken rule of browser storage: **by default, all your data is "best-effort" (a polite way of saying "expendable").**

Let's unpack how browser quotas work, when the browser plays Grim Reaper (eviction), and how `StorageManager` (`navigator.storage`) lets you fight back.

---

## 1. How Much Space Do You Actually Get? (Quotas)

Every origin (`https://your-app.com`) gets a **storage quota**—a shared bucket covering:

- `IndexedDB`
- `OPFS`
- `Cache API` (Service Workers)
- `localStorage` / `sessionStorage` (though these still have their own ~5–10MB caps)

How big is that bucket? It depends on the browser and how much free disk space the user has:

- **Chrome / Edge:** Up to **60% of total disk space** per origin (and up to 80% across all origins combined).
- **Firefox:** Up to **50% of free disk space** (with a per-origin cap, e.g. 10% of total disk or 10GB).
- **Safari:** Historically tighter (around **1GB** or a percentage of free space, though modern Safari has loosened up).

### Checking Your Quota in Real Time

Never guess—ask `navigator.storage.estimate()`:

```js
if (navigator.storage && navigator.storage.estimate) {
  const { usage, quota } = await navigator.storage.estimate();

  const usedMB = (usage / (1024 * 1024)).toFixed(2);
  const quotaMB = (quota / (1024 * 1024)).toFixed(2);
  const percent = ((usage / quota) * 100).toFixed(2);

  console.log(`Using ${usedMB} MB of ${quotaMB} MB (${percent}%)`);
}
```

> **Aha! Moment:** `usage` and `quota` are **estimates**, not exact byte-for-byte accounting. Browsers intentionally fuzz them slightly so malicious sites can't fingerprint your exact hard drive size.

---

## 2. Eviction: When the Browser Plays Grim Reaper

When the user's disk gets low, the browser enters **storage pressure** mode and starts deleting data to free up space.

How does it decide who dies first?

1. **Best-effort origins** (the default!) are evicted **first**, usually in **LRU (Least Recently Used)** order—meaning the site you haven't visited in 3 months gets wiped before the site you used yesterday.
2. **All-or-nothing per origin:** When a browser evicts an origin, it doesn't delete _half_ of your IndexedDB—it wipes the **entire origin's** IndexedDB, OPFS, and Cache API together so your app doesn't end up in a half-corrupted zombie state.

### The Safari Plot Twist: The 7-Day Rule

Safari (WebKit) has a famous extra rule: if a user doesn't interact with your site for **7 days**, Safari may wipe **all script-writable storage** (`IndexedDB`, `OPFS`, `localStorage`, `Cache API`)—_even if the user has plenty of disk space!_
_(Exception: if the user installs your site as a PWA / adds it to their Home Screen, Safari treats it much more kindly.)_

---

## 3. Persistence: Earning the "Do Not Delete" Badge

So how do you stop the browser from silently wiping your users' data under disk pressure?

You ask for **Persistent Storage**:

```js
async function requestPersistence() {
  if (!navigator.storage || !navigator.storage.persist) {
    return false;
  }

  // Check if we already have it
  const alreadyPersisted = await navigator.storage.persisted();
  if (alreadyPersisted) {
    console.log('Storage is already persistent!');
    return true;
  }

  // Ask the browser to upgrade us from "best-effort" to "persistent"
  const granted = await navigator.storage.persist();
  console.log(granted ? 'Persistent storage granted!' : 'Denied (still best-effort).');
  return granted;
}
```

### How Does the Browser Decide Whether to Say Yes?

- **Chrome / Edge:** **Never shows a popup.** It silently decides based on engagement heuristics:
  - Is the site installed as a PWA?
  - Is it bookmarked?
  - Has the user granted notification permissions?
  - Does the user visit it frequently?
- **Firefox:** Shows a **permission popup** ("Allow this site to store data in persistent storage?").
- **Safari:** Historically didn't support `persist()` or auto-granted/denied based on PWA status (modern Safari 15.2+ supports the API).

> **Aha! Moment:** Because Chrome decides silently and Firefox shows a popup, **don't call `navigator.storage.persist()` on page load** for a random visitor. Call it _after_ the user does something meaningful—like saving their first project or enabling offline mode.

---

## 4. Practical Checklist for Production Apps

1. **Always wrap writes in `try / catch`** for `QuotaExceededError`—especially when saving large `Blob`s or OPFS files.
2. **Check `estimate()`** before downloading huge offline bundles (e.g., "Need 200MB for offline maps, you have 50MB available").
3. **Request `persist()`** at a meaningful moment, and if it's `false`, gently remind users that their browser may clear offline data if disk space runs low (or encourage them to sync/export).
4. **Never treat browser storage as the _only_ copy** of irreplaceable data—always sync to a server or offer an export/backup button.

---

## TL;DR

- Browser storage is **`"best-effort"` by default**, meaning it can be wiped (all-or-nothing per origin) when disk space is low.
- Use **`navigator.storage.estimate()`** to check `usage` and `quota` before big writes.
- Use **`navigator.storage.persist()`** to upgrade to `"persistent"` storage so the browser won't evict your data without user action.
- **Sync or back up** anything truly irreplaceable!
