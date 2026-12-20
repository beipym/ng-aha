# Same-Origin Policy (SOP): The Browser's VIP Bouncer

## 1. The Mental Model: A Nightclub with Very Specific Glasses

Imagine your browser is a high-end nightclub, and every website tab is a VIP booth.

The **Same-Origin Policy (SOP)** is the bouncer standing between booths. He doesn't care *who* you are, what your vibes are, or how nice your jacket is—he only checks **three things** on your wristband:
1. **How did you get in?** (`scheme` — e.g., `https`)
2. **Which building are you in?** (`host` — e.g., `app.example.com`)
3. **Which door did you use?** (`port` — e.g., `443`)

If all three match, you're in the same booth: you can read each other's drinks, pass notes, and rifle through each other's pockets. If *even one* differs—say, `http` instead of `https`, or `api.example.com` instead of `app.example.com`—the bouncer steps in: *"Sorry pal, different booth. You can't read their stuff."*

---

## 2. The Origin Tuple: `(scheme, host, port)`

In the browser's eyes, an **origin** is strictly a 3-tuple:

```text
Origin = (scheme, host, port)
```

Let's test your instincts against `https://shop.example.com:443/cart`:

| URL | Same Origin? | Why? |
| :--- | :--- | :--- |
| `https://shop.example.com/checkout` | ✅ **Yes** | Same scheme (`https`), host (`shop.example.com`), and implicit port (`443`). |
| `https://shop.example.com:443/about` | ✅ **Yes** | Explicit `:443` matches default `https` port `443`. |
| `http://shop.example.com/cart` | ❌ **No** | Different `scheme` (`http` vs `https`) *and* different default `port` (`80` vs `443`). |
| `https://api.shop.example.com/cart` | ❌ **No** | Different `host` (`api.shop.example.com` vs `shop.example.com`). Subdomains are **not** same-origin! |
| `https://shop.example.com:8443/cart` | ❌ **No** | Different `port` (`8443` vs `443`). |

> **💡 Aha! #1: Paths and Query Params Don't Matter**
> `/admin` and `/public?id=1` on the same `(scheme, host, port)` share the **exact same origin**. SOP is not a per-route permission system—if an attacker gets XSS on `/blog`, they can read `/bank-account` on the same origin.

> **⚠️ Gotcha: Opaque (`null`) Origins**
> Some things don't have a real `(scheme, host, port)`—like `data:` URLs, `blob:` URLs (sometimes), `file://` pages, or `<iframe sandbox>` without `allow-same-origin`. Their origin serializes to `"null"`.
> **Plot twist:** `"null" === "null"` is `false` for SOP! Two `null` origins are **never** same-origin with each other. (It's like two strangers both wearing "Hello, my name is Nobody" stickers—they still don't trust each other.)

> **⚠️ Gotcha: `document.domain` is Dead (Long Live `postMessage`)**
> Back in the Stone Age, `a.example.com` and `b.example.com` could both set `document.domain = "example.com"` to become same-origin. Modern browsers have deprecated/disabled this by default (via `Origin-Agent-Cluster`) because it's a security nightmare. Use `window.postMessage()` instead.

---

## 3. Read vs. Write Isolation: The "Mailbox" Rule

Here's the single most confusing thing about SOP until it clicks:

**SOP mostly blocks *reading* cross-origin data, NOT *writing* (sending) it.**

Think of it like a locked mailbox:
- **Cross-origin WRITE (Allowed by default):** Anyone can walk up to `bank.com`'s mailbox and drop an envelope in (e.g., submitting an HTML `<form>` or triggering an `<img src="https://bank.com/transfer?to=evil">` GET request).
- **Cross-origin READ (Blocked by default):** You *cannot* reach into `bank.com`'s mailbox and read what's inside (e.g., reading the response of `fetch('https://bank.com/balance')` or reading `iframe.contentDocument`).

