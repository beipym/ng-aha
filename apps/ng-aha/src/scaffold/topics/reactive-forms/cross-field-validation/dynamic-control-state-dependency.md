# Dynamic Control State Dependency: Playing Jenga Without Collapsing the Tower

## 1. The Mental Model: The Dominoes on a Hair Trigger

Imagine setting up a row of dominoes where **Domino A** knocks over **Domino B**, and **Domino B** has a rubber band that pulls **Domino A** back up—which immediately knocks **Domino B** over again. Congratulations, you've built an infinite loop, and your browser tab is now a space heater.

In Angular Reactive Forms, **Dynamic Control State Dependency** is when changing Control A's state (value, disabled, validators) forces you to change Control B's validators or validity:
- `setValidators(...)` / `addValidators(...)`
- `clearValidators()` / `removeValidators(...)`
- `updateValueAndValidity()`

Used right, it's surgical precision. Used carelessly, it's **Maximum call stack size exceeded**.

---

## 2. How It Actually Works Under the Hood

When you call `control.setValidators([Validators.required])`, **nothing happens to the control's validity yet!**
Angular does **not** automatically re-run validation when you swap validators. It just updates the internal validator function reference.

To actually make Angular re-evaluate the control (and bubble the new `VALID`/`INVALID` status up to its parent `FormGroup`), you **must** call:

```typescript
control.updateValueAndValidity();
```

### The Cascade Effect
By default, `updateValueAndValidity()` does **two** things:
1. Re-runs validators on `control` and emits a new `valueChanges` + `statusChanges` event.
2. Bubbles up to `control.parent` and calls `parent.updateValueAndValidity()`!

> **💡 Aha! #1: `emitEvent: false` Is Your Emergency Brake**
> If you're inside a `valueChanges` subscription and you call `updateValueAndValidity()`, it emits *another* `valueChanges` event. If two controls listen to each other, they ping-pong forever. Passing `{ emitEvent: false }` updates the validity silently without firing `valueChanges` or `statusChanges`.

---

## 3. Show, Don't Just Tell: The Classic "Shipping Address" Toggle

Let's say a user checks `sameAsBilling`. When checked, `shippingZip` is no longer required. When unchecked, `shippingZip` becomes required.

```typescript
this.form.get('sameAsBilling')?.valueChanges.subscribe((isSame: boolean) => {
  const shippingZip = this.form.get('shippingZip');
  if (!shippingZip) return;

  if (isSame) {
    // 1. Wipe the validators
    shippingZip.clearValidators();
    // 2. Optional: clear the value so stale data doesn't linger
    shippingZip.setValue('', { emitEvent: false });
  } else {
    // 1. Re-apply validators
    shippingZip.setValidators([Validators.required, Validators.pattern(/^\d{5}$/)]);
  }

  // 3. CRITICAL: Tell Angular to actually re-run the math!
  // emitEvent: false prevents unnecessary downstream reactions
  shippingZip.updateValueAndValidity({ emitEvent: false });
});
```

> **⚠️ Gotcha: `setValidators` Nukes Existing Validators!**
> `setValidators([Validators.required])` **overwrites** the entire validator array. If `shippingZip` already had `Validators.minLength(5)`, it's gone! In modern Angular (v12.2+), use `addValidators()` and `removeValidators()` when you want to surgically add/remove one rule without wiping the rest.

---

## 4. How Cascade Loops Happen (And How to Kill Them)

Here's the classic infinite loop trap:

```typescript
// 💀 DO NOT DO THIS: The Ping-Pong of Doom
controlA.valueChanges.subscribe(val => {
  controlB.setValue(val * 2); // Fires controlB.valueChanges!
});

controlB.valueChanges.subscribe(val => {
  controlA.setValue(val / 2); // Fires controlA.valueChanges! -> 💥 Stack Overflow
});
```

### 3 Ways to Prevent Cascade Loops:
1. **`{ emitEvent: false }`** on `setValue()`, `patchValue()`, `enable()`, `disable()`, and `updateValueAndValidity()`.
2. **`distinctUntilChanged()`** in your RxJS pipe so identical values don't re-trigger.
3. **`{ onlySelf: true }`** on `updateValueAndValidity({ onlySelf: true })` if you *don't* want the parent `FormGroup` to re-run its own validators right away.

> **💡 Aha! #2: `disable()` Automatically Skips Validators**
> If your goal is "when checkbox is checked, hide/disable this field and ignore its validation," you often **don't need `clearValidators()` at all!** Calling `shippingZip.disable()` automatically makes Angular ignore its validators and exclude it from `form.value`.

---

## 5. When to Use (and When to Avoid)

| Scenario | Use Dynamic Validators? | Why? |
| :--- | :--- | :--- |
| Field stays visible & editable, but becomes optional/required | ✅ **Yes** | `addValidators` / `removeValidators` + `updateValueAndValidity()`. |
| Field is hidden or disabled when toggled off | ❌ **No** | Just call `.disable()` / `.enable()`—Angular skips validation on disabled controls automatically. |
| Two fields depend on each other's *values* (e.g., `start < end`) | ❌ **No** | Use a **Group-Level Validator** instead of mutating validators back and forth. |

---

## 6. Quick Comparison: Validator Mutation Methods

| Method | What It Does | Calls `updateValueAndValidity`? |
| :--- | :--- | :--- |
| `setValidators(fn \| fn[])` | **Replaces** all validators | ❌ No (you must call it) |
| `addValidators(fn \| fn[])` | **Appends** to existing validators | ❌ No (you must call it) |
| `removeValidators(fn \| fn[])` | **Removes** specific validators | ❌ No (you must call it) |
| `clearValidators()` | **Wipes** all validators | ❌ No (you must call it) |
| `updateValueAndValidity(opts)` | **Re-runs** validation & updates status | ✅ Yes (that's its job!) |
