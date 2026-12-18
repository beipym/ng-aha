# Dynamic Record Mutation (`FormArray`: Add, Remove, Swap, Re-index)

## 1. The Mental Model: A Train With Detachable Cars

Think of a `FormArray` as a **train**, where each train car is a `FormGroup` (or `FormControl`).
You can hitch a new car to the back (`push`), uncouple one from the middle (`removeAt`), or rearrange the cars.
**The catch:** Passengers (your Angular `@for` template) are looking at the car numbers painted on the side. If you shuffle the cars without updating how Angular tracks them, Angular will lose its mind—or worse, leave the wrong DOM input attached to the wrong car!

---

## 2. Core Mutation Methods

```ts
const items = this.form.controls.items; // FormArray<FormGroup<...>>

// 1. Add to the end
items.push(this.createItemGroup());

// 2. Insert at a specific index
items.insert(0, this.createItemGroup());

// 3. Remove at index
items.removeAt(index);

// 4. Clear everything (much faster than looping removeAt(0)!)
items.clear();
```

> **💡 Aha! #1: Never Mutate `items.controls` Directly!**
> `items.controls` is a plain JS array, so `items.controls.push(...)` compiles—and **breaks everything**. Angular won't know the array changed, won't register parent-child links, and won't recalculate validity. Always use `push()`, `insert()`, `removeAt()`, or `setControl()`.

---

## 3. Swapping & Re-indexing Without Losing State

`FormArray` doesn't have a built-in `.swap(i, j)` method, so you write it yourself using `at()` and `setControl()`:

```ts
swapItems(i: number, j: number) {
  const items = this.form.controls.items;
  const ctrlA = items.at(i);
  const ctrlB = items.at(j);

  // Use { emitEvent: false } on the first one to avoid double-firing valueChanges!
  items.setControl(i, ctrlB, { emitEvent: false });
  items.setControl(j, ctrlA);
}
```

> **⚠️ Gotcha: `@for (...; track $index)` Kills Focus & Animations**
> If you render a `FormArray` with `@for (ctrl of items.controls; track $index)` and you `removeAt(0)` or `swap(0, 1)`, Angular destroys and recreates the DOM nodes because the `$index` shifted.
> **Fix:** Track by the control instance itself (`track ctrl`)! Each `FormGroup` instance is a unique object reference in memory, so Angular moves the existing DOM node cleanly without losing input focus.

---

## 4. Performance & Edge Cases

- **Batching:** Adding 50 rows in a loop? Pass `{ emitEvent: false }` to `push(ctrl, { emitEvent: false })` for the first 49, and let the 50th emit. Otherwise `valueChanges` and parent validation run 50 times.
- **`patchValue()` on a `FormArray`:** `patchValue()` **does not** automatically add or remove rows! If your array has 2 controls and you `patchValue` 5 items, items 3–5 are silently ignored. You must resize the `FormArray` first.
