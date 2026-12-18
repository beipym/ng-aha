# Conditional Field Toggles: `valueChanges` with `startWith()` & `pairwise()`

## 1. The Mental Model: The Rearview Mirror & The Starting Gun

By default, `control.valueChanges` is like a **motion-sensor camera**: it only takes a picture *after* something moves.
- **Problem 1:** When the form first loads, nothing has moved yet—so your conditional UI doesn't know what state to initialize in. Enter **`startWith()`**: the **starting gun** that fires immediately with the initial value.
- **Problem 2:** Sometimes you don't just need to know *where* the user is now; you need to know *where they came from* (e.g., "Did they switch from `'creditCard'` to `'bankTransfer'`?"). Enter **`pairwise()`**: the **rearview mirror** that hands you `[previousValue, currentValue]`.

---

## 2. How It Actually Works Under the Hood

### `startWith(initialValue)`
`valueChanges` is a cold/hot-ish Observable that **does not emit** on `.subscribe()`.
If you want your toggle logic to run on **initial load** *and* on every subsequent change:
```typescript
control.valueChanges.pipe(
  startWith(control.value) // 👈 Emits immediately on subscribe!
)
```

### `pairwise()`
`pairwise()` buffers the previous emission and emits `[prev, curr]` **only starting from the 2nd emission**.

> **⚠️ Gotcha: `pairwise()` Alone Never Fires on the First Change!**
> If you do `control.valueChanges.pipe(pairwise())`, the user has to change the dropdown **twice** before your `subscribe` even runs once! Because on the 1st change, `pairwise()` only has 1 value—it's still waiting for a pair.
> **The Fix:** Always pair `pairwise()` with `startWith(control.value)`!

---

## 3. Show, Don't Just Tell: The Payment Method Toggle

Let's say we have a `paymentMethod` dropdown (`'card' | 'cash' | 'crypto'`). When the user switches *away* from `'card'`, we want to clear and disable the `cardNumber` field.

```typescript
const paymentMethod = this.form.get('paymentMethod')!;
const cardNumber = this.form.get('cardNumber')!;

paymentMethod.valueChanges
  .pipe(
    startWith(paymentMethod.value), // 1. Fires immediately with initial value
    distinctUntilChanged(),         // 2. Ignore duplicate emissions
    pairwise(),                     // 3. Now emits [prev, curr] on the VERY FIRST change!
    takeUntilDestroyed(this.destroyRef)
  )
  .subscribe(([prev, curr]) => {
    console.log(`Switched from ${prev} -> ${curr}`);

    if (curr === 'card') {
      cardNumber.enable({ emitEvent: false });
    } else if (prev === 'card') {
      // Only wipe/disable if they actually came FROM 'card'
      cardNumber.reset('', { emitEvent: false });
      cardNumber.disable({ emitEvent: false });
    }
  });
```

> **💡 Aha! #1: Order of Operators Matters!**
> Put `startWith(control.value)` **before** `pairwise()`.
> - `startWith()` -> emits initial `'cash'` (buffered by `pairwise()`).
> - User selects `'card'` -> `pairwise()` immediately emits `['cash', 'card']`!
> If you put `pairwise()` *before* `startWith()`, you'll get a TypeScript error or a broken stream.

---

## 4. Performance & Edge Cases

- **Memory Leaks:** `valueChanges` never completes on its own while the form exists. Always unsubscribe using `takeUntilDestroyed()` (Angular 16+) or `takeUntil(this.destroy$)`.
- **Initial Load with `pairwise()`:** Notice in the example above, `subscribe` does **not** run on initial load because `pairwise()` waits for the 2nd emission (`startWith` is #1, first user change is #2).
  - If you *also* need initial-load setup (e.g., disabling `cardNumber` when the form starts on `'cash'`), either run a helper function once on init, or use `startWith(null, paymentMethod.value)`!

> **💡 Aha! #2: The `startWith(null, control.value)` Trick**
> Want `pairwise()` to fire **immediately on init** too? Pass two values to `startWith`:
> ```typescript
> control.valueChanges.pipe(
>   startWith(null, control.value),
>   pairwise()
> )
> // Immediately emits: [null, 'cash']!
> ```

---

## 5. When to Use (and When to Avoid)

| Pattern | Use When... | Avoid When... |
| :--- | :--- | :--- |
| `valueChanges` + `startWith(val)` | You just need the current value on init + every change (e.g., show/hide a section). | You need to compare against the previous value. |
| `startWith(val)` + `pairwise()` | You need `[prev, curr]` to do cleanup only when leaving a specific state. | You just need a simple boolean toggle (overkill!). |
| Template `@if (form.value.showExtra)` | Purely visual show/hide with no form state/validation side effects. | You need to `disable()` or `reset()` controls when hidden. |

---

## 6. Quick Comparison: `valueChanges` Alone vs. `startWith` vs. `pairwise`

| Pipeline | Fires on Init? | Fires on 1st Change? | What You Get |
| :--- | :--- | :--- | :--- |
| `valueChanges` | ❌ No | ✅ Yes | `curr` |
| `valueChanges.pipe(startWith(val))` | ✅ Yes | ✅ Yes | `curr` |
| `valueChanges.pipe(pairwise())` | ❌ No | ❌ **No!** (waits for 2nd) | `[prev, curr]` |
| `valueChanges.pipe(startWith(val), pairwise())` | ❌ No | ✅ Yes | `[prev, curr]` |
| `valueChanges.pipe(startWith(null, val), pairwise())` | ✅ Yes | ✅ Yes | `[null, init]`, then `[prev, curr]` |
