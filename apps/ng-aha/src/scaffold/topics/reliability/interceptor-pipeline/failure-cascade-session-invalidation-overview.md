# Failure Cascade & Session Invalidation — Quick Overview

> **Mental Model:** If the runner at the ticket booth gets rejected, don't let them sneak out the back door while four friends wait behind the velvet rope forever. Pull the fire alarm!

## The 3-Step Fire Drill
1. **Abort the Queue:** Emit on an `abortQueue$` subject (with `takeUntil` or `raceWith` + `throwError`) so waiting requests don't hang forever.
2. **Don't Kill Your Subject:** Calling `refreshTokenSubject.error(err)` permanently kills the `BehaviorSubject`. If the user logs back in without a page reload, it won't work.
3. **Idempotent Logout:** Make `auth.logoutOnce()` safe to call multiple times—clear tokens, wipe in-memory user state/stores, and navigate to `/login` once.

> **Quick Tip:** `takeUntil(abortQueue$)` completes waiters silently. If your UI spinners rely on `catchError`, use `raceWith(abortQueue$.pipe(switchMap(() => throwError(() => err))))` instead.
