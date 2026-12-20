# Complex UI Control Wrapping — Quick Cheatsheet

> **Mental Model:** You are the **Puppeteer**—coordinating multiple DOM nodes or `<canvas>` pixels behind the scenes while handing Angular *one* clean value.

---

## 1. OTP Fields
- Store one `digits[]` array; emit `this.onChange(digits.join(''))`.
- Handle `paste` at the container level to fill all boxes at once.
- Fire `onTouched()` **only** on `(focusout)` when `!container.contains(event.relatedTarget)`.

## 2. Signature Pads (`<canvas>`)
- Draw on `pointermove`; emit `this.onChange(canvas.toDataURL())` **only on `pointerup`** (don't melt the CPU).
- On `writeValue(null)`: `ctx.clearRect(...)`.

## 3. Scrambled PIN Keypads
- Keep `#pin` in private component memory (never in a DOM `value` attribute), render `•` dots.
- Shuffle `[0..9]` on init and on `writeValue(null)`.

> **⚠️ Gotcha:** `<canvas>` and `<div>` ignore HTML `disabled`. Always check `if (this.isDisabled) return;` in handlers + add `pointer-events: none` in CSS.
