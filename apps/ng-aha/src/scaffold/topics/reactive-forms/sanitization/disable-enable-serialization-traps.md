# Disable/Enable Serialization Traps (`form.value` vs. `form.getRawValue()`)

## 1. The Mental Model: The Invisible Ink Pen

Imagine filling out a tax form where your **Social Security Number** is pre-filled and locked (`disabled`) so you can't accidentally edit it. You sign the form, hand it to the clerk, and they run it through a scanner.

`form.value` is a scanner that **ignores anything written in locked/disabled boxes**—it literally pretends those fields don't exist! Suddenly, your tax form arrives at the IRS with *no Social Security Number*.

`form.getRawValue()` is the X-ray scanner: it reads **everything**, locked or unlocked, so nothing mysteriously vanishes from your payload.

---

## 2. How It Works Under the Hood

In Angular Reactive Forms, `disabled` is not just a visual CSS/DOM state—it's a **status** (`control.status === 'DISABLED'`) that changes how `FormGroup` aggregates its data:

1. **`form.value`:**
   - Iterates over child controls and **skips** any control where `control.disabled === true`.
   - If *all* controls in a `FormGroup` are disabled, `form.value` still returns an object, but with those keys omitted (or `{}`).
2. **`form.getRawValue()`:**
   - Iterates over **every** child control, regardless of `disabled` state, and includes its current value.
3. **Validation Side-Effect:**
   - Disabled controls are **excluded from validation**. Their `errors` are ignored, and they don't make the parent `FormGroup` invalid.

> **💡 Aha! #1: `disable()` = "Exclude from `form.value` AND Validation"**
> When you call `control.disable()`, Angular doesn't just grey out the `<input>`. It rips that field out of `form.value` and stops validating it.

---

## 3. Show, Don't Just Tell: The Vanishing Field Trap

```typescript
const form = new FormGroup({
  username: new FormControl({ value: 'payam', disabled: true }),
  role: new FormControl('admin'),
});

console.log(form.value);
// Output: { role: 'admin' }
// 😱 Surprise! `username` is completely GONE!

console.log(form.getRawValue());
// Output: { username: 'payam', role: 'admin' }
// ✅ Everything is intact.
```

> **⚠️ Gotcha: `[disabled]` in the Template vs `control.disable()`**
> If you put `[disabled]="isLocked"` on an `<input formControlName="username">` in your HTML, Angular will **scream at you in the console** (*"It looks like you're using the disabled attribute with a reactive form directive..."*). Always use `control.disable()` / `control.enable()` in TypeScript—or `readonly` in HTML if you want it visually locked *without* removing it from `form.value`.

---

## 4. Edge Cases & Classic Dev Traps

- **The `readonly` Alternative:**
  - If a field is only locked for UX (e.g., an auto-calculated total or pre-filled ID that *must* be submitted and *must* stay in `form.value`), use the HTML `readonly` attribute instead of `control.disable()`.
- **TypeScript Typing:**
  - `form.value` types every property as `T | undefined` (because any control *might* be disabled!).
  - `form.getRawValue()` types properties as `T` (non-optional), which is much cleaner for strict DTO mapping.
- **Performance & `emitEvent: false`:**
  - Calling `control.disable()` triggers `valueChanges` and `statusChanges` by default. If you're toggling 20 controls in a loop, pass `{ emitEvent: false }` to avoid 20 unnecessary change-detection cycles.

> **💡 Aha! #2: `form.value` makes TypeScript sad**
> Because any control *could* be disabled, `form.value` widens types to `Partial<...>`. Using `form.getRawValue()` gives you the exact, non-partial types you actually want.

---

## 5. Quick Comparison: `form.value` vs. `form.getRawValue()` vs. `readonly`

| Approach | Includes Disabled Fields? | Runs Validators? | TypeScript Type | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **`form.value`** | ❌ No (omits them!) | ❌ Skips disabled | `Partial<T>` (`T \| undefined`) | When disabled fields truly shouldn't be sent |
| **`form.getRawValue()`** | ✅ Yes (includes all) | ❌ Skips disabled | `T` (strict, full shape) | Almost all API submissions |
| **HTML `readonly`** | ✅ Yes (stays enabled) | ✅ Yes | `T` | Pre-filled/locked fields that still need validation |
