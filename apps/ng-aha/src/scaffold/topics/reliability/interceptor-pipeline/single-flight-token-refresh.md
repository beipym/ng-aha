# Single-Flight Token Refresh Coordination (Handling Simultaneous 401s)

## 1. Mental Model: The VIP Bouncer & The One-Runner Rule

Imagine you and four friends roll up to an exclusive club at the exact same time. Your VIP passes expired five minutes ago.

Without coordination, all five of you panic, sprint to the ticket booth simultaneously, and buy **five separate replacement passes**. Worse, the booth invalidates the previous pass every time it issues a new one—so the first four friends' brand-new passes are dead before they even reach the door.

**Single-Flight Token Refresh** is the bouncer saying:
> *"Hold it. Nobody moves. **One** of you goes to the booth. The rest of you stand behind this velvet rope. When they come back with the new pass, you all use it."*

In Angular's `HttpClient` world, this happens constantly: your dashboard boots up, fires `GET /profile`, `GET /notifications`, `GET /metrics`, and `GET /settings` in parallel, and your JWT just expired. All four return `401 Unauthorized` within 10 milliseconds of each other.

---

## 2. How It Works Under the Hood

When multiple HTTP requests fail with `401` simultaneously, your `HttpInterceptorFn` needs a **shared lock** (a boolean flag like `isRefreshing`) and a **broadcast channel** (usually a `BehaviorSubject<string | null>`):

1. **Request #1** hits `401`. It checks `isRefreshing`. It's `false`!
2. Request #1 flips `isRefreshing = true`, sets the `BehaviorSubject` to `null` (meaning *"refresh in progress, no token yet"*), and calls `authService.refreshToken()`.
3. **Requests #2, #3, #4** hit `401` a millisecond later. They check `isRefreshing`. It's `true`!
4. Instead of calling `refreshToken()`, they **subscribe to the `BehaviorSubject`**, filtering out `null` values and taking `1` emission (`filter(token => token !== null), take(1)`).
5. Request #1's refresh succeeds! It updates `isRefreshing = false`, pushes the new access token into the `BehaviorSubject`, and retries Request #1 with the new `Authorization` header.
6. Requests #2, #3, #4 immediately wake up, grab the new token from the `BehaviorSubject`, clone their original requests with the new header, and retry.

> **💡 Aha! #1: Why `Refresh Token Rotation` Makes This Mandatory**
> Many modern OAuth2/OIDC servers use **Refresh Token Rotation** (each refresh token is single-use). If you fire two `/refresh` calls with the same refresh token, the second call triggers **reuse detection**—the server assumes the token was stolen and **revokes the entire user session**. Single-flight isn't just an optimization; it's survival.

---

## 3. Show, Don't Just Tell

Here's the classic Angular functional interceptor pattern:

```typescript
let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getAccessToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Only intercept 401s—and NEVER intercept the refresh call itself!
      if (error.status === 401 && !req.url.includes('/auth/refresh')) {
        return handle401Error(authReq, next, authService);
      }
      return throwError(() => error);
    })
  );
};

function handle401Error(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: AuthService
): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null); // Clear old token so waiters actually wait!

    return authService.refreshToken().pipe(
      switchMap((newToken) => {
        isRefreshing = false;
        refreshTokenSubject.next(newToken); // Wake up the waiting room!
        return next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } }));
      }),
      catchError((err) => {
        isRefreshing = false;
        authService.logout(); // Refresh failed -> nuke session
        return throwError(() => err);
      })
    );
  }

  // Waiters: sit tight until refreshTokenSubject emits a non-null token
  return refreshTokenSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((newToken) =>
      next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } }))
    )
  );
}
```

> **⚠️ Gotcha: The Infinite 401 Loop of Doom**
> If your `/auth/refresh` endpoint *itself* returns `401` (e.g., the refresh token expired) and you forget `!req.url.includes('/auth/refresh')`, `handle401Error` will intercept the refresh failure, call `refreshToken()` again, get `401` again, and DDoS your own backend until the browser tab melts.

> **💡 Aha! #2: Pre-Flight vs. Reactive Refresh**
> You *can* decode the JWT's `exp` claim before sending a request and refresh proactively. However, **clock skew** between client and server means a token that looks valid on the client can still `401` on the server. You *always* need reactive 401 single-flight coordination as your safety net.

---

## 4. Edge Cases, Security & Performance

* **Module-level state vs. DI Service:** Putting `isRefreshing` at the module level works great for a single SPA instance, but in **SSR (Angular Universal)**, module-level variables are **shared across all users**! In SSR, always store `isRefreshing` and `refreshTokenSubject` inside an `@Injectable({ providedIn: 'root' })` service (which is scoped per-request in SSR).
* **Request cancellation:** If a component unsubscribes (e.g., user navigates away) while waiting on `refreshTokenSubject`, `take(1)` cleans up automatically—no memory leaks.
* **Backend rate limits:** Single-flight reduces `N` refresh calls to `1`, keeping you well under `/auth/refresh` rate-limiters.

---

## 5. Quick Comparison

| Approach | Simultaneous 401s | Refresh Token Rotation Safe? | SSR Safe? | Complexity |
| :--- | :--- | :--- | :--- | :--- |
| **Naive `catchError` -> `refresh()`** | Fires `N` refresh calls | ❌ Triggers reuse detection | N/A | Low |
| **Module-level `isRefreshing` + `BehaviorSubject`** | Fires `1` refresh call | ✅ Yes | ❌ Leaks across users | Medium |
| **DI Service `isRefreshing` + `BehaviorSubject`** | Fires `1` refresh call | ✅ Yes | ✅ Yes (per-request DI) | Medium |
| **Proactive JWT `exp` check only** | Still fails on clock skew | ⚠️ Needs reactive fallback | ✅ Yes | Medium |
