# Dynamic Route Loading (Module Federation) — Quick Overview

> **Mental Model:** Local `loadChildren` is a Blu-ray box set (already in your house). Federated `loadChildren` is Netflix (streamed from another server at runtime).

## The Cheat Sheet

```ts
{
  path: 'orders',
  loadChildren: () =>
    loadRemoteModule('orders-mfe', './Routes')
      .then((m) => m.ORDERS_ROUTES)
      .catch(() => import('./fallback.routes').then((m) => m.OFFLINE_ROUTES))
}
```

## Rules of Thumb
- **💡 Aha!** Angular's router doesn't care where `loadChildren` gets its routes—a Promise is a Promise.
- **⚠️ Gotcha:** Always `.catch()` `loadRemoteModule`! If the Remote server is down, your route crashes without a fallback.
- **⚠️ Gotcha:** Mark `@angular/core` and shared auth libs as `singleton: true` in your federation config, or you'll get two instances in memory and `NG0203` errors.
