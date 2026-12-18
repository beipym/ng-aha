# Core CSP Directives — Quick-Look Cheatsheet

> **Mental Model:** CSP is the **bouncer's clipboard** you hand the browser in an HTTP header. If a script, image, or iframe isn't on the list, it doesn't get in.

## The 7 Core Directives at a Glance

1. **`default-src`** — The safety net. Fallback for fetch directives (`script-src`, `img-src`, etc.) if omitted.
   - *Trap:* Does **not** cover `frame-ancestors`, `base-uri`, or `form-action`.
2. **`script-src`** — The XSS bouncer. Controls JS files, `<script>`, `eval()`, and `onclick`.
   - *Trap:* Avoid `'unsafe-inline'`; use `'nonce-...'` or hashes.
3. **`connect-src`** — The outbound phone line. Controls `fetch()`, `XHR`, `WebSocket` (`wss://`), and `sendBeacon()`.
   - *Trap:* Forgetting `wss://` when your app uses WebSockets.
4. **`style-src`** — The wardrobe police. Controls CSS files, `<style>`, and `style="..."`.
   - *Trap:* Angular/UI libs inject runtime styles—use `CSP_NONCE` if you drop `'unsafe-inline'`.
5. **`img-src`** — The art gallery. Controls `<img>`, CSS `url()`, and favicons.
   - *Trap:* `'self'` doesn't include `data:` (needed for inline SVGs).
6. **`frame-ancestors`** — The anti-clickjacking shield. Controls who can `<iframe>` **your** site.
   - *Trap:* Ignored in `<meta>` tags—must be an HTTP header.
7. **`object-src`** — The legacy plugin killer (`<object>`, `<embed>`).
   - *Rule:* Always set `object-src 'none'`.

## Copy-Paste Starter Policy

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-YOUR_RANDOM_NONCE';
  style-src 'self' 'nonce-YOUR_RANDOM_NONCE';
  img-src 'self' data: https://cdn.example.com;
  connect-src 'self' https://api.example.com wss://realtime.example.com;
  frame-ancestors 'none';
  object-src 'none';
```
