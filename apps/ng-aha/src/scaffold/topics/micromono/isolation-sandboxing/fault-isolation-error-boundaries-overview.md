# Fault Isolation & Error Boundaries — Quick Overview

> **Mental Model:** Watertight bulkheads on a submarine. If Compartment 3 floods, slam the hatch shut—the rest of the ship keeps cruising.

## The Cheat Sheet

1. **Load-Time Failures:** Wrap `loadRemoteModule()` in `try/catch` and return a `FallbackComponent` instead of crashing the router.
2. **Runtime Failures:** Wrap each Remote mount in an `ErrorBoundary` (React) or a scoped `ErrorHandler` / `<iframe>` (Angular/cross-framework).

## Rules of Thumb
- **💡 Aha!** Global `window.onerror` only tells you *something* died. Per-Remote boundaries let you swap *just* the broken widget for a `[Retry]` button.
- **⚠️ Gotcha:** Error boundaries catch *exceptions*, not `while(true)` infinite loops or corrupted shared state. Keep Remote state isolated!
