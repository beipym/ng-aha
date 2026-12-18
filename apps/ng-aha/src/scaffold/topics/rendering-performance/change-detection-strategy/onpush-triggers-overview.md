# Triggers for OnPush Checks — Quick-Look Cheatsheet

> **The Vibe:** Your `OnPush` component is asleep. Only 5 VIPs are allowed to knock on its door.

## The 5 VIP Triggers
1. **`@Input()` reference changes** (`old !== new`).
2. **DOM event** inside the component or its children (`(click)`, `@HostListener`).
3. **`async` pipe** emits a new value (it calls `markForCheck()` for you).
4. **Manual `cdr.markForCheck()`** (schedules check for next tick) or **`cdr.detectChanges()`** (runs sync right now).
5. **Signal read in template** updates (Angular 16+).

## Classic Traps
- **`setTimeout` / `HttpClient` / `Promise.then`** inside an `OnPush` component → **Does NOT** update the UI unless you use `async` pipe, Signals, or `markForCheck()`.
- **Confusing `markForCheck()` with `detectChanges()`:** `markForCheck()` = "put me on the list for the next cycle." `detectChanges()` = "drop everything and check me *right now*."
