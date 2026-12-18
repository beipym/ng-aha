# Shared Dependencies Management — Quick Overview

> **The 10-Second Mental Model:** Host and Remote are two mechanics sharing one **toolbox** in the browser. `shared` prevents shipping duplicate libraries; `singleton: true` ensures they don't accidentally use two different 10mm sockets and break the car.

## Key Config Flags
- **`singleton: true`**: Forces **one** instance in memory. Mandatory for Angular, React, RxJS, NgRx, and Routers.
- **`requiredVersion`**: Semver range (e.g., `^18.0.0` or `'auto'`).
- **`strictVersion: true`**: Throws a hard runtime error on mismatch (vs. a console warning when `false`).

## Classic Traps
- **⚠️ Split Runtime Instances:** Two copies of `@angular/core` or `react` in memory = broken Dependency Injection (`NullInjectorError`) or broken React Hooks.
- **⚠️ Deep Imports:** `import x from 'lodash/debounce'` bypasses `shared: ['lodash']` unless you share `'lodash/'` with a trailing slash.
- **⚠️ `shared` still bundles fallbacks:** Both apps still bundle their own copy as a fallback; the browser just skips downloading duplicates at runtime.
