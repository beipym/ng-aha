# Offline Caching Strategies (Cache-First, Network-First, Stale-While-Revalidate)

_(Subject: Offline & Caching)_

## 1. The Mental Model: The Kitchen Pantry vs. The Grocery Store

When your Angular app (via a **Service Worker** + **Cache API**) needs data or assets, it has to decide between **speed/offline reliability** (the pantry) and **freshness** (the grocery store):

- **Cache-First:** Check the pantry first. If it's there, eat immediately—**don't even go to the store**. Only go to the store if the pantry is empty.
- **Network-First:** Always go to the store first for the freshest food. Only fall back to the pantry if the store is closed (offline / timeout).
- **Stale-While-Revalidate (SWR):** Serve whatever is in the pantry **immediately** so nobody waits, _while_ sending someone to the store in the background to restock the pantry for **next time**.

> **💡 Aha! #1: There is no single "best" strategy—you match the strategy to how fast the resource changes.**
>
> - **Hashed JS/CSS bundles (`main.a1b2c3.js`)** never change → **Cache-First**.
> - **API data that must be accurate (`/api/balance`, `/api/orders`)** → **Network-First**.
> - **Avatars, feeds, config, or semi-fresh lists** → **Stale-While-Revalidate**.

---

## 2. The Three Strategies Under the Hood

### 1. Cache-First (Cache Falling Back to Network)

- **Flow:** `Cache` → (hit? return!) → (miss? `fetch()` → save to `Cache` → return).
- **Pros:** Instant load (`0ms` network), works 100% offline.
- **Cons:** If the URL isn't content-hashed, users stay stuck on old versions until the cache is cleared.
- **Best for:** Versioned static assets (`.js`, `.css`, fonts, icons, images).

### 2. Network-First (Network Falling Back to Cache)

- **Flow:** `fetch()` (with optional timeout) → (ok? save to `Cache` → return) → (offline/error? return from `Cache`).
- **Pros:** Always fresh when online; still works offline with the last known response.
- **Cons:** Slow on bad/flaky 3G connections (unless you add a timeout).
- **Best for:** User profiles, dashboards, critical API `GET` requests, HTML shell.

### 3. Stale-While-Revalidate (SWR)

- **Flow:**
  1. Return `Cache` **immediately** (if present).
  2. **In parallel**, `fetch()` from network and update `Cache` silently for the _next_ request.
- **Pros:** Instant UI + self-healing freshness.
- **Cons:** The user sees _slightly stale_ data on the current render (until next reload/request, unless your UI also listens for updates).
- **Best for:** Product catalogs, avatars, news feeds, non-critical API data.

> **💡 Aha! #2: In Angular's Service Worker (`ngsw-config.json`), these map directly to `installMode` and `strategy`.**
>
> - `assetGroups` with `installMode: "prefetch"` = **Cache-First** for your app shell & hashed bundles.
> - `dataGroups` with `strategy: "freshness"` = **Network-First** (with `timeout`).
> - `dataGroups` with `strategy: "performance"` = **Cache-First / SWR-style** (serves cached data until `maxAge` expires).

---

## 3. Comparison Table

| Strategy                   | Speed            | Freshness               | Offline Support | Best For                             |
| :------------------------- | :--------------- | :---------------------- | :-------------- | :----------------------------------- |
| **Cache-First**            | Fastest          | Low (unless hashed)     | Yes             | Hashed JS/CSS, fonts, logos          |
| **Network-First**          | Network-bound    | **Highest**             | Yes (fallback)  | Critical APIs, balances, live status |
| **Stale-While-Revalidate** | Fastest (on hit) | **Eventual** (1-behind) | Yes             | Feeds, avatars, catalogs             |

---

## 4. Summary

- **Cache-First** = Speed & offline first; only safe for **immutable/hashed** URLs.
- **Network-First** = Freshness first; use for **critical `GET` APIs** with a sensible timeout fallback.
- **Stale-While-Revalidate** = Best UX balance for **semi-dynamic data** (instant load + background refresh).
