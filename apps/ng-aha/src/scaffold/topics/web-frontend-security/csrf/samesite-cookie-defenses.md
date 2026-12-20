# SameSite Cookie Defenses: Strict vs. Lax (and the 2-Minute Loophole) vs. None

## 1. The Mental Model: The Geofenced VIP Wristband

Previously, your session cookie was a **VIP wristband** that worked no matter who shoved you through the door. `SameSite` adds a **geofence** to that wristband—telling the browser *when* it's allowed to flash it:

- **`Strict`:** *"Only show this wristband if Payam is ALREADY inside the club."* (Even if Payam walks in from the street via a Google link, hide the wristband!)
- **`Lax`:** *"Show it if Payam walks in through the front door (`GET` link), but hide it if someone tries to sneak a package in through the back (`POST` form, `<img>`, `fetch()`)."*
- **`None`:** *"Show it to everyone, everywhere, all the time."* (Requires `Secure` / HTTPS.)

---

## 2. `SameSite=Strict` (The Paranoid Bouncer)

```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Strict
```

The browser **never** sends this cookie on *any* cross-site request—not even when the user clicks a normal `<a href="https://bank.com/dashboard">` link from Gmail, Slack, or Google Search.

> **⚠️ Gotcha: The "Why Am I Logged Out?!" UX Trap**
> If you put `SameSite=Strict` on your main session cookie, a user who is logged into `myapp.com` clicks a notification link in their email... and lands on `myapp.com` **logged out** (because the initial `GET` didn't carry the cookie).
> **Pro tip:** Use `Strict` for sensitive secondary cookies (e.g., `admin_session`), or use `Lax` for the main session.

---

## 3. `SameSite=Lax` (The Modern Default)

```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax
```

`Lax` is the default in modern browsers (Chrome, Firefox, Edge, Safari) when `SameSite` is omitted. It allows the cookie on **safe, top-level navigations** (`GET` via `<a>` link, `window.location`, or `<form method="GET">`), while blocking it on:
- Cross-site `<form method="POST">`
- Cross-site `fetch()` / `XHR`
- Cross-site `<img>`, `<iframe>`, `<script>`

### The Infamous `Lax+POST` 2-Minute Window Edge Case
Here's a wild browser quirk that trips up security audits:

If a server sets a cookie **without** an explicit `SameSite` attribute:
```http
Set-Cookie: session=abc123; HttpOnly; Secure
```
Chrome treats it as `SameSite=Lax` **EXCEPT** for the first **120 seconds (2 minutes)** after the cookie is set! During that 2-minute window, Chrome **still sends the cookie on cross-site `POST` requests** (`Lax+POST`) so legacy SSO/OAuth `POST` redirects don't break.

> **💡 Aha! #1: Explicit `SameSite=Lax` kills the 2-minute window.**
> If you explicitly write `SameSite=Lax` in your `Set-Cookie` header, you get **zero** grace period—cross-site `POST`s are blocked immediately. Always set `SameSite=Lax` explicitly!

> **⚠️ Gotcha: `SameSite=Lax` still sends cookies on `GET`!**
> If your backend has a `GET /api/delete-account` endpoint (please don't), `evil.com` can just do `<a href="https://bank.com/api/delete-account">Click for free cat!</a>` and `SameSite=Lax` will happily attach the cookie.

---

## 4. `SameSite=None; Secure` (The Open Door)

```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=None
```

Use this **only** when your app *must* work cross-site (e.g., an embedded widget in a third-party `<iframe>`, or an SSO provider).
- **Mandatory `Secure`:** Browsers **reject** `SameSite=None` if `Secure` is missing (it must be over HTTPS).
- **Zero CSRF protection:** You *must* pair `SameSite=None` with CSRF tokens or custom headers.

---

## 5. "Same-Site" ≠ "Same-Origin"

Don't confuse **Site** with **Origin**:
- **Origin** = `scheme + host + port` (e.g., `https://app.bank.com:443`).
- **Site** = `scheme + eTLD+1` (e.g., `https://bank.com`).

> **💡 Aha! #2: Subdomains are "Same-Site"!**
> `blog.bank.com` and `api.bank.com` are **cross-origin**, but **same-site**. If `blog.bank.com` gets XSS'd, it can fire `POST` requests to `api.bank.com` and `SameSite=Strict` will **still attach the cookies**! (Modern browsers *do* enforce **Schemeful Same-Site**, so `http://bank.com` -> `https://bank.com` is treated as cross-site.)

---

## 6. Comparison Table

| Attribute | Top-level `GET` Link | Cross-site `POST` Form | `fetch()` / `<img>` | Requires `Secure`? | Best For |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`SameSite=Strict`** | ❌ Blocked | ❌ Blocked | ❌ Blocked | No (recommended) | Admin/banking-only cookies |
| **`SameSite=Lax`** | ✅ Sent | ❌ Blocked | ❌ Blocked | No (recommended) | Default session cookies |
| **Omitted (`Lax+POST`)** | ✅ Sent | ⚠️ Sent for **2 mins** | ❌ Blocked | No | Legacy apps (avoid!) |
| **`SameSite=None; Secure`** | ✅ Sent | ✅ Sent | ✅ Sent | **Yes (Mandatory)** | Embedded iframes, 3rd-party auth |
