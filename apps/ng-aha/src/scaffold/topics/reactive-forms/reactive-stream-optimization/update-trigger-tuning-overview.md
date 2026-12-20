# Update Trigger Tuning (`updateOn`) — Quick Overview

**The Vibe:** Default `updateOn: 'change'` is an overly eager waiter yelling "INVALID EMAIL!" after you type one letter. `updateOn: 'blur'` or `'submit'` tells Angular to chill until the user is actually done.

## The 30-Second Setup
```typescript
const form = this.fb.group(
  {
    email: ['', [Validators.required, Validators.email]], // Inherits 'blur'
    bio: ['', { validators: Validators.maxLength(140), updateOn: 'change' }], // Override
  },
  { updateOn: 'blur' }
);
```

## 3 Things That Will Bite You
1. **`control.value` lags behind the `<input>`:** With `'blur'`, `control.value` stays old until the user clicks/tabs away.
2. **`updateOn: 'submit'` + `[disabled]="form.invalid"` = Soft-Lock:** The button stays disabled so the user can never submit to trigger validation!
3. **`updateOn: 'submit'` needs `<button type="submit">`:** A `(click)` on `type="button"` won't trigger Angular's `FormGroupDirective` submit hook.

## Cheat Sheet
- **`'change'`:** Live counters, password strength, search.
- **`'blur'`:** Email/URL/async API checks (saves 90% of HTTP calls).
- **`'submit'`:** Validate everything at once on form submission.
