# Validation Propagation & Re-entrancy — Quick Cheatsheet

> **Mental Model:** Adding `NG_VALIDATORS` turns your CVA into **a translator who also checks IDs at the door**, reporting errors straight to the parent `FormControl`.

---

## 1. Registering `NG_VALIDATORS`
```ts
providers: [
  { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MyComp), multi: true },
  { provide: NG_VALIDATORS, useExisting: forwardRef(() => MyComp), multi: true },
]
```
Implement `validate(control: AbstractControl): ValidationErrors | null` and return `null` when valid, or `{ errorKey: details }` when invalid.

## 2. Re-entrancy & Circular Traps
- **Infinite Loop:** **Never** call `control.setValue()` or `this.onChange()` inside `validate()`.
- **Circular DI (`NG0200`):** If you inject `@Optional() @Self() ngControl: NgControl` to read errors, **remove** `NG_VALUE_ACCESSOR` from `providers` and set `ngControl.valueAccessor = this` in the constructor.
- **Dynamic `@Input()` rules:** Call `this.onValidatorChange()` (from `registerOnValidatorChange`) when inputs change so Angular re-validates.
