# Event Storm Mitigation — Quick Overview

**The Vibe:** Normally, changing a `FormControl` pulls the fire alarm—firing `valueChanges` and re-validating every parent up to the root. `{ emitEvent: false }` puts a silencer on it; `{ onlySelf: true }` keeps it from waking up the parents.

## The 30-Second Pattern
```typescript
// 1. Hydrate server data without triggering autosave
this.form.patchValue(apiData, { emitEvent: false });

// 2. Batch-update a FormArray without 200 parent recalculations
items.controls.forEach(c => c.disable({ onlySelf: true, emitEvent: false }));
items.updateValueAndValidity(); // 👈 Run parent math ONCE at the end
```

## 3 Things That Will Bite You
1. **`emitEvent: false` still updates the `<input>`:** It only silences RxJS `valueChanges`/`statusChanges`, not the DOM.
2. **`onlySelf: true` leaves the parent lying:** `child.invalid` can be `true` while `parentForm.valid` still says `true` until you manually call `parentForm.updateValueAndValidity()`.
3. **`toSignal(form.valueChanges)` won't see it:** If you silence events, RxJS-derived signals/pipes stay blind to the update.

## Cheat Sheet
- **Stop infinite loops / autosave on load:** `{ emitEvent: false }`
- **Speed up `FormArray` loops:** `{ onlySelf: true, emitEvent: false }` + one `updateValueAndValidity()` at the end.
