# Token Storage Trade-offs (Cookies vs `localStorage` vs In-Memory)

_(Subject: Security & Privacy)_

## 1. The Mental Model: Where Do You Keep Your House Key?

When a user logs in, your app receives a **token** (e.g., a JWT access token or session ID). Where you store it determines **who can steal it** and **how it gets sent**:

- **`localStorage` / `sessionStorage`:** Leaving the key **under the doormat**. Any JavaScript running on your page—including a malicious third-party script or an **XSS** payload—can pick it up and mail it to an attacker.
- **`HttpOnly` Cookie:** Putting the key in a **bank vault that only the browser's courier can open**. JavaScript (`document.cookie`) **cannot read it at all**, so XSS can't steal the raw token. However, the browser **automatically attaches it** to matching requests, which opens the door to **CSRF** unless you configure `SameSite`.
- **In-Memory (JS Variable / Angular Service):** Holding the key **in your hand**. It's invisible to `localStorage` inspection and immune to CSRF, and it **vanishes on page refresh**—which is great for security, but requires a silent refresh mechanism (usually via an `HttpOnly` refresh cookie) so the user doesn't get logged out on `F5`.

> **💡 Aha! #1: There is no "100% unhackable" storage—you are trading XSS risk against CSRF risk.**
>
> - `localStorage` = **Immune to CSRF**, **Vulnerable to XSS**.
> - `HttpOnly` Cookie = **Resistant to XSS token theft**, **Must defend against CSRF**.

---

## 2. The Three Options Under the Hood

### 1. `localStorage` (and `sessionStorage`)

- **How it works:** Stored as plain strings per origin. Your Angular `HttpInterceptorFn` reads it and attaches `Authorization: Bearer <token>`.
- **XSS Risk (High):** Any XSS vulnerability (e.g., unsanitized `innerHTML`, compromised npm package, malicious browser extension/script) can run `localStorage.getItem('token')` and exfiltrate it.
- **CSRF Risk (None):** Browsers never auto-send `localStorage` values on cross-site requests.
- **Privacy / Persistence:** `localStorage` persists across browser restarts until explicitly cleared.

### 2. `HttpOnly; Secure; SameSite` Cookies

- **How it works:** Set by the server via `Set-Cookie`. The browser stores it and automatically sends it on matching HTTP requests.
- **XSS Risk (Lower):** `HttpOnly` blocks `document.cookie`, so an attacker **cannot read/exfiltrate** the token. _(Note: if XSS exists, the attacker can still make authenticated `fetch()` calls *from* the victim's browser while they're on the page, but can't steal the long-lived token to use later.)_
- **CSRF Risk (Managed via `SameSite`):**
  - `SameSite=Lax` (default in modern browsers) or `SameSite=Strict` blocks cross-site `POST` requests from attaching the cookie.
  - Combine with CSRF tokens if you need `SameSite=None` (cross-site APIs).
- **Size Limit:** ~4 KB per cookie.

### 3. In-Memory (JavaScript / Angular Signal or Service)

- **How it works:** Stored in a private field or Angular `signal()` inside a root-provided `AuthService`.
- **XSS Risk (Medium-Low):** Harder to find than `localStorage.getItem('token')`, though a sophisticated XSS payload running in the same JS context could still intercept `fetch`/`XMLHttpRequest` or read the response when `/refresh` runs.
- **CSRF Risk (None):** Sent explicitly via `Authorization: Bearer <token>`.
- **UX Catch:** Wiped on page reload (`F5`) or new tab.

> **💡 Aha! #2: The Gold-Standard Hybrid Pattern.**
> Store the **short-lived Access Token (5–15 min) in memory**, and store the **long-lived Refresh Token in an `HttpOnly; Secure; SameSite=Lax` (or `Strict`) cookie** scoped to `/api/auth/refresh`.
>
> - On `F5` or new tab, Angular calls `/api/auth/refresh` on startup, gets a fresh access token into memory, and you're good to go.

---

## 3. Comparison Matrix

| Property                        | `localStorage` | `HttpOnly` Cookie            | In-Memory (JS/Angular)   |
| :------------------------------ | :------------- | :--------------------------- | :----------------------- |
| **Readable by JS (XSS theft)**  | Yes (Easy)     | **No** (`HttpOnly`)          | Only via runtime hooking |
| **Auto-sent by browser (CSRF)** | **No**         | Yes (mitigate w/ `SameSite`) | **No**                   |
| **Survives Page Reload (`F5`)** | Yes            | Yes                          | No (needs refresh flow)  |
| **Shared Across Tabs**          | Yes            | Yes                          | No (per-tab)             |
| **Max Size**                    | ~5–10 MB       | ~4 KB                        | RAM                      |

---

## 4. Angular Takeaway

In Angular:

1. **Never** put long-lived refresh tokens in `localStorage`.
2. **Prefer** the **In-Memory Access Token + `HttpOnly` Refresh Cookie** pattern, using `APP_INITIALIZER` (or `provideAppInitializer`) to silently fetch the access token on boot.
3. If you _must_ use cookies for everything, enforce **`HttpOnly`**, **`Secure`**, and **`SameSite=Lax`/`Strict`** on the backend, and use Angular's built-in `HttpClientXsrfModule` / `withXsrfConfiguration` if needed.
