# Failure Cascade & Session Invalidation

## 1. Mental Model: The Dominoes & The Fire Alarm

Remember our five friends waiting behind the velvet rope while one friend runs to the ticket booth?

Now imagine the ticket booth says: *"Sorry, your account is banned. No new pass for you."*

If the runner just quietly sneaks out the back door, **the other four friends will stand behind that velvet rope until the heat death of the universe**. Or worse: they'll all independently run to the booth, get rejected, and trigger four separate "You've been logged out!" popups.

**Failure Cascade & Session Invalidation** is pulling the fire alarm once:
1. Tell everyone in the waiting room to **go home immediately** (abort/error out queued requests).
2. **Clear all local state** (tokens, user profile, cached RxJS subjects).
3. **Log out cleanly once** (redirect to `/login` without four duplicate toast notifications).

---

## 2. How It Works Under the Hood

When `authService.refreshToken()` fails (e.g., refresh token expired or revoked), you have **two** groups of requests to clean up:
1. **The Runner** (Request #1): Directly inside `catchError` of `refreshToken()`.
2. **The Waiters** (Requests #2, #3, #4): Currently paused at `refreshTokenSubject.pipe(filter(t => t !== null), take(1))`.

If you only `throwError(() => err)` from Request #1, **the Waiters are still subscribed to `refreshTokenSubject`**, which never emits a non-null value!

How do you wake up and abort the Waiters? You have two clean options:
- **Option A (Error the Subject — Careful!):** Calling `refreshTokenSubject.error(err)` aborts all waiters, **but** a `BehaviorSubject` that has errored is **permanently dead**. If the user logs back in without a full page reload, `refreshTokenSubject` won't work unless you instantiate a brand new `BehaviorSubject`.
- **Option B (Sentinel / Empty Signal + `takeUntil`):** Emit a dedicated `logout$` subject (or a sentinel value) that triggers `takeUntil(this.logout$)` on all waiters, or reset `refreshTokenSubject` after erroring.

> **💡 Aha! #1: Dead Subjects Don't Resurrect**
> In RxJS, once a `Subject` or `BehaviorSubject` emits `.error()` or `.complete()`, it is **closed forever**. Any future `.next()` calls are silently ignored. If your SPA doesn't do a hard `window.location.href = '/login'` reload, you **must** re-create the `BehaviorSubject` or use a `logout$` signal instead of `.error()`.

---

## 3. Show, Don't Just Tell

Here is how to cleanly abort waiters, clear state, and avoid duplicate logouts:

```typescript
@Injectable({ providedIn: 'root' })
export class AuthTokenCoordinator {
  private isRefreshing = false;
  private refreshToken$ = new BehaviorSubject<string | null>(null);
  private abortQueue$ = new Subject<void>(); // The fire alarm!

  handle401(req: HttpRequest<unknown>, next: HttpHandlerFn, auth: AuthService) {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshToken$.next(null);

      return auth.refreshToken().pipe(
        switchMap((newToken) => {
          this.isRefreshing = false;
          this.refreshToken$.next(newToken);
          return next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } }));
        }),
        catchError((err) => {
          this.isRefreshing = false;
          this.abortQueue$.next(); // Ring the fire alarm for all waiters!
          auth.logoutOnce();       // Clear storage + navigate to /login (idempotent)
          return throwError(() => err);
        })
      );
    }

    return this.refreshToken$.pipe(
      filter((token): token is string => token !== null),
      take(1),
      takeUntil(this.abortQueue$), // Waiters bail out immediately if alarm rings!
      switchMap((newToken) =>
        next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } }))
      )
    );
  }
}
```

> **⚠️ Gotcha: `takeUntil` Completes Silently!**
> Notice that `takeUntil(this.abortQueue$)` **completes** the waiter's Observable without emitting an error. If a component is waiting on `this.http.get('/data').subscribe({ error: ... })`, it will hit `complete` instead of `error`. If your components rely on `error` (e.g., to stop a loading spinner in `catchError`), use `merge(this.abortQueue$.pipe(switchMap(() => throwError(() => new Error('Session expired')))))` or `race` instead!

---

## 4. Security & State Cleanup Checklist

When invalidating a session, half-measures cause ghost bugs:
* **Idempotent `logoutOnce()`:** Guard your logout method so multiple `401`s don't trigger 4 redirects or 4 "Session expired" toasts.
* **Clear Storage:** Wipe `accessToken`, `refreshToken`, and any user metadata from `localStorage`/`sessionStorage`.
* **Clear In-Memory Caches:** Reset NgRx/SignalStore/BehaviorSubject user state so if User B logs in on the same browser tab, they don't see User A's cached profile.

---

## 5. Quick Comparison

| Aborting Strategy | Wakes Up Waiters? | Reusable After Re-login? | Waiter Receives Error? |
| :--- | :--- | :--- | :--- |
| **Do nothing (only `throwError` in runner)** | ❌ Waiters hang forever | ✅ Yes | ❌ Never resolves |
| **`refreshToken$.error(err)`** | ✅ Yes | ❌ Subject is dead | ✅ Yes |
| **`takeUntil(abortQueue$)`** | ✅ Yes | ✅ Yes | ❌ Completes silently |
| **`raceWith(abortQueue$.pipe(switchMap(() => throwError(...))))`** | ✅ Yes | ✅ Yes | ✅ Yes |
