# `OnPush` Strategy Compatibility: Keeping Reactive Forms Awake

## 1. The Mental Model: The Security Guard Who Sleeps Until You Wave

With `ChangeDetectionStrategy.Default`, Angular's change detector is a **nervous Chihuahua**—it checks *everything* on every click, timer, or HTTP call.

With `ChangeDetectionStrategy.OnPush`, Angular becomes a **security guard who naps** until one of 4 specific things happens:
1. An `@Input()` reference changes.
2. A DOM event fires inside the component (e.g., `(click)`, `(input)`).
3. An `async` pipe or Signal (`toSignal()`) emits a new value.
4. You manually call `cdr.markForCheck()`.

Reactive Forms *mostly* work with `OnPush` when the user types (because typing is a DOM event). **The trap** is when you mutate the form **programmatically** (from an HTTP response, a timer, or a parent service)—the guard stays asleep, and your UI shows stale data!

---

## 2. How It Actually Works Under the Hood

When you call `form.patchValue(data)` inside an `OnPush` component (for example, inside `http.get().subscribe(...)`):
1. `FormControl` updates its internal value and calls the `ControlValueAccessor` to update the native `<input>` DOM element directly.
2. **However**, `OnPush` does **not** re-run the component's template!
3. So the `<input>` might show the new text, **but**:
   - `{{ form.valid }}` in the template stays stale!
   - `@if (form.hasError('required'))` doesn't appear!
   - `[disabled]="form.invalid"` doesn't update!

> **💡 Aha! #1: `ControlValueAccessor` Bypasses Change Detection, Template Bindings Don't!**
> That's why you'll see the `<input>` value magically appear, while your error messages and submit button `[disabled]` state are stuck in the past. The DOM input updated directly, but the component's template never re-checked.

---

## 3. Show, Don't Just Tell: 3 Ways to Keep `OnPush` Synced

### Fix 1: `markForCheck()` after programmatic updates
```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ...
})
export class ProfileComponent {
  private cdr = inject(ChangeDetectorRef);

  loadProfile() {
    this.api.getProfile().subscribe(data => {
      this.form.patchValue(data);
      this.cdr.markForCheck(); // 👈 Wake up the security guard!
    });
  }
}
```

### Fix 2: Use `async` pipe or `toSignal()` (The Modern Reactive Way)
Instead of reading `form.invalid` directly in the template during async/programmatic updates, bind to `statusChanges` or `valueChanges` via `async` or `toSignal()`:

```typescript
// Automatically marks OnPush component dirty whenever status changes!
isInvalid = toSignal(
  this.form.statusChanges.pipe(map(status => status === 'INVALID')),
  { initialValue: this.form.invalid }
);
```
```html
<button [disabled]="isInvalid()">Save</button>
```

> **⚠️ Gotcha: `markAllAsTouched()` Doesn't Trigger `OnPush`!**
> When a user clicks Save and you call `this.form.markAllAsTouched()` programmatically (e.g., from a parent component or after an async check), `OnPush` won't show the red error borders unless you also call `this.cdr.markForCheck()`.

---

## 4. Performance & Edge Cases

- **Why `OnPush` + Reactive Forms is Worth It:** In large forms (50+ fields), `Default` change detection re-evaluates every getter and template expression on every keystroke. `OnPush` keeps the blast radius tiny.
- **Custom Form Controls (`ControlValueAccessor`):** If you build a custom `ControlValueAccessor` with `OnPush`, remember to inject `ChangeDetectorRef` and call `this.cdr.markForCheck()` inside `writeValue()` and `setDisabledState()`! Otherwise, parent `patchValue()` or `disable()` calls won't visually update your custom component.

> **💡 Aha! #2: `writeValue()` Needs `markForCheck()` in Custom Controls**
> Angular calls `writeValue(obj)` on your custom `ControlValueAccessor` when the parent form updates. Because `writeValue()` is a plain method call (not an `@Input()`), `OnPush` ignores it unless you call `cdr.markForCheck()` inside `writeValue()`.

---

## 5. When to Use (and When to Avoid)

| Pattern | Use With `OnPush`? | Why? |
| :--- | :--- | :--- |
| `cdr.markForCheck()` after `patchValue` / `markAllAsTouched` | ✅ **Yes** | Simple, explicit, zero overhead. |
| `toSignal(form.statusChanges)` / `async` pipe | ✅ **Yes** | Declarative; auto-triggers `OnPush` without manual `cdr`. |
| Custom `ControlValueAccessor` without `cdr.markForCheck()` | ❌ **No** | `writeValue()` and `setDisabledState()` will silently fail to render. |

---

## 6. Quick Comparison: What Wakes `OnPush` Up?

| Action | Wakes `OnPush` Automatically? | Fix If No |
| :--- | :--- | :--- |
| User types in `<input>` | ✅ Yes (DOM event) | — |
| `form.patchValue()` in `ngOnInit` | ✅ Yes (initial render) | — |
| `form.patchValue()` in `http.get().subscribe()` | ❌ **No** | `cdr.markForCheck()` |
| `form.markAllAsTouched()` from parent | ❌ **No** | `cdr.markForCheck()` |
| `writeValue()` in custom `ControlValueAccessor` | ❌ **No** | `cdr.markForCheck()` inside `writeValue()` |
| `form.statusChanges \| async` or `toSignal()` | ✅ Yes | — |
