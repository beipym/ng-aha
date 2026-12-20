# Submit Guards & Untouched State Handling (`markAllAsTouched()`)

## 1. The Mental Model: The Polite Waiter

Imagine a user walks into a restaurant, stares at the menu, doesn't touch a single thing, and immediately yells, *"Check, please!"*

In Angular Reactive Forms, if a user clicks **Submit** without touching any inputs, all those `required` fields are still `untouched` (`control.touched === false`). If your template only shows errors when `control.invalid && control.touched`, the form silently refuses to submit—and the user stares at a blank, error-free screen wondering if the button is broken.

`form.markAllAsTouched()` is the polite waiter who taps every empty plate on the table and says, *"Hey, you didn't order anything yet—here's what's missing."*

---

## 2. How It Works Under the Hood

Every `AbstractControl` (`FormControl`, `FormGroup`, `FormArray`) tracks two independent interaction flags:
- **`dirty` / `pristine`**: Has the *value* changed?
- **`touched` / `untouched`**: Has the user *blurred* (focused and left) the control?

When you call `form.markAllAsTouched()`:
1. Angular recursively walks down the entire `FormGroup` / `FormArray` tree.
2. It sets `touched = true` on **every** descendant control (including nested groups and arrays).
3. It does **not** change `dirty`, `value`, or `status`—it strictly flips the `touched` flag so your error messages become visible.

> **💡 Aha! #1: `markAsTouched()` vs `markAllAsTouched()`**
> Calling `form.markAsTouched()` only marks the *parent* `FormGroup` as touched. Its child `FormControl`s stay `untouched`! Always use `form.markAllAsTouched()` on submit.

---

## 3. Show, Don't Just Tell: The Bulletproof Submit Guard

Here is the classic submit handler pattern—plus the async/double-submit trap most devs forget:

```typescript
onSubmit(): void {
  // 1. Wake up all validation messages!
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    // Optional: scroll to first invalid element for UX points
    return;
  }

  // 2. Guard against double-clicks while an HTTP request is in flight
  if (this.isSubmitting()) {
    return;
  }

  this.isSubmitting.set(true);

  this.api.save(this.toDto(this.form.getRawValue()))
    .pipe(finalize(() => this.isSubmitting.set(false)))
    .subscribe({
      next: () => this.router.navigate(['/success']),
      error: (err) => this.handleServerErrors(err),
    });
}
```

> **⚠️ Gotcha: `OnPush` Change Detection + `markAllAsTouched()`**
> In Angular components using `ChangeDetectionStrategy.OnPush`, calling `markAllAsTouched()` inside an async callback (like a `setTimeout` or `Observable` subscription) won't automatically trigger a view check unless you inject `ChangeDetectorRef` and call `markForCheck()` (or use Signals). Inside a synchronous `(ngSubmit)` click handler, Angular runs change detection automatically.

---

## 4. Edge Cases & Classic Dev Traps

- **The `PENDING` Trap:** If your form has `AsyncValidators` (e.g., checking if a username is taken), `form.invalid` is `false` while `form.status === 'PENDING'`! If you only check `if (this.form.invalid)`, the user can submit *while* the async validator is still running.
  - **Fix:** Check `if (this.form.invalid || this.form.pending)` (or `!this.form.valid`).
- **Disabled Submit Buttons vs. Submit Guards:**
  - Disabling the submit button (`[disabled]="form.invalid"`) prevents `markAllAsTouched()` from ever running—because the user can't click the button!
  - **UX Pro-Tip:** Keep the submit button **enabled**, let the user click it, and use `markAllAsTouched()` to show them *why* they can't proceed.
- **Resetting After Submit:**
  - `form.reset()` resets both `value` AND `touched`/`dirty` flags back to `untouched` and `pristine`.

> **💡 Aha! #2: Don't disable the Submit button for validation!**
> A disabled button gives zero feedback. An enabled button with `markAllAsTouched()` + `if (form.invalid) return;` guides the user straight to the problem.

---

## 5. Quick Comparison: Interaction & Guard Flags

| Check / Method | What It Does | Catches `PENDING`? | Reveals Child Errors? |
| :--- | :--- | :--- | :--- |
| `form.invalid` | True only when `status === 'INVALID'` | ❌ No | N/A |
| `!form.valid` | True for `INVALID`, `PENDING`, or `DISABLED` | ✅ Yes | N/A |
| `form.markAsTouched()` | Marks *only* the top-level group | N/A | ❌ No |
| `form.markAllAsTouched()` | Recursively marks every child control | N/A | ✅ Yes |
