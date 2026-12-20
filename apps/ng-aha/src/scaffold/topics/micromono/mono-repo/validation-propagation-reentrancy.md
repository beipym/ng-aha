# Validation Propagation & Re-entrancy (`NG_VALIDATORS` alongside CVA)

Sometimes your custom component knows best whether its own internal state is valid (e.g., "OTP is only 4 of 6 digits" or "Signature pad is blank"). Instead of forcing every parent form to write custom validators, your CVA can validate *itself*.

---

## 1. Mental Model: The Bouncer Who Also Checks IDs
Normally, CVA is just a translator. By adding `NG_VALIDATORS` and implementing `Validator`, your component becomes **a translator who also checks IDs at the door**—automatically reporting errors like `{ incompleteOtp: true }` straight up to the parent `FormControl`.

---

## 2. `NG_VALIDATORS` + `CVA` Under the Hood

```ts
@Component({
  selector: 'app-otp-input',
  standalone: true,
  template: `...`,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => OtpInputComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => OtpInputComponent),
      multi: true, // <-- Same multi: true rule applies!
    },
  ],
})
export class OtpInputComponent implements ControlValueAccessor, Validator {
  private onValidatorChange: () => void = () => {};

  // Angular calls this automatically whenever the control value changes
  validate(control: AbstractControl): ValidationErrors | null {
    const val = control.value as string | null;
    if (!val || val.length < 6) {
      return { incompleteOtp: { required: 6, actual: val?.length ?? 0 } };
    }
    return null; // Valid!
  }

  // Optional: Call this if internal validation rules change (e.g., @Input() minLength)
  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
```

---

## 3. Aha! Points & The Re-entrancy Trap

> **⚠️ Gotcha #1: The Infinite Re-entrancy Loop**
> **Never** call `control.setValue(...)` or `this.onChange(...)` inside `validate(control)`. Calling `setValue` triggers `validate()`, which calls `setValue()`, which triggers `validate()`... until the browser tab crashes with `RangeError: Maximum call stack size exceeded`.

> **⚠️ Gotcha #2: The `NgControl` Circular Dependency (`NG0200`)**
> If your component *also* injects `NgControl` in its constructor (e.g., to read `ngControl.errors` for styling), **do not** provide `NG_VALUE_ACCESSOR` in `@Component.providers`! Angular's DI will throw a Circular Dependency error.
> **The Fix:** Inject `@Optional() @Self() public ngControl: NgControl` and assign `if (this.ngControl) this.ngControl.valueAccessor = this;` in the constructor (and remove `NG_VALUE_ACCESSOR` from `providers`).

> **💡 Aha! #1: Dynamic Rules Need `onValidatorChange()`**
> If your component has an `@Input() minStrokes = 5` that changes at runtime, Angular won't re-run `validate()` until the value changes—unless you call `this.onValidatorChange()` inside `ngOnChanges()`.

---

## 4. Quick Comparison: Validation Approaches

| Approach | Use When... | Watch Out For |
| :--- | :--- | :--- |
| **`NG_VALIDATORS` + `Validator`** | Component owns its own validation rules | Calling `onChange()` inside `validate()` |
| **`NgControl` Injection** | Component needs to *read* parent errors/status | Circular dependency (`NG0200`) if `NG_VALUE_ACCESSOR` is in `providers` |
| **Parent-only Validators** | Rules depend on sibling form fields | Duplicating component-specific logic in every parent |
