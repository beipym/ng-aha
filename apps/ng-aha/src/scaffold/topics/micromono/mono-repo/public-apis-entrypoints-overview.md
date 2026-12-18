# Public APIs (`index.ts` & Deep-Path Prevention) — Quick Overview

> **The 10-Second Mental Model:** `src/index.ts` is your library's **storefront**; `src/lib/` is the **stockroom**. Other libraries must only shop at the storefront—never sneak into the stockroom via deep-path imports.

## Core Rules
- **`tsconfig.base.json`:** Map `@myorg/lib` -> `libs/lib/src/index.ts` (no `/*` wildcards).
- **`src/index.ts`:** Explicitly export only what consumers need.
- **ESLint (`@nx/enforce-module-boundaries`):** Automatically blocks deep-path relative (`../../../libs/...`) and alias imports.

## Classic Traps
- **⚠️ `export *`:** Leaks internal helpers into your Public API. Use explicit named exports.
- **⚠️ Relative imports across libs:** Always import via `@myorg/lib`, never `../../libs/...`.
