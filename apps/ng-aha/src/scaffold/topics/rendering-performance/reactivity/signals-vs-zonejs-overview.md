# Signals vs. Zone.js Overhead — Quick-Look Cheatsheet

> **The Vibe:** **Zone.js** is a Town Crier yelling *"EVERYONE CHECK YOUR HOUSES!"* on every `setTimeout`. **Signals** are a Laser Pointer hitting only the exact templates that care.

## Key Takeaways
- **`signal(val)`:** Holds state; notifies dependents on `.set()` / `.update()`.
- **`computed(fn)`:** **Lazy** (only runs when read) & **Memoized** (cached until dependencies change).
- **`effect(fn)`:** Side-effects; batched asynchronously (multiple `.set()`s = 1 `effect` run).
- **Zone.js cost:** ~35KB bundle, global monkey-patching, and unnecessary `tick()`s on `mousemove`/timers.

## Classic Trap
- **Expecting `computed()` to run immediately** when you call `.set()`. It won't run until something actually reads it!
