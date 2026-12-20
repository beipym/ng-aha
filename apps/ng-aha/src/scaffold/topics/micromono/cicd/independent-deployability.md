# Independent Deployability (Manifest-Driven Remote URLs)

## 1. The Mental Model: A Restaurant Menu vs. Hardcoding Prices on the Wall

If you paint *"Burger: $10"* directly onto the brick wall of your restaurant, every time beef prices change you need a painter and a sledgehammer. That's **hardcoding Remote URLs** in `webpack.config.js` / `federation.config.js` at build time—every time a Remote deploys to a new URL or version, you have to rebuild and redeploy the Host.

Instead, you print a **paper menu** (a **Manifest**) that the Host reads when it opens. The Billing team deploys `billing-v2.4.1` to their CDN, updates one line in the menu, and **boom**—the Host serves the new Billing app without a single Host rebuild.

---

## 2. How It Works Under the Hood

In **Build-Once, Deploy-Anywhere** architectures:
1. The Host ships with **zero** hardcoded Remote URLs.
2. At runtime (before bootstrapping Angular), the Host fetches a manifest JSON from its own origin or a config service.
3. Each Remote has its own independent CI/CD pipeline: it builds, uploads its assets to a versioned CDN folder (e.g., `https://cdn.example.com/billing/v2.4.1/remoteEntry.js`), and updates the manifest pointer.

```ts
// Host: main.ts (before bootstrapApplication)
import { initFederation } from '@angular-architects/native-federation';

// Fetch the menu at runtime, THEN boot the app
initFederation('/assets/federation.manifest.json')
  .catch((err) => console.error('Failed to init federation', err))
  .then(() => import('./bootstrap'))
  .catch((err) => console.error(err));
```

> **💡 Aha! #1: Independent Deployability Requires Versioned URLs + Cache Busting**
> If your Remote always deploys to `https://cdn.example.com/billing/remoteEntry.js` with `Cache-Control: max-age=31536000`, users' browsers will keep loading the **old** `remoteEntry.js` even after you deploy! Either set `Cache-Control: no-cache` on `remoteEntry.js` (and immutable caching on hashed chunks), OR deploy each release to a versioned path (`/billing/1.2.3/remoteEntry.js`) and update the manifest.

---

## 3. Edge Cases, Security & Performance

- **The "Contract Drift" Trap:** Independent deployability doesn't mean "zero coordination." If the Host expects `BILLING_ROUTES` to be exported, and the Billing team renames it to `ROUTES` and deploys independently, production breaks. Use **contract tests** or TypeScript-shared interfaces in a versioned npm/monorepo package.
- **Rollback Speed:** With manifest-driven URLs, rolling back a broken Remote is a **1-second JSON change** (pointing `/billing/v2.4.1` back to `/billing/v2.4.0`)—no 10-minute CI rebuild required.
- **Security (Manifest Tampering):** Treat the manifest endpoint like executable code. Serve it over HTTPS, lock down who can write to it, and use **Subresource Integrity (SRI)** or strict CSP `script-src` allowlists so an attacker can't point your Host to `https://evil.com/remoteEntry.js`.

> **⚠️ Gotcha: Environment Variables Baked Into Builds**
> If you bake `https://staging-billing.example.com` into the Host's `environment.prod.ts`, you've defeated the whole point. The Host's Docker image / static bundle should be **environment-agnostic**—only the manifest changes between `dev`, `staging`, and `prod`.

---

## 4. When to Use vs. Avoid

- **Use Manifest-Driven Independent Deployability when:**
  - Multiple squads deploy on different schedules (e.g., Checkout deploys 5x/day, Admin deploys 1x/month).
  - You need instant, zero-rebuild rollbacks or canary/A-B rollouts per Remote.
- **Avoid it when:**
  - One small team owns the whole app—independent deploys add operational overhead (manifest hosting, versioned CDNs, contract testing) that you don't need yet.

---

## 5. Quick Comparison

| Approach | Host Rebuild Needed? | Rollback Speed | Environment Promotion |
| :--- | :--- | :--- | :--- |
| **Hardcoded in `webpack.config`** | Yes (every Remote change) | Slow (full CI rebuild) | Rebuild per env |
| **Manifest-Driven URLs** | **No** | **Instant** (flip JSON pointer) | Same Host build; swap manifest |
