# CSRF Mechanics — Quick Overview

> **The Analogy:** You get a VIP wristband at `bank.com` (your session cookie). You wander into `evil.com`, and a pickpocket tricks you into tossing an envelope into `bank.com`'s mail slot. Your browser **still has the wristband on**, so `bank.com` trusts the envelope and wires your money away.

## Why It Happens
- **Ambient Credentials:** Browsers automatically attach cookies (and HTTP Basic Auth) to *every* request to a domain, no matter who initiated it.
- **SOP Doesn't Stop Writes:** The Same-Origin Policy blocks `evil.com` from *reading* the response, not *sending* the request.
- **`HttpOnly` Doesn't Help:** It stops JS from reading the cookie, not the browser from sending it.

## Classic Attack
```html
<!-- evil.com auto-submits a hidden form. No CORS preflight! -->
<form action="https://bank.com/transfer" method="POST">
  <input type="hidden" name="to" value="hacker" />
</form>
<script>document.forms[0].submit();</script>
```

## How to Stop It (Cheatsheet)
1. **Never mutate state on `GET`.** Ever.
2. **Use `SameSite=Lax` (or `Strict`)** on session cookies.
3. **Require a CSRF Token** (e.g., `XSRF-TOKEN` cookie -> `X-XSRF-TOKEN` header). `evil.com` can't read it, so it can't send it.
4. **Enforce `Content-Type: application/json`** strictly on APIs (reject `text/plain` and form-encoded bodies).
5. **Or skip cookies for API auth:** `Authorization: Bearer <token>` is never sent automatically by the browser, making it naturally immune to CSRF.
