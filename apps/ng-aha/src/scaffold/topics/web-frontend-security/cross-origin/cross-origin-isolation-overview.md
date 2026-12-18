# Modern Cross-Origin Isolation — Quick-Look Cheatsheet

> **Mental Model:** Post-Spectre, browsers locked away `SharedArrayBuffer`. To unlock it (`window.crossOriginIsolated === true`), your site must wear a 2-piece hazmat suit: **COOP + COEP**.

## 1. The 3 Headers
- **COOP (`Cross-Origin-Opener-Policy: same-origin`):** Set on HTML. Isolates your tab's process; severs `window.opener` for cross-origin popups.
- **COEP (`Cross-Origin-Embedder-Policy: require-corp`):** Set on HTML. Blocks any cross-origin `<img>`/`<script>`/`<iframe>` unless it has **CORP** or **CORS**. (Use `credentialless` to load no-cookie embeds without CORP.)
- **CORP (`Cross-Origin-Resource-Policy: cross-origin | same-site | same-origin`):** Set on *resources*. Tells browsers who is allowed to embed them.

## 2. Quick Gotchas
- **💡 Aha!:** You need **both** `COOP: same-origin` AND `COEP: require-corp` (or `credentialless`) to get `window.crossOriginIsolated === true`.
- **⚠️ Gotcha:** `COOP: same-origin` breaks OAuth popups (`window.opener` becomes `null`).
- **⚠️ Gotcha:** `COEP: require-corp` breaks third-party images/scripts that don't send `CORP: cross-origin` or CORS.
