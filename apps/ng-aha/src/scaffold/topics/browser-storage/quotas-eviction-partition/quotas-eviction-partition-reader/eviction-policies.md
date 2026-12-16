# Eviction Policies (Best-Effort vs. Persistent Storage)

## 1. The Mental Model: Street Parking vs. A Reserved Garage Spot

Think of browser storage like **parking your car in a crowded city**:

- **Best-Effort Storage (Default):** You parked on the street. It's free and works great—until the city runs out of space or needs to clear the snow. Without asking you, **the tow truck (the browser) can haul your car away** to make room for someone else.
- **Persistent Storage (`navigator.storage.persist()`):** You bought a **reserved garage spot**. Even when the street is packed and the tow trucks are out, the browser **promises not to evict your origin's data** unless the user manually goes into Settings and clears site data.

> **💡 Aha! #1: Browser storage is _not_ permanent by default.**
> Every `IndexedDB` database, `Cache API` entry, and `OPFS` file you write starts out as **Best-Effort**—meaning the browser can silently wipe it when the user's disk gets low.

---

## 2. How It Works Under the Hood

Browsers manage disk space using **storage buckets** (usually scoped per origin or site). When total browser storage exceeds its global limit—or the OS reports low disk space—the browser triggers **eviction**.

### How Eviction Picks Its Victims (LRU)

1. **Only Best-Effort origins are eligible.** Persistent origins are skipped.
2. **Least Recently Used (LRU) goes first.** The browser looks at when each origin was last interacted with. If the user hasn't visited `old-blog.com` in 3 months, its `IndexedDB` and `Cache API` are first on the chopping block.
3. **All-or-nothing per origin (usually).** Browsers don't surgically delete half of your `IndexedDB` tables—they **nuke the entire origin's storage bucket** so your app isn't left in a corrupted, half-deleted state.

> **⚠️ Gotcha: Eviction is _silent_!**
> There is no `onstorageevicted` event. Your app simply wakes up on the next visit with an empty `IndexedDB` and an empty `Cache API`.

### Requesting Persistent Storage

```js
async function ensurePersistence() {
  if (!navigator.storage?.persist) {
    return false;
  }

  // Check if we're already persisted
  const alreadyPersisted = await navigator.storage.persisted();
  if (alreadyPersisted) {
    console.log('Already in the reserved garage!');
    return true;
  }

  // Ask the browser to upgrade us from Best-Effort -> Persistent
  const granted = await navigator.storage.persist();
  console.log(granted ? 'Upgraded to Persistent!' : 'Denied — staying Best-Effort.');
  return granted;
}
```

---

## 3. Browser Quirks & Classic Dev Traps

### 1. Chrome vs. Firefox: Silent Heuristic vs. User Prompt

- **Chromium (Chrome/Edge):** Never shows a popup. It **silently auto-grants** `persist()` if the site has high engagement, is bookmarked, has notifications enabled, or is **installed as a PWA**. Otherwise, it silently returns `false`.
- **Firefox:** Shows a **permission prompt** to the user (_"Allow site.com to store data in persistent storage?"_).
- **Safari:** Historically aggressive with eviction (e.g., 7-day cap on script-writable storage if the user doesn't interact with the site, unless installed to Home Screen).

### 2. `localStorage` & Cookies Are Treated Differently

`navigator.storage.persist()` governs **Quota-managed storage** (`IndexedDB`, `Cache API`, `OPFS`, Service Workers). `localStorage` and `cookies` have their own separate, smaller mechanisms (though Safari's 7-day ITP rule can still wipe JS-set `localStorage` and `document.cookie` if the user doesn't revisit).

### 3. Persistent ≠ Immortal

"Persistent" only protects you from **automatic browser eviction**. The user can _always_ still clear site data manually in DevTools or Browser Settings, and **Incognito/Private Mode** always wipes everything on exit regardless.

> **💡 Aha! #2: Treat client storage as a _cache_, not your _source of truth_—unless you're local-first with sync.**
> Even with `persist()`, users clear browser data, switch devices, or lose laptops. Always design your app to gracefully re-hydrate from the server if local storage vanishes.

---

## 4. When to Use (and When to Avoid) Persistent Storage

### Request `persist()` When:

- **Offline-first / Local-first apps:** Note-taking apps, PWAs, field-service apps, or local editors where losing unsynced `IndexedDB` data means **data loss**.
- **Heavy media/asset caching:** Offline video/audio players or map-tile caches where re-downloading gigabytes would be painful.

### Don't Bother When:

- **Standard web apps with server-backed state:** If your `IndexedDB` or `Cache API` is just a performance cache for API responses, **Best-Effort is ideal**—let the browser clean up after you if the user's disk gets full.

---

## 5. Quick Comparison Table

| Feature                          | Best-Effort Storage (Default)        | Persistent Storage (`persist()`)             |
| :------------------------------- | :----------------------------------- | :------------------------------------------- |
| **Eviction under disk pressure** | **Yes** (silently wiped via LRU)     | **No** (protected from automatic eviction)   |
| **User / DevTools manual clear** | Wiped                                | Wiped                                        |
| **Incognito / Private Mode**     | Wiped on window close                | Wiped on window close                        |
| **How to get it**                | Automatic                            | `await navigator.storage.persist()`          |
| **Browser UX**                   | None                                 | Silent heuristic (Chrome) / Prompt (Firefox) |
| **Best for**                     | Performance caches, replaceable data | Offline-first apps, unsynced user data, PWAs |
