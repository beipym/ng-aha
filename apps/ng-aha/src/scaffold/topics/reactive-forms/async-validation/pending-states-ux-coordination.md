# Pending States & UX Coordination (`status === 'PENDING'`, Submit Disabling, Spinners)

## 1. The Mental Model: The Elevator Door

When you press the "Close Door" button in an elevator while someone is still walking in, you don't want the elevator to just shrug and take off. You want:
1. A clear indicator that it's **waiting** (`PENDING`).
2. The "Go" button **disabled** until the coast is clear.
3. No flickering if the check takes 20 milliseconds.

---

## 2. How `PENDING` Works in Angular

Every `AbstractControl` (`FormControl`, `FormGroup`, `FormArray`) has a `status` property:
`'VALID' | 'INVALID' | 'PENDING' | 'DISABLED'`.

When *any* child control in a `FormGroup` is `PENDING`:
- `form.pending` is `true`
- `form.valid` is `false`
- `form.invalid` is `false` (!)

```ts
// Classic trap:
// If form.status === 'PENDING':
console.log(form.valid);   // false
console.log(form.invalid); // false  <-- Wait, what?!
console.log(form.pending); // true
```

> **💡 Aha! #1: `PENDING` Is Neither `valid` Nor `invalid`**
> Never write `[disabled]="form.invalid"` on your submit button if you have async validators! While `PENDING`, `form.invalid` is `false`, so the user can still click Submit before the server replies. Always use `[disabled]="form.invalid || form.pending"` (or `!form.valid`).

---

## 3. Coordinating the Submit Button & Spinners

Here is a clean, production-ready pattern:

```html
<form [formGroup]="form" (ngSubmit)="onSubmit()">
  <div class="field">
    <input formControlName="username" placeholder="Username" />

    @if (form.controls.username.pending) {
      <span class="spinner">Checking availability...</span>
    }
    @if (form.controls.username.hasError('usernameTaken')) {
      <span class="error">Already taken!</span>
    }
  </div>

  <!-- Disable while INVALID or PENDING -->
  <button type="submit" [disabled]="form.invalid || form.pending">
    {{ form.pending ? 'Validating...' : 'Create Account' }}
  </button>
</form>
```

> **⚠️ Gotcha: Spinner Flicker on Fast Networks**
> If your API responds in 40ms, showing a spinner immediately causes an ugly UI flash. Either delay the spinner with CSS (`animation-delay: 200ms`) or use `statusChanges` with a small `debounceTime` for the visual indicator only.

---

## 4. What If the User Hits Enter Anyway?

Even with `[disabled]`, a clever user (or a fast Enter key press) might trigger `onSubmit()` while `PENDING`.
If you want to be 100% bulletproof:

```ts
onSubmit() {
  if (this.form.pending) {
    // Wait for the first non-PENDING status, then submit if valid
    this.form.statusChanges.pipe(
      filter(status => status !== 'PENDING'),
      take(1)
    ).subscribe(status => {
      if (status === 'VALID') this.executeSubmit();
    });
    return;
  }

  if (this.form.valid) {
    this.executeSubmit();
  }
}
```

---

## 5. Form Statuses Compared

| `form.status` | `form.valid` | `form.invalid` | `form.pending` | Submit Button Should Be... |
| :--- | :---: | :---: | :---: | :--- |
| `'VALID'` | `true` | `false` | `false` | **Enabled** |
| `'INVALID'` | `false` | `true` | `false` | **Disabled** |
| `'PENDING'` | `false` | `false` | `true` | **Disabled** (with loading cue) |
| `'DISABLED'` | `false` | `false` | `false` | **Disabled** |
