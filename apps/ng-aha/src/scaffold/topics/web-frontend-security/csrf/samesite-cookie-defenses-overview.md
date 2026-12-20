# SameSite Cookie Defenses — Quick Overview

> **The Analogy:** `SameSite` puts a **geofence** on your VIP wristband (session cookie), telling the browser when it's allowed to flash it.

## The 3 Modes
- **`SameSite=Strict`:** Never sent cross-site—not even on normal `<a href>` links from Google/Gmail.
  - *Gotcha:* Users clicking inbound links land on your site looking logged out.
- **`SameSite=Lax` (Modern Default):** Sent on top-level `GET` links; **blocked** on cross-site `POST` forms, `<img>`, and `fetch()`.
  - *Gotcha:* Never mutate state on `GET`, or `Lax` won't save you.
- **`SameSite=None; Secure`:** Always sent cross-site. Must be HTTPS (`Secure`). Zero CSRF protection—pair with CSRF tokens!

## Key Edge Cases
- **The `Lax+POST` 2-Minute Window:** If you *omit* `SameSite`, Chrome defaults to `Lax` **but allows cross-site `POST`s for 120 seconds** after the cookie is set. Always write `SameSite=Lax` explicitly to close this loophole.
- **Same-Site ≠ Same-Origin:** `blog.bank.com` and `api.bank.com` are **same-site**! Subdomain XSS bypasses `SameSite=Strict`.
