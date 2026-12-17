### ⚡ Quick-Look Overview: Offline Caching Strategies

**The Mental Model (Pantry vs. Grocery Store):**
Your Service Worker + Cache API balances **speed/offline reliability** (pantry) against **freshness** (grocery store) based on how fast the resource changes:

1. **Cache-First (Pantry First):**
   - **How:** Check cache → hit? return immediately; miss? fetch & cache.
   - **Trade-off:** Instant (`0ms`), 100% offline-ready, but serves stale data if URLs aren't content-hashed.
   - **Use for:** Immutable/hashed assets (`main.a1b2c3.js`, CSS, fonts, logos).

2. **Network-First (Store First):**
   - **How:** Try `fetch()` (ideally with a timeout) → ok? update cache & return; offline/error? fall back to cache.
   - **Trade-off:** Always fresh when online, but slower on flaky 3G.
   - **Use for:** Critical `GET` APIs (`/api/balance`, `/api/orders`), user profiles, HTML shell.

3. **Stale-While-Revalidate / SWR (Serve Now, Restock in Background):**
   - **How:** Return cached response **immediately**, while fetching in parallel to update the cache for _next_ time.
   - **Trade-off:** Instant UI + self-healing freshness, though the current render is 1-step behind.
   - **Use for:** Avatars, feeds, product catalogs, semi-dynamic data.

**Angular (`ngsw-config.json`) Mapping:**

- `assetGroups` (`installMode: "prefetch"`) → **Cache-First**
- `dataGroups` (`strategy: "freshness"` + `timeout`) → **Network-First**
- `dataGroups` (`strategy: "performance"` + `maxAge`) → **Cache-First / SWR-style**
