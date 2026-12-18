# Project Graph & Dependency Resolution (Static Import Analysis, Cyclic Dependency Detection)

## 1. Mental Model: The City Subway Map

If your monorepo is a bustling city, the **Project Graph** is the live **subway map**.
- Every app and library is a **station** (node).
- Every `import` statement between them is a **track** (directed edge).
- Nx doesn't ask you to draw this map by hand—it sends out a fleet of tiny surveyors (**Static Import Analysis**) to read your TypeScript/JS files and automatically map every single track.

---

## 2. Under the Hood: Static Import Analysis

When you run any `nx` command, Nx scans your workspace (using fast Rust/native hashing + TypeScript AST/regex analysis) and looks at:
1. **`import` / `require` statements** in `.ts`, `.js`, `.tsx`, etc.
2. **Path aliases** in `tsconfig.base.json` (e.g., `@myorg/ui-kit`).
3. **`package.json` dependencies** (external npm packages + workspace `*` links).
4. **Implicit dependencies** (manually declared in `project.json` when there's no code import, like an `e2e` app targeting a `web` app).

```ts
// Inside apps/web/src/app/app.component.ts
import { ButtonComponent } from '@myorg/ui-kit';
// Nx sees this and draws:  apps/web  --->  libs/ui-kit
```

> **💡 Aha! #1: The Graph is Cached!**
> Nx doesn't re-parse your entire codebase from scratch on every command. It caches the Project Graph in `.nx/workspace-data/` and only re-analyzes the files that changed since the last run.

---

## 3. Cyclic Dependency Detection (The Infinite Loop Trap)

A **cyclic (circular) dependency** happens when Project A imports Project B, and Project B imports Project A (directly or through a chain: `A -> B -> C -> A`).

```
  libs/auth  --->  libs/user
     ^                |
     |________________|   (BOOM: Circular Dependency!)
```

**Why it's fatal:**
- **Broken Task Graph:** `auth` can't build until `user` builds, and `user` can't build until `auth` builds.
- **Runtime `undefined` bugs:** In JS/TS, circular imports often result in classes or tokens being `undefined` at module evaluation time.
- **ESLint / Nx Enforcement:** `@nx/enforce-module-boundaries` catches this immediately in your editor and CI.

> **⚠️ Gotcha: Barrel Files (`index.ts`) Cause Accidental Cycles**
> Project A only needed a tiny type from Project B, so it imported `@myorg/b`. Because `b/index.ts` re-exports everything in B (including something that imports A), **boom—instant cycle!**
> **Fix:** Extract shared types/interfaces into a lightweight `libs/shared-types` library that both A and B depend on.

---

## 4. Show, Don't Just Tell: Inspecting the Graph

```bash
# Open the interactive Project Graph in your browser
npx nx graph

# Focus on a single project and its neighbors
npx nx graph --focus=web-app
```

> **💡 Aha! #2: Module Boundaries (`scope:*` & `type:*`)**
> You can tag projects in `project.json` (e.g., `"tags": ["type:ui", "scope:shared"]`) and use `@nx/enforce-module-boundaries` in ESLint to forbid `type:ui` from importing `type:feature`—turning architectural rules into automated lint errors.

---

## 5. Comparison: Dependency Types in Nx

| Dependency Type | How Nx Detects It | Example |
| :--- | :--- | :--- |
| **Static (Explicit)** | `import ... from '@org/lib'` | `web-app` imports `ui-kit` |
| **Dynamic** | `import('@org/lib')` | Lazy-loaded route or Module Federation |
| **Implicit** | `implicitDependencies` in `project.json` | `web-app-e2e` depends on `web-app` |
