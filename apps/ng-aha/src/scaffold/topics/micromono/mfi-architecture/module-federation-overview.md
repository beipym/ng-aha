# Module Federation — Quick Overview

> **The 10-Second Mental Model:** Module Federation is a **potluck dinner**. The **Host** sets the table; **Remotes** show up at runtime with their own dishes (`remoteEntry.js`), plug into the same DOM/runtime, and serve chunks on demand.

## Core Pieces
- **Host:** The shell app that boots first and `import()`s remote modules.
- **Remote:** An independently deployed app that `exposes` modules via `remoteEntry.js`.
- **`remoteEntry.js`:** A tiny manifest (not the whole app!) that maps exposed names to hashed chunks and negotiates shared dependencies.
- **Async Boundary (`bootstrap.ts`):** `main.ts` must `import('./bootstrap')` so the runtime can negotiate shared scopes before any framework code runs.

## Classic Traps
- **⚠️ Eager Consumption Crash:** Importing Angular/React synchronously in `main.ts` before `remoteEntry.js` initializes = instant runtime explosion.
- **⚠️ Caching `remoteEntry.js`:** Never long-cache `remoteEntry.js`! Its filename has no hash. Long-caching it causes 404s when new chunks are deployed.
- **⚠️ Dead Remote = Dead Shell:** Always wrap remote `import()`s in error handling/fallbacks.

## Static vs. Dynamic Remotes
| Type | URL Known | Build Once, Deploy Anywhere? |
| :--- | :--- | :--- |
| **Static** | Build time | ❌ No |
| **Dynamic** | Runtime (`config.json`) | ✅ Yes |
