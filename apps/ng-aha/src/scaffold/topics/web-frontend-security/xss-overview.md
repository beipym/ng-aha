### ⚡ Quick-Look Overview: Cross-Site Scripting (XSS) & Execution Sinks

**The Mental Model:**
XSS happens when **untrusted data** (a _source_) reaches a **dangerous API** (a _sink_) without being safely encoded or sanitized for that specific context, causing the browser to execute it as code rather than render it as data.

1. **XSS Taxonomy (How the payload arrives):**
   - **Stored (Persistent):** Saved in a database/API and served to other users (e.g., malicious comment or profile bio).
   - **Reflected:** Bounced off the server in an immediate response (e.g., search query in a URL parameter echoed into HTML).
   - **DOM-based:** Entirely client-side—JavaScript reads an untrusted source (`location.search`, `hash`, `postMessage`) and writes it directly to a dangerous DOM sink without touching the server.

2. **Injection Sinks & Sources (Where execution happens):**
   - **Dangerous Sinks:** `innerHTML`, `outerHTML`, `document.write()`, `eval()`, `new Function()`, `setTimeout(string)`, and `javascript:` URLs in `href`/`src`.
   - **Safe Alternatives:** `textContent` / `innerText` (treats input strictly as plain text, never parses HTML), `setAttribute()` for safe attributes, and structured DOM creation (`createElement`).

3. **Framework Protections & Bypasses:**
   - **Auto-Escaping:** React (`{value}`) and Angular (`{{value}}`) escape text interpolations by default, preventing basic HTML injection.
   - **The Escape Hatches:** `dangerouslySetInnerHTML` (React) and `DomSanitizer.bypassSecurityTrustHtml()` (Angular) disable those protections. If you pass unsanitized user input—or even forget to validate `href="javascript:..."`—you reintroduce XSS.

4. **Defense-in-Depth (Trusted Types & Context-Aware Encoding):**
   - **Context-Aware Output Encoding:** HTML body, HTML attributes, JavaScript strings, and URLs each require different escaping rules; one-size-fits-all escaping fails.
   - **Trusted Types API:** Enforced via CSP (`require-trusted-types-for 'script'`), it locks down DOM sinks at the browser level so they **reject raw strings** and only accept objects created by an explicit, audited `TrustedTypePolicy` (e.g., wrapping DOMPurify).
