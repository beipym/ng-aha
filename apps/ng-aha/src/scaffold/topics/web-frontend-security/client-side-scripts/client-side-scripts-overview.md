### ⚡ Quick-Look Overview: Third-Party Dependencies, Supply Chain & Client-Side Script Risks

**The Mental Model:**
Your application's security is only as strong as the **third-party code running in its origin**. Any external script, npm package, or browser extension that executes in your page's context inherits full access to the DOM, cookies, storage, and user actions.

1. **Subresource Integrity (SRI):**
   - Adds a cryptographic hash (`integrity="sha384-..." crossorigin="anonymous"`) to `<script>` and `<link>` tags loaded from CDNs.
   - If the CDN is compromised or the file is tampered with in transit, the hash mismatches and the browser **refuses to execute** the resource.

2. **Supply Chain Vectors (npm & Prototype Pollution):**
   - **Compromised Packages:** Typosquatting, hijacked maintainer accounts, or malicious `postinstall` scripts can exfiltrate secrets during CI/CD or ship skimmers into your production bundle. Mitigate with lockfiles (`npm ci`), automated audits, and minimal dependency trees.
   - **Prototype Pollution:** Bugs in utility libraries (e.g., unsafe recursive `merge`/`clone` of `__proto__` or `constructor.prototype`) allow attackers to inject properties into `Object.prototype`, which can escalate into client-side XSS or logic bypasses.

3. **Browser Extension Threat Model:**
   - Extensions often run with elevated privileges and can inject scripts directly into your DOM, read/modify inputs, and scrape rendered data—**bypassing CSP and Same-Origin Policy**.
   - **Defense Reality:** You cannot block extensions from the DOM; instead, protect sensitive flows with server-side validation, short-lived tokens (`HttpOnly` cookies), and avoiding exposing raw secrets in the DOM.
