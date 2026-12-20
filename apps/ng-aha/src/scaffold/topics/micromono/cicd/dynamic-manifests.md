# Dynamic Manifests (`module-federation.manifest.json`)

## 1. The Mental Model: Your Phone's Contacts App vs. Memorizing Phone Numbers

Memorizing your friend's phone number is fine—until they change carriers. Using a **Contacts app** (`module-federation.manifest.json`) means you just tap **"Billing"** and your phone looks up whatever current number is stored there.

`module-federation.manifest.json` is literally a key-value phonebook mapping **logical Remote names** (`"billing"`) to **live runtime URLs** (`"https://cdn.example.com/billing/remoteEntry.json"`).

---

## 2. How It Works Under the Hood

A typical `module-federation.manifest.json` (or `federation.manifest.json` in Native Federation) looks like this:

```json
{
  "billing": "https://cdn.example.com/billing/v2.4.1/remoteEntry.json",
  "orders": "https://cdn.example.com/orders/v1.9.0/remoteEntry.json",
  "analytics": "http://localhost:4203/remoteEntry.json"
}
```

At startup:
1. The Host fetches `module-federation.manifest.json` via `fetch()`.
2. `initFederation()` / `setManifest()` registers those remote URLs in the federation runtime.
3. Later, when the user navigates to `/billing`, `loadRemoteModule('billing', './Routes')` looks up `"billing"` in the manifest and fetches its `remoteEntry`.

> **💡 Aha! #1: The Manifest Doesn't Have to Be a Static File**
> Even though it's called `module-federation.manifest.json`, it can be a **dynamic API endpoint** (`/api/mfe-manifest?user=payam`)! That's how teams do **Canary Releases** (10% of users get `billing/v2.5.0`, 90% get `v2.4.1`) or **Per-Tenant Versions** (Enterprise Customer A stays on `v1.0` while everyone else moves to `v2.0`).

---

## 3. Edge Cases, Security & Performance

- **Startup Latency (The Waterfall):** Fetching `manifest.json` *before* `bootstrapApplication()` adds one extra network round-trip before Angular even starts rendering. Keep the manifest tiny, serve it from the Host's edge/CDN, or inline it into `index.html` (`window.__MFE_MANIFEST__`) for zero-latency startup.
- **Browser Caching of the Manifest Itself:** If `module-federation.manifest.json` is cached by the browser for 1 hour, your instant rollback won't reach users for 1 hour! Always serve the manifest with `Cache-Control: no-cache, no-store, must-revalidate` (or `max-age=0`).
- **Local Dev vs. Prod:** In local dev, you can point `"analytics"` to `http://localhost:4203/remoteEntry.json` while keeping `"billing"` and `"orders"` pointing to staging—no need to run 5 dev servers on your laptop!

> **⚠️ Gotcha: Fetching the Manifest Too Late**
> If you call `loadRemoteModule('billing', ...)` before `initFederation('/assets/module-federation.manifest.json')` resolves, it throws `Unknown remote: billing`. Always `await` manifest initialization in `main.ts` before `bootstrapApplication()`.

---

## 4. When to Use vs. Avoid

- **Use `module-federation.manifest.json` when:**
  - You want one Host build across `dev`, `staging`, and `prod`.
  - You want canary rollouts, instant rollbacks, or local-dev mixing (1 local Remote + 4 staging Remotes).
- **Avoid it when:**
  - You have a single static Remote whose URL never changes and you're okay rebuilding the Host.

---

## 5. Quick Comparison

| Manifest Strategy | Startup Speed | Dynamic Per-User? | Rollback Speed |
| :--- | :--- | :--- | :--- |
| **Static JSON on CDN (`no-cache`)** | Fast (1 tiny fetch) | No | Instant (re-upload JSON) |
| **Backend API (`/api/manifest`)** | Medium (API latency) | **Yes** (Canary / A-B) | Instant (DB/config flip) |
| **Inlined in `index.html`** | **Instant** (0 extra fetches) | Yes (if SSR/edge-injected) | Instant (edge config) |
