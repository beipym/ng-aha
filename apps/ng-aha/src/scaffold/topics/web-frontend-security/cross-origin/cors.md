# Cross-Origin Resource Sharing (CORS): The VIP Guest List

## 1. The Mental Model: Calling the Other Booth's Host

Remember the **Same-Origin Policy (SOP)** bouncer? By default, he blocks `app.example.com` from reading anything from `api.example.com`.

**CORS** is the **VIP Guest List** that `api.example.com` hands to the bouncer.
It's the server saying: *"Hey bouncer, if `app.example.com` asks to read my response, let them. Everyone else? Still blocked."*

Crucial detail: **CORS is enforced by the browser, NOT the server.** Your server can't "stop" `curl` or Postman with CORS—CORS is purely the browser asking the server for permission before handing the response to your JavaScript.

---

## 2. Simple Requests vs. Preflight (`OPTIONS`) Requests

Not all cross-origin requests are treated equally. The browser splits them into two buckets:

### A. "Simple" Requests (Shoot First, Ask Questions Later)
A request is **simple** only if it meets *all* of these boringly strict rules:
1. **Method** is `GET`, `HEAD`, or `POST`.
2. **Headers** are only CORS-safelisted ones (`Accept`, `Accept-Language`, `Content-Language`, `Content-Type`).
3. **`Content-Type`** is strictly one of:
   - `application/x-www-form-urlencoded`
   - `multipart/form-data`
   - `text/plain`

If it's simple, the browser **sends the request immediately** with an `Origin: https://app.example.com` header, then checks if the response has `Access-Control-Allow-Origin`.

```javascript
// Simple request: browser sends POST right away!
fetch('https://api.example.com/ping', {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain' },
  body: 'hello'
});
// If server doesn't return Access-Control-Allow-Origin:
// 💥 JS throws TypeError: Failed to fetch
// 😱 BUT the server ALREADY received and processed the POST!
```

### B. "Preflight" Requests (Knock Before Entering)
The moment you do anything "fancy"—like sending `Content-Type: application/json`, adding an `Authorization: Bearer ...` header, or using `PUT`/`DELETE`/`PATCH`—the browser pauses and sends an **`OPTIONS` preflight** request *first*.

```http
# 1. Browser knocks on the door:
OPTIONS /users/42 HTTP/1.1
Host: api.example.com
Origin: https://app.example.com
Access-Control-Request-Method: DELETE
Access-Control-Request-Headers: authorization, content-type
```

```http
# 2. Server checks the guest list and replies:
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS
Access-Control-Allow-Headers: authorization, content-type
Access-Control-Max-Age: 86400
```

Only if the preflight passes does the browser send the actual `DELETE` request.

> **💡 Aha! #1: Why `application/json` Triggers Preflight**
> HTML `<form>` tags have been able to send `application/x-www-form-urlencoded` and `text/plain` since 1995, so servers already had to deal with them. They could *never* send `application/json` or `DELETE`—so browsers protect legacy servers by requiring a preflight first.

---

## 3. The Core CORS Headers (Cheat Sheet)

- **`Access-Control-Allow-Origin`:** Who is allowed to read the response?
  - Either a **single exact origin** (`https://app.example.com`) or `*` (anyone).
  - **⚠️ Gotcha:** You **cannot** put multiple origins separated by commas (`https://a.com, https://b.com` is invalid!). Your server must read the incoming `Origin` header, check it against an allowlist, and echo back *that one* origin (plus `Vary: Origin` so CDNs don't cache the wrong one!).
- **`Access-Control-Allow-Methods`:** Which HTTP methods are allowed on preflight (e.g., `GET, POST, PUT, DELETE`).
- **`Access-Control-Allow-Headers`:** Which custom headers (like `Authorization`, `X-Request-Id`) the client is allowed to send.
- **`Access-Control-Allow-Credentials: true`:** Required if the client sends cookies or HTTP auth (`credentials: 'include'` / `withCredentials: true`).
- **`Access-Control-Max-Age`:** How many seconds the browser can cache the preflight `OPTIONS` response (saves a round-trip on every API call!).

> **⚠️ Gotcha: The Wildcard + Credentials Trap**
> If your request includes cookies (`credentials: 'include'`), the server **cannot** respond with `Access-Control-Allow-Origin: *`. The browser will reject it! It *must* echo the exact origin (e.g., `https://app.example.com`) AND include `Access-Control-Allow-Credentials: true`.

> **💡 Aha! #2: `curl` Doesn't Care About CORS**
> Ever wondered why an endpoint works in Postman/`curl` but fails in Chrome? Because `curl` isn't a browser—it doesn't have an SOP bouncer. CORS headers are just text to `curl`.

---

## 4. Simple vs. Preflight at a Glance

| Feature | Simple Request | Preflighted Request |
| :--- | :--- | :--- |
| **Allowed Methods** | `GET`, `HEAD`, `POST` | Any (`PUT`, `DELETE`, `PATCH`, etc.) |
| **`Content-Type`** | `text/plain`, `form-urlencoded`, `multipart/form-data` | `application/json`, `application/xml`, etc. |
| **Custom Headers** | None (only safelisted headers) | `Authorization`, `X-*`, etc. |
| **Extra Round-Trip?** | No (1 request) | Yes (`OPTIONS` + actual request, unless cached via `Max-Age`) |
| **If Server Lacks CORS** | Request **still hits server**; browser hides response | Actual request is **never sent** |
