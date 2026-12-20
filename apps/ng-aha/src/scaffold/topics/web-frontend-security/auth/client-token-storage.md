# Client Token Storage Architecture: In-Memory vs. HttpOnly Cookies

## 1. The Mental Model: The VIP Wristband vs. The Sealed Armored Envelope

Imagine you're at an exclusive tech conference (your web app) and you need to prove you're allowed into the VIP lounge (your protected API).

* **In-Memory Token (JavaScript variable / Angular Signal / NgRx Store):** You're holding a **paper VIP wristband in your bare hand**. It's super fast to flash at the bouncer (`Authorization: Bearer ...`), and if you leave the building (close/refresh the tab), it disintegrates into thin air. The catch? If a pickpocket (an XSS script) slips into your pocket, they can grab it right out of your hand.
* **HttpOnly, Secure, SameSite Cookie:** The bouncer puts your VIP pass inside a **locked, tamper-proof diplomatic pouch** and staples it to your jacket. You (JavaScript) literally cannot open it, read it, or even see what's inside (`document.cookie` returns nothing for it). Every time you walk up to the VIP door (make an HTTP request to that origin), the browser's security guard automatically hands the pouch over for you.

> **💡 Aha! #1: Neither is "100% immune" to XSS.**
> Everyone says *"Use HttpOnly cookies so XSS can't steal your token!"* True—XSS can't *read* an `HttpOnly` cookie. **However**, if an attacker has XSS running in your app, they don't *need* to steal the token! They can just use `fetch('/api/transfer-money', { credentials: 'include' })` right from your browser, and the browser will happily attach the `HttpOnly` cookie for them. `HttpOnly` prevents **token exfiltration** (stealing it to use later on another machine), not **in-session abuse**.

---

## 2. In-Memory Tokens: Fast, Ephemeral, and Amnesiac

Storing your access token in a plain JS variable, a Closure, or an Angular `signal<string | null>(null)` means it lives strictly in RAM for the lifetime of that browser tab.

### How It Works Under the Hood
```typescript
// auth-token.service.ts
@Injectable({ providedIn: 'root' })
export class AuthTokenService {
  // Lives ONLY in JS heap memory. Refresh the page? Poof. Gone.
  private accessToken = signal<string | null>(null);

  setToken(token: string) {
    this.accessToken.set(token);
  }

  getToken(): string | null {
    return this.accessToken();
  }
}
```

And you attach it manually via an HTTP interceptor:
```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthTokenService).getToken();

  if (!token) return next(req);

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    })
  );
};
```

### The Good, The Bad, and The Ugly
* **✅ Zero CSRF Risk:** Because the browser *never* automatically attaches `Authorization: Bearer ...` headers, a malicious site (`evil.com`) making a cross-site request to your API won't have the token.
* **✅ Clean Multi-Domain / Microservice Support:** Need to send the token to `api.partner.com` or `cdn.myapp.com`? Easy—just attach the header.
* **❌ Page Refresh = Instant Amnesia:** Hit `F5` or open a link in a new tab (`target="_blank"`), and your in-memory token is wiped. Users hate logging in every time they refresh.

> **⚠️ Gotcha: Don't "fix" amnesia with `localStorage`!**
> Reaching for `localStorage.setItem('token', jwt)` to survive page refreshes is the classic dev trap. `localStorage` is synchronous, shared across tabs, and **wide open to any third-party script** (analytics, ads, compromised npm packages) via `localStorage.getItem('token')`.

---

## 3. HttpOnly, Secure, SameSite Cookies: The Browser's Vault

Instead of handing the token to your JavaScript, the server sets it via the `Set-Cookie` response header:

```http
Set-Cookie: refresh_token=eyJhbGciOi...; HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh; Max-Age=604800
```

