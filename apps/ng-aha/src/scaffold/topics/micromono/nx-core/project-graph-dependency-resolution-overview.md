# Project Graph & Dependency Resolution — Quick Overview

> **The 10-Second Mental Model:** The Project Graph is your monorepo's **subway map**. Nx's static analyzer reads your `import` statements and `tsconfig.base.json` aliases to draw every track automatically.

## Core Concepts
- **Static Import Analysis:** Nx scans `import`/`require` statements to build `apps/web -> libs/ui-kit` edges automatically.
- **Implicit Dependencies:** Declared manually in `project.json` when there's no code import (e.g., `e2e` -> `web-app`).
- **Cyclic Dependencies (`A -> B -> A`):** Breaks build order and causes `undefined` runtime imports. Fix by extracting shared code into a third lib (`C`).

## Classic Traps
- **⚠️ Barrel file (`index.ts`) cycles:** Importing one type from `@org/b` pulls in `b/index.ts`, which might import `a`—creating an accidental cycle.
- **⚠️ Visualize it:** Run `npx nx graph` whenever dependencies feel tangled.
