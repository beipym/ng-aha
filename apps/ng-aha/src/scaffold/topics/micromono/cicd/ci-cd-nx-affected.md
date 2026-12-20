# CI/CD Pipeline Optimization (`nx affected` in PR Checks)

## 1. The Mental Model: Fixing a Flat Tire vs. Rebuilding the Whole Car

Imagine you get a flat tire on your car. You take it to the mechanic, and they say: *"Cool, we're going to disassemble the engine, repaint the doors, and replace the windshield too—just to be safe."*

That's what a naive CI pipeline does in a monorepo: you fix a typo in `billing-mfe`, and CI runs `npm test && npm run build` for **all 15 apps and 40 libraries**. Your 2-line PR takes 45 minutes.

**`nx affected`** is the smart mechanic: it looks at your `git diff`, traces the **dependency graph**, and *only* tests, lints, and builds the exact projects impacted by your change.

---

## 2. How It Works Under the Hood

Nx builds a **Project Graph** of your entire monorepo (who imports whom). When a PR is opened:
1. `nx affected` compares `HEAD` against `origin/main` (`--base=origin/main --head=HEAD`).
2. It finds every file you touched.
3. It walks **up** the dependency graph: if you edited `libs/ui-button`, Nx marks `ui-button` *and* every app/lib that imports `ui-button` as **affected**. Everything else is skipped!

```yaml
# GitHub Actions: Fast PR checks with nx affected
- name: Run affected lint, test, build
  run: |
    npx nx affected -t lint test build \
      --base=origin/main \
      --head=HEAD \
      --parallel=3
```

> **💡 Aha! #1: `nx affected` Needs Git History (`fetch-depth: 0`)**
> By default, `actions/checkout@v4` does a **shallow clone** (`fetch-depth: 1`), meaning `origin/main` doesn't even exist in CI! If you forget `fetch-depth: 0`, `nx affected` either crashes or panics and runs **everything**.

---

## 3. Edge Cases, Security & Performance

- **The "Root Config" Blast Radius:** If you edit `package.json`, `tsconfig.base.json`, or `nx.json`, Nx assumes **everything** is affected (because any project could depend on those). That's expected—just don't bundle random `package.json` tweaks into feature PRs if you want fast CI.
- **Pair `nx affected` with Remote Caching (Nx Cloud / S3):** Even when 5 projects *are* affected, if 3 of them already have matching hashes from another PR, Nx pulls their build/test output from the cache in milliseconds instead of re-running them.
- **Phantom Dependencies:** If App A imports a file from Lib B using a relative path (`../../libs/b/src/index.ts`) instead of the workspace alias (`@myorg/b`), Nx's graph might miss the link. Enforce `@nx/enforce-module-boundaries` ESLint rule!

> **⚠️ Gotcha: Squash-Merge Base Branch Drift**
> If your repo uses squash-merges and your PR branch is 20 commits behind `main`, comparing `HEAD` to `origin/main` directly might include changes from `main` that weren't in your PR. Use `git merge-base origin/main HEAD` (which `nrwl/nx-set-shas` does automatically) so Nx only checks *your* PR's delta!

---

## 4. When to Use vs. Avoid

- **Use `nx affected` when:**
  - You have a monorepo with 3+ apps/libraries and CI times are creeping up.
  - You want PR checks to scale with **PR size**, not **repo size**.
- **Run `nx run-many -t build --all` when:**
  - Running nightly/release builds on `main` where you want 100% verification before cutting a release.

---

## 5. Quick Comparison

| Command | What It Runs | Speed on Small PR | Best For |
| :--- | :--- | :--- | :--- |
| **`nx run-many --all`** | Every project in repo | Slow (scales with repo) | Nightly / Release builds |
| **`nx affected`** | Only changed + dependent projects | **Fast** (scales with PR) | PR checks |
| **`nx affected` + Remote Cache** | Only uncached affected projects | **Blazing fast** | Large monorepos |
