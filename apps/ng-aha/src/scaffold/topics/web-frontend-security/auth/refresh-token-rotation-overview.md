# Refresh Token Rotation (RTR): Quick-Look Cheatsheet

## The TL;DR Analogy
* **Static Refresh Token:** A laminated 30-day VIP pass. If cloned, both you and the thief walk in for a month.
* **RTR + Reuse Detection:** A single-use paper ticket. Hand it in -> bouncer shreds it -> hands you Ticket #2. If *anyone* tries to use Ticket #1 again, the bouncer nukes the entire ticket family and locks everyone out.

---

## Core Rules of Thumb

> **💡 Aha! #1:** Don't delete used refresh tokens immediately! Mark them as `usedAt = now()` so you can recognize a **replay** and revoke the whole `familyId`.

> **⚠️ Gotcha:** 5 parallel API calls getting `401` at once = 5 simultaneous `/refresh` calls = **false-positive reuse detection** = angry logged-out user. Always lock/queue refresh calls on the frontend!

---

## The Flow in 4 Steps
1. Client sends `RT_1` to `/api/auth/refresh`.
2. Server checks `RT_1`:
   * **Unused & valid:** Marks `RT_1` as used, issues `AT_2` + `RT_2` (same `familyId`).
   * **Already used:** 🚨 **Reuse detected!** Revokes all tokens in `familyId`, returns `401/403`.
3. Frontend queues concurrent `401`s behind a single in-flight refresh call.
4. *(Optional)* Backend adds a 5-second grace period for multi-tab race conditions.

---

## At a Glance

| Pattern | Stolen Token Impact | Concurrency Safe? | Backend Complexity |
| :--- | :--- | :--- | :--- |
| **Static RT** | Valid until expiry | ✅ Yes | Low |
| **RTR (No Reuse Detection)** | Valid until next rotation | ❌ Needs frontend lock | Medium |
| **RTR + Reuse Detection** | **Session nuked on replay** | ❌ Needs lock (+ grace period) | Medium-High |