Let's decode those flags—every single one matters:
1. **`HttpOnly`**: `document.cookie` cannot see or touch this cookie. Period.
2. **`Secure`**: Only sent over `HTTPS` (never plain `HTTP`, except `localhost` in modern browsers).
3. **`SameSite=Strict` (or `Lax`)**: Controls whether the cookie is sent on cross-site requests (your primary defense against CSRF).
   * `Strict`: Never sent on cross-site requests (even clicking a link from Google to your app won't send it on the initial navigation!).
   * `Lax` (modern browser default): Sent on top-level `GET` navigations (like clicking a link), but **blocked** on cross-site `POST`, `fetch`, or `<img>` requests.
4. **`Path=/api/auth/refresh`**: Limits *which* endpoints even receive the cookie, reducing its exposure surface.

### How It Works in Your Frontend Code
```typescript
// You don't touch the token at all. You just tell the browser: "include credentials".
this.http.post('/api/auth/refresh', {}, { withCredentials: true }).subscribe({
  next: (res: { accessToken: string }) => {
    // Boom! Server read the HttpOnly cookie and handed back a short-lived in-memory access token.
    this.authTokenService.setToken(res.accessToken);
  }
});
```

> **💡 Aha! #2: `withCredentials: true` is required for cross-origin, AND watch out for CORS!**
> If your frontend is on `app.example.com` and your API is on `api.example.com`, you **must** set `withCredentials: true` (or `credentials: 'include'` in `fetch`). On the backend, `Access-Control-Allow-Origin: *` is **illegal** with credentials—you must echo the exact origin and set `Access-Control-Allow-Credentials: true`.

> **⚠️ Gotcha: Cookie Size & Bandwidth Tax**
> Cookies are capped at ~4KB and are **automatically sent on every matching request**. If you stuff a huge JWT into a cookie with `Path=/`, every tiny image, CSS, or API call drags that JWT along for the ride.

---

## 4. The Gold-Standard Hybrid Architecture (Best of Both Worlds)

In production SPAs (Angular, React, etc.), you rarely pick *just one*. You combine them:

1. **Short-lived Access Token (5–15 mins) → In-Memory.**
   * Fast, stateless, works across microservices, zero CSRF risk.
2. **Long-lived Refresh Token (7–30 days) → `HttpOnly`, `Secure`, `SameSite=Lax/Strict` Cookie (scoped to `/api/auth/refresh`).**
   * Survives page refreshes and new tabs!
   * When the app boots (`APP_INITIALIZER` in Angular) or when an API returns `401 Unauthorized`, the frontend silently hits `/api/auth/refresh` with `withCredentials: true` to get a fresh in-memory access token.

```
[Page Refresh] ──> In-memory token is null
       │
       ▼
[App Boot / 401] ──> POST /api/auth/refresh (withCredentials: true)
       │
       ▼ (Browser automatically attaches HttpOnly refresh_token cookie)
[Auth Server] ──> Validates cookie ──> Returns new short-lived accessToken
       │
       ▼
[Frontend] ──> Stores accessToken in memory (Signal/Store) ──> User stays logged in!
```

---

## 5. Quick Comparison Table

| Feature | In-Memory Token | `HttpOnly; Secure; SameSite` Cookie | Hybrid (Access in Memory + Refresh in Cookie) |
| :--- | :--- | :--- | :--- |
| **XSS Token Theft** | Vulnerable (readable by JS) | **Immune** (JS cannot read it) | **Best** (Refresh is safe; Access is short-lived) |
| **CSRF Risk** | **Zero** (manual header) | Low with `SameSite=Lax/Strict` | **Zero** on API calls; low on refresh |
| **Survives Page Refresh** | ❌ No | ✅ Yes | ✅ Yes (via silent refresh) |
| **Multi-Tab Sync** | ❌ No (per-tab RAM) | ✅ Yes (shared cookie jar) | ✅ Yes (each tab refreshes on boot) |
| **Cross-Domain APIs** | ✅ Easy (`Bearer` header) | ⚠️ Tricky (CORS + `SameSite=None`) | ✅ Easy (Access token uses `Bearer`) |
| **Bandwidth Overhead** | Only when attached | Sent on every matching request | Minimal (Refresh cookie scoped to `/refresh`) |
