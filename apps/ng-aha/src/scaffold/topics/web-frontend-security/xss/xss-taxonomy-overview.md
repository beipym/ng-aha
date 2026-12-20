# XSS Taxonomy — Quick-Look Cheatsheet

> **TL;DR:** XSS is when your browser mistakes **untrusted user data** for **executable code**. Same kitchen, poisoned recipe.

---

## The 3 Flavors

* **Stored (Persistent):** Payload lives in the **DB**. Every visitor gets hit. *(Worst)*
* **Reflected (Non-Persistent):** Payload lives in the **URL**, server echoes it back. Needs a victim to click a link.
* **DOM-Based:** Payload never touches the server. Your own JS reads a **Source** (`location.hash`) and shoves it into a **Sink** (`innerHTML`).

---

## Classic Traps

* **"`<script>` is blocked, we're safe!"** → Nope. `<img src=x onerror=...>`, `<svg onload=...>`, and `javascript:` URLs still party hard.
* **"Our WAF will catch it!"** → WAFs never see `#hash` fragments. DOM XSS laughs at WAFs.
* **Angular:** `{{ data }}` is safe. `bypassSecurityTrustHtml(userInput)` is a self-inflicted wound.

---

## 3-Line Survival Kit

1. Use `textContent` / `{{ }}`, **never** raw `innerHTML`.
2. Mark auth cookies `HttpOnly` (so `document.cookie` can't leak them).
3. Enforce a strict **CSP** (`script-src 'self'`).
