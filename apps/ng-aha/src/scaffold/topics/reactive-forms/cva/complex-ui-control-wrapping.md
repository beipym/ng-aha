# Complex UI Control Wrapping (OTP, Signature Pads, Scrambled PINs)

Wrapping a single `<input>` is easy. Wrapping 6 OTP boxes, an HTML5 `<canvas>`, or a banking-grade scrambled PIN pad? That's where CVA earns its paycheck.

---

## 1. Mental Model: The Puppeteer
In a normal input, the browser handles focus, disabled states, and value emission. With complex controls, **you are the puppeteer**: you coordinate multiple DOM nodes (or canvas pixels) behind the scenes and present *one* clean value to Angular Forms.

---

## 2. The Three Classic Bosses

### A. OTP Fields (Multi-Box Inputs)
- **The Trap:** 6 separate `<input maxlength="1">` boxes firing 6 separate `onChange` events and 6 separate `onTouched` events.
- **The Fix:**
  - Keep a single `digits = ['', '', '', '', '', '']` array in component state.
  - On input or `paste` (handle `paste` at the container level to split `"123456"` across all 6 boxes), update `digits` and call `this.onChange(this.digits.join(''))`.
  - Fire `this.onTouched()` **only** when focus leaves the *entire* container:
    ```ts
    onFocusOut(event: FocusEvent, container: HTMLElement): void {
      if (!container.contains(event.relatedTarget as Node)) {
        this.onTouched(); // User actually left the OTP widget
      }
    }
    ```

### B. Signature Pads (`<canvas>`)
- **The Trap:** Calling `this.onChange(canvas.toDataURL())` on every `pointermove` event. Generating a base64 PNG 60 times a second will melt your user's browser tab.
- **The Fix:** Draw on `pointermove`, but **only** emit `this.onChange(canvas.toDataURL())` and `this.onTouched()` on `pointerup`!
- **Resetting:** In `writeValue(val)`: if `!val` (e.g., `form.reset()`), clear the canvas with `ctx.clearRect(0, 0, width, height)`.

### C. Scrambled PIN Keypads (Fintech / Banking)
- **The Trap:** Rendering the PIN in a hidden `<input [value]="pin">` (DOM inspection leak) or forgetting to re-scramble on reset.
- **The Fix:**
  - Shuffle `[0..9]` in `ngOnInit()` and whenever `writeValue(null)` is called.
  - Store the entered PIN in a private JS field (`#pin = ''`), render `•` dots in the template, and emit `this.onChange(this.#pin)`.

---

## 3. Aha! Points & Classic Traps

> **⚠️ Gotcha: `setDisabledState` on Non-Input Elements**
> Native `<button disabled>` works out of the box, but a `<canvas>` or `<div>` ignores `disabled`! You **must** guard your pointer/click handlers with `if (this.isDisabled) return;` AND apply `pointer-events: none; opacity: 0.5` via CSS.

> **💡 Aha! #1: `writeValue(null)` Is Your Reset Hook**
> Whenever a parent calls `form.reset()`, Angular calls `writeValue(null)` on your CVA. Use that exact moment to clear `<canvas>` pixels, wipe `#pin`, and re-shuffle your keypad.

---

## 4. Quick Comparison: Complex Control Patterns

| Control | Emit `onChange` When... | Emit `onTouched` When... | `writeValue(null)` Action |
| :--- | :--- | :--- | :--- |
| **OTP Field** | Any digit changes or pastes | Focus leaves *container* | Clear `digits[]` |
| **Signature Pad** | `pointerup` (stroke ends) | `pointerup` | `ctx.clearRect(...)` |
| **Scrambled PIN** | Keypad button tapped | Keypad blur / submit | Clear `#pin` & re-shuffle |
