# Event Storm Mitigation: `{ emitEvent: false }` & `{ onlySelf: true }`

## 1. The Mental Model: Whispering in a Crowded Room vs. Pulling the Fire Alarm

By default, every time you touch a `FormControl` programmatically (`setValue()`, `patchValue()`, `disable()`, `updateValueAndValidity()`), Angular **pulls the fire alarm**:
1. It blasts `valueChanges` and `statusChanges` to every subscriber on that control.
2. It marches **up the family tree** (`parent` -> `grandparent` -> `root FormGroup`), re-running validators and firing *their* `valueChanges` and `statusChanges` too.

If you're doing a bulk form hydration or reacting inside a `valueChanges` listener, pulling the fire alarm on every single field creates an **Event Storm** (or worse, an infinite loop).

- **`{ emitEvent: false }`** = **Put a silencer on the gun.** Update the control's value/state, but *do not* emit `valueChanges` or `statusChanges`.
- **`{ onlySelf: true }`** = **Keep it in this room.** Do *not* bubble the update or validation check up to the parent `FormGroup`.

---

## 2. How It Actually Works Under the Hood

Every mutating method on `AbstractControl` (`setValue`, `patchValue`, `reset`, `enable`, `disable`, `updateValueAndValidity`) accepts an options object:

```typescript
control.setValue('new', {
  emitEvent: false, // Default: true
  onlySelf: true,   // Default: false
});
```

Here's what actually happens under the hood:
- **`emitEvent: false`**: Skips `this.valueChanges.next(...)` and `this.statusChanges.next(...)`. Note: **Validators still run** (unless you didn't call `updateValueAndValidity`), and the UI/DOM *still* updates!
- **`onlySelf: true`**: Skips calling `this._parent?.updateValueAndValidity(...)`. The parent `FormGroup` will **not** know this child changed, so the parent's `valid`/`invalid` status and `valueChanges` stay frozen.

> **💡 Aha! #1: `emitEvent: false` Does NOT Stop the UI From Updating!**
> A classic misconception is thinking `emitEvent: false` means "don't update the `<input>`." Wrong! The `ControlValueAccessor` (the DOM `<input>`) is updated via a separate internal callback (`_onChange`). `emitEvent: false` *only* silences RxJS `valueChanges` and `statusChanges` observables.

---

## 3. Show, Don't Just Tell: Taming a Bulk Update + Avoiding Loops

### Scenario A: Hydrating a 20-field form without triggering 20 API autosaves
```typescript
// Suppose you have an autosave listening to form.valueChanges
this.form.valueChanges.pipe(debounceTime(500)).subscribe(val => saveToApi(val));

// ❌ BAD: Fires valueChanges, triggering an unnecessary API save right after load!
this.form.patchValue(serverData);

// ✅ GOOD: Hydrates the form silently; UI updates, autosave stays quiet.
this.form.patchValue(serverData, { emitEvent: false });
```

### Scenario B: Breaking a Ping-Pong Loop
```typescript
this.form.get('price')?.valueChanges.subscribe(price => {
  // Update total WITHOUT firing total.valueChanges
  this.form.get('total')?.setValue(price * 1.1, { emitEvent: false });
});
```

> **⚠️ Gotcha: `onlySelf: true` Can Leave Your Parent Form Lying!**
> If you do `child.setValue('abc', { onlySelf: true })`, `child.valid` might become `false`, **while `parentForm.valid` still says `true`!** Use `onlySelf: true` only when you're batching multiple child updates and plan to call `parentForm.updateValueAndValidity()` once at the very end.

---

## 4. Performance & Edge Cases

- **Batching 100+ Controls (e.g., `FormArray`):** If you loop over a `FormArray` of 200 items and call `item.disable()` on each, Angular recalculates the parent `FormArray` and root `FormGroup` **200 times**!
  - **Pro Move:** Call `item.disable({ onlySelf: true, emitEvent: false })` inside the loop, then call `formArray.updateValueAndValidity()` **once** after the loop. Instant 200× speedup.
- **`emitEvent: false` & `FormGroup`:** If you call `child.setValue('x', { emitEvent: false })`, `child.valueChanges` won't fire, **and** `parent.valueChanges` won't fire either.

> **💡 Aha! #2: `emitEvent: false` Hides Changes from `async` Pipe / `toSignal()`**
> If you're deriving state with `toSignal(form.valueChanges)` or `form.valueChanges | async`, calling `setValue(..., { emitEvent: false })` means your signal/template **won't see the new value**. Only silence events when you *actually* want RxJS subscribers to ignore the change.

---

## 5. When to Use (and When to Avoid)

| Option | Use When... | Avoid When... |
| :--- | :--- | :--- |
| `{ emitEvent: false }` | Hydrating server data, preventing infinite `valueChanges` loops, or avoiding duplicate autosaves. | You have RxJS/`toSignal` subscribers that *need* to react to the change. |
| `{ onlySelf: true }` | Batch-updating many controls in a `FormArray`/`FormGroup` before a single manual `updateValueAndValidity()`. | Updating a single control normally (leaves parent validity out of sync!). |

---

## 6. Quick Comparison: Event & Propagation Flags

| Flag | Default | Silences `valueChanges` / `statusChanges`? | Stops Parent Re-validation? | Updates DOM `<input>`? |
| :--- | :--- | :--- | :--- | :--- |
| *(none)* | `emitEvent: true, onlySelf: false` | ❌ No | ❌ No | ✅ Yes |
| `{ emitEvent: false }` | `onlySelf: false` | ✅ Yes | ❌ No (parent still validates) | ✅ Yes |
| `{ onlySelf: true }` | `emitEvent: true` | ❌ No (child still emits) | ✅ Yes (parent is oblivious) | ✅ Yes |
| `{ emitEvent: false, onlySelf: true }` | — | ✅ Yes | ✅ Yes | ✅ Yes |
