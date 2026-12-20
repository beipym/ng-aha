# Group-Level Custom Validators — Quick Overview

**The Vibe:** A control validator is a ticket scanner for one person. A **group validator** is a bouncer checking the whole VIP table at once (`password` + `confirmPassword`, `startDate` + `endDate`).

## The 30-Second Setup
```typescript
const form = this.fb.group(
  { password: [''], confirm: [''] },
  { validators: matchValidator } // 👈 Attached to the FormGroup!
);

const matchValidator: ValidatorFn = (group: AbstractControl) => {
  const p = group.get('password')?.value;
  const c = group.get('confirm')?.value;
  return p === c ? null : { mismatch: true };
};
```

## 3 Things That Will Bite You
1. **The error is on the `FormGroup`, NOT the input.** Check `form.hasError('mismatch')`, not `confirm.hasError('mismatch')`.
2. **It runs on EVERY child change.** Wrap just the related fields in a nested `FormGroup` if your form is huge.
3. **Never use `form.value.field` inside it.** Disabled controls disappear from `form.value`. Use `group.get('field')?.value`.

## Cheat Sheet
- **Use for:** Password match, date ranges, "fill at least one of these."
- **Avoid for:** Mutating other controls (keep validators pure!) or single-field async checks.
