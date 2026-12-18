# CORS Credential Handling — Quick-Look Cheatsheet

> **Mental Model:** Cookies are your house keys. You never yell "ANYONE (`*`) can have my keys!"—you name the exact origin.

## 1. The Two-Key Turn
- **Client:** `fetch(url, { credentials: 'include' })` or `withCredentials: true`
- **Server:**
  ```http
  Access-Control-Allow-Origin: https://app.example.com
  Access-Control-Allow-Credentials: true
  Vary: Origin
  ```

## 2. The Wildcard (`*`) Ban
- `Access-Control-Allow-Origin: *` + `Access-Control-Allow-Credentials: true` = 💥 **Browser blocks it.**
- **⚠️ Gotcha:** Never blindly echo `req.headers.origin` back—check it against an **allowlist** first!
- **⚠️ Gotcha:** Cross-origin cookies also need `SameSite=None; Secure` on `Set-Cookie`.
- **💡 Aha!:** Manual `Authorization: Bearer ...` headers aren't "credentials" here—they just need `Access-Control-Allow-Headers: authorization`.
