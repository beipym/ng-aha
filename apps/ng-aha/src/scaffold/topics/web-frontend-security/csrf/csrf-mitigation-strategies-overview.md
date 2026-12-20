# CSRF Mitigation Strategies — Quick Overview

> **The Goal:** Make the bouncer (`bank.com`) require **proof of intent** that `evil.com` can't forge or read.

## 1. Synchronizer Token Pattern (Stateful / SSR)
- Server stores a random `csrfToken` in the user's session and embeds it in HTML `<form>`s.
- `evil.com` can't read the HTML (Same-Origin Policy), so it can't steal the token.
- **Tip:** Use per-session tokens, not per-request (unless you enjoy breaking multi-tab users).

## 2. Double-Submit Cookie (Stateless / Angular's Default)
- Server sets a **non-`HttpOnly`** cookie: `XSRF-TOKEN`.
- Angular's `HttpClient` automatically reads it and copies it into the `X-XSRF-TOKEN` header.
- Server checks `cookie === header`.
- **Gotchas:**
  - `XSRF-TOKEN` **must not** be `HttpOnly` (or Angular can't read it).
  - Angular **skips** absolute URLs (`https://api.example.com/...`) by default—only relative URLs get the header!
  - Sign the cookie with an HMAC to prevent subdomain cookie-tossing.

## 3. Custom Request Headers (Preflight Trap)
- Require a custom header (e.g., `X-Requested-With` or `X-XSRF-TOKEN`).
- `<form>`s can't set custom headers, and `fetch()`/`XHR` triggers a **CORS `OPTIONS` preflight** that `evil.com` will fail.
- **Gotcha:** Don't reflect arbitrary `Origin` headers in your CORS config, or you'll wave `evil.com` right through!
