# Boundary Rules Enforcement — Quick Overview

> **The 10-Second Mental Model:** Architecture docs are polite signs; `@nx/enforce-module-boundaries` is **airport security**. Every lib gets **tags** (`scope:*`, `type:*`), and ESLint blocks illegal imports in your IDE and CI.

## How It Works
1. **Tag every `project.json`:** `"tags": ["scope:checkout", "type:ui"]`.
2. **Define `depConstraints` in ESLint:**
   - `type:ui` -> only `type:ui`, `type:util`
   - `scope:checkout` -> only `scope:checkout`, `scope:shared`
3. **Turn on `enforceBuildableLibDependency: true`** so buildable libs don't import non-buildable ones.

## Classic Traps
- **⚠️ Untagged libs:** A lib with no `tags` can bypass `sourceTag` checks. Always tag new libs!
- **⚠️ Disabling with `// eslint-disable-next-line`:** If devs disable the rule, you're back to spaghetti.
