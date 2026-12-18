# Async Validator Contract — Quick Overview

> **The Analogy:** Sync validators are the bouncer checking your shoes. Async validators are the bouncer calling HQ on a walkie-talkie. While he's on the phone, you're `PENDING`.

## The Cheat Sheet

- **Signature:** `(control: AbstractControl) => Observable<ValidationErrors | null> | Promise<ValidationErrors | null>`
- **Order of Operations:** Sync validators run first. If any fail, async validators **don't even run**.
- **The #1 Rule:** Your `Observable` **must complete** (use `first()` or `take(1)`). If it doesn't, the form stays `PENDING` until the heat death of the universe.
- **Auto-Cancel:** When the control value changes, Angular automatically unsubscribes from the previous async validator Observable.
- **Template-Driven:** Implement `AsyncValidator` and provide `NG_ASYNC_VALIDATORS` with `multi: true`.

```ts
// Minimalist, bulletproof async validator
export const checkEmail = (api: ApiService): AsyncValidatorFn => (ctrl) =>
  !ctrl.value
    ? of(null)
    : api.isEmailTaken(ctrl.value).pipe(
        map(taken => (taken ? { emailTaken: true } : null)),
        catchError(() => of(null)),
        first()
      );
```
