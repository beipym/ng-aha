# Cookies: The Browser's VIP Wristband

---

## 1. What Cookies Actually Are

If `localStorage` is a sticky note and `sessionStorage` is an Etch A Sketch, a **Cookie** is a **VIP wristband** the server slaps on your wrist.
Every single time your browser walks back up to that server's door (makes an HTTP request), it **automatically flashes the wristband** in the `Cookie` header—without you writing a single line of JavaScript.

Usually, the server sets it via an HTTP response header:

```http
Set-Cookie: session_id=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600
```

And on every future request to that domain, your browser automatically sends:

```http
Cookie: session_id=abc123
```

> **💡 Aha! #1: Cookies are a _Bandwidth Tax_**
> Unlike `localStorage`, cookies are **automatically attached to every matching HTTP request**—API calls, images, CSS, everything. Stuff 4KB of junk into cookies, and your user is uploading 4KB on every single request. Keep them tiny!

---

## 2. `document.cookie` Is a Weirdo

In JavaScript, you can read and write non-`HttpOnly` cookies using `document.cookie`. And yes, the API is famously bizarre:

```js
// Reading gives you ONE giant semicolon-separated string (with NO flags or expiry!)
console.log(document.cookie); // "theme=dark; lang=en"

// Writing looks like you're overwriting everything...
document.cookie = 'theme=light; Max-Age=86400; Path=/';
// ...but it actually ADDS/UPDATES just "theme" and leaves "lang" alone! 🤯
```

> **💡 Aha! #2: `document.cookie` is a setter/getter, not a normal string**
> Assigning to `document.cookie` doesn't replace the whole string—it parses the `key=value` pair and updates _only_ that cookie. Also, if you want to delete a cookie in JS, you set its `Max-Age=0` (or an `Expires` date in the past).

---

## 3. The 3 Security Flags You Must Know

### `HttpOnly` — The XSS Shield

- **What it does:** Hides the cookie from `document.cookie`. JavaScript **cannot** read or modify it.
- **Why it matters:** If an attacker injects malicious JS (XSS) into your page, they can't steal an `HttpOnly` session cookie.

### `Secure` — HTTPS Only

- **What it does:** Tells the browser to _never_ send this cookie over unencrypted `http://`.
- **Exception:** `localhost` is treated as secure in modern browsers so you can still develop locally without losing your mind.

### `SameSite` — The CSRF Bouncer

Controls whether the cookie is sent when a _different_ site makes a request to yours:

- **`Strict`:** Never sent on cross-site requests. Maximum security, slightly annoying if a user clicks a link to your site from an email and appears "logged out."
- **`Lax` (Modern Default):** Sent on top-level `GET` navigations (like clicking a link), **blocked** on cross-site `fetch()`, `<img>`, or `POST` forms.
- **`None`:** Sent everywhere (cross-site embeds, third-party widgets). **Must** be paired with `Secure`, or browsers will reject it.

> **💡 Aha! #3: `HttpOnly` + `SameSite=Lax` + `Secure` is the gold standard for Auth**
> That combo protects your session token from being read by XSS (`HttpOnly`), sniffed on public Wi-Fi (`Secure`), and abused by most CSRF attacks (`SameSite=Lax`).

---

## 4. Lifetime & Scope: Session vs. Persistent

- **Session Cookie:** Omit `Max-Age` and `Expires`. The browser deletes it when the **browser** closes (note: _browser_, not just a single tab—and "Restore previous session" can keep it alive!).
- **Persistent Cookie:** Set `Max-Age=3600` (seconds) or `Expires=<HTTP-date>`. Survives browser restarts until the timer runs out.
- **`Domain` & `Path`:**
  - Omit `Domain` → locked to the exact host (e.g., `app.example.com`).
  - Set `Domain=example.com` → shared across `example.com`, `app.example.com`, `api.example.com`.

---

## 5. The 4KB Limit (And the Cookie Jar Cap)

Each cookie is capped at roughly **4,096 bytes (4KB)**—and that includes the name, value, _and_ all its attributes (`Path`, `Expires`, etc.).
Browsers also cap the total number of cookies per domain (usually ~50–180+). If you exceed it, the browser quietly evicts the oldest cookies.

> **⚠️ Gotcha: Cookies are NOT for storing user profiles or big JSON**
> Store a tiny opaque `session_id` in the cookie, and keep the actual user data on your server (Redis/DB).

---

## 6. When Should You Actually Use Cookies?

- **Authentication / Session IDs:** Always `HttpOnly; Secure; SameSite=Lax` (or `Strict`).
- **Server-Side Rendering (SSR) Preferences:** Theme (`dark`/`light`) or locale (`en`/`fa`) that the server needs to know _before_ sending HTML, avoiding a flash of wrong theme.
- **CSRF Tokens:** Double-submit cookie patterns.

---

## 7. Quick Comparison: Pick the Right Tool

| Feature                 | Cookies                         | `localStorage`          | `sessionStorage`          | `IndexedDB`             |
| :---------------------- | :------------------------------ | :---------------------- | :------------------------ | :---------------------- |
| **Lifetime**            | Until expiry (or browser close) | Forever (until cleared) | Until tab closes          | Forever (until cleared) |
| **Shared Across Tabs?** | Yes (same origin/domain)        | Yes (same origin)       | No (per-tab!)             | Yes (same origin)       |
| **Capacity**            | ~4 KB per cookie                | ~5–10 MB                | ~5–10 MB                  | Hundreds of MB+         |
| **Sent to Server?**     | **Yes (every HTTP req!)**       | No                      | No                        | No                      |
| **JS-Hidden Option?**   | **Yes (`HttpOnly`)**            | No                      | No                        | No                      |
| **Best For**            | Auth, SSR prefs                 | Theme, drafts, UI state | Wizards, tab state, OAuth | Offline apps, big data  |
