# Dynamic Control State Dependency — Quick Overview

**The Vibe:** Changing validators on the fly is like swapping out the engine while the car is moving. Forget to turn the key afterward (`updateValueAndValidity()`), and nothing happens. Turn it too aggressively, and you get an infinite cascade loop.

## The 30-Second Pattern
```typescript
trigger.valueChanges.subscribe(isRequired => {
  if (isRequired) {
    target.addValidators(Validators.required);
  } else {
    target.removeValidators(Validators.required);
  }
  target.updateValueAndValidity({ emitEvent: false }); // 👈 Must call this!
});
```

## 3 Things That Will Bite You
1. **Forgetting `updateValueAndValidity()`:** `setValidators()` / `clearValidators()` do **nothing** to the current validity until you call `updateValueAndValidity()`.
2. **`setValidators()` overwrites everything:** Use `addValidators()` / `removeValidators()` if you want to keep other rules (like `minLength`).
3. **Cascade Loops:** Mutating Control B inside Control A's `valueChanges` (and vice versa) = stack overflow. Use `{ emitEvent: false }` to break the loop.

## Cheat Sheet
- **Field stays editable, rule changes:** `addValidators` / `removeValidators` + `updateValueAndValidity({ emitEvent: false })`.
- **Field gets disabled/hidden:** Just use `control.disable()`—Angular automatically ignores validators on disabled controls!
