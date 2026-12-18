# Integration Strategies — Quick Overview

> **The 10-Second Mental Model:**
> - **Build-time:** Assemble the burger at the factory (npm packages).
> - **Run-time:** Assemble the burger at the table (Module Federation in the browser).
> - **Server-side:** Assemble the burger at the pass-through window (SSR/Edge before it hits the browser).

## When to Pick What
- **Build-Time (npm):** Small/medium teams. You want strict types, tree-shaking, and simple deploys—and don't mind rebuilding the Host.
- **Run-Time (Module Federation):** Large orgs with **independent deployment** needs, mostly for authenticated dashboards/SaaS where SEO isn't king.
- **Server-Side (SSR/Edge):** Public e-commerce or content sites where **SEO and First Contentful Paint** are non-negotiable.

## Classic Traps
- **⚠️ Distributed Monolith:** Doing Run-time integration when teams still have to coordinate every release = all the pain of micro-frontends with none of the benefits.
- **⚠️ Over-engineering:** Don't use Module Federation if a monorepo + npm packages solves your problem.
