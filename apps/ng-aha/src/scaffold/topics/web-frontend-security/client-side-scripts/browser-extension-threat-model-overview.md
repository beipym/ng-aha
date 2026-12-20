# Browser Extension Threat Model — Overview 🕵️‍♂️🧩

> **TL;DR:** A browser extension with `<all_urls>` is like a roommate with a master key to every room in your house. Your website's Same-Origin Policy and `HttpOnly` cookies won't stop them from reading your screen or swapping your bank's routing number.

---

## 🗺️ The 3 Worlds of an Extension
1. **Main World (Your Page):** `window`, `document`, your app's JS.
2. **Isolated World (Content Script):** Shares the **DOM** with your page, but has a separate `window`.
3. **Background Service Worker:** Has superpower APIs (`chrome.cookies`, CORS-free `fetch()`).

---

## ⚔️ The 2 Main Vectors
- **DOM Scraping (Silent Reader):** Content script uses `querySelector` or `MutationObserver` to read passwords, 2FA codes, or PII straight off the rendered page.
- **DOM Injection (The Puppeteer):** Content script injects fake "Session Expired" modals, swaps crypto/bank addresses, or injects a `<script>` into the Main World to hook `window.fetch` and steal auth headers.

---

## 💡 Quick "Aha!" Rules
- **CSP ≠ Extension Shield:** Content scripts in the Isolated World ignore your page's Content Security Policy.
- **`HttpOnly` ≠ Safe:** Extensions can't read `HttpOnly` via `document.cookie`, *but* they can hook `fetch()` responses or call `chrome.cookies.getAll()`.
- **Auto-Update Trap:** A legit extension sold to a shady buyer silently auto-updates to malware without re-prompting for permissions.

---

## 🛡️ Panic vs. Chill Checklist
| Role | Action |
| :--- | :--- |
| **User** | Set extension site access to **"On click"** instead of **"On all sites"**. |
| **User** | Use a **zero-extension browser profile** for banking & admin panels. |
| **Dev** | Require **WebAuthn / Passkeys** for high-risk actions (extensions can't forge hardware sigs). |
| **Dev** | Mask secrets in the DOM by default; never store raw secrets in `window`. |
