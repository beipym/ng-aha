# Task Pipeline & Execution Graph (`nx affected`, `dependsOn`, Target Defaults)

## 1. Mental Model: The Dominoes & The Blast Radius

Imagine a giant room of dominoes:
- **`dependsOn` (Task Pipeline):** Determines *which* dominoes must fall before another can fall. You can't `build` the `web-app` domino until the `ui-kit` and `auth-lib` dominoes have finished building.
- **`nx affected` (Blast Radius):** Instead of knocking down *every* domino in the room on every PR, Nx checks `git diff`, finds the **exact** dominoes you touched, and only runs tasks for them and the dominoes downstream of them.

---

## 2. `dependsOn` & Target Defaults

In `nx.json`, `targetDefaults` lets you define rules once for the entire workspace instead of copy-pasting them into 50 `project.json` files.

```json
// nx.json
{
  "targetDefaults": {
    "build": {
      // The magic caret (^): run "build" on all my DEPENDENCIES first!
      "dependsOn": ["^build"]
    },
    "test": {
      // No caret: run "build" on MYSELF first (if needed)
      "dependsOn": ["build"]
    }
  }
}
```

> **💡 Aha! #1: The Caret (`^`) vs. No Caret**
> - `"^build"` = **Dependencies' `build`** (e.g., build `ui-kit` before building `web-app`).
> - `"build"` = **My own `build`** (e.g., build `web-app` before running `web-app:e2e`).
> Mixing these up is the #1 reason people accidentally trigger circular task graphs.

---

## 3. How `nx affected` Actually Works

When you run:
```bash
npx nx affected -t test,build --base=origin/main --head=HEAD
```
Nx does **not** just look at which folders had git changes. It:
1. Runs `git diff` between `base` and `head` to find changed files.
2. Maps those files to **projects** using the Project Graph.
3. Walks **up** the dependency tree (reverse dependencies) to find every app/lib that imports those changed projects.
4. Builds a **Task Graph** for only those affected projects and executes them in topological order (respecting `dependsOn` and `--parallel`).

> **⚠️ Gotcha: Touching `package.json` or `nx.json`**
> If you modify a root config file like `nx.json`, `tsconfig.base.json`, or `package.json`, Nx assumes **everything** might be affected and marks **100% of projects** as affected. Don't panic—that's intentional safety!

---

## 4. Show, Don't Just Tell: Visualizing the Graph

```bash
# See what Nx thinks is affected BEFORE running CI
npx nx show projects --affected --base=origin/main

# Visually inspect the Task Graph in your browser
npx nx graph --affected
```

> **💡 Aha! #2: `nx affected` + Caching = Unfair Speed**
> Even if 10 projects are "affected" by a change, if 7 of them still produce the same hash for `test` (e.g., you only changed a non-exported internal file or a `production` input), Nx **hits the cache** for those 7 and only actually runs the remaining 3.

---

## 5. Comparison: `nx run-many` vs. `nx affected`

| Feature | `nx run-many -t build` | `nx affected -t build` |
| :--- | :--- | :--- |
| **Scope** | Every project in the workspace | Only projects impacted by `git diff` |
| **Best for** | `main` branch / nightly / release builds | Pull Requests (CI) |
| **Relies on Git?** | ❌ No | ✅ Yes (`--base` and `--head`) |
| **Uses `dependsOn`?** | ✅ Yes | ✅ Yes |
