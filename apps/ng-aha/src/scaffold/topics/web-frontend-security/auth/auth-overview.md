### ⚡ Quick-Look Overview: Authentication, Token Handling & Session State Security

**The Mental Model:**
There is no single "unhackable" place to store tokens in a browser—every choice trades off **XSS exposure** (JavaScript reading the token) against **CSRF exposure** (the browser sending credentials automatically). Modern architectures minimize blast radius by keeping short-lived access tokens in memory and long-lived refresh tokens in hardened cookies.

1. **Client Token Storage Architecture:**
   - **`localStorage` / `sessionStorage`:** Avoid for sensitive tokens—any XSS vulnerability can immediately read and exfiltrate them.
   - **In-Memory (JS Variables / Closure):** Immune to CSRF and invisible to other tabs, but lost on page refresh. Best for short-lived **Access Tokens**.
   - **`HttpOnly; Secure; SameSite` Cookies:** Inaccessible to JavaScript (immune to XSS theft), sent over HTTPS only, and protected from CSRF via `SameSite=Lax`/`Strict`. Best for **Refresh Tokens** or **BFF (Backend-for-Frontend) session cookies**.

2. **Refresh Token Security (RTR & Reuse Detection):**
   - **Refresh Token Rotation (RTR):** Every time a refresh token is used to get a new access token, the server issues a **brand-new refresh token** and invalidates the old one.
   - **Automatic Reuse / Cloning Detection:** If an already-used refresh token is ever presented again (indicating either the attacker or the legitimate user replayed a stolen token), the server immediately **revokes the entire token family/session**, forcing re-authentication.

3. **Session Invalidation & Multi-Tab Synchronization:**
   - Logging out in one tab must clear auth state across _all_ open tabs so a stale tab doesn't keep making authenticated requests or displaying sensitive data.
   - **Mechanisms:** Use `BroadcastChannel` (modern, fast) or the `storage` event on `localStorage` (e.g., writing a `logout_timestamp` key) to notify sibling tabs to wipe their in-memory tokens and redirect to `/login`.
