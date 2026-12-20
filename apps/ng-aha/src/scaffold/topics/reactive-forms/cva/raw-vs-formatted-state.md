# Separation of Raw vs. Formatted State

If you store `"$1,250.00"` inside your `FormControl`, you'll spend the rest of your sprint writing `.replace(/[$,]/g, '')` in five different services. Let's fix that forever.

---

## 1. Mental Model: The Restaurant Kitchen vs. The Waiter
- **The Customer (DOM / User):** Wants a nicely plated dish: `"$1,250.00"` or `"4111 •••• •••• 1111"`.
- **The Kitchen (`FormControl` / Backend API):** Wants raw ingredients: `1250` (a `number`) or `"4111111111111111"` (a clean `string`).

Your CVA component is the **waiter**: it translates raw ingredients into pretty presentation (`writeValue`), and parses customer orders back into raw ingredients (`onChange`).

---

## 2. Parsing & Formatting Under the Hood

```ts
@Component({
  selector: 'app-currency-input',
  standalone: true,
  template: `
    <input
      type="text"
      [value]="displayValue"
      [disabled]="isDisabled"
      (input)="onInput($event)"
      (blur)="onBlur()"
    />
  `,
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => CurrencyInputComponent),
    multi: true,
  }],
})
export class CurrencyInputComponent implements ControlValueAccessor {
  displayValue = '';               // View state: "1,250"
  private rawValue: number | null = null; // Model state: 1250
  isDisabled = false;

  private onChange: (val: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  // Model (1250) -> View ("1,250")
  writeValue(raw: number | null): void {
    this.rawValue = raw;
    this.displayValue = raw !== null && raw !== undefined
      ? raw.toLocaleString('en-US')
      : '';
  }

  // View ("1,250abc") -> Model (1250)
  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digitsOnly = input.value.replace(/[^\d]/g, '');

    if (digitsOnly === '') {
      this.rawValue = null;
      this.displayValue = '';
      this.onChange(null); // FormControl gets: null
      return;
    }

    const parsed = Number(digitsOnly);
    this.rawValue = parsed;
    this.displayValue = parsed.toLocaleString('en-US');

    input.value = this.displayValue; // Sync formatted string back to DOM
    this.onChange(this.rawValue);    // FormControl gets: 1250 (number!)
  }

  onBlur(): void { this.onTouched(); }
  registerOnChange(fn: (val: number | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this.isDisabled = isDisabled; }
}
```

---

## 3. Aha! Points & Classic Traps

> **💡 Aha! #1: Cursor Jumping**
> Formatting `input.value` on every keystroke (`1000` → `1,000`) pushes the browser's text cursor to the end of the input if the user was editing in the middle.
> **Pro Fix:** Format on `(blur)` and strip formatting on `(focus)`, OR track `input.selectionStart` before mutating `input.value`.

> **⚠️ Gotcha: `NaN` Poisoning**
> Never pass `Number(input.value)` straight to `onChange()` without checking for empty strings or non-digits. `Number("abc")` is `NaN`, and `NaN` silently breaks `JSON.stringify()` (turns into `null`) and backend validators.

---

## 4. Quick Comparison: Where Should Formatting Live?

| Strategy | Pros | Cons |
| :--- | :--- | :--- |
| **Format on `input`** | Instant visual feedback | Cursor jumps unless you manage `selectionStart` |
| **Format on `blur`, raw on `focus`** | Zero cursor jumping, simple code | User sees raw digits while typing |
| **Store formatted string in `FormControl`** | None. Don't do this. | Pollutes API payloads & breaks numeric validators |
