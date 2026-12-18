# Conditional Field Toggles — Quick Overview

**The Vibe:** `valueChanges` is a motion sensor—it doesn't fire until something moves. `startWith()` is the starting gun, and `pairwise()` is the rearview mirror (`[prev, curr]`).

## The 30-Second Pattern
```typescript
ctrl.valueChanges.pipe(
  startWith(ctrl.value), // 👈 Feeds initial value into pairwise
  distinctUntilChanged(),
  pairwise(),            // 👈 Emits [prev, curr] on the 1st change!
  takeUntilDestroyed()
).subscribe(([prev, curr]) => {
  if (prev === 'card' && curr !== 'card') {
    cardInput.reset('', { emitEvent: false });
    cardInput.disable({ emitEvent: false });
  }
});
```

## 3 Things That Will Bite You
1. **`pairwise()` alone ghosts the 1st change:** Without `startWith(ctrl.value)` before it, the user has to change the field *twice* before your code runs.
2. **Order matters:** `startWith()` MUST come **before** `pairwise()`.
3. **Need it to fire on init too?** Use `startWith(null, ctrl.value)` before `pairwise()` to get `[null, initialValue]` immediately.

## Cheat Sheet
- **Simple show/hide + init:** `startWith(ctrl.value)`
- **Cleanup when leaving a specific option:** `startWith(ctrl.value)` + `pairwise()`
- **Always:** `takeUntilDestroyed()` so you don't leak subscriptions.
