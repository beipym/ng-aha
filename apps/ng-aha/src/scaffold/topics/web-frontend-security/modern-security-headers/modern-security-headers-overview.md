### ⚡ Quick-Look Overview: Modern Browser Security Headers

**The Mental Model:**
HTTP security headers are **lightweight browser instructions** sent with every response. They close entire classes of transport, content-interpretation, privacy, and hardware-access attacks at the browser boundary—before your application code even runs.

1. **Transport Security (`Strict-Transport-Security` / HSTS):**
   - Forces the browser to connect **only over HTTPS** for a set duration (`max-age=31536000`), preventing SSL-stripping and downgrade attacks on subsequent visits.
   - `includeSubDomains`: Extends the rule to all subdomains.
   - `preload`: Opts your domain into browsers' hardcoded HSTS preload list so even the _very first_ visit is HTTPS-only.

2. **MIME Sniffing (`X-Content-Type-Options: nosniff`):**
   - Stops browsers from guessing ("sniffing") a file's type when the `Content-Type` header is missing or ambiguous.
   - Prevents attackers from uploading a disguised payload (e.g., an image or `.txt` file containing `<script>`) and tricking the browser into executing it as HTML or JavaScript.

3. **Referrer Leakage (`Referrer-Policy`):**
   - Controls how much of the current URL is sent in the `Referer` header when navigating to another site or loading external resources.
   - **`strict-origin-when-cross-origin`** (recommended default): Sends the full URL on same-origin requests, only the origin (`https://app.com`) on cross-origin HTTPS requests, and nothing on HTTPS-to-HTTP downgrades—preventing sensitive query params (like reset tokens) from leaking to third parties.

4. **Hardware & API Isolation (`Permissions-Policy`):**
   - Explicitly disables powerful browser features and hardware APIs (`camera=()`, `microphone=()`, `geolocation=()`, `payment=()`) for your page and any embedded `<iframe>`s.
   - Reduces blast radius: even if a third-party script or ad is compromised, it cannot silently request camera/mic/location access.
