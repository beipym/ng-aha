# Cancellation & Debounce Pipelines — Quick Overview

> **The Analogy:** A smart waiter who waits 300ms for you to stop changing your order (`debounceTime`), ignores you repeating yourself (`distinctUntilChanged`), and rips up the old kitchen ticket if you change your mind mid-cook (`switchMap`).

## The Golden Pipeline

```ts
control.valueChanges.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap(q => api.search(q).pipe(catchError(() => of([]))))
)
```

## Quick Rules
- **`catchError` goes INSIDE `switchMap`:** Otherwise, one failed HTTP call kills your entire `valueChanges` subscription forever.
- **Async Validators:** Don't use `distinctUntilChanged()` inside `AsyncValidatorFn`—Angular creates a fresh Observable per keystroke, so it only ever sees one value. Use `timer(300).pipe(switchMap(...))` instead.
- **Pro Tip:** Consider `{ updateOn: 'blur' }` on `FormControl` to skip debouncing altogether for validation.
- **Never `switchMap` a mutation:** Use `exhaustMap` for form submits so double-clicks don't cancel in-flight saves.
