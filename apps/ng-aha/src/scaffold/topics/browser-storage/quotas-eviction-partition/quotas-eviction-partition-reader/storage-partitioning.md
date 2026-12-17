# Storage Partitioning (3rd-Party Context Isolation)

## 1. The Mental Model: The Traveling Actor With Separate Dressing Rooms

Imagine an actor (`widget.com`) who performs in two different theaters: **Theater A (`news.com`)** and **Theater B (`shop.com`)**.

- **Before Storage Partitioning:** The actor carried **one shared suitcase** (`localStorage`, `IndexedDB`, `Cache API`) between both theaters. Whatever they wrote down in Theater A, they could read in Theater B—meaning they could secretly track which audience members visited both theaters!
- **With Storage Partitioning:** Each theater gives the actor a **locked dressing room** that stays in that theater. `widget.com` inside `news.com` gets its own private `localStorage`/`IndexedDB`, and `widget.com` inside `shop.com` gets a **completely separate** `localStorage`/`IndexedDB`.

> **💡 Aha! #1: Storage is no longer keyed by Origin alone—it's keyed by `(Top-Level Site, Embedded Origin)`.**
> Same embedded origin, different top-level site = **two completely isolated storage buckets**.

---

## 2. How It Works Under the Hood

Historically, browsers keyed storage by **Origin** (`https://widget.com`). Modern browsers (Chrome, Firefox, Safari) now use **State/Storage Partitioning** for third-party contexts (iframes, embedded scripts, etc.).

### The Storage Key

Instead of:

```text
StorageKey = Origin("https://widget.com")
```

The browser uses a **partitioned key** (simplified):

```text
StorageKey = (TopLevelSite("https://news.com"), Origin("https://widget.com"))
```

### What Gets Partitioned?

Almost _everything_ a third-party iframe can use to store or broadcast state:

- `localStorage` & `sessionStorage`
- `IndexedDB` & `Cache API` & `OPFS`
- `BroadcastChannel`, `SharedWorker`, & Service Workers
- `Web Locks` (`navigator.locks`)
- **HTTP Cache & Network State** (connection pools, DNS cache—preventing timing-attack tracking!)

```js
// Inside <iframe src="https://widget.com/embed"> on https://news.com:
localStorage.setItem('theme', 'dark');
console.log(localStorage.getItem('theme')); // "dark"

// Inside <iframe src="https://widget.com/embed"> on https://shop.com:
console.log(localStorage.getItem('theme')); // null! (Different partition!)
```

> **⚠️ Gotcha: Even `BroadcastChannel` and `SharedWorker` are partitioned!**
> If `widget.com` is embedded in `news.com` and also open in `shop.com`, they **cannot** talk to each other via `BroadcastChannel` or `SharedWorker`. Those channels only connect contexts that share the same `(TopLevelSite, Origin)` partition.

---

## 3. Classic Dev Traps & Edge Cases

### 1. Embedded Auth & "Why did my user get logged out?"

If you build an embeddable widget (e.g., a comments widget, payment form, or chat widget) that relies on `localStorage` or `IndexedDB` to remember a user's session across different host sites, **that session will not carry over** from `site-a.com` to `site-b.com`.

### 2. The Same-Site Ancestor Exception (`A → B → A`)

What if `app.com` embeds `thirdparty.com`, which embeds `app.com` again?
Because the **top-level site** is `app.com` and the **innermost frame** is `app.com`, browsers include an **ancestor bit** in the storage key (`hasCrossSiteAncestor`). If a cross-site frame sits in the middle (`A → B → A`), the inner `A` is treated as **cross-site/partitioned** so `B` can't abuse it.

### 3. Need Cross-Site Access? Use the Storage Access API (`document.requestStorageAccess()`)

If your embedded widget _legitimately_ needs unpartitioned access (e.g., an embedded SSO/login widget or payment provider), you must explicitly ask the browser (and user) for permission:

```js
// Inside the 3rd-party iframe, triggered by a user gesture (e.g., button click):
async function unlockUnpartitionedStorage() {
  if (!document.requestStorageAccess) return;

  try {
    await document.requestStorageAccess();
    // Now this iframe can access its unpartitioned cookies/storage!
    console.log('Storage access granted!');
  } catch (err) {
    console.warn('User or browser denied unpartitioned storage access.');
  }
}
```

> **💡 Aha! #2: Storage Partitioning kills "bounce tracking" and cross-site fingerprinting—without breaking first-party apps.**
> When you visit `widget.com` directly in a top-level tab, it uses its **first-party** partition. It's only when `widget.com` is embedded inside _someone else's_ site that it gets sandboxed.

---

## 4. When to Care (and When You're Safe)

### You'll Feel This If You Build:

- **Embeddable SaaS widgets** (chat, comments, analytics, maps, video players) expecting shared state across host sites.
- **Cross-domain SSO / OAuth iframes** (silent token refresh via hidden iframes breaks when storage/cookies are partitioned).
- **Multi-domain apps** (`brand-a.com` and `brand-b.com` sharing an auth iframe on `auth.company.com`).

### You're Safe If:

- Your app is **first-party only** (users visit `yourapp.com` directly, and you don't rely on third-party iframes for shared state).

---

## 5. Quick Comparison Table

| Scenario                                    | Storage Key                             | Shares State?                               |
| :------------------------------------------ | :-------------------------------------- | :------------------------------------------ |
| `widget.com` (top-level tab)                | `(widget.com, widget.com)`              | Yes, with other top-level `widget.com` tabs |
| `widget.com` inside `news.com`              | `(news.com, widget.com)`                | **No** — isolated to `news.com`             |
| `widget.com` inside `shop.com`              | `(shop.com, widget.com)`                | **No** — isolated to `shop.com`             |
| `app.com` → `evil.com` → `app.com`          | `(app.com, app.com, crossSite=true)`    | **No** — cross-site ancestor isolates it    |
| `widget.com` after `requestStorageAccess()` | Unpartitioned (with user/browser grant) | Yes (for approved origins)                  |
