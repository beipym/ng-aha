# Computation Caching & Cloud Acceleration — Quick Overview

> **The 10-Second Mental Model:** Nx is a **sous-chef with photographic memory** and a freezer (`.nx/cache`). Same ingredients + same recipe = instant pre-chopped bowl in 0.2s. **Nx Cloud** shares that freezer across your whole team and CI.

## How It Works
- Nx hashes: **source files + dependency files + CLI flags + env vars + lockfile**.
- **Cache Hit:** Replays exact terminal logs **and** restores `outputs` (e.g., `dist/`) to disk.
- **`namedInputs`:** Exclude `*.spec.ts` and `*.md` from `production` inputs so editing docs/tests doesn't bust your `build` cache.

## Classic Traps
- **⚠️ Missing `outputs`:** Forget to declare `outputs` on a target, and a cache hit replays logs without restoring the generated files.
- **⚠️ Undeclared `env` vars:** If your build reads `API_URL`, add `{ "env": "API_URL" }` to `inputs` or Nx will serve stale builds.
- **⚠️ Secrets in logs:** Remote cache stores `stdout` and `outputs`—never echo secrets!
