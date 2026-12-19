# RxJS Queueing & Replay Flow — Quick Overview

> **Mental Model:** `BehaviorSubject` is the airport departure board. `null` = "Fueling, sit down." A token string = "Boarding now!"

## The 4-Piece Mutex Recipe
1. **`BehaviorSubject<string | null>(null)`**: Broadcasts the token to all waiting requests.
2. **`filter((t): t is string => t !== null)`**: Keeps waiters seated while `null` is on the board.
3. **`take(1)`**: Ensures each waiting request boards **once** and never replays on future refreshes.
4. **`switchMap(t => next(clonedReq))`**: Clones the request with the new token and fires it.

## Two Classic Traps
* **Order matters:** `filter` **MUST** come before `take(1)`. Putting `take(1)` first grabs `null` and silently completes the request without firing!
* **Clear the board:** Always call `refreshTokenSubject.next(null)` before starting a refresh, or waiters will grab the *previous* expired token.
