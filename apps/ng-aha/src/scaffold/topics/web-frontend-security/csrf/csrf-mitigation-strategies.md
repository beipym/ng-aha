# CSRF Mitigation Strategies: Secret Handshakes, Double-Submits & Preflight Traps

## 1. The Mental Model: The Bouncer's Secret Handshake

Remember how CSRF works: the browser automatically brings your **VIP wristband** (session cookie) to `bank.com`, even when `evil.com` shoves you through the door.

To stop this, the bouncer needs **proof that *you* actually intended to make the request**, not just that you happen to be wearing the wristband. There are three classic ways to do this:
1. **Synchronizer Token Pattern:** The bouncer writes a secret code on your hand *inside* the club, and you have to whisper it back at the VIP bar. (`evil.com` can't see your hand.)
2. **Double-Submit Cookie (Angular's Default):** The bouncer hands you a **public** ticket (`XSRF-TOKEN` cookie) AND asks you to copy its number onto a **custom** order slip (`X-XSRF-TOKEN` header). `evil.com` can't read your ticket, so it can't copy the number onto the slip.
3. **Custom Request Headers (Preflight Trap):** The bouncer says, *"I only accept orders written on neon-pink paper."* HTML `<form>` tags only have white paper, and `fetch()` has to ask the bouncer's permission (`OPTIONS` preflight) before using neon-pink paper.

---

## 2. Synchronizer Token Pattern (The Stateful Classic)

This is the OG defense for **Server-Side Rendered (SSR)** apps (Rails, Django, Express + EJS, etc.).

### How It Works Under the Hood
1. User logs in. Server generates a cryptographically random `csrfToken` and stores it **in the user's server-side session**.
2. Server embeds that token in every HTML `<form>` (or `<meta>` tag):
   ```html
   <form action="/transfer" method="POST">
     <input type="hidden" name="_csrf" value="9f8a7b6c5d4e..." />
     <input type="text" name="amount" value="100" />
   </form>
   ```
3. On `POST /transfer`, the server compares `req.body._csrf` with `req.session.csrfToken` using a **constant-time comparison** (`crypto.timingSafeEqual`).

> **💡 Aha! #1: Why can't `evil.com` just `fetch()` the form page and steal the token?**
> Because of the **Same-Origin Policy (SOP)**! `evil.com` can *send* a `GET` request to `bank.com/transfer-form`, but the browser blocks `evil.com`'s JavaScript from **reading** the HTML response. No read = no token = forged `POST` fails.

> **⚠️ Gotcha: Per-Request vs. Per-Session Tokens**
> Rotating the token on *every single request* sounds ultra-secure, until a user opens two tabs and clicks "Submit" in Tab 1—invalidating Tab 2's token. **Per-session tokens** are the sweet spot for almost every app.

---

## 3. Double-Submit Cookie Pattern (Angular's Default)

If you have a **stateless** backend (e.g., JWTs in cookies, microservices) and don't want to store CSRF tokens in Redis/memory, you use the **Double-Submit Cookie Pattern**.

### How Angular Does It Out of the Box
Angular's `HttpClient` has this built in!
1. Your backend sets a **non-`HttpOnly`** cookie named `XSRF-TOKEN` with a random value.
2. On every mutating request (`POST`, `PUT`, `DELETE`, `PATCH`) to a **relative** URL (same-origin), Angular's `HttpXsrfInterceptor` automatically:
   - Reads `document.cookie` for `XSRF-TOKEN`.
   - Copies it into the `X-XSRF-TOKEN` request header.
3. Your backend checks: `req.cookies['XSRF-TOKEN'] === req.headers['x-xsrf-token']`.

```typescript
// app.config.ts (Angular 15+)
import { provideHttpClient, withXsrfConfiguration } from '@angular/common/http';

export const appConfig = {
  providers: [
    provideHttpClient(
      // This is the default! Shown here so you can customize names if needed:
      withXsrfConfiguration({
        cookieName: 'XSRF-TOKEN',
        headerName: 'X-XSRF-TOKEN',
      })
    )
  ]
};
```

> **💡 Aha! #2: `XSRF-TOKEN` MUST NOT be `HttpOnly`!**
> If you mark `XSRF-TOKEN` as `HttpOnly`, Angular's JavaScript **cannot read it** to copy it into `X-XSRF-TOKEN`. Your session cookie should be `HttpOnly`; your `XSRF-TOKEN` cookie cannot be.

> **⚠️ Gotcha #1: Angular skips absolute URLs!**
> By default, Angular's `HttpXsrfInterceptor` **does not** attach `X-XSRF-TOKEN` to absolute URLs like `https://api.myapp.com/transfer`—only relative URLs like `/api/transfer`! (It doesn't want to leak your XSRF token to third-party APIs.) If your API is on a different subdomain, you'll need a proxy or a custom interceptor.

> **⚠️ Gotcha #2: The Subdomain Cookie-Tossing Trap**
> In naive Double-Submit, the server doesn't store the token—it just checks `cookie === header`. If an attacker compromises a sibling subdomain (`blog.bank.com`), they can **overwrite** `bank.com`'s `XSRF-TOKEN` cookie with their own value (`fake123`) and send `X-XSRF-TOKEN: fake123`!
> **Fix:** Sign the `XSRF-TOKEN` cookie with an **HMAC** tied to the user's session ID on the server.

---

## 4. Custom Request Headers (The Preflight Trap)

Even if you don't validate a random token, simply requiring a **custom header** (like `X-Requested-With: XMLHttpRequest` or `X-XSRF-TOKEN: 1`) is a surprisingly strong CSRF defense.

### Why It Works
1. **HTML `<form>` tags cannot set custom headers.** Period.
2. **Cross-origin `fetch()` / `XHR` with a custom header is NOT a "simple request."** The browser pauses and sends a **CORS preflight (`OPTIONS`)** request first:
   ```http
   OPTIONS /api/transfer HTTP/1.1
   Origin: https://evil.com
   Access-Control-Request-Method: POST
   Access-Control-Request-Headers: x-requested-with
   ```
3. Unless `bank.com` explicitly replies with `Access-Control-Allow-Origin: https://evil.com` **and** `Access-Control-Allow-Headers: x-requested-with`, the browser **aborts** the `POST` before it ever leaves the machine.

> **⚠️ Gotcha: Don't sabotage yourself with lazy CORS!**
> Never configure `Access-Control-Allow-Origin: *` alongside `Access-Control-Allow-Credentials: true` (browsers actually block this combo, so devs sometimes dynamically reflect `req.headers.origin` instead—which is even worse!). Reflecting arbitrary origins lets `evil.com` pass the preflight and defeat your custom header defense.

---

## 5. Comparison Table

| Strategy | Server State Needed? | Works with `<form>`? | Angular Support | Main Gotcha |
| :--- | :---: | :---: | :---: | :--- |
| **Synchronizer Token** | ✅ Yes (Session/Redis) | ✅ Yes (hidden input) | Manual | Multi-tab issues if rotated per-request. |
| **Double-Submit Cookie** | ❌ No (Stateless) | ❌ No (needs JS) | ✅ Built-in (`HttpClient`) | `XSRF-TOKEN` can't be `HttpOnly`; sign it to stop subdomain cookie-tossing. |
| **Custom Request Header** | ❌ No | ❌ No (needs JS) | ✅ Built-in / Interceptor | Broken if your CORS policy reflects arbitrary `Origin`s. |
