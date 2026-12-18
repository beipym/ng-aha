# Form Structure Typing — Quick Overview

> **The Analogy:** `FormGroup` is a fixed architectural blueprint; `FormRecord` is a pegboard where all hooks have the same type, but you add/remove them at runtime.

## The Cheat Sheet
- **Default is Nullable:** `new FormControl('hi')` is `FormControl<string | null>` because `.reset()` sets it to `null`.
- **`nonNullable: true`:** Makes it `FormControl<string>`, and `.reset()` restores the initial value.
- **Why `.value` is `Partial`:** Disabled controls are omitted from `.value`. Use `.getRawValue()` for the non-optional type.
- **`FormRecord<FormControl<T>>`:** Use when keys are dynamic at runtime (e.g., permission toggles) but all controls share the same type `T`.
