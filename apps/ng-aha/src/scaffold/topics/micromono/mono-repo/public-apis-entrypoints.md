# Public APIs (`index.ts` Entrypoints & Deep-Path Import Prevention)

## 1. Mental Model: The Storefront vs. The Stockroom

Every Nx library has two sides:
- **`src/index.ts` (The Storefront):** What you *want* customers (other libraries) to see and buy.
- **`src/lib/...` (The Stockroom):** Your internal helpers, private services, and messy implementation details.

If another library reaches past `index.ts` and imports directly from `libs/auth/src/lib/internal-token.helper.ts`, they just **walked into your stockroom**. Now you can't rename or refactor that file without breaking their app!

---

## 2. Under the Hood: `tsconfig.base.json` + `index.ts`

Nx maps each library's **only** public entrypoint in `tsconfig.base.json`:

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "paths": {
      "@myorg/auth": ["libs/auth/src/index.ts"]
      // Notice: NO "@myorg/auth/*" wildcard!
    }
  }
}
```

And inside `libs/auth/src/index.ts`, you explicitly curate your Public API:

```ts
// libs/auth/src/index.ts
export { AuthService } from './lib/auth.service';
export { LoginComponent } from './lib/login/login.component';
export type { User } from './lib/models/user.model';

// Notice: internal-token.helper.ts is NOT exported here!
```

---

## 3. Deep-Path Import Prevention

What if a sneaky developer writes a relative path to bypass `tsconfig.base.json`?

```ts
// ❌ Deep-path relative import (sneaking into the stockroom!)
import { secretHelper } from '../../../libs/auth/src/lib/internal-token.helper';

// ❌ Deep-path alias import (if someone added a wildcard)
import { secretHelper } from '@myorg/auth/src/lib/internal-token.helper';
```

**`@nx/enforce-module-boundaries`** catches **both**! It throws:
> `Deep imports intoaci/libs/auth/src/lib/internal-token.helper are not allowed. Use @myorg/auth instead.`

> **💡 Aha! #1: Secondary Entrypoints (`ng-packagr` / `@myorg/ui/button`)**
> Sometimes a library *intentionally* wants multiple entrypoints (like `@angular/material/button` and `@angular/material/dialog`) for better tree-shaking. You can do that with secondary entrypoints (`libs/ui/button/src/index.ts`), which are still **explicitly** mapped—never wildcards!

> **⚠️ Gotcha: `export * from './lib/...'` Laziness**
> Writing `export * from './lib/auth.service'` in `index.ts` is tempting, but it leaks *everything*—including internal types and constants you meant to keep private. Prefer **named exports** so your Public API is intentional.

---

## 4. Comparison: Public API vs. Deep-Path Imports

| Aspect | Public API (`@myorg/auth` via `index.ts`) | Deep-Path (`../../libs/auth/src/lib/...`) |
| :--- | :--- | :--- |
| **Refactoring freedom** | ✅ High (internals can change freely) | ❌ Zero (renaming breaks consumers) |
| **Nx Project Graph** | ✅ Clean, accurate edges | ⚠️ Messy / can break boundary checks |
| **Tree-shaking** | ✅ Good (especially with named exports) | ⚠️ Unpredictable |
