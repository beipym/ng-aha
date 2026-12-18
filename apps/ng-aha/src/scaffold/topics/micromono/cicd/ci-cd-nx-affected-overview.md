# CI/CD Pipeline Optimization (`nx affected`) — Quick Overview

> **Mental Model:** Don't rebuild the whole car just to fix a flat tire. `nx affected` walks the dependency graph and only tests/builds what your PR actually touched.

## The Cheat Sheet
```bash
npx nx affected -t lint test build --base=origin/main --head=HEAD --parallel=3
```

## Rules of Thumb
- **💡 Aha!** Always set `fetch-depth: 0` in CI (`actions/checkout`), or `nx affected` won't have `origin/main` to diff against!
- **⚠️ Gotcha:** Editing `package.json` or `tsconfig.base.json` marks the **entire** monorepo as affected.
- **Pro Tip:** Combine `nx affected` with **Remote Caching** so PRs skip rebuilding anything already cached.
