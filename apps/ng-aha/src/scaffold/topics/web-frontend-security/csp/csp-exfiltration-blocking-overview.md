# Exfiltration Blocking (`connect-src`) — Quick-Look Cheatsheet

> **Mental Model:** `connect-src` is the **outbound phone line** lock. Even if a compromised npm package or XSS payload sneaks inside, it can't `fetch()` your users' tokens out to `evil.com`.

## What `connect-src` Blocks
- `fetch()` & `XMLHttpRequest`
- `WebSocket` (`ws://` / `wss://`)
- `EventSource` (SSE)
- `navigator.sendBeacon()` & `<a ping="...">`

## Classic Traps
1. **`'self'` ≠ `wss://` or subdomains.** `https://api.myapp.com` and `wss://app.myapp.com` must be listed explicitly.
2. **Never use `connect-src 'self' https:`** — allowing all `https:` domains defeats exfiltration blocking.
3. **`connect-src` doesn't block `<img>` or `<form>` leaks!** Pair it with tight `img-src` and `form-action 'self'`.

## Copy-Paste Hardened Exfiltration Policy

```http
Content-Security-Policy:
  default-src 'self';
  connect-src 'self' https://api.myapp.com wss://ws.myapp.com;
  img-src 'self' data: https://cdn.myapp.com;
  form-action 'self';
```
