# Multi-App Router Coordination — Quick Overview

> **Mental Model:** The Host is airport customs (owns `/billing/*`); the Remote is Terminal B (owns `invoices/42`). Customs doesn't micromanage gates.

## The Cheat Sheet

### 1. Prefix Delegation
- **Same Framework (Angular + Angular):** Host delegates `path: 'billing'` via `loadChildren` to the Remote's routes.
- **Cross-Framework (Angular + React):** Host mounts a wrapper at `billing/**`; Remote uses `<BrowserRouter basename="/billing">`.

## Rules of Thumb
- **💡 Aha!** Only **one** router should own `window.history` at a time, or Back-button clicks will trigger double navigations.
- **⚠️ Gotcha:** Remotes using absolute paths (`/invoices/42`) instead of relative paths or `basename` will break out of their prefix and hit the Host's 404.
- **Security:** Run auth guards on the **Host** *before* downloading the Remote's JS bundle.
