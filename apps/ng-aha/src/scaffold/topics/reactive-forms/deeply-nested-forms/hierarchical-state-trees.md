# Hierarchical State Trees (Multi-level `FormGroup`, `FormArray`, `FormControl`)

## 1. The Mental Model: The Russian Nesting Doll (Matryoshka)

Think of an Angular Reactive Form as a **Russian Nesting Doll**:
- **`FormControl`** is the tiniest solid doll at the center—it holds a single value (like `"Payam"` or `42`).
- **`FormGroup`** is a medium doll that holds named dolls inside it (`{ firstName: FormControl, address: FormGroup }`).
- **`FormArray`** is a doll that holds an *indexed list* of dolls (`[FormGroup, FormGroup]`).

Here's the magic: **status bubbles up, and actions trickle down.**
If the tiniest inner doll (`street` inside `address` inside `userForm`) is `INVALID`, `dirty`, or `PENDING`, **every parent doll wrapping it** automatically becomes `INVALID`, `dirty`, or `PENDING`.

---

## 2. How the Tree Works Under the Hood

Every node in the tree inherits from `AbstractControl`. That's why `.value`, `.valid`, `.dirty`, `.touched`, and `.valueChanges` work identically whether you're on a single `FormControl` or the root `FormGroup`.

```ts
const orderForm = new FormGroup({
  customer: new FormGroup({
    name: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email])
  }),
  items: new FormArray([
    new FormGroup({
      sku: new FormControl('ABC-123', Validators.required),
      qty: new FormControl(1, [Validators.min(1)])
    })
  ])
});
```

> **💡 Aha! #1: `.value` vs. `.getRawValue()`**
> If you call `control.disable()` on a child `FormControl`, Angular **excludes it** from `orderForm.value`! It literally vanishes from the object. If you still need disabled fields (like a pre-filled `sku` or `userId`) when submitting to your API, call `orderForm.getRawValue()`.

> **⚠️ Gotcha: `patchValue()` vs. `setValue()`**
> - `setValue()` is a strict dictator: you must provide **every single key** in the tree, or Angular throws an error.
> - `patchValue()` is chill: it updates whatever keys you give it and silently ignores missing ones. **Watch out:** if you misspell a key in `patchValue({ emial: 'x@y.com' })`, Angular won't warn you—it just does nothing!

---

## 3. Navigating the Tree Safely

You can reach deep into the tree using `.get()` with dot-notation or array paths:

```ts
// Both work, but array syntax is safer for dynamic indices:
const emailCtrl = orderForm.get('customer.email');
const firstQty  = orderForm.get(['items', 0, 'qty']);
```

- **Performance tip:** Every `valueChanges` subscription on a root `FormGroup` fires whenever *any* descendant changes. If you only care about `customer.email`, subscribe to `orderForm.controls.customer.controls.email.valueChanges` instead of filtering the root stream.
- **When to avoid deep trees:** If your form has 5+ nesting levels, consider flattening the UI state and mapping it to your API DTO only on submit. Deep trees make template bindings verbose.

---

## 4. `FormGroup` vs. `FormArray` vs. `FormControl`

| Node Type | Holds | Access By | Best For |
| :--- | :--- | :--- | :--- |
| **`FormControl`** | Single primitive/object | Direct reference | Inputs, checkboxes, selects |
| **`FormGroup`** | Fixed-key dictionary | Property name (`controls.email`) | Objects (`address`, `user`) |
| **`FormArray`** | Ordered, dynamic list | Numeric index (`at(0)`) | Line items, phone numbers, tags |
