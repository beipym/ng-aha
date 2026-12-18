# Refresh Token Security: Refresh Token Rotation (RTR) & Reuse Detection

## 1. The Mental Model: The Single-Use Spy Ticket (With a Self-Destruct Tripwire)

Imagine you're a secret agent entering a high-security facility.
* **Without RTR (Static Refresh Token):** You're handed a **laminated, reusable VIP pass** valid for 30 days. If a pickpocket clones it, *both* of you can walk in and out for a month, and the bouncer has no clue.
* **With RTR (Refresh Token Rotation):** You're handed a **single-use paper ticket (#1)**. The moment you hand Ticket #1 to the bouncer, he **shreds it**, lets you in, and hands you **Ticket #2**. Next time, you must use Ticket #2, which gets shredded for **Ticket #3**.

Now here's the genius part—**Reuse / Cloning Detection**:
Suppose a thief steals Ticket #1 from your pocket.
* **Scenario A (You use #1 first):** You get Ticket #2. Five minutes later, the thief tries to use Ticket #1. The bouncer checks his log: *"Wait... Ticket #1 was ALREADY shredded!"* Alarm bells ring. The bouncer immediately **revokes your entire ticket family** (#2, #3, everything) and forces a full re-login.
* **Scenario B (The thief uses #1 first):** The thief gets Ticket #2. Five minutes later, *you* try to use Ticket #1. The bouncer sees Ticket #1 was already used, **kills the entire session**, and locks the thief out too!

---

## 2. How It Works Under the Hood

To pull this off, the auth server can't be 100% stateless—it needs to track **token families** (or at least the latest valid token ID / `jti` per session) in a fast store like Redis or a database.

```
[Client] ──(1) POST /refresh (RT_1)──> [Auth Server]
                                            │
                                  Is RT_1 valid & unused?
                                    ├── YES: Mark RT_1 as USED.
                                    │        Issue AT_2 + RT_2 (same familyId).
                                    └── NO (RT_1 already used!):
                                             🚨 REUSE DETECTED!
                                             Revoke ALL tokens in familyId.
                                             Return 401/403 -> Force Login.
```

### Server-Side Pseudo-Implementation
```typescript
// auth.service.ts (Backend)
async function rotateRefreshToken(incomingToken: string) {
  const record = await db.refreshTokens.findUnique({ where: { token: incomingToken } });

  if (!record) throw new UnauthorizedError('Invalid token');

  // 🚨 THE TRIPWIRE: Someone is replaying an already-rotated token!
  if (record.usedAt !== null) {
    await db.refreshTokens.deleteMany({ where: { familyId: record.familyId } });
    throw new ForbiddenError('Token reuse detected. Session terminated.');
  }

  if (record.expiresAt < new Date()) {
    throw new UnauthorizedError('Token expired');
  }

  // Mark current token as used (do NOT delete it yet—we need it to detect future reuse!)
  await db.refreshTokens.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  });

  // Issue new token in the SAME family
  const nextRefreshToken = await db.refreshTokens.create({
    data: {
      userId: record.userId,
      familyId: record.familyId,
      token: crypto.randomUUID(),
      expiresAt: record.expiresAt, // Or sliding window
    },
  });

  return { accessToken: signJwt(record.userId), refreshToken: nextRefreshToken.token };
}
```

> **💡 Aha! #1: You MUST keep used tokens around (briefly)!**
> If you *delete* `RT_1` from the database as soon as it's used, you lose your tripwire! When the thief replays `RT_1`, it just looks like a random invalid token (`401`), and the thief's `RT_2` (or your `RT_2`) stays alive. You **must** mark `RT_1` as `usedAt = now()` so you can recognize it as a *stolen/replayed* token and nuke the `familyId`.

---

## 3. The Classic Dev Trap: Concurrency & Race Conditions

Everything looks great until your Angular app loads a dashboard and fires **5 parallel API requests** right as the access token expires.

1. All 5 requests get `401 Unauthorized`.
2. All 5 interceptors call `POST /api/auth/refresh` with `RT_1` at the exact same millisecond.
3. Request #1 succeeds, marks `RT_1` as used, and returns `RT_2`.
4. Requests #2–#5 arrive 2ms later with `RT_1`.
5. **BOOM!** Your server screams *"TOKEN REUSE DETECTED!"* and logs out your completely innocent user.

> **⚠️ Gotcha: Always serialize refresh calls on the frontend!**
> Never let multiple `401` responses trigger multiple `/refresh` calls. Use a shared in-flight observable/promise (e.g., `BehaviorSubject` + `filter` + `take(1)` in RxJS, or a mutex/lock) so only **one** refresh request flies out while the other 4 wait for its result.

```typescript
// Angular RxJS: Queuing concurrent 401s behind a single refresh call
let isRefreshing = false;
const refreshSubject = new BehaviorSubject<string | null>(null);

function handle401(req: HttpRequest<unknown>, next: HttpHandlerFn) {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshSubject.next(null);

    return authService.refresh().pipe(
      switchMap((newToken) => {
        isRefreshing = false;
        refreshSubject.next(newToken);
        return next(addToken(req, newToken));
      }),
      catchError((err) => {
        isRefreshing = false;
        authService.logout();
        return throwError(() => err);
      })
    );
  }

  // Wait for the in-flight refresh to emit the new token
  return refreshSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((token) => next(addToken(req, token)))
  );
}
```

> **💡 Aha! #2: What about a "Grace Period" on the backend?**
> Even with frontend locking, flaky mobile networks (or multiple browser tabs sharing an `HttpOnly` cookie) can cause two tabs to send `RT_1` at the exact same time. Many production auth servers (like Auth0/Okta) add a **leeway/grace period** (e.g., 5–10 seconds) where replaying `RT_1` within 5s of rotation returns the *same* `RT_2` instead of triggering the nuclear family-revocation.

---

## 4. When to Use (and When to Avoid) RTR

* **Use RTR when:**
  * You're building an SPA, mobile app, or public client where refresh tokens have a higher risk of interception.
  * You want **automatic breach containment**—even if a refresh token is stolen, the theft is detected the moment either party next refreshes.
* **Avoid / Simplify when:**
  * You're using **server-side sessions** with an opaque `HttpOnly` session ID cookie and a traditional monolithic backend—there's no need to reinvent JWT + RTR if a simple Redis session does the job.

---

## 5. Quick Comparison Table

| Feature | Static Refresh Token | Refresh Token Rotation (RTR) | RTR + Reuse Detection |
| :--- | :--- | :--- | :--- |
| **Token Lifespan** | Long-lived, reusable | Single-use (rotates every refresh) | Single-use + `familyId` tracking |
| **If Stolen** | Thief has access until expiry | Thief has access until *next* rotation | **Entire session family nuked** on replay |
| **Backend State** | Minimal (just revocation list) | Needs to track active tokens | Needs `usedAt` + `familyId` |
| **Concurrency Risk** | None | High (401 race conditions) | High (401 race = accidental logout!) |
