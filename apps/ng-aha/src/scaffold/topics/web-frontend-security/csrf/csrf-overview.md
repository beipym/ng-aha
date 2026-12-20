### ⚡ Quick-Look Overview: Cross-Site Request Forgery (CSRF) & Ambient Authority

**The Mental Model:**
Browsers automatically attach **ambient credentials** (cookies, HTTP Basic auth, client certs) to requests based on the _destination_ origin, not the _initiating_ origin. CSRF exploits this by tricking a logged-in user's browser into sending a state-changing request from a malicious third-party site.

1. **CSRF Mechanics (Ambient Authority):**
   - An attacker hosts a hidden `<form>` or `<img>` / `fetch()` on `evil.com` targeting `bank.com/transfer`.
   - Because the browser automatically includes `bank.com`'s session cookies, the server sees a valid, authenticated request—unless it verifies that the request intentionally originated from `bank.com`.

2. **Mitigation Strategies:**
   - **Synchronizer Token Pattern:** The server generates a per-session/per-request secret CSRF token and embeds it in the HTML/form; the server validates that the submitted token matches.
   - **Double-Submit Cookie Pattern (Angular's default):** The server sets a readable cookie (e.g., `XSRF-TOKEN`), and the client reads it and echoes it in a custom header (`X-XSRF-TOKEN`). An attacker on another origin cannot read the cookie (due to Same-Origin Policy) to copy it into the header.
   - **Custom Request Headers + CORS Preflight:** Requiring non-simple headers (like `Authorization: Bearer ...` or `X-Requested-With`) forces a CORS `OPTIONS` preflight on cross-origin requests, which the server blocks if the origin isn't allowlisted.

3. **SameSite Cookie Defenses:**
   - **`SameSite=Strict`:** Cookie is _never_ sent on cross-site requests (even following a link). Strongest protection, but can break external links into logged-in views.
   - **`SameSite=Lax` (Browser Default):** Blocks cookies on cross-site subrequests (`fetch`, `<img>`, POST forms) but allows them on **top-level GET navigations** (clicking a link). _Edge case:_ Chromium's 2-minute "Lax+POST" grace window allows cookies on cross-site POSTs right after login to avoid breaking SSO flows.
   - **`SameSite=None; Secure`:** Sends cookies on all cross-site requests (requires HTTPS). Offers **zero** CSRF protection—must be paired with CSRF tokens.
