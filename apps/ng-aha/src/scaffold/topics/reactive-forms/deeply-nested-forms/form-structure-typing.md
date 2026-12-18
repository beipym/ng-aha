# Form Structure Typing (Strongly-Typed Forms & `FormRecord`)

## 1. The Mental Model: Blueprint vs. Pegboard

- **Strongly-Typed `FormGroup`** is an **architectural blueprint**: every room (`email`, `age`, `address`) is known at compile time. TypeScript yells at you if you try to read `form.value.emial`.
- **`FormRecord`** is a **pegboard**: you know *what kind* of hooks go on it (e.g., every value is a `FormControl<boolean>`), but you don't know the exact hook names until runtime (like dynamic feature flags or permissions).

---

## 2. Strongly-Typed Forms Under the Hood

Since Angular 14, `FormControl`, `FormGroup`, and `FormArray` are generic by default.

```ts
// TypeScript infers: FormGroup<{ name: FormControl<string | null>; age: FormControl<number | null> }>
const userForm = new FormGroup({
  name: new FormControl('Payam'),
  age: new FormControl(30)
});

// What if you want non-nullable (reset() goes back to initial value, not null)?
const strictForm = new FormGroup({
  name: new FormControl('Payam', { nonNullable: true }), // FormControl<string>
  role: new FormControl<'admin' | 'user'>('user', { nonNullable: true })
});

strictForm.reset();
console.log(strictForm.value.name); // 'Payam' (NOT null!)
```

> **💡 Aha! #1: `nonNullable: true` Changes `reset()` Behavior**
> Without `nonNullable: true`, calling `form.reset()` sets every control back to `null`—which is why TypeScript types `new FormControl('Payam')` as `FormControl<string | null>`. Adding `{ nonNullable: true }` tells Angular: *"On reset, go back to `'Payam'`, never `null`."*

> **⚠️ Gotcha: `form.value` Has Optional Properties (`Partial<...>`)**
> Even with `nonNullable: true`, `strictForm.value` has type `{ name?: string; role?: 'admin' | 'user' }` (every property is optional!). Why? Because if you `disable()` a control, it disappears from `.value`. If you want the guaranteed full type, use `strictForm.getRawValue()`.

---

## 3. `FormRecord`: When Keys Are Dynamic

If you try to add a dynamic key to a regular `FormGroup`, TypeScript will block you. That's what `FormRecord<TControl>` is for:

```ts
// A dictionary of dynamic permission toggles: { [key: string]: FormControl<boolean> }
const permissions = new FormRecord<FormControl<boolean>>({});

// Add keys dynamically at runtime
permissions.addControl('canEdit', new FormControl(true, { nonNullable: true }));
permissions.addControl('canDelete', new FormControl(false, { nonNullable: true }));

// TypeScript knows every value is boolean!
const canEdit: boolean | undefined = permissions.value['canEdit'];
```

---

## 4. `FormGroup` vs. `FormRecord` vs. `UntypedFormGroup`

| Type | Keys Known at Compile Time? | Value Types | When to Use |
| :--- | :---: | :--- | :--- |
| **`FormGroup<T>`** | Yes | Mixed (`string`, `number`, nested groups) | 95% of forms |
| **`FormRecord<T>`** | No (dynamic) | Homogeneous (all controls share type `T`) | Feature flags, dynamic filters, permissions |
| **`UntypedFormGroup`** | No | `any` | Legacy migrations only (avoid in new code!) |
