# CSRF Mechanics: State-Changing Requests via Ambient Browser Credentials

## 1. The Mental Model: The VIP Wristband & The Drunk Text

Imagine you're at an exclusive VIP club (`bank.com`). When you walk in and show your ID, the bouncer slaps a **glow-in-the-dark VIP wristband** on your wrist (your **session cookie**).

Now, you leave the club and wander into a sketchy alley (`evil.com`) to look at cat memes. While you're distracted, a pickpocket in the alley hands you a sealed envelope and says, *"Hey, toss this into that mail slot over there."* You toss it in.

Here's the catch: **your VIP wristband is still on your wrist.** The bouncer at `bank.com` sees the envelope arrive *with* your VIP wristband attached, assumes you meant to send it, and wires $10,000 to the pickpocket.

That's **Cross-Site Request Forgery (CSRF)** in a nutshell:
- The browser **automatically** attaches your ambient credentials (cookies, HTTP Basic Auth, client certs) to every matching request—even if a completely different website triggered it.
- The server can't tell the difference between *"Payam clicked Transfer"* and *"evil.com tricked Payam's browser into clicking Transfer."*

> **💡 Aha! #1: CSRF is a *write* problem, not a *read* problem.**
> The Same-Origin Policy (SOP) stops `evil.com` from **reading** the response from `bank.com`. It does **not** stop `evil.com` from **sending** the request in the first place. By the time the browser blocks `evil.com` from reading the receipt, the money is already gone.

---

## 2. Under the Hood: Why Browsers Are So Helpful (and Dangerous)

Browsers were built in the 90s to be helpful, stateless-ish document viewers. To make logins work across page loads, they invented **ambient authority**:

1. You log into `bank.com`. It responds with `Set-Cookie: session=abc123; HttpOnly; Secure`.
2. From that moment on, **every** request your browser makes to `bank.com`—whether from a link, an `<img>` tag, a `<form>`, or `fetch()`—automatically includes `Cookie: session=abc123`.
3. `HttpOnly`? Great for stopping XSS from stealing the cookie via `document.cookie`, **completely useless against CSRF**. The browser still attaches it!

### Classic Attack Vectors

#### A. The Sneaky `GET` (If your API mutates state on `GET`)
```html
<!-- On evil.com: -->
<img src="https://bank.com/transfer?to=hacker&amount=1000" width="0" height="0" />
<!-- Browser: "Ooh, an image! Better attach Payam's bank.com cookies!" -->
<!-- bank.com: 200 OK (Money transferred. Browser: "Wait, this isn't a PNG." Too late!) -->
```

#### B. The Auto-Submitting `<form>` (`POST` without CORS preflight)
```html
<!-- On evil.com: -->
<form id="pwn" action="https://bank.com/transfer" method="POST">
  <input type="hidden" name="to" value="hacker" />
  <input type="hidden" name="amount" value="1000" />
</form>
<script>
  document.getElementById('pwn').submit();
  // Fires immediately! No CORS preflight because it's a "simple" form POST.
</script>
```

> **⚠️ Gotcha: CORS does NOT stop `<form>` submissions!**
> Developers often think *"I didn't enable CORS, so I'm safe!"* Nope. CORS only governs `fetch()` / `XMLHttpRequest` **and** only triggers a preflight (`OPTIONS`) for non-simple requests. A standard HTML `<form>` with `application/x-www-form-urlencoded`, `multipart/form-data`, or `text/plain` sails right past CORS without asking permission.

---

## 3. The "Simple Request" Loophole & JSON APIs

If your endpoint expects `Content-Type: application/json`, you might think you're immune. Mostly yes—**if** your server strictly enforces it!

```javascript
// On evil.com:
fetch('https://bank.com/api/transfer', {
  method: 'POST',
  credentials: 'include', // Send cookies!
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ to: 'hacker', amount: 1000 })
});
// Browser: "Whoa, application/json isn't a simple content-type!
// Sending OPTIONS preflight first...
// bank.com didn't return Access-Control-Allow-Origin: https://evil.com.
// Request BLOCKED!"
```

> **⚠️ Gotcha: The `text/plain` JSON Trick**
> If `evil.com` sends a `fetch()` or `<form>` with `Content-Type: text/plain` and body `{"to":"hacker","amount":1000}`, **there is NO CORS preflight**. If your backend parses the body as JSON *without* checking the `Content-Type` header, congrats—you just got CSRF'd.

---

## 4. Defenses: How to Actually Stop It

### 1. `SameSite` Cookies (Your First Line of Defense)
Tell the browser when it's allowed to attach your VIP wristband:

- `SameSite=Strict`: Never send the cookie on cross-site requests. Even clicking a link from Google to `bank.com` won't send it (annoying for UX, great for admin panels).
- `SameSite=Lax` (Modern browser default): Send cookies on top-level `GET` navigations (clicking a link), **block** them on cross-site `POST` forms, `<img>`, and `fetch()`.
- `SameSite=None; Secure`: Always send (needed for cross-site embeds/iframes, zero CSRF protection).

> **💡 Aha! #2: `SameSite=Lax` isn't a silver bullet.**
> If your `GET` endpoints change state (don't do that!), `SameSite=Lax` still sends cookies on top-level `GET` navigations. Also, "same-site" means `evil.bank.com` and `bank.com` are the **same site** (eTLD+1). If a subdomain gets XSS'd, `SameSite` won't save you.

### 2. CSRF Tokens (Synchronizer Token Pattern)
The classic, battle-tested approach:
1. Server generates a random, unguessable token tied to the user's session.
2. Server embeds it in the HTML form or sends it in a readable cookie/header (e.g., Angular's `XSRF-TOKEN` cookie -> `X-XSRF-TOKEN` header).
3. `evil.com` **cannot read** the token because of the Same-Origin Policy, so it can't include it in the forged request.

### 3. Custom Request Headers (e.g., `X-Requested-With` or `X-XSRF-TOKEN`)
Any custom header forces a CORS `OPTIONS` preflight on cross-origin `fetch()`/`XHR` requests, and `<form>` tags **cannot** set custom headers at all.

### 4. `Origin` / `Referer` Header Validation
Check `req.headers.origin` on the server. If it's present and doesn't match `https://bank.com`, reject it. (Note: `Origin` is sent on all `POST` requests and CORS requests in modern browsers.)

---

## 5. Quick Comparison: CSRF Defenses

| Defense | Stops `<form>` POST? | Stops `GET` state-change? | Stops Subdomain XSS? | Effort / Notes |
| :--- | :---: | :---: | :---: | :--- |
| **`SameSite=Lax`** | ✅ Yes | ❌ No (top-level nav) | ❌ No | Zero code; browser default, but not enough alone. |
| **`SameSite=Strict`** | ✅ Yes | ✅ Yes | ❌ No | Breaks inbound links (user looks logged out). |
| **CSRF Token (`X-XSRF-TOKEN`)** | ✅ Yes | ⚠️ If token required | ❌ No | Gold standard for cookie-auth SPAs & SSR apps. |
| **Strict `application/json` + CORS** | ✅ Yes | ❌ No | ❌ No | Must strictly reject `text/plain` & form types. |
| **`Authorization: Bearer <jwt>`** | ✅ Yes | ✅ Yes | ✅ Yes* | Not ambient! Browser never auto-sends `Authorization` headers. |

*\*Note: If you store the JWT in `localStorage`, XSS can still steal it—but CSRF can't touch it.*
