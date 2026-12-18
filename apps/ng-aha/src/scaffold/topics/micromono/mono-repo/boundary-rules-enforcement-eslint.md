# Boundary Rules Enforcement via ESLint (Tags & `@nx/enforce-module-boundaries`)

## 1. Mental Model: Airport Security Checkpoints

Writing architecture rules in a Confluence doc is like putting up a *"Please don't bring liquids"* sign with no security guard. Everyone ignores it by Friday.
**`@nx/enforce-module-boundaries`** is the **TSA checkpoint**. You stamp every library with **tags** (its passport: `scope:checkout`, `type:ui`), and ESLint physically blocks any illegal `import` at lint-time—with a red squiggly line right in your IDE.

---

## 2. Under the Hood: Two-Dimensional Tagging

Every `project.json` gets a `tags` array, usually along two axes:
1. **`scope:<domain>`** (Who owns it? e.g., `scope:checkout`, `scope:auth`, `scope:shared`)
2. **`type:<layer>`** (What is it? e.g., `type:feature`, `type:ui`, `type:data-access`, `type:util`)

```json
// libs/checkout/ui-cart-item/project.json
{
  "name": "checkout-ui-cart-item",
  "tags": ["scope:checkout", "type:ui"]
}
```

---

## 3. Show, Don't Just Tell: The ESLint Config

In your root `eslint.config.mjs` (or `.eslintrc.json`), you define `depConstraints`:

```json
// eslint.config.mjs / .eslintrc.json rule
"@nx/enforce-module-boundaries": [
  "error",
  {
    "enforceBuildableLibDependency": true,
    "allow": [],
    "depConstraints": [
      {
        "sourceTag": "type:ui",
        "onlyDependOnLibsWithTags": ["type:ui", "type:util"]
      },
      {
        "sourceTag": "type:data-access",
        "onlyDependOnLibsWithTags": ["type:data-access", "type:util"]
      },
      {
        "sourceTag": "scope:checkout",
        "onlyDependOnLibsWithTags": ["scope:checkout", "scope:shared"]
      }
    ]
  }
]
```

Now watch what happens if a developer tries to cheat:
```ts
// Inside libs/checkout/ui-cart-item/src/lib/cart-item.component.ts
import { AuthService } from '@myorg/auth/data-access';
// ❌ ESLint Error:
// A project tagged with "type:ui" can only depend on libs tagged with "type:ui", "type:util"
// AND "scope:checkout" can only depend on "scope:checkout", "scope:shared"!
```

> **💡 Aha! #1: `enforceBuildableLibDependency: true`**
> If a library is **buildable** (has its own `build` target), it **cannot** import a non-buildable library. Otherwise, building it standalone would fail or inline code it shouldn't. Turning this flag on catches that before CI explodes.

> **⚠️ Gotcha: Untagged Projects Bypass Rules!**
> If you create a new library and forget to add `"tags": [...]` in `project.json`, it might accidentally slip through `sourceTag` rules. Always enforce tags in your schematics/generators or CI!

---

## 4. Comparison: Docs vs. ESLint Boundaries

| Aspect | Architecture Docs (Wiki) | `@nx/enforce-module-boundaries` |
| :--- | :--- | :--- |
| **Enforcement** | Honor system (gets ignored) | Automated (`error` in IDE & CI) |
| **Circular deps** | Discovered too late | Caught immediately |
| **Refactoring safety** | Low | High (prevents spaghetti imports) |
