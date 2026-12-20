# The CVA Contract Interface (`NG_VALUE_ACCESSOR` & The Four Horsemen)

If you've ever slapped `formControlName="rating"` onto a custom `<app-star-rating>` component and watched Angular throw `No value accessor for form control with name: 'rating'`, welcome. You just met the bouncer at the Angular Forms club.

---

## 1. Mental Model: The Universal Translator Plug
Think of Angular Forms (`FormControl`, `NgModel`) as a grumpy customs officer who only speaks **Formese** (`setValue`, `dirty`, `touched`, `disabled`). Your custom component speaks **DOMish** (clicks, keystrokes, custom events).

`ControlValueAccessor` (CVA) is the **universal translator plug** sitting between them. Angular doesn't care *how* your component renders pixels; it only cares that your component implements 4 methods and registers itself under the `NG_VALUE_ACCESSOR` DI token.

---

## 2. How It Works Under the Hood

```ts
@Component({
  selector: 'app-star-rating',
  standalone: true,
  template: `
    @for (star of [1, 2, 3, 4, 5]; track star) {
      <button type="button" [disabled]="isDisabled" (click)="select(star)">
        {{ star <= value ? '★' : '☆' }}
      </button>
    }
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StarRatingComponent),
      multi: true, // <-- Append to Angular's accessor list, don't overwrite it!
    },
  ],
})
export class StarRatingComponent implements ControlValueAccessor {
  value = 0;
  isDisabled = false;

  // Initialize as no-ops so calling them early never throws TypeError
  private onChange: (val: number) => void = () => {};
  private onTouched: () => void = () => {};

  // 1. Model -> View: Angular pushes a new value down
  writeValue(val: number | null): void {
    this.value = val ?? 0; // Guard against null on form.reset()!
  }

  // 2. View -> Model: Angular hands you the callback to ring on UI change
  registerOnChange(fn: (val: number) => void): void {
    this.onChange = fn;
  }

  // 3. View -> Model: Angular hands you the callback to ring on blur/touch
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  // 4. Model -> View: Angular tells you to lock/unlock the UI
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  select(stars: number): void {
    if (this.isDisabled) return;
    this.value = stars;
    this.onChange(this.value); // Updates FormControl + marks it dirty
    this.onTouched();           // Marks FormControl touched
  }
}
```

---

## 3. Aha! Points & Classic Traps

> **💡 Aha! #1: `writeValue` Must NEVER Call `onChange`**
> When Angular calls `writeValue(val)` (on init, `setValue()`, `patchValue()`, or `reset()`), it is pushing state *from* the `FormControl` *to* your component. Calling `this.onChange()` inside `writeValue()` creates an infinite loop or marks a brand-new form `dirty` on page load.

> **💡 Aha! #2: `emitEvent: false` Still Calls `writeValue`**
> Even if the parent calls `control.setValue(3, { emitEvent: false })`, Angular still calls `writeValue(3)` so your UI stays in sync—it just skips emitting `valueChanges`.

> **⚠️ Gotcha: `multi: true` & `forwardRef`**
> - **Missing `multi: true`:** Angular's DI replaces the entire `NG_VALUE_ACCESSOR` array instead of appending yours.
> - **Missing `forwardRef`:** TypeScript throws `ReferenceError: Cannot access 'StarRatingComponent' before initialization` because decorator metadata evaluates before the class body finishes declaring.

---

## 4. When to Use (and Avoid)
- **Use:** Reusable custom form widgets (`<app-date-picker>`, `<app-star-rating>`, `<app-toggle>`).
- **Avoid:** Simple wrapper components that just pass a `FormControl` down—just pass `[control]="myControl"` as an `@Input()`/`input()` instead of writing CVA boilerplate.

---

## 5. Quick Comparison: The 4 CVA Methods

| Method | Direction | Triggered By | Your Job |
| :--- | :--- | :--- | :--- |
| `writeValue(val)` | Model → View | Init, `setValue`, `patchValue`, `reset` | Update local UI state (handle `null`!) |
| `registerOnChange(fn)` | View → Model | Angular DI setup | Save `fn`, call it on user input |
| `registerOnTouched(fn)` | View → Model | Angular DI setup | Save `fn`, call it on blur / interaction |
| `setDisabledState(bool)` | Model → View | `disable()`, `enable()`, `[disabled]` | Toggle `isDisabled` & block UI events |
