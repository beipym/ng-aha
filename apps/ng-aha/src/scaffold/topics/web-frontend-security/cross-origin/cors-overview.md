# CORS — Quick-Look Cheatsheet

> **Mental Model:** CORS is the VIP guest list a server hands to the browser's SOP bouncer: *"Yes, `app.com` is allowed to read my response."*

## 1. Simple vs. Preflight (`OPTIONS`)
- **Simple Request:** `GET` / `HEAD` / `POST` + basic headers + `Content-Type` is `text/plain`, `form-urlencoded`, or `multipart/form-data`.
  - **Behavior:** Browser sends it *immediately*, then hides the response if CORS fails.
- **Preflight Request:** Anything else (`DELETE`, `PUT`, `application/json`, `Authorization` header).
  - **Behavior:** Browser sends `OPTIONS` first. If it fails, the real request is **never sent**.

## 2. The Big CORS Headers
| Header | What It Does | Gotcha |
| :--- | :--- | :--- |
| `Access-Control-Allow-Origin` | Exact origin (`https://app.com`) or `*` | **No comma-separated lists!** Echo 1 origin + `Vary: Origin`. |
| `Access-Control-Allow-Methods` | Methods allowed (`GET, POST, DELETE`) | Only used in preflight responses. |
| `Access-Control-Allow-Headers` | Custom headers allowed (`Authorization`) | Must match `Access-Control-Request-Headers`. |
| `Access-Control-Allow-Credentials` | `true` to allow cookies | **Cannot** be used with `Allow-Origin: *`! |
| `Access-Control-Max-Age` | Seconds to cache `OPTIONS` preflight | Saves a round-trip per API call. |

## 3. Classic Dev Traps
- **💡 Aha!:** `curl` and Postman ignore CORS—it's strictly a browser-enforced rule.
- **⚠️ Gotcha:** `credentials: 'include'` + `Access-Control-Allow-Origin: *` = instant browser error.