```javascript
// Running on https://evil.com

// 1. Cross-origin WRITE: The request ACTUALLY HITS the server!
// Cookies for api.bank.com are even attached (unless SameSite=Strict/Lax blocks them).
fetch('https://api.bank.com/transfer', {
  method: 'POST',
  credentials: 'include',
  body: JSON.stringify({ to: 'evil', amount: 1000 })
})
  .then(res => res.json()) // ❌ THROWS TypeError: Failed to fetch (CORS)!
  // The browser blocked you from READING the response,
  // but the server ALREADY PROCESSED the POST!
```

> **💡 Aha! #2: Why CSRF Exists**
> Because cross-origin **writes** are allowed by default! SOP stops `evil.com` from *reading* your bank balance, but without CSRF tokens or `SameSite` cookies, `evil.com` can still *trick your browser into sending* a state-changing request.

> **💡 Aha! #3: Simple Requests vs. Preflight**
> For "simple" requests (`GET`, `HEAD`, `POST` with basic headers like `text/plain` or `application/x-www-form-urlencoded`), the browser sends the request *first* and checks CORS headers on the *response*. For "non-simple" requests (like `DELETE` or `Content-Type: application/json`), the browser sends an `OPTIONS` **preflight** first—which actually blocks the write if the server doesn't opt in!

---

## 4. Resource Embedding Rules: "Look, Don't Touch"

If SOP blocked *everything* cross-origin, the web would be a bunch of isolated islands with no CDN images, no Google Fonts, and no YouTube embeds. So the browser allows **embedding** certain cross-origin resources—with strict rules on what you can *inspect*.

### What's Allowed (and the Catch)

1. **`<img>`, `<video>`, `<audio>`:**
   - You can display them on your page.
   - **The Catch (Canvas Tainting):** If you draw a cross-origin `<img>` onto a `<canvas>` without CORS (`crossorigin="anonymous"` + `Access-Control-Allow-Origin`), the canvas becomes **tainted**.

   ```javascript
   const img = new Image();
   img.src = 'https://other-site.com/secret-avatar.png';
   img.onload = () => {
     ctx.drawImage(img, 0, 0); // ✅ Works! You can see it on screen.
     ctx.getImageData(0, 0, 1, 1); // 💥 SecurityError: The canvas has been tainted!
   };
   ```

2. **`<script src="...">` (Classic Scripts):**
   - You can execute cross-origin JS (hello, CDNs!).
   - **The Catch:** You can't read its source code, and if it throws an error, `window.onerror` only gives you `"Script error."` unless CORS is enabled.
   - **⚠️ Gotcha: `<script type="module">` Requires CORS!** Unlike classic scripts, ES modules *always* enforce CORS. No `Access-Control-Allow-Origin` header = module fails to load.

3. **`<link rel="stylesheet">`:**
   - You can apply cross-origin CSS.
   - **The Catch:** You can't read `sheet.cssRules` in JS unless CORS allows it.

4. **`@font-face` (Web Fonts):**
   - **Always requires CORS** by default. If you host fonts on `cdn.example.com` for `app.example.com` without `Access-Control-Allow-Origin`, the browser refuses to render them.

5. **`<iframe>`:**
   - You can embed another site (unless the target sends `X-Frame-Options: DENY` or `CSP: frame-ancestors 'none'`).
   - **The Catch:** You cannot access `iframe.contentWindow.document` if it's cross-origin. You *can* still send messages via `iframe.contentWindow.postMessage(...)`.

---

## 5. Quick Comparison: SOP vs. CORS vs. CSP

| Mechanism | Who Enforces It? | What It Actually Does | Default Behavior |
| :--- | :--- | :--- | :--- |
| **SOP** (Same-Origin Policy) | Browser | Isolates origins: blocks cross-origin **reads**; allows most **writes** & **embeds**. | **ON** everywhere, always. |
| **CORS** (Cross-Origin Resource Sharing) | Server (via headers) + Browser | **Relaxes** SOP so a server can say *"Yes, `app.example.com` is allowed to read my response."* | **Blocked** unless server opts in. |
| **CSP** (Content Security Policy) | Server (via headers) + Browser | **Tightens** what *your own* page is allowed to load/execute (e.g., blocking inline scripts or framing). | **Permissive** unless configured. |
