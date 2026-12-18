# Integration Strategies Comparison (Run-time vs. Build-time vs. Server-side)

## 1. Mental Model: Three Ways to Build a Burger

- **Build-time Integration (npm packages):** You grind the beef, bake the bun, and assemble the burger **at the factory**. If you want to change the pickles, you have to rebuild and re-ship the entire burger.
- **Run-time Integration (Module Federation / Web Components):** You ship an empty plate to the customer's table (the browser), and waiters bring the bun, patty, and pickles **live** from different kitchens.
- **Server-side Integration (SSI / Edge Includes / Astro Islands):** A chef at the pass-through window (the server/CDN) assembles the hot plate **right before** handing it to the customer, so the customer gets a complete meal immediately.

---

## 2. Build-Time Integration (The Monolith-in-Disguise)

Each team publishes their feature as an **npm package** (`@myorg/checkout`). The Host app installs them in `package.json`, runs `npm run build`, and deploys one unified bundle.

* **Pros:**
  * Rock-solid TypeScript types & tree-shaking.
  * Zero runtime network waterfalls.
  * Dead-simple deployment (one artifact).
* **Cons:**
  * **Coupled deployments:** To deploy a 1-line fix in `@myorg/checkout`, the Host must bump the version, rebuild, and redeploy.
  * Slow CI/CD as the app grows.

> **💡 Aha! #1: Build-time is NOT "bad"**
> If you have 1–3 small teams and deploy together anyway, build-time integration is **vastly simpler** than micro-frontends. Don't pay the Module Federation tax if you don't need independent deployments!

---

## 3. Run-Time Integration (Client-Side Composition)

The Host loads Remotes **in the browser** via Module Federation, Web Components, or an import-map orchestrator (like Single-SPA).

* **Pros:**
  * **True independent deployments:** Team Checkout ships to prod at 2 PM without Team Shell lifting a finger.
  * Fault isolation (if wrapped in error boundaries).
* **Cons:**
  * Network waterfalls (`main.js` -> `remoteEntry.js` -> `chunk.js`).
  * Version-skew headaches (`singleton: true` / shared state).
  * Harder E2E testing (your staging env is a moving target).

> **⚠️ Gotcha: The "Distributed Monolith"**
> If Team A and Team B still have to coordinate every release because their shared state or APIs break each other, you didn't build micro-frontends—you built a **distributed monolith** with extra network latency.

---

## 4. Server-Side Integration (SSR / Edge Composition)

The server (Node, Nginx SSI, Cloudflare Workers, or an SSR shell) fetches HTML fragments from multiple micro-apps, stitches them together, and streams one unified HTML response to the browser.

* **Pros:**
  * **Fastest First Contentful Paint (FCP)** & best SEO (no client-side JS waterfall to see content).
  * Great for content-heavy, public-facing sites (e-commerce, news).
* **Cons:**
  * Complex infrastructure (edge caching, streaming HTML, hydrating interactive islands).
  * Sharing client-side state (like an Angular/React store) across fragments is clunky.

> **💡 Aha! #2: You can hybridize!**
> Many large apps use **Server-side** for the initial shell + SEO-critical landing pages, and **Run-time (Module Federation)** for heavy, authenticated dashboards.

---

## 5. The Showdown: Comparison Table

| Dimension | Build-Time (npm) | Run-Time (Module Federation) | Server-Side (SSR / Edge) |
| :--- | :--- | :--- | :--- |
| **Independent Deploys** | ❌ No (Host must rebuild) | ✅ Yes | ✅ Yes |
| **Initial Load Speed** | ⚡ Fast (single optimized bundle) | 🐢 Slower (network waterfalls) | ⚡⚡ Fastest (HTML ready) |
| **SEO & FCP** | ⚠️ Depends on SSR | ❌ Poor without SSR | ✅ Excellent |
| **Type Safety** | ✅ Native & strict | ⚠️ Needs extra tooling (`@module-federation/dts-plugin`) | ❌ Weak (HTML/API contracts) |
| **Infra Complexity** | 🟢 Low | 🟡 Medium | 🔴 High |
| **Best For** | Small/medium teams, shared release cycle | Large orgs, authenticated SaaS dashboards | Public e-commerce, content/SEO-heavy sites |
