### ⚡ Quick-Look Overview: XSS & CSRF vs. Browser Storage

**The Mental Model:**

- **XSS (Burglar Inside):** Malicious JS runs _on your origin_ and can read/steal anything JS can touch (`localStorage`, `sessionStorage`, `IndexedDB`, non-`HttpOnly` cookies).
- **CSRF (Forged Letter):** `evil.com` tricks the browser into sending a request to your site; the browser **auto-attaches cookies**, even though `evil.com` can't read them.

**The Storage Split:**

- **JS-Accessible (`localStorage`, `IndexedDB`, In-Memory):** Immune to **CSRF** (never auto-sent), vulnerable to **XSS**.
- **`HttpOnly` Cookies:** Immune to **XSS token theft** (hidden from `document.cookie`, though XSS can still make `fetch()` calls while on the page), vulnerable to **CSRF** unless mitigated.

**Key Defenses:**

- **Against XSS:** Keep sensitive tokens out of `localStorage`; use `HttpOnly` for refresh tokens, plus CSP and Angular's built-in sanitization.
- **Against CSRF:** Set `SameSite=Lax` (or `Strict`) on cookies, and/or use Angular's `XSRF-TOKEN` / `X-XSRF-TOKEN` pattern (or `Authorization: Bearer` from in-memory).
