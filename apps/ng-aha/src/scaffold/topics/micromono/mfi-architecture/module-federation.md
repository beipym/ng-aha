# Module Federation (Host vs. Remote, `remoteEntry.js`, Async Chunk Resolution)

## 1. Mental Model: The Potluck Dinner

Imagine you're hosting a massive dinner party.
- **Build-time integration (npm packages)** is like demanding every guest mail you their raw ingredients three weeks early so you can cook everything in your own kitchen. If Aunt Carol changes her potato salad recipe, you have to re-cook the entire dinner.
- **Module Federation** is a **potluck**. You (the **Host**) set the table, provide the plates, and reserve a spot for "Dessert." Your friend (the **Remote**) shows up *at runtime* with a fresh cheesecake (`remoteEntry.js`), plugs into your table, and serves it. You didn't bake it, you didn't bundle it, and if they swap the strawberries for blueberries tomorrow, you don't even have to restart your oven.

---

## 2. Host vs. Remote: Who's Driving?

In Module Federation (Webpack 5 / Rspack / Native Federation), apps aren't strictly "parent" or "child"—they're roles:

* **Host (Shell):** The app that loads first in the browser. It declares `remotes` in its config and dynamically `import()`s them.
* **Remote (Micro-frontend):** An independently built and deployed app that `exposes` specific modules (components, routes, services) so others can consume them.
* **Bi-directional Host:** Plot twist—an app can be **both** a Host and a Remote at the same time. App A loads App B's checkout, while App B loads App A's user-profile widget.

> **💡 Aha! #1: A Remote is NOT an iframe or a separate app**
> Unlike iframes, a Remote's code executes inside the **exact same JavaScript runtime, DOM, and `window` object** as the Host. It's literally just dynamically loaded ES/Webpack chunks sharing the same memory space.

---

## 3. Under the Hood: `remoteEntry.js` & Async Chunk Resolution

When you build a Remote, the bundler spits out a tiny manifest file—usually named `remoteEntry.js`.

**What `remoteEntry.js` actually is:**
It's **not** the whole Remote app! It's a lightweight **lookup table (container)** containing:
1. A map of exposed module names (e.g., `./Button`) to the chunk files that hold them.
2. A list of shared dependencies the Remote expects.
3. Two key lifecycle methods: `init(shareScope)` and `get(module)`.

### The 4-Step Runtime Dance

```
1. Host boots up (main.js)
2. Host fetches Remote's remoteEntry.js  (~5-15 KB)
3. Host calls remote.init(sharedScope)   (Negotiates shared libs like Angular/React)
4. Host calls remote.get('./Dashboard')  (Fetches ONLY the chunks needed for Dashboard)
```

> **⚠️ Gotcha: The Eager Boot Crash**
> If your `main.ts` / `index.js` directly imports a shared library (like `@angular/core` or `react`) *before* Module Federation has a chance to negotiate `init(shareScope)` with remotes, you'll get:
> `Uncaught Error: Shared module is not available for eager consumption.`
> **Fix:** Use an async boundary! `main.ts` should just be `import('./bootstrap');`. That single `import()` forces the bundler to create an async chunk, giving the runtime time to fetch `remoteEntry.js` and negotiate shared scopes first.

---

## 4. Show, Don't Just Tell

### Remote Config (`webpack.config.js` / `federation.config.js`)
```js
new ModuleFederationPlugin({
  name: 'checkout_app',
  filename: 'remoteEntry.js', // The tiny manifest
  exposes: {
    './CartWidget': './src/app/cart/cart.component.ts',
  },
  // ...shared config
});
```

### Host Config & Consumption
```js
// Host webpack.config.js
new ModuleFederationPlugin({
  name: 'shell_app',
  remotes: {
    // Format: "<remoteName>@<url-to-remoteEntry.js>"
    checkout: 'checkout_app@https://cdn.example.com/checkout/remoteEntry.js',
  },
});
```

```ts
// Inside Host's Angular/TS code (Async Chunk Resolution in action)
// Notice: 'checkout' matches the key in remotes, 'CartWidget' matches exposes
const { CartWidget } = await import('checkout/CartWidget');
// Browser network tab:
// 1. GET remoteEntry.js (cached? Careful!)
// 2. GET src_app_cart_cart_component_ts.js (the actual code chunk)
```

> **💡 Aha! #2: `remoteEntry.js` Caching is a Silent Killer**
> Because `remoteEntry.js` has a static filename (no content hash!), aggressive `Cache-Control: max-age=31536000` headers will trap users on old versions of your Remote, pointing to hashed chunk filenames that no longer exist on your CDN (**404 ChunkLoadError**).
> **Rule:** Always serve `remoteEntry.js` with `Cache-Control: no-cache` (or very short TTL), while keeping long-term caching on the hashed chunks it points to.

---

## 5. Edge Cases, Security & Performance

* **Performance:** Fetching `remoteEntry.js` adds a network round-trip waterfall (`main.js` -> `remoteEntry.js` -> `remoteChunk.js`). Mitigate this by preloading `remoteEntry.js` or only loading remotes on route navigation.
* **Security:** You are executing third-party (or other-team) JS in your `window` scope. Use Subresource Integrity (SRI) or strict CSP/domain allowlists if loading remotes across untrusted boundaries.
* **Offline / Down Remote:** If a Remote's CDN is down, `import('checkout/CartWidget')` will reject. Always wrap dynamic remote imports in error boundaries or fallback UIs so one dead microservice doesn't nuke the entire Shell.

---

## 6. Quick Comparison: Static vs. Dynamic Remotes

| Feature | Static Remotes (in `webpack.config.js`) | Dynamic Remotes (fetched at runtime) |
| :--- | :--- | :--- |
| **URL known at** | Build time | Runtime (e.g., from `/assets/config.json`) |
| **Environment promotion** | Requires rebuild per env (dev/staging/prod) | Build once, deploy anywhere |
| **Setup complexity** | Low | Medium (needs `loadRemoteModule` helper) |
| **Best for** | Small, fixed setups | Enterprise apps with multiple environments |
