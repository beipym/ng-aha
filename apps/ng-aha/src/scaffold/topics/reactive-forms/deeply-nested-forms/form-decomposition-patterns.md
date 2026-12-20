# Form Decomposition Patterns (`[formGroup]` Input vs. `ControlContainer` Injection)

## 1. The Mental Model: Passing the Wrench vs. Sharing the Toolbox

When a form gets too big for one component, you split it into child components (e.g., `<app-address-form>`). There are two ways to connect the child:
1. **`[formGroup]` Input (Passing the Wrench):** The parent creates the `FormGroup` and hands it down via `@Input()` / `input()`.
2. **`ControlContainer` Injection (Sharing the Toolbox):** The child doesn't ask for an input; it just reaches up into Angular's Dependency Injection tree and grabs the parent's `formGroupName` or `FormGroupDirective`.

---

## 2. Pattern A: `[formGroup]` Input (Explicit & Strongly Typed)

```ts
// Child Component
@Component({
  selector: 'app-address-form',
  template: `
    <div [formGroup]="group()">
      <input formControlName="city" />
      <input formControlName="zip" />
    </div>
  `
})
export class AddressFormComponent {
  group = input.required<FormGroup<{
    city: FormControl<string>;
    zip: FormControl<string>;
  }>>();
}
```
```html
<!-- Parent Template -->
<app-address-form [group]="checkoutForm.controls.shippingAddress" />
```

**Pros:** Crystal-clear data flow, 100% type-safe, zero DI magic.
**Cons:** If the child is nested 3 levels deep, you have to prop-drill `[group]` through every layer.

---

## 3. Pattern B: `ControlContainer` + `viewProviders` (Zero Prop-Drilling)

```ts
// Child Component
@Component({
  selector: 'app-address-fields',
  viewProviders: [
    { provide: ControlContainer, useExisting: FormGroupDirective } // or FormGroupName
  ],
  template: `
    <input formControlName="city" />
    <input formControlName="zip" />
  `
})
export class AddressFieldsComponent {}
```
```html
<!-- Parent Template -->
<div formGroupName="shippingAddress">
  <app-address-fields />
</div>
```

> **💡 Aha! #1: Why `viewProviders` Instead of `providers`?**
> `formControlName` inside the child's template looks for `ControlContainer` in its **view** hierarchy. Using `viewProviders` exposes the parent's `ControlContainer` to the child's template without leaking it to projected `<ng-content>`.

> **⚠️ Gotcha: `ControlContainer` Breaks If Used Standalone**
> If someone renders `<app-address-fields />` outside of a `<form [formGroup]="...">`, Angular throws `NullInjectorError: No provider for ControlContainer!`.

---

## 4. Which One Should You Pick?

| Criteria | `[formGroup]` Input | `ControlContainer` Injection |
| :--- | :--- | :--- |
| **Type Safety** | Excellent (explicit `FormGroup<T>`) | Weak (relies on string `formControlName`) |
| **Reusability** | High (works anywhere) | Medium (must be inside a parent form) |
| **Boilerplate** | Needs an `input()` + wrapper `[formGroup]` | Zero inputs; uses parent's `formGroupName` |
| **Best For** | Reusable sub-forms (Address, Payment) | Splitting a massive single-use form into tabs/sections |
