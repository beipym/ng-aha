# Client Token Storage: Quick-Look Cheatsheet

## The TL;DR Analogy
* **In-Memory Token:** Holding a paper VIP wristband in your hand. Fast to show, zero CSRF risk, vanishes on `F5`, and a pickpocket (XSS) can snatch it.
* **HttpOnly Cookie:** A VIP pass inside a locked diplomatic pouch stapled to your jacket. JS can't read it, survives `F5`, and the browser flashes it automatically.

---

## Core Rules of Thumb

> **💡 Aha! #1:** `HttpOnly` stops **token theft** (exfiltration), *not* **in-session XSS abuse** (an attacker's script can still call `fetch(..., { credentials: 'include' })`).

> **⚠️ Gotcha:** Never use `localStorage` for tokens just to survive page refreshes. Any third-party script can read it in one line.

---

## The Winning Combo (Hybrid Pattern)
1. **Access Token (5–15 min):** Store in **Memory** (Angular `signal` / JS variable). Send via `Authorization: Bearer <token>`.
2. **Refresh Token (7–30 days):** Store in an **`HttpOnly; Secure; SameSite=Strict` Cookie**, scoped to `Path=/api/auth/refresh`.
3. **On Page Refresh:** App boots -> sees no in-memory token -> calls `/api/auth/refresh` with `withCredentials: true` -> gets a fresh Access Token.

---

## At a Glance

| Storage | XSS Theft? | CSRF Risk? | Survives Refresh? | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **Memory** | ❌ Vulnerable | ✅ None | ❌ No | Short-lived Access Tokens |
| **HttpOnly Cookie** | ✅ Safe | ⚠️ Needs `SameSite` | ✅ Yes | Refresh Tokens / Session IDs |
| **`localStorage`** | ❌ Very Vulnerable | ✅ None | ✅ Yes | Theme preferences, *not* auth |
