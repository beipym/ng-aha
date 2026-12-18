# Async Validator Contract (`AsyncValidatorFn`, `NG_ASYNC_VALIDATORS`)

## 1. The Mental Model: The Bouncer Who Has to Call HQ

Imagine you're at an exclusive club.
- **Sync Validators** (`ValidatorFn`) are the bouncer glancing at your shoes: *"Sneakers? Nope, rejected."* Instant, local, zero latency.
- **Async Validators** (`AsyncValidatorFn`) are the bouncer pulling out a walkie-talkie to call HQ: *"Hey, is 'payam_the_legend' already taken on the guest list?"*

While the bouncer is on the walkie-talkie, you're stuck in limbo—not inside, not kicked out. In Angular, that limbo is `status === 'PENDING'`. And just like a bouncer who forgets to hang up the walkie-talkie, an Observable that never completes will leave your form in `PENDING` forever.

---

## 2. The Contract Under the Hood

An `AsyncValidatorFn` is just a function with a very specific pinky-promise to Angular:

```ts
type AsyncValidatorFn = (
  control: AbstractControl
) => Promise<ValidationErrors | null> | Observable<ValidationErrors | null>;
```

When Angular runs validation on a control:
1. **Sync validators run first.** If *any* sync validator fails, Angular **does not even run** async validators. Why call HQ if the guy is wearing flip-flops?
2. If all sync validators pass, Angular sets `control.status = 'PENDING'` and subscribes to your `Observable` (or awaits your `Promise`).
3. **The Golden Rule:** If you return an `Observable`, **it MUST complete** (emit a value and finish, e.g., via `take(1)` or `first()`).
4. If it emits `null`, the control is `VALID`. If it emits `{ someError: true }`, the control is `INVALID`.

```ts
export function uniqueUsernameValidator(userService: UserService): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (!control.value) {
      return of(null); // Don't bother the server for empty strings
    }

    return userService.checkUsername(control.value).pipe(
      map(isTaken => (isTaken ? { usernameTaken: true } : null)),
      catchError(() => of(null)), // Network died? Don't trap the user in limbo!
      first() // <-- CRITICAL: Forces completion if the source doesn't complete on its own
    );
  };
}
```

> **💡 Aha! #1: Angular Automatically Unsubscribes on New Values**
> If the user types `"a"`, then `"ab"` 50ms later, Angular's `FormControl` **unsubscribes** from the previous async validator Observable before starting the new one. If your Observable wraps `HttpClient`, that means the in-flight HTTP request is automatically aborted!

> **⚠️ Gotcha: The Infinite `PENDING` Trap**
> If you return a `Subject`, `BehaviorSubject`, or `timer()` without `take(1)` / `first()`, Angular will wait *forever* for it to complete. Your form's `status` stays `'PENDING'`, your submit button stays disabled, and your users start questioning their life choices.

---

## 3. Template-Driven Forms & `NG_ASYNC_VALIDATORS`

In Reactive Forms, you pass the validator function directly to `FormControl`.
In Template-Driven Forms, you wrap it in a Directive and register it with the `NG_ASYNC_VALIDATORS` multi-provider token:

```ts
@Directive({
  selector: '[appUniqueUsername]',
  standalone: true,
  providers: [
    {
      provide: NG_ASYNC_VALIDATORS,
      useExisting: UniqueUsernameDirective,
      multi: true // <-- Forget this and you overwrite all other async validators!
    }
  ]
})
export class UniqueUsernameDirective implements AsyncValidator {
  private userService = inject(UserService);

  validate(control: AbstractControl): Observable<ValidationErrors | null> {
    return uniqueUsernameValidator(this.userService)(control);
  }
}
```

> **💡 Aha! #2: `multi: true` Is Non-Negotiable**
> `NG_ASYNC_VALIDATORS` is a multi-provider token. Omitting `multi: true` doesn't throw a friendly error—it silently nukes every other async validator on that element.

---

## 4. Edge Cases, Performance & Security

- **Empty values:** Always return `of(null)` for empty/null values. Let `Validators.required` (sync) handle emptiness.
- **Error handling (`catchError`):** If the API returns `500 Internal Server Error` and you don't catch it, the Observable errors out, Angular logs it, and the control might get stuck or behave unpredictably. Always `catchError(() => of(null))` or `of({ serverUnavailable: true })` depending on your UX.
- **Security:** Async validators are **UX helpers, not security**. A user can still `curl` your endpoint directly. Always re-validate on the backend.
- **When to avoid:** Don't use async validators for things that can be checked locally (regex, length, math checksums).

---

## 5. Sync vs. Async Validators at a Glance

| Feature | Sync (`ValidatorFn`) | Async (`AsyncValidatorFn`) |
| :--- | :--- | :--- |
| **Return Type** | `ValidationErrors \| null` | `Observable<ValidationErrors \| null>` or `Promise<...>` |
| **Execution Order** | Runs **first** | Runs **only if** all sync validators pass |
| **Control Status** | `VALID` or `INVALID` | `PENDING` -> `VALID` or `INVALID` |
| **Completion** | Immediate | Must emit **and complete** (for Observables) |
| **DI Token (Template)** | `NG_VALIDATORS` | `NG_ASYNC_VALIDATORS` |
