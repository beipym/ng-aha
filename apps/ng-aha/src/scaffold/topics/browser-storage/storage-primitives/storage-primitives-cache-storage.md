## Cache Storage API [Core]

The Cache Storage API (`window.caches` / `self.caches`) stores `Request` → `Response` pairs. Designed primarily for Service Workers and offline-first PWAs, it is also accessible from the main thread and Web Workers in secure contexts.

### Key Mechanics

- **Named Caches**: `const cache = await caches.open('v1-assets');`
- **Operations**:
  - `cache.add(url)` / `cache.addAll(urls)`: Fetches and stores in one step (fails atomically if any request returns non-2xx).
  - `cache.put(request, response)`: Stores a custom or cloned `Response` (note: `Response` body streams can only be consumed once, so call `response.clone()` before putting).
  - `cache.match(request, options)`: Supports `ignoreSearch`, `ignoreMethod`, `ignoreVary`.
- **Opaque Responses**:
  - Cross-origin `no-cors` requests return opaque responses (`status: 0`, unreadable body/headers).
  - **Quota Padding**: Browsers pad the reported storage size of opaque responses (often several MiB per response) to prevent side-channel size-inference attacks. Avoid caching opaque responses blindly.

### Common Caching Strategies

1. **Cache-First**: Check cache; fallback to network (best for hashed static assets).
2. **Network-First**: Fetch network (and update cache); fallback to cache on failure (best for HTML/API data).
3. **Stale-While-Revalidate**: Return cached response immediately while fetching an update in the background.
