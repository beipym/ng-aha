# Task Pipeline & Execution Graph — Quick Overview

> **The 10-Second Mental Model:** `dependsOn` is the **domino order** (build libs before apps); `nx affected` is the **blast radius** (only knock down dominoes touched by your `git diff`).

## Core Rules
- **`"^build"` (with caret):** Run `build` on my **dependencies** first.
- **`"build"` (no caret):** Run `build` on **myself** first.
- **`targetDefaults` (`nx.json`):** Set `dependsOn` and `cache` once globally instead of in every `project.json`.
- **`nx affected -t test,build`:** Uses `git diff` + the Project Graph to run tasks only for changed projects and their dependents.

## Classic Traps
- **⚠️ Root file edits:** Changing `package.json` or `tsconfig.base.json` marks **all** projects as affected.
- **⚠️ Caret confusion:** Writing `"dependsOn": ["build"]` when you meant `"^build"` won't build your dependencies first.
