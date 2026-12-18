# The CVA Contract Interface — Quick Cheatsheet

> **Mental Model:** CVA is the **universal translator plug** between Angular's grumpy customs officer (`FormControl`) and your custom UI component.

---

## 1. The DI Registration
```ts
providers: [{
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => MyComponent),
  multi: true, // Forget this = nuke built-in accessors
}]
```

## 2. The 4 Methods (Always Init Callbacks as No-Ops!)
- **`writeValue(val)`** *(Model → View)*: Update local UI. Guard against `null` (for `reset()`). **Never** call `onChange()` here!
- **`registerOnChange(fn)`** *(View → Model)*: Save `fn`, call `this.onChange(newVal)` when the user changes the UI.
- **`registerOnTouched(fn)`** *(View → Model)*: Save `fn`, call `this.onTouched()` on blur/interaction.
- **`setDisabledState(isDisabled)`** *(Model → View)*: Store `isDisabled` and block user interaction.

> **⚠️ Gotcha:** Missing `forwardRef(() => ...)` throws a `ReferenceError` because `@Component` metadata evaluates before the class is declared.
