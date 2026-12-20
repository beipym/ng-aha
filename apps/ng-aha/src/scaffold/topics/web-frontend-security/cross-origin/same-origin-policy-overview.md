# Same-Origin Policy (SOP) — Quick-Look Cheatsheet

> **Mental Model:** SOP is the browser's VIP bouncer. Different `(scheme, host, port)` = different booth. You can't read their stuff.

## 1. The Origin Tuple: `(scheme, host, port)`
Two URLs are **same-origin** *only* if all three match:
- `https://app.com` vs `https://app.com/dash` → ✅ Same
- `https://app.com` vs `http://app.com` → ❌ Different `scheme` (and `port`)
- `https://app.com` vs `https://api.app.com` → ❌ Different `host` (subdomains don't count!)
- `https://app.com` vs `https://app.com:8443` → ❌ Different `port`
- `null` origin vs `null` origin → ❌ Never same-origin

## 2. Read vs. Write Isolation
- **Cross-origin READ:** ❌ **Blocked** (`fetch()` response, `iframe.contentDocument`, `canvas.getImageData()`).
- **Cross-origin WRITE:** ✅ **Allowed** (`<form>` submit, `<img>` GET, simple `fetch()`—the server still gets hit even if JS throws a CORS error!).
- **💡 Aha!:** That's why CSRF exists. SOP hides the *response*, not the *request*.

## 3. Resource Embedding ("Look, Don't Touch")
| Resource | Allowed Cross-Origin? | The Catch |
| :--- | :--- | :--- |
| `<img>`, `<video>`, `<audio>` | ✅ Yes | Taints `<canvas>` if no CORS. |
| `<script>` (classic) | ✅ Yes | Can't read source; errors say `"Script error."` |
| `<script type="module">` | ⚠️ Needs CORS | Fails completely without `Access-Control-Allow-Origin`. |
| `<link rel="stylesheet">` | ✅ Yes | Can't read `sheet.cssRules` without CORS. |
| `@font-face` | ⚠️ Needs CORS | Won't render without CORS headers. |
| `<iframe>` | ✅ Yes (unless blocked) | No DOM access; blocked by `X-Frame-Options` / `CSP frame-ancestors`. |
