### ⚡ Quick-Look Overview: Framing, UI Redress & Clickjacking

**The Mental Model:**
Clickjacking (UI Redressing) tricks a user into clicking something different from what they perceive. By embedding your authenticated app inside an invisible `<iframe>` layered over a decoy page, an attacker hijacks the user's genuine clicks to perform unintended actions.

1. **Clickjacking Mechanics (Transparent Overlays & Target Manipulation):**
   - The attacker loads your site (e.g., a "Delete Account" or "Confirm Transfer" page) inside an `<iframe>` with `opacity: 0` and `z-index` on top.
   - Beneath it sits a harmless-looking decoy (e.g., a "Claim Prize" button) aligned directly under the hidden target button.
   - Because the user's session cookies are sent inside the iframe, their click executes the real action on your site without their knowledge.

2. **Defense Directives (Controlling Who Can Frame You):**
   - **Modern Standard — CSP `frame-ancestors`:**
     - `Content-Security-Policy: frame-ancestors 'none'` — Blocks _all_ framing (strongest, recommended default).
     - `frame-ancestors 'self'` — Allows framing only by your own origin.
     - `frame-ancestors https://trusted.com` — Allows specific partner origins (supports multiple origins, unlike `X-Frame-Options`).
   - **Legacy Fallback — `X-Frame-Options`:**
     - `DENY` (blocks all framing) or `SAMEORIGIN` (same-origin only). Keep it alongside `frame-ancestors` for older browser compatibility, but note that `frame-ancestors` takes precedence in modern browsers.
