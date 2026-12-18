# Independent Deployability — Quick Overview

> **Mental Model:** Don't paint prices on the brick wall (hardcoded URLs). Print a paper menu (a manifest) so you can swap Remote versions without rebuilding the Host.

## The Cheat Sheet
```ts
// main.ts: Load the menu BEFORE booting Angular
initFederation('/assets/federation.manifest.json')
  .then(() => import('./bootstrap'));
```

## Rules of Thumb
- **💡 Aha!** Set `Cache-Control: no-cache` on `remoteEntry.js` (or deploy to versioned paths like `/billing/v2.4.1/remoteEntry.js`), otherwise browsers cache the old entry point.
- **⚠️ Gotcha:** Independent deploys still need **contract tests**—if a Remote renames an exposed module, the Host breaks at runtime.
- **Superpower:** Instant 1-second rollbacks by flipping a URL in the manifest.
