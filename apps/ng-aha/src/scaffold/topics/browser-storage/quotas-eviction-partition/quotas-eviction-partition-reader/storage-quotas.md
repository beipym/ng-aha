# Storage Quotas & `navigator.storage.estimate()` [Core] — Origin vs. Site Scoping

## 1. The Mental Model: The Apartment Building vs. The Individual Unit

Think of browser storage like **renting an apartment in a big building**:

- **Your Origin (`https://app.example.com:443`)** is **your individual apartment**. You have your own keys, your own closets (`IndexedDB`, `Cache API`, `localStorage`), and nobody else can walk in and read your stuff.
- **Your Site (`example.com`, i.e., eTLD+1)** is **the entire apartment building**. All subdomains (`app.example.com`, `cdn.example.com`, `docs.example.com`) live in the same building and **share the building's total water/storage tank** (in modern browsers, quotas are often enforced at the **site** or **storage-key** level, not just per-origin!).

> **💡 Aha! #1: Isolation is by *Origin*, but Quota & Eviction are often by *Site* (eTLD+1).**
> `a.example.com` cannot read `b.example.com`'s `IndexedDB`, **but** if `a.example.com` fills up 99% of the shared site quota, `b.example.com` will suddenly hit `QuotaExceededError`!

---

## 2. How It Works Under the Hood

### Origin vs. Site (The Quick Refresher)
- **Origin:** `scheme + host + port` (e.g., `https://shop.example.com:443`).
  - `http://example.com` ≠ `https://example.com` (different scheme)
  - `https://app.example.com` ≠ `https://api.example.com` (different subdomain)
- **Site (eTLD+1):** `scheme + registrable domain` (e.g., `https://example.com`).
  - `https://app.example.com` and `https://api.example.com` are **same-site**, even though they are **cross-origin**.

### Storage Quotas: Best-Effort vs. Persistent
By default, all origin storage is **"Best-Effort"** (ephemeral under disk pressure):
- Browsers dynamically allocate a percentage of **free disk space** (e.g., Chrome typically allows up to ~60% of total disk space across all origins, with a single site/origin capped lower; Safari/Firefox have their own heuristics).
- If the user's hard drive gets full, the browser **silently evicts** the least-recently-used origin's data—starting with `Cache API` and `IndexedDB`—unless the origin has **Persistent Storage** (`navigator.storage.persist()`).

### `navigator.storage.estimate()`
This async API asks the browser: *"How much space am I using, and how much do I have left?"*

```js
async function checkStorage() {
  if (!navigator.storage?.estimate) {
    console.log("StorageManager API not supported.");
    return;
  }

  const { usage, quota, usageDetails } = await navigator.storage.estimate();

  console.log({
    usedMB: (usage / 1024 / 1024).toFixed(2),
    quotaMB: (quota / 1024 / 1024).toFixed(2),
    percentUsed: ((usage / quota) * 100).toFixed(2) + "%",
    // usageDetails (Chromium) breaks down IndexedDB vs Cache API vs ServiceWorker
    details: usageDetails,
  });
}
```

> **⚠️ Gotcha: `estimate()` is an *estimate*, not a byte-exact meter!**
> Browsers intentionally fuzz or pad `usage` and `quota` slightly to prevent **cross-origin fingerprinting** (e.g., inferring how much free disk space a user has, or whether they've visited other heavy sites).

---

## 3. Classic Dev Traps & Security/Performance Edge Cases

### 1. Storage Partitioning (Third-Party Iframes)
In modern browsers (Chrome, Firefox, Safari), if `evil-tracker.com` is embedded in an `<iframe>` inside `news.com`, its storage is **partitioned by the top-level site** (`news.com` + `evil-tracker.com`).
- **Result:** `evil-tracker.com` gets a separate storage bucket (and quota) when embedded on `news.com` vs. `shop.com`.

### 2. `QuotaExceededError` Doesn't Always Mean "Disk Full"
You can hit `QuotaExceededError` when:
- You exceed the origin/site quota.
- The user is in **Incognito / Private Mode** (RAM-backed quotas are much smaller!).
- A single `localStorage` key/value pushes `localStorage` past its **~5–10 MB** hard limit (note: `localStorage` has its own tiny fixed cap separate from `IndexedDB`/`Cache API`).

```js
// Always wrap writes in try/catch for QuotaExceededError
try {
  localStorage.setItem("bigPayload", JSON.stringify(hugeArray));
} catch (err) {
  if (err.name === "QuotaExceededError") {
    console.warn("Storage full! Falling back to in-memory cache or pruning old data.");
  }
}
```

### 3. Requesting Persistent Storage
If you're building an offline-first app (e.g., Notion, Figma, or a PWA), ask the browser not to evict your data under disk pressure:

```js
if (navigator.storage?.persist) {
  const isPersisted = await navigator.storage.persist();
  console.log(`Storage persisted? ${isPersisted}`);
  // Note: Chrome auto-grants based on engagement/PWA install; Firefox prompts the user.
}
```

> **💡 Aha! #2: `localStorage` is synchronous and tiny (~5 MB); `IndexedDB` & `Cache API` are async and huge (gigabytes).**
> Never store blobs, images, or large JSON datasets in `localStorage`. It blocks the main thread and hits `QuotaExceededError` almost immediately.

---

## 4. When to Use (and When to Avoid) `navigator.storage.estimate()`

### Use It When:
- **Pre-flight checks for offline downloads:** Before caching a 200 MB video or offline dataset, check `quota - usage` so you can warn the user *before* failing halfway through.
- **Cache eviction / LRU cleanup:** Monitoring `usage / quota` to proactively prune old `Cache API` entries when you cross 80%.

### Avoid Relying on It When:
- **Checking `localStorage` space:** `estimate()` primarily tracks `IndexedDB`, `Cache API`, and `OPFS` (Origin Private File System)—it does **not** accurately reflect `localStorage`'s ~5 MB cap.
- **Exact billing or strict byte accounting:** The numbers are intentionally imprecise.

---

## 5. Quick Comparison Table

| Concept | Scope | What It Controls | Key Gotcha |
| :--- | :--- | :--- | :--- |
| **Origin** (`scheme + host + port`) | `https://app.example.com` | **Data Isolation** (who can read/write) | Subdomains are cross-origin and isolated |
| **Site** (`scheme + eTLD+1`) | `https://example.com` | **Quota & Eviction** (shared tank in many browsers) | One noisy subdomain can exhaust quota for another |
| **`navigator.storage.estimate()`** | Current Origin / Storage Key | Returns `{ usage, quota }` in bytes | Intentionally fuzzed; doesn't cover `localStorage` cap |
| **`navigator.storage.persist()`** | Current Origin | Prevents automatic LRU eviction | Silent heuristic in Chrome; prompt in Firefox |
| **`localStorage`** | Current Origin | ~5–10 MB synchronous key-value store | Blocks main thread; throws `QuotaExceededError` easily |

