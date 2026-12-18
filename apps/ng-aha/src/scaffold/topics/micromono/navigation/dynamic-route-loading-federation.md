# Dynamic Route Loading (Lazy `loadChildren` with Module Federation)

## 1. The Mental Model: Streaming a Movie vs. Buying the Blu-ray Box Set

Traditional lazy loading (`() => import('./billing/billing.routes')`) is like **buying a Blu-ray box set**: all the discs are already in your house (your build output), you just don't put Disc 2 in the player until you want to watch it.

**Module Federation `loadChildren`** is **Netflix**: Disc 2 isn't even in your house. At runtime, your app reaches across the network to a *completely separate server*, grabs `remoteEntry.js`, and seamlessly plays it as if it were local.

---

## 2. How It Works Under the Hood

With Webpack/Rspack Module Federation (or Native Federation in Angular), the Host doesn't know the Remote's code at build time. Instead:
1. The Host fetches the Remote's manifest (`remoteEntry.js` or `remoteEntry.json`) at runtime.
2. It negotiates **shared dependencies** (e.g., `@angular/core`, `rxjs`) so both apps don't download Angular twice.
3. It resolves the exposed `./Routes` module and hands it to Angular's `loadChildren`.

```ts
// Host app.routes.ts
import { loadRemoteModule } from '@angular-architects/native-federation'; // or @angular-architects/module-federation

export const routes: Routes = [
  {
    path: 'orders',
    loadChildren: () =>
      loadRemoteModule({
        remoteName: 'orders-mfe',
        exposedModule: './Routes',
      })
      .then((m) => m.ORDERS_ROUTES)
      .catch((err) => {
        console.error('Orders MFE is down!', err);
        return import('./fallback/mfe-offline.routes').then((m) => m.OFFLINE_ROUTES);
      }),
  },
];
```

> **💡 Aha! #1: `loadRemoteModule` Is Just an Async Function Returning a Promise**
> Angular's router doesn't care *where* `loadChildren` gets its `Routes[]` array from. As long as the Promise resolves to routes (or a NgModule), Angular treats it identically to a local lazy-loaded chunk—complete with guards, resolvers, and preloading!

---

## 3. Edge Cases, Security & Performance

- **Network Failure = Broken Route:** Unlike local chunks (which rarely 404 unless a deploy just happened), a Remote server can be completely down. **Always** `.catch()` `loadRemoteModule` and return a graceful fallback route!
- **Shared Dependency Version Mismatch:** If the Host runs Angular `18.2` and the Remote was built with Angular `17.0` without compatible `shared` config, you'll either download Angular *twice* (bloating bundle size) or crash at runtime with `NG0203: inject() must be called from an injection context` (because two different `@angular/core` instances exist in memory!).
- **CSP & CORS:** Since `remoteEntry.js` is fetched from another origin/subdomain, your Remote server must send proper `Access-Control-Allow-Origin` headers, and your Host's Content Security Policy (`script-src`) must allow it.

> **⚠️ Gotcha: Singleton Services Breaking Across Federation**
> If `@angular/core` or your `AuthService` library isn't marked `singleton: true, strictVersion: true` in `federation.config.js`, the Remote will spin up its *own* copy of the service. You'll spend 3 hours wondering why `authService.isLoggedIn()` is `true` in the Host and `false` in the Remote.

---

## 4. When to Use vs. Avoid

- **Use Dynamic Federation `loadChildren` when:**
  - Multiple teams need **independent CI/CD pipelines** (deploying `/orders` without rebuilding the Host).
  - You want runtime environment configuration (pointing `orders-mfe` to staging vs. prod without recompiling).
- **Avoid it when:**
  - You have a single team and a monorepo—standard local `loadChildren` is faster, simpler, and has zero runtime version-mismatch risk.

---

## 5. Quick Comparison

| Feature | Local `loadChildren` | Federated `loadChildren` |
| :--- | :--- | :--- |
| **Build Coupling** | Single build | Independent builds & deploys |
| **Failure Mode** | Rare (stale chunk on deploy) | Network/CORS/Remote server down |
| **Shared Deps** | Automatic (same bundle) | Runtime negotiation (`singleton: true`) |
| **Setup Complexity** | Trivial | Medium-High (manifest, CORS, versioning) |
