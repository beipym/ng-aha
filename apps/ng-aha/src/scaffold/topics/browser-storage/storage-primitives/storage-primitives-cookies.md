## Cookies (HTTP vs JS-Accessible) [Core]

Cookies are small key-value pairs (~4 KiB per cookie, ~50–180 per domain) automatically attached by the browser to matching HTTP requests via the `Cookie` header.

### HTTP (`Set-Cookie`) vs JS-Accessible (`document.cookie`)

| Aspect               | HTTP `Set-Cookie`                                                   | JS `document.cookie`                  |
| :------------------- | :------------------------------------------------------------------ | :------------------------------------ |
| **Mechanism**        | HTTP response header                                                | Synchronous DOM getter/setter         |
| **`HttpOnly` flag**  | Supported (blocks JS access completely)                             | Cannot read or set `HttpOnly` cookies |
| **XSS Exposure**     | Protected if `HttpOnly` is set                                      | Fully exposed to XSS                  |
| **CSRF Exposure**    | Automatically sent on cross-site requests (mitigated by `SameSite`) | Same, if not `HttpOnly`               |
| **Network Overhead** | Sent on every matching HTTP request                                 | Sent on every matching HTTP request   |

### Critical Attributes

- **`HttpOnly`**: Prevents `document.cookie` from reading/modifying the cookie. Mandatory for session identifiers.
- **`Secure`**: Transmits the cookie only over HTTPS (or `localhost`).
- **`SameSite`**:
  - `Strict`: Never sent on cross-site requests (even following a link).
  - `Lax` (default in modern browsers): Sent on top-level `GET` navigations (e.g., clicking a link), blocked on cross-site subrequests (`fetch`, `<img>`, `<iframe>`, `POST` forms).
  - `None`: Sent on all cross-site requests; **requires `Secure`**.
- **`Domain` & `Path`**: Controls which hosts/paths receive the cookie. Omitting `Domain` creates a **host-only** cookie (more secure; subdomains cannot read it).
- **`Max-Age` / `Expires`**: Persistent cookie if set; session cookie if omitted.
- **`Partitioned` (CHIPS)**: Cookies Having Independent Partitioned State—scopes third-party cookies to the top-level site.

### Async Alternative: `CookieStore` API

Available in secure contexts (and Service Workers), `CookieStore` provides an async, Promise-based alternative to `document.cookie` (still cannot access `HttpOnly` cookies):

```ts
await cookieStore.set({ name: 'theme', value: 'dark', expires: Date.now() + 86400_000 });
const cookie = await cookieStore.get('theme');
cookieStore.addEventListener('change', (e) => console.log(e.changed, e.deleted));
```
