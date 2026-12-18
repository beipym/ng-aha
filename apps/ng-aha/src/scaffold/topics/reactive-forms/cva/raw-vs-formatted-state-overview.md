# Raw vs. Formatted State — Quick Cheatsheet

> **Mental Model:** The **Kitchen (`FormControl`)** wants raw ingredients (`1250`). The **Customer (DOM)** wants a plated dish (`"$1,250.00"`). Your CVA is the **Waiter**.

---

## 1. The Golden Rule
- **`writeValue(raw)`**: Format `raw` → `displayValue` for the DOM.
- **`onInput(event)`**: Parse DOM string → `rawValue` → `this.onChange(rawValue)`.

## 2. Classic Traps
- **Cursor Jumping:** Mutating `input.value` on every keystroke yanks the cursor to the end. Format on `blur` (and strip on `focus`) to avoid it.
- **`NaN` Poisoning:** Always strip non-digits and handle `''` → `null` before calling `Number(...)`.

## 3. TL;DR
Never store `"$1,250.00"` in your `FormControl`—keep display formatting strictly inside the CVA component.
