# Shared Dependencies Management (`shared`, `singleton: true`, `requiredVersion`, Split Runtime Instances)

## 1. Mental Model: The Shared Toolbox

Imagine two mechanics (Host and Remote) working on the same car (the browser tab).
- Without `shared`, each mechanic brings their own 400-pound toolbox (`@angular/core`, `rxjs`, `lodash`). You pay to ship **two** copies of Angular over the wire.
- With `shared`, they agree: *"Hey, if we both need a 10mm socket, let's just share one."*
- With `singleton: true`, they enforce: *"There can only be ONE 10mm socket in this garage, because if we use two different ones, the car's state will explode."*

---

## 2. Under the Hood: How Sharing Actually Works

When a Host and Remote connect via `remoteEntry.js`, they exchange a `shareScope` object—basically a registry of `{ packageName: { version: { get: () => moduleFactory } } }`.

1. **Both** Host and Remote register what versions they *brought* into the `shareScope`.
2. When a module requests `@angular/core`, the runtime checks the `shareScope` and picks the **highest compatible version** (or the singleton).
3. Only **one** copy is downloaded and executed.

> **💡 Aha! #1: `shared` does NOT mean "don't bundle it"**
> Both Host and Remote still bundle their own copy of `@angular/core` as a **fallback**! At runtime, if the Host already loaded `18.2.0`, the Remote skips downloading its own copy. If the Remote is booted standalone, it uses its own bundled copy.

---

## 3. The Big Three Config Flags

```js
shared: {
  '@angular/core': {
    singleton: true,        // Only ONE instance allowed in memory
    strictVersion: true,    // Throw error if versions don't match requiredVersion
    requiredVersion: '^18.0.0', // Semver range this app expects
  },
  'rxjs': {
    singleton: true,
    requiredVersion: '^7.8.0',
  }
}
```

### What Happens When Versions Clash?
* **`singleton: false` (Default):** If Host has `lodash@4.17.20` and Remote wants `lodash@4.17.21`, the browser loads **both** versions. Safe for pure utility libs, terrible for bundle size.
* **`singleton: true` + `strictVersion: false`:** Browser loads **only one** version (the highest one). If Remote wanted `^17.0.0` and Host loaded `18.2.0`, it logs a **console warning** and crosses its fingers.
* **`singleton: true` + `strictVersion: true`:** Browser **throws a hard runtime error** and refuses to load the mismatched Remote.

> **⚠️ Gotcha: The `requiredVersion: 'auto'` Trap**
> Many tutorials tell you to use `shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' })`. Great until one team bumps a minor patch in `package.json` and suddenly production throws a `strictVersion` error for everyone. Use `strictVersion: false` in prod unless you *want* hard crashes on minor mismatches, or coordinate upgrades via a monorepo/CI.

---

## 4. Split Runtime Instances (The Silent Nightmare)

Why do we even need `singleton: true` for frameworks like Angular, React, or NgRx?

Because frameworks rely on **module-level singletons** (global state, injector trees, React Context, Zone.js). If Host loads Instance A of `@angular/core` and Remote loads Instance B:
- Host's Dependency Injection (`Injector`) doesn't recognize Remote's `InjectionToken`s.
- React throws the infamous *"Invalid hook call. Hooks can only be called inside of the body of a function component"* (two copies of React!).
- NgRx/Redux stores split into two parallel universes that never talk to each other.

```ts
// Host creates a token using @angular/core Instance A
export const USER_TOKEN = new InjectionToken<User>('USER');

// Remote tries to inject USER_TOKEN using @angular/core Instance B
// Result: NullInjectorError: No provider for InjectionToken USER!
// (Even though Host definitely provided it!)
```

> **💡 Aha! #2: Deep Imports Bypass `shared`!**
> If you write `import { debounce } from 'lodash/debounce'` instead of `import { debounce } from 'lodash'`, Webpack treats `lodash/debounce` as a **different module** unless you explicitly share `'lodash/'` (with a trailing slash).

---

## 5. Summary Table

| Flag | Purpose | When to Use |
| :--- | :--- | :--- |
| `singleton: true` | Guarantees 1 instance in memory | Frameworks (`@angular/core`, `react`), State (`ngrx`), Routers |
| `singleton: false` | Allows multiple versions | Stateless utilities (`lodash`, `date-fns`) when versions drift |
| `strictVersion: true` | Hard crash on version mismatch | Strict monorepos / regulated apps where mismatch = bug |
| `requiredVersion` | Semver range check | Always set (or `'auto'` from `package.json`) |
