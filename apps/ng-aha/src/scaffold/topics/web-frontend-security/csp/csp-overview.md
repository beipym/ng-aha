### ⚡ Quick-Look Overview: Content Security Policy (CSP) & Defense-in-Depth

**The Mental Model:**
CSP is a **browser-enforced allowlist** delivered via an HTTP response header. Even if an attacker finds an XSS bug, a strict CSP blocks the injected script from executing or exfiltrating data.

1. **Core CSP Directives (What can load & run):**
   - `default-src 'self'`: Fallback rule for any resource type not explicitly listed.
   - `script-src`: Controls where JavaScript can load from and whether inline scripts/`eval` are allowed.
   - `style-src` / `img-src`: Restricts stylesheets and images (prevents CSS-based data exfiltration and tracking pixels).
   - `connect-src`: Restricts `fetch()`, `XHR`, `WebSocket`, and `sendBeacon()` destinations.
   - `object-src 'none'`: Blocks legacy plugins like Flash/Java.
   - `frame-ancestors 'none'` (or `'self'`): Prevents clickjacking by controlling who can embed your site in an `<iframe>`.

2. **Execution Hardening (Nonces & Hashes vs. Unsafe Flags):**
   - **Avoid `'unsafe-inline'` and `'unsafe-eval'`:** They defeat CSP's primary XSS protection by allowing injected `<script>` tags, inline event handlers (`onerror=...`), and `eval()`.
   - **Nonces (`'nonce-<random>'`):** A cryptographically random token generated _per request_ by the server; only `<script nonce="...">` tags with the matching token execute.
   - **Hashes (`'sha256-...'`):** Allows specific, static inline scripts by matching their exact cryptographic hash.

3. **CSP Reporting & Safe Rollout:**
   - **`Content-Security-Policy-Report-Only`:** Logs violations without blocking anything—essential for testing a strict policy in production before enforcing it.
   - **`report-to` (modern) / `report-uri` (legacy):** Sends JSON violation reports to a collector endpoint so you can catch broken third-party scripts or active attack attempts.

4. **Exfiltration Blocking (`connect-src`):**
   - Even if an attacker somehow runs code or injects a malicious script/CSS, a tight `connect-src` (allowing only your own API domains) blocks them from sending stolen tokens or user data to an attacker-controlled server.
