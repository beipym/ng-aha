# Submit Guards & Untouched State — Quick Overview

If a user clicks **Submit** without touching any fields, `required` errors stay hidden because the controls are still `untouched`. Calling `form.markAllAsTouched()` is the polite waiter that taps every empty plate and reveals what's missing.

## The Bulletproof Submit Pattern
```typescript
onSubmit(): void {
  if (this.form.invalid || this.form.pending) {
    this.form.markAllAsTouched();
    return;
  }
  if (this.isSubmitting()) return; // Prevent double-clicks
  // Proceed with API call...
}
```

> **💡 Aha!:** Keep the Submit button **enabled**! A disabled button gives zero feedback; an enabled button + `markAllAsTouched()` shows the user exactly what to fix.
> **⚠️ Gotcha:** `markAsTouched()` only marks the parent `FormGroup`. Always use `markAllAsTouched()` to reach child controls!
