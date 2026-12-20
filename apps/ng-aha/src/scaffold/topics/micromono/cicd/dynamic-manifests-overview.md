# Dynamic Manifests (`module-federation.manifest.json`) — Quick Overview

> **Mental Model:** Your phone's Contacts app. You tap `"billing"`, and it looks up whatever current URL is stored there.

## The Cheat Sheet
```json
{
  "billing": "https://cdn.example.com/billing/v2.4.1/remoteEntry.json",
  "orders": "http://localhost:4203/remoteEntry.json"
}
```

## Rules of Thumb
- **💡 Aha!** The manifest can be a **dynamic API** (`/api/manifest`), enabling canary rollouts (10% of users get `v2.5.0`) or per-tenant versions.
- **⚠️ Gotcha:** Serve `module-federation.manifest.json` with `Cache-Control: no-cache`, or browsers will ignore your instant rollbacks.
- **Pro Tip:** In local dev, run *only* the Remote you're editing on `localhost` and point the rest of the manifest to staging!
