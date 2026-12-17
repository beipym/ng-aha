# Backend-for-Frontend (BFF) Pattern

_(Subject: Security & Privacy)_

## 1. The Mental Model: The Valet at the Front Door

Normally, an Angular SPA talks directly to your microservices or OAuth/OIDC provider—meaning the browser has to hold **access tokens** and **refresh tokens** in `localStorage`, cookies, or memory.

With the **Backend-for-Frontend (BFF)** pattern, you put a **thin, dedicated server** right in front of your Angular app (on the same origin, e.g. `app.example.com/bff/...`):

- **Your Angular app** never touches OAuth tokens at all. It only holds an **`HttpOnly; Secure; SameSite=Lax` session cookie**.
- **The BFF (The Valet)** holds the real OAuth `access_token` and `refresh_token` **on the server** (in Redis or an encrypted session store), attaches `Authorization: Bearer <token>` when forwarding requests to downstream APIs, and handles token refresh silently.

> **💡 Aha! #1: The safest place to store a token in the browser is _nowhere_.**
> BFF moves all sensitive tokens **off the browser entirely**. Even if an attacker finds an XSS bug in your Angular app, there is **no `access_token` or `refresh_token` in `localStorage`, `IndexedDB`, or JS memory to steal**.

---

## 2. How the BFF Flow Works

```text
[Angular SPA]  <-- (HttpOnly Session Cookie) -->  [BFF Server]  <-- (Bearer JWT) -->  [Microservices / APIs]
```

1. **Login:** Angular redirects to `/bff/login`. The BFF runs the OAuth2/OIDC Authorization Code + PKCE flow with your Identity Provider (Keycloak, Auth0, etc.).
2. **Session Creation:** The BFF receives the `access_token` and `refresh_token`, stores them **server-side** (e.g., Redis), and sets a **`__Host-session`** cookie (`HttpOnly; Secure; SameSite=Lax; Path=/`) on the browser.
3. **API Calls:** Angular calls `/bff/api/orders` using standard `HttpClient` (`withCredentials: true` if needed, though same-origin sends cookies automatically).
4. **Proxy & Refresh:** The BFF reads the session cookie, looks up the `access_token` in Redis (refreshing it if expired), attaches `Authorization: Bearer <access_token>`, and proxies the request to `orders-service`.

---

## 3. Why BFF Solves Both Security & Architecture Pain

### 1. Eliminates Token Theft via XSS

- No tokens in `localStorage`, `sessionStorage`, or JS memory.
- The `HttpOnly` session cookie cannot be read by `document.cookie`.

### 2. Simplifies Angular Auth Code

- No `OAuthService`, no PKCE state machines in the browser, no `navigator.locks` token-refresh race conditions in Angular.
- Angular just calls `/bff/me` on boot to check if the user is logged in.

### 3. API Aggregation & Payload Shaping

- The BFF can combine 3 microservice calls into 1 response tailored for your Angular view, reducing round-trips and hiding internal service URLs.

> **💡 Aha! #2: BFF still needs CSRF protection.**
> Because the browser automatically sends the `HttpOnly` session cookie, your BFF **must** enforce `SameSite=Lax` (or `Strict`) and/or an anti-CSRF header (e.g., `X-XSRF-TOKEN` or a custom header like `X-Requested-With: XMLHttpRequest`).

---

## 4. Trade-offs: When Is BFF Overkill?

| Factor             | Direct SPA (In-Memory + Refresh Cookie) | BFF Pattern                                          |
| :----------------- | :-------------------------------------- | :--------------------------------------------------- |
| **Token Exposure** | Access token in JS memory               | **Zero tokens in browser**                           |
| **Infrastructure** | Static CDN (S3/Cloudflare)              | Requires a stateful/Redis BFF server                 |
| **Latency**        | Direct to API                           | +1 hop through BFF                                   |
| **Best For**       | Simple apps, static hosting             | High-security apps (fintech, enterprise, healthcare) |

---

## 5. Summary

- **BFF** keeps OAuth/JWT tokens **100% server-side** and gives the browser only an **`HttpOnly; Secure; SameSite=Lax`** session cookie.
- It removes token-storage headaches (`localStorage` vs memory) and multi-tab refresh races from your Angular app.
- You trade **static-only hosting** for **maximum browser security** and cleaner frontend code.
