# Single-Flight Token Refresh — Quick Overview

> **Mental Model:** Five friends with expired VIP passes show up at the club. Instead of all five sprinting to the ticket booth, **one** runs to get a new pass while the other four wait behind the velvet rope.

## The Golden Rules
1. **One runner only:** Use an `isRefreshing` flag so only the *first* `401` calls `/auth/refresh`.
2. **Velvet rope for the rest:** Subsequent `401`s subscribe to a `BehaviorSubject<string | null>`, wait for a non-null token (`filter(t => t !== null), take(1)`), and retry.
3. **Reset the rope:** Always call `refreshTokenSubject.next(null)` when starting a refresh so waiters don't grab a stale token.
4. **Never intercept `/auth/refresh`:** Unless you enjoy infinite 401 loops.
5. **SSR Warning:** Put `isRefreshing` and the `BehaviorSubject` in a `@Injectable()` service, not module-level variables, or User A's token will leak to User B.

```typescript
if (!isRefreshing) {
  isRefreshing = true;
  refreshTokenSubject.next(null);
  return authService.refreshToken().pipe(
    switchMap((token) => {
      isRefreshing = false;
      refreshTokenSubject.next(token);
      return next(addToken(req, token));
    })
  );
}
return refreshTokenSubject.pipe(
  filter((t): t is string => t !== null),
  take(1),
  switchMap((token) => next(addToken(req, token)))
);
```
