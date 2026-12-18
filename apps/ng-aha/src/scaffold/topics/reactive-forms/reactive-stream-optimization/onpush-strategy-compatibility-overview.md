# `OnPush` + Reactive Forms — Quick Overview

**The Vibe:** `OnPush` is a napping security guard. Typing in an `<input>` wakes him up (DOM event), but calling `form.patchValue()` from an HTTP callback or `markAllAsTouched()` lets him keep sleeping—leaving your error messages and `[disabled]` buttons stuck in the past.

## The 30-Second Fix
```typescript
this.api.getData().subscribe(data => {
  this.form.patchValue(data);
  this.cdr.markForCheck(); // 👈 Wake up OnPush!
});
```

## 3 Things That Will Bite You
1. **The `<input>` updates, but `form.valid` doesn't:** `ControlValueAccessor` updates the DOM directly, bypassing `OnPush` template checks.
2. **Custom `ControlValueAccessor`s:** Always call `this.cdr.markForCheck()` inside `writeValue()` and `setDisabledState()`.
3. **`markAllAsTouched()`:** Calling it programmatically won't show validation errors under `OnPush` without `markForCheck()`.

## Cheat Sheet
- **Programmatic `patchValue` / `disable` / `markAllAsTouched`:** Call `cdr.markForCheck()`.
- **Reactive button state:** Use `toSignal(form.statusChanges)` or `async` pipe.
