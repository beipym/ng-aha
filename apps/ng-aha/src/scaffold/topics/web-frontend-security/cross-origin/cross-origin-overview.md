### ⚡ Quick-Look Overview: Cross-Origin Security, SOP, and CORS Mechanics

**The Mental Model:**
The **Same-Origin Policy (SOP)** is the browser's default security boundary: it isolates origins so one site can't read another site's data. **CORS** is a server-controlled opt-in mechanism that safely relaxes SOP for specific cross-origin APIs, while **Cross-Origin Isolation (COOP/COEP/CORP)** tightens process boundaries against side-channel attacks.

1. **Same-Origin Policy (SOP):**
   - **Origin Tuple:** Defined strictly by `(scheme, host, port)` — e.g., `https://app.com:443` vs. `http://app.com` or `https://api.app.com` are _cross-origin_.
   - **Read vs. Write Isolation:** Cross-origin **writes** (form submits, links) and **embeds** (`<img>`, `<script>`, `<iframe>`) are generally allowed by default, but cross-origin **reads** (`fetch()`, `XHR`, reading another iframe's DOM) are blocked.

2. **Cross-Origin Resource Sharing (CORS):**
   - **Simple vs. Preflight (`OPTIONS`):** Simple requests (`GET`/`POST` with standard headers) are sent immediately and the browser checks the response headers. Non-simple requests (e.g., `PUT`/`DELETE`, `application/json`, or custom headers like `Authorization`) trigger an `OPTIONS` **preflight** first to ask the server for permission.
   - **Core Headers:** `Access-Control-Allow-Origin` (who can read), `Access-Control-Allow-Methods` (allowed HTTP verbs), and `Access-Control-Allow-Headers` (allowed custom headers).

3. **Credential Handling in CORS:**
   - To include cookies or HTTP auth in cross-origin `fetch()`/`XHR` (`credentials: 'include'`), the server must respond with `Access-Control-Allow-Credentials: true`.
   - **Strict Wildcard Ban:** When credentials are allowed, `Access-Control-Allow-Origin: *` is **forbidden** by the browser—the server must echo a specific, validated origin (and include `Vary: Origin` for caching).

4. **Modern Cross-Origin Isolation (Spectre Mitigation & `SharedArrayBuffer`):**
   - **COOP (`Cross-Origin-Opener-Policy: same-origin`):** Isolates your top-level window from cross-origin popups (`window.opener` is severed).
   - **COEP (`Cross-Origin-Embedder-Policy: require-corp`):** Prevents your page from loading any cross-origin resource unless it explicitly opts in via CORS or CORP.
   - **CORP (`Cross-Origin-Resource-Policy: same-origin` / `cross-origin`):** Lets a server declare who is allowed to embed its resources (images, scripts), blocking unauthorized cross-origin reads.
