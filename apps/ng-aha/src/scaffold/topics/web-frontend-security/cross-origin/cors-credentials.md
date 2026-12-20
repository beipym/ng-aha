# Credential Handling in CORS: Passing the House Keys

## 1. The Mental Model: Don't Shout "Free Keys for Everyone!"

Imagine you're at a party and someone asks to borrow your house keys (your session cookies).
- If they're just asking for a public flyer (`GET /menu`), you might say: *"Sure, `*` (anyone) can have one."*
- If they're asking for your **house keys** (`credentials: 'include'`), you **never** yell *"Sure, anyone (`*`) can take my keys!"* You look them in the eye, check their ID, and say: *"Okay, `https://app.example.com`, specifically YOU can hold my keys."*

That's **Credential Handling in CORS**. The moment cookies or browser-managed auth enter the chat, wildcards (`*`) are strictly banned.

---

## 2. What Counts as "Credentials"?

In the Fetch/CORS spec, "credentials" means **ambient authority** that the browser automatically attaches:
1. **Cookies** (session IDs, auth cookies)
2. **HTTP Authentication** (`Basic`, `Digest` cached by the browser)
3. **TLS Client Certificates**

> **💡 Aha! #1: `Authorization: Bearer <token>` is NOT a CORS "Credential"**
> If your Angular/React app manually attaches `Authorization: Bearer xyz` in JS, the browser doesn't consider that a "credential" for `withCredentials` purposes—it's just a custom header (which triggers a preflight `Access-Control-Allow-Headers: authorization`). `withCredentials` is specifically for **cookies**, HTTP auth, and client certs.

---

## 3. The Two-Key Turn: Client + Server Must Both Opt In

For cross-origin cookies to actually be sent *and* for JS to read the response, **both sides** must explicitly agree:

### Client Side (Browser)
By default, `fetch()` uses `credentials: 'same-origin'`—it **will not** send cookies cross-origin. You must opt in:

```javascript
// Fetch API
fetch('https://api.example.com/profile', {
  method: 'GET',
  credentials: 'include' // 👈 "Yes, attach cookies cross-origin!"
});

// Angular HttpClient / XHR
this.http.get('https://api.example.com/profile', {
  withCredentials: true // 👈 Same deal!
});
```

### Server Side (API)
The server must respond with **both**:
```http
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Credentials: true
Vary: Origin
```

---

## 4. The Strict Wildcard (`*`) Ban

If the client sends `credentials: 'include'`, and the server replies with:
```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true
```
**The browser will immediately block the response!**

Why? Because `Access-Control-Allow-Origin: *` means *"any random website on the internet can read this."* Combined with `Allow-Credentials: true`, any malicious site (`evil.com`) could make a credentialed request to `api.yourbank.com` and read your private data. The spec bans `*` outright when credentials are involved.

> **⚠️ Gotcha: Reflecting `Origin` Blindly = `*` in a Trench Coat**
> Some devs "fix" the `*` error by writing:
> ```javascript
> // 🚨 SECURITY VULNERABILITY!
> res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
> res.setHeader('Access-Control-Allow-Credentials', 'true');
> ```
> Congratulations, you just recreated `*` with credentials! Any `evil.com` can now steal authenticated responses. **Always** validate `req.headers.origin` against a strict allowlist before echoing it back!

> **⚠️ Gotcha: `SameSite=None; Secure` for Cross-Origin Cookies**
> Even if your CORS headers are 100% perfect, modern browsers default cookies to `SameSite=Lax`, which **blocks** them on cross-origin `fetch()`/`XHR` calls. For cross-origin cookies to even leave the browser, your `Set-Cookie` header must include:
> `Set-Cookie: session=abc; SameSite=None; Secure; HttpOnly`

> **💡 Aha! #2: `Access-Control-Allow-Headers` and `Allow-Methods` Also Ban `*` with Credentials**
> When `credentials: 'include'` is used, `*` in `Access-Control-Allow-Headers` or `Access-Control-Allow-Methods` is *also* treated literally (not as a wildcard). List them explicitly (e.g., `Authorization, Content-Type`).

---

## 5. Credential Modes at a Glance

| `credentials` Mode | Same-Origin Cookies Sent? | Cross-Origin Cookies Sent? | Server Needs `Allow-Credentials: true`? | `Allow-Origin: *` Allowed? |
| :--- | :--- | :--- | :--- | :--- |
| `'omit'` | ❌ No | ❌ No | ❌ No | ✅ Yes |
| `'same-origin'` *(default)* | ✅ Yes | ❌ No | ❌ No | ✅ Yes |
| `'include'` | ✅ Yes | ✅ Yes (if `SameSite=None; Secure`) | ✅ **Yes** | ❌ **BANNED** |
