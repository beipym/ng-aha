# Group-Level Custom Validators: The Bouncer at the VIP Table

## 1. The Mental Model: The Bouncer Who Checks the Whole Group

Imagine a single-field validator is a **ticket scanner at a movie theater**: it only cares about *your* ticket. Is it valid? Great, go sit down.

A **Group-Level Custom Validator** (attached to a `FormGroup`) is a **bouncer at a VIP club table**. The bouncer doesn't just check if *you* have an ID—they look at the *entire group* standing together:
- "Wait, you're `password` and you're `confirmPassword`? You two don't match. Nobody's getting in."
- "You're `startDate` and you're `endDate`? `endDate` is *before* `startDate`. Time travelers aren't allowed."

Because the validator sits on the **parent `FormGroup`**, it gets handed the whole `AbstractControl` (which is actually the `FormGroup`) and can inspect any combination of child controls at once.

---

## 2. How It Actually Works Under the Hood

When you attach a validator to a `FormGroup`:

```typescript
const form = this.fb.group(
  {
    password: ['', Validators.required],
    confirmPassword: ['', Validators.required],
  },
  { validators: passwordMatchValidator } // 👈 Lives on the group, NOT the children
);
```

Here's what Angular does every time **any** child control changes:
1. The child control updates its value and runs its *own* validators.
2. Angular bubbles the status check **up** to the parent `FormGroup`.
3. The `FormGroup` runs `passwordMatchValidator(form)`.
4. If the validator returns `{ passwordMismatch: true }`, **the `FormGroup` becomes `INVALID`**, even if both `password` and `confirmPassword` are individually `VALID`!

> **💡 Aha! #1: The Error Lives on the Group, Not the Input!**
> If you check `form.get('confirmPassword')?.hasError('passwordMismatch')`, it will return `false`! The error is on `form.errors` (`form.hasError('passwordMismatch')`). Your template must either check the group's error *or* your validator/UI must explicitly project that error onto the child control (carefully!).

---

## 3. Show, Don't Just Tell: Classic Password Match + Edge Cases

```typescript
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const passwordMatchValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const password = control.get('password');
  const confirm = control.get('confirmPassword');

  // Edge case 1: Controls might not exist yet (e.g., dynamic forms)
  if (!password || !confirm) {
    return null;
  }

  // Edge case 2: Don't pile on if the user hasn't typed in confirmPassword yet,
  // or if confirmPassword already has a 'required' error.
  if (confirm.errors && !confirm.errors['passwordMismatch']) {
    return null;
  }

  // The actual cross-field check
  return password.value === confirm.value
    ? null // ✅ Valid!
    : { passwordMismatch: true }; // ❌ Group is now INVALID
};
```

### What happens in the template?
```html
<!-- ❌ WRONG: Checking the child control -->
<span *ngIf="form.get('confirmPassword')?.hasError('passwordMismatch')">
  Never shows up!
</span>

<!-- ✅ RIGHT: Checking the parent FormGroup (and touched state!) -->
<span *ngIf="form.hasError('passwordMismatch') && form.get('confirmPassword')?.touched">
  Passwords do not match, buddy.
</span>
```

> **⚠️ Gotcha: The "Disabled Control" Trap**
> If `confirmPassword` is `disabled()`, `control.get('confirmPassword')?.value` still returns its value, **but** `form.value` omits disabled controls! Always use `control.get('field')?.value` or `form.getRawValue()` inside group validators—never `form.value.field`, or you'll get `undefined` when a field is disabled.

---

## 4. Performance & Security Implications

- **Performance:** Group validators run **on every single value change of every child control** in that group. If your `FormGroup` has 30 fields and you put a heavy regex or array scan in a group validator, it fires 30× more often than you think.
  - **Fix:** Keep group validators pure, fast, and O(1). If you only care about two fields, consider wrapping just those two in a nested `FormGroup` (e.g., `passwordGroup`) so unrelated fields (like `firstName`) don't trigger it!
- **Security:** Client-side cross-field validation is **UX, not security**. A user can always `curl` your API with mismatched passwords or `endDate < startDate`. Always mirror cross-field rules on the backend.

> **💡 Aha! #2: `updateOn: 'blur'` or `'submit'` Saves Sanity**
> Showing "Passwords don't match" while the user is on character #2 of `confirmPassword` is peak annoying UX. Pass `{ validators: passwordMatchValidator, updateOn: 'blur' }` to the `FormGroup` (or `confirmPassword`) so the bouncer waits until they finish typing.

---

## 5. When to Use (and When to Avoid)

| Scenario | Use Group-Level Validator? | Why? |
| :--- | :--- | :--- |
| Password & Confirm Password | ✅ **Yes** | Classic 2-field equality check. |
| Start Date <= End Date | ✅ **Yes** | Pure comparison between two sibling controls. |
| "At least one of these 3 fields is filled" | ✅ **Yes** | Needs visibility across multiple siblings. |
| Checking if username is taken (HTTP) | ❌ **No** | Use an `AsyncValidatorFn` on the single `username` control. |
| Dynamically toggling `required` on a field | ❌ **No** | Validators should be **pure** (return errors, don't mutate sibling state). Use `valueChanges` for state changes. |

---

## 6. Quick Comparison: Control vs. Group Validators

| Feature | Control-Level Validator | Group-Level Validator |
| :--- | :--- | :--- |
| **Scope** | Single `FormControl` | Entire `FormGroup` (all children) |
| **Where error lives** | `control.errors` | `group.errors` |
| **When it runs** | When *that* control changes | When *any* child in the group changes |
| **Best for** | Format, min/max, required | Cross-field comparisons & "at least one" rules |
| **Disabled child behavior** | Skipped if control is disabled | Still runs on group; use `.get()` or `getRawValue()` |
