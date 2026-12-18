# Cancellation & Debounce Pipelines (`debounceTime`, `switchMap`, `distinctUntilChanged`)

## 1. The Mental Model: The Impatient Waiter

Imagine you're at a restaurant and you tell the waiter:
*"I want a burger... actually, no, a pizza... wait, make it sushi!"*

If the waiter ran to the kitchen after every single word, the chef would cook three meals and throw two in the trash. Instead, a smart waiter:
1. **Waits 300ms** after you stop talking (`debounceTime`).
2. **Checks** if you actually changed your mind from last time (`distinctUntilChanged`).
3. **Cancels** the old kitchen ticket if you change your mind mid-cook (`switchMap`).

---

## 2. How the Pipeline Actually Works

In Angular, there are **two** places people put RxJS operators:
1. Inside `control.valueChanges.pipe(...)` (e.g., search bars, typeaheads).
2. Inside an `AsyncValidatorFn` (trickier than it looks!).

Here is the classic, rock-solid typeahead pipeline:

```ts
this.searchControl.valueChanges.pipe(
  debounceTime(300),        // Wait for 300ms of silence
  distinctUntilChanged(),   // "abc" -> "abc" (e.g. blur/focus)? Ignore!
  switchMap(query =>        // Cancel previous HTTP call if a new query arrives
    this.api.search(query).pipe(
      catchError(() => of([])) // Keep the outer stream alive if one request fails!
    )
  ),
  takeUntilDestroyed()      // Clean up when component dies
).subscribe(results => {
  this.results = results;
});
```

> **💡 Aha! #1: `catchError` Goes *Inside* `switchMap`, Not Outside!**
> If you put `catchError` on the outer pipe, an HTTP 500 error will **complete and kill** your `valueChanges` stream. The user types again, and nothing happens. Put `catchError` inside `switchMap` so only the failed inner HTTP request dies, while the outer typing stream lives on.

---

## 3. The Async Validator `debounceTime` Trap

Here is a classic mistake:

```ts
// ❌ BROKEN: debounceTime inside an AsyncValidatorFn
validate(control: AbstractControl) {
  return of(control.value).pipe(
    debounceTime(300), // <-- DOES NOTHING USEFUL!
    switchMap(val => this.api.check(val))
  );
}
```

Why is this broken? Because **Angular creates a brand-new Observable every time the value changes** and unsubscribes from the old one! `of(control.value)` emits once, waits 300ms, and if the user types again, Angular cancels it and starts a *new* 300ms timer. Okay, that *sort of* debounces, **but** `distinctUntilChanged()` inside `validate()` is 100% useless because each new Observable only ever sees *one* value!

If you want true `debounceTime` + `distinctUntilChanged` in an async validator, use `timer(300)`:

```ts
// ✅ WORKS: timer(300) delays the HTTP call until the user pauses
export function debouncedCheck(api: ApiService): AsyncValidatorFn {
  return (control: AbstractControl) => {
    if (!control.value) return of(null);

    return timer(300).pipe(
      switchMap(() => api.check(control.value)),
      map(taken => (taken ? { taken: true } : null)),
      catchError(() => of(null))
      // Note: timer(300) + HttpClient both complete automatically!
    );
  };
}
```

> **⚠️ Gotcha: `updateOn: 'blur'` Is Often Better**
> Before writing complex debounce pipelines for form validation, ask yourself: *"Do I really need to validate on every keystroke?"* Setting `{ updateOn: 'blur' }` on the `FormControl` fires the async validator **once** when the user leaves the field. Zero debounce math, zero wasted requests.

---

## 4. Operator Comparison Table

| Operator | What It Does | When to Use | Classic Mistake |
| :--- | :--- | :--- | :--- |
| `debounceTime(ms)` | Waits for `ms` of silence before emitting | User typing, resize events | Putting it *after* `switchMap` |
| `distinctUntilChanged()` | Drops consecutive duplicate values | Avoiding redundant API calls | Using it on objects without a custom comparator |
| `switchMap()` | Cancels previous inner Observable on new value | Search, validation, GET requests | Using it for **POST/DELETE** (use `exhaustMap` or `concatMap`!) |
| `exhaustMap()` | Ignores new values while inner Observable is busy | **Submit buttons**, login calls | Using it for search (drops the user's latest keystrokes) |
