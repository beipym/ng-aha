### ⚡ Quick-Look Overview: Backend-for-Frontend (BFF) Pattern

**The Mental Model (The Valet):**
Instead of your SPA holding OAuth tokens in the browser, you put a thin **BFF server** on the same origin (`app.example.com/bff/...`):

- **Browser:** Holds only an **`HttpOnly; Secure; SameSite=Lax` session cookie**—zero OAuth tokens in `localStorage` or JS memory.
- **BFF Server:** Holds the real `access_token` and `refresh_token` server-side (e.g., Redis), attaches `Authorization: Bearer <token>` to downstream APIs, and handles token refresh silently.

**Why It’s Great:**

- **Stops XSS Token Theft:** There are literally no tokens in the browser to steal.
- **Cleaner Frontend:** No browser-side PKCE, OAuth libraries, or multi-tab refresh race conditions—just call `/bff/me` on boot.
- **Bonus:** Can aggregate multiple microservice calls into one tailored response.

**The Trade-offs:**

- **Still Needs CSRF Protection:** Since it uses cookies, enforce `SameSite=Lax`/`Strict` and/or an anti-CSRF header (`X-XSRF-TOKEN`).
- **Infrastructure Cost:** You give up pure static CDN hosting for a stateful BFF server (+1 network hop), making it ideal for high-security apps (fintech, enterprise, healthcare) and overkill for simple static apps.
