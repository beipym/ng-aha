# Update Trigger Tuning: `updateOn: 'change' | 'blur' | 'submit'`

## 1. The Mental Model: The Overly Eager Waiter vs. The Chill Waiter

By default (`updateOn: 'change'`), Angular Reactive Forms act like an **overly eager waiter** who snatches your plate the *millisecond* you pick up your fork:
- You type `"a"` in an email field -> **"INVALID EMAIL!"**
- You type `"a@"` -> **"STILL INVALID!"**
- You haven't even finished typing, and the form is already yelling at you in red.

`updateOn` lets you tell Angular *when* to actually sync the DOM value into the `FormControl` and run validators:
- `'change'` (default): Every keystroke.
- `'blur'`: When the user leaves the input (clicks/tabs away).
- `'submit'`: Only when the `<form>` is actually submitted.

---

## 2. How It Actually Works Under the Hood

`updateOn` can be set at **any level**—on a single `FormControl`, on a `FormGroup`, or on a `FormArray`. Child controls **inherit** `updateOn` from their parent unless they explicitly override it.

```typescript
// 1. On a single control
const email = new FormControl('', {
  validators: [Validators.required, Validators.email],
  updateOn: 'blur', // 👈 Waits until user leaves the field
});

// 2. On an entire FormGroup
const loginForm = this.fb.group(
  {
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  },
  { updateOn: 'submit' } // 👈 Nothing updates until <form (ngSubmit)> fires!
);
```

> **💡 Aha! #1: `control.value` Doesn't Change Until the Trigger Fires!**
> With `updateOn: 'blur'`, if the user types `"hello"` into the `<input>` and hasn't blurred yet, `control.value` is **still `""`**! `valueChanges` hasn't fired, and `form.valid` hasn't updated. The DOM and the `FormControl` are intentionally out of sync until the blur event.

---

## 3. Show, Don't Just Tell: Mixing Triggers for Peak UX

You don't have to pick one trigger for the whole form. Mix them:
- **Search / Password Strength:** `'change'` (instant feedback is good here).
- **Email / Async Username Check:** `'blur'` (don't spam your backend API on every keystroke!).
- **Heavy Cross-Field Form:** `'submit'` (let them fill it out in peace).

```typescript
this.form = this.fb.group(
  {
    // Inherits 'blur' from parent group
    email: ['', [Validators.required, Validators.email]],
    // Overrides parent! Updates on every keystroke for live character count
    bio: ['', { validators: Validators.maxLength(140), updateOn: 'change' }],
  },
  { updateOn: 'blur' }
);
```

> **⚠️ Gotcha: `updateOn: 'submit'` Requires a Native `<form>` Submit!**
> If you set `updateOn: 'submit'` and your Save button is `<button type="button" (click)="onSave()">` instead of `<button type="submit">` inside `<form (ngSubmit)="onSave()">`, **the form will NEVER update!** Angular hooks into the native DOM `submit` event via `FormGroupDirective`.

---

## 4. Performance & Security Implications

- **Performance (Async Validators):** If you have an `AsyncValidator` that hits `/api/check-username`, leaving `updateOn: 'change'` means **every keystroke fires an HTTP request** (unless you manually debounce inside the validator). Switching that control to `updateOn: 'blur'` cuts API calls by ~90% with zero RxJS boilerplate.
- **Performance (Change Detection):** Fewer `valueChanges` emissions = fewer change detection cycles.

> **💡 Aha! #2: `updateOn: 'submit'` + Disabled Submit Button = Deadlock!**
> Never do `[disabled]="form.invalid"` on your submit button when using `updateOn: 'submit'`! If the form starts invalid, the user fills everything out, and the form *waits for submit* to become valid... they can never click the disabled button to submit it. Classic soft-lock!

---

## 5. When to Use (and When to Avoid)

| Trigger | Best For... | Avoid When... |
| :--- | :--- | :--- |
| `'change'` (default) | Live search, character counters, password strength meters. | Heavy async validators or annoying "invalid email" errors mid-typing. |
| `'blur'` | Email, phone, URL, async uniqueness checks. | You need instant button enabling/disabling while typing. |
| `'submit'` | Simple forms where you only validate on "Save". | You disable the submit button based on `form.invalid`! |

---

## 6. Quick Comparison: `updateOn` Modes

| Mode | When `control.value` Updates | When Validators Run | Great For |
| :--- | :--- | :--- | :--- |
| `'change'` | Every keystroke / input | Every keystroke | Live UI feedback |
| `'blur'` | On focusout / blur | On blur | Async checks & polite UX |
| `'submit'` | On `<form>` submit event | On submit | Batch validation, zero noise |
