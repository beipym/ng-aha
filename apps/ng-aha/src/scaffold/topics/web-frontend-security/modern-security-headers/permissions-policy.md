# Hardware & API Isolation (`Permissions-Policy`)

## 1. The Mental Model: The Hotel Keycard That Only Opens Your Floor

Imagine checking into a fancy hotel. You get a plastic keycard. Does that keycard let you walk into the hotel's kitchen, the CEO's penthouse, the boiler room, and every other guest's suite? **Nope.** It opens *your* room, the gym, and maybe the pool—nothing else.

`Permissions-Policy` (formerly `Feature-Policy`) is **that hotel keycard for your web app**.

Even if your site is running completely legitimate code—plus a third-party analytics script, an embedded YouTube video, and a shady ad banner—`Permissions-Policy` lets you tell the browser:
> *"Hey browser, nobody on this page (not even my own scripts, or especially that third-party iframe) gets to touch the user's camera, microphone, geolocation, or USB ports unless I explicitly put it on the VIP list."*

It's **defense-in-depth** for browser hardware and powerful APIs.

---

## 2. How It Actually Works Under the Hood

`Permissions-Policy` is an HTTP response header sent by your server on a document (HTML page). It uses **Structured Fields** syntax (RFC 8941)—which is a fancy way of saying it's strict, parentheses-heavy, and has zero patience for typos.

### The Core Syntax
```http
Permissions-Policy: camera=(), microphone=(self), geolocation=(self "https://maps.example.com")
```

Let's decode the VIP list inside the parentheses:
* `()` — **Nobody.** Not even your own origin. Locked down tighter than Fort Knox.
* `(self)` — **Only your own origin** (same scheme, host, and port). Embedded iframes? Denied.
* `(self "https://trusted.com")` — **Your origin AND** that specific third-party origin.
* `*` — **Everyone.** (No parentheses! Just `*`. Use this if you enjoy living dangerously.)

> **💡 Aha! #1: `Permissions-Policy` is a *ceiling*, not a *permission grant***
> Setting `camera=(self)` does **not** magically turn on the user's webcam without asking! The user still gets the browser's permission prompt. What `Permissions-Policy` does is **pre-emptively block** the API at the browser level so the prompt can't even be triggered—protecting users from sneaky third-party iframes or XSS payloads trying to phish for camera/mic access.

### The `allow` Attribute on `<iframe>`
You can also delegate (or further restrict) permissions per-iframe using the `allow` attribute:

```html
<!-- Parent page allows camera=(self "https://video.example.com") -->
<iframe
  src="https://video.example.com/call"
  allow="camera 'self' https://video.example.com; microphone 'none'">
</iframe>
```

> **⚠️ Gotcha: The Parent Always Wins**
> If the parent page's `Permissions-Policy` header says `camera=()`, an `<iframe allow="camera *">` **cannot** override it. The child's effective policy is always the **intersection** (the strictest combination) of the parent's header, the iframe's `allow` attribute, and the child's own `Permissions-Policy` header.

---

## 3. Show, Don't Just Tell: Code & Surprises

Let's see what happens in JavaScript when `Permissions-Policy` blocks an API:

```javascript
// Suppose the server sent:
// Permissions-Policy: geolocation=(), camera=(self)

// 1. Trying to access a blocked API
navigator.geolocation.getCurrentPosition(
  (pos) => console.log(pos),
  (err) => console.error(err.name, err.message)
  // Output: "NotAllowedError" "Geolocation has been disabled in this document by permissions policy."
  // Notice: The user NEVER sees a permission prompt!
);

// 2. Checking before you leap (the polite way)
if (document.featurePolicy?.allowsFeature('camera')) {
  // Note: `document.featurePolicy` is the older API;
  // `navigator.permissions.query({ name: 'camera' })` is the modern way,
  // though it still reports 'denied' if blocked by Permissions-Policy.
  console.log('Camera is allowed for this origin!');
}
```

> **💡 Aha! #2: It's not just hardware—it's also privacy & performance!**
> `Permissions-Policy` isn't only for `camera`, `microphone`, and `geolocation`. You can also use it to:
> * **Block FLoC / Topics / Attribution:** `browsing-topics=()` (opt out of Google's ad-tracking APIs).
> * **Stop annoying UX:** `autoplay=()`, `fullscreen=(self)`, `picture-in-picture=()`.
> * **Kill legacy/abusive APIs:** `payment=()`, `usb=()`, `serial=()`, `hid=()`, `midi=()`.
> * **Prevent `document.domain` shenanigans:** `interest-cohort=()` (legacy FLoC).

> **⚠️ Gotcha: Syntax Traps (The Semicolon Trap)**
> Unlike `Content-Security-Policy` (which uses **semicolons** `;` between directives), `Permissions-Policy` uses **commas** `,`!
> ```http
> # ❌ WRONG (will be ignored or fail to parse!)
> Permissions-Policy: camera=(); microphone=()
>
> # ✅ RIGHT
> Permissions-Policy: camera=(), microphone=()
> ```
> Also, **no quotes** around `self`, and **no trailing commas**.

---

## 4. Security, Performance & Edge Cases

### Why Bother? (Security & Privacy)
1. **Third-Party Script Containment:** You embed a third-party chat widget or ad script. Even if that third party gets compromised (supply-chain attack), it can't silently request `geolocation` or `usb` access if your header says `geolocation=(), usb=()`.
2. **Iframe Sandboxing Complement:** Even if you forget `sandbox` on an `<iframe>`, `Permissions-Policy` ensures the iframe can't abuse hardware APIs.
3. **Clickjacking / Permission Phishing:** Prevents embedded content from popping up fake or confusing browser permission prompts over your UI.

### Performance Implications
* **Zero runtime overhead** for blocking APIs—the browser simply short-circuits the call.
* **Header size:** Don't list all 40+ features if you don't need to. Keep it focused on sensitive hardware and tracking APIs to avoid bloating every HTTP response.

### Edge Cases
* **Browser Support:** Chrome/Edge/Opera support `Permissions-Policy` broadly. Firefox and Safari have partial support (especially for `camera`, `microphone`, `geolocation`, `fullscreen`), and some features still fall back to `Feature-Policy` in older engines.
* **SPA / Client-Side Routing:** The header is evaluated **per document load**. In an Angular/React SPA, whatever `Permissions-Policy` came with `index.html` applies to the whole session until a full page reload.

---

## 5. When to Use (and When to Avoid)

| Scenario | Recommendation |
| :--- | :--- |
| **Static site / Blog / Docs** | Lock down everything sensitive: `camera=(), microphone=(), geolocation=(), usb=(), payment=()` |
| **SaaS / Banking / Admin Dashboard** | Strict `()` for hardware, `(self)` only for features you actually use (e.g., `clipboard-write=(self)`). |
| **Video Conferencing App** | `camera=(self), microphone=(self), display-capture=(self)` — allow yourself, block third-party embeds. |
| **You're debugging why an API fails** | Check DevTools **Application → Frames** or **Network → Response Headers** before blaming your JS! |

---

## 6. Quick Comparison: `Permissions-Policy` vs. Related Headers

| Header / Attribute | What It Controls | Scope | Syntax Separator |
| :--- | :--- | :--- | :--- |
| **`Permissions-Policy`** | Browser hardware & powerful APIs (`camera`, `usb`, `geolocation`) | Document + its `<iframe>`s | Commas `,` |
| **`Content-Security-Policy` (CSP)** | Where scripts, styles, images, and frames can load from | Document | Semicolons `;` |
| **`<iframe allow="...">`** | Permissions delegated to a *specific* iframe | Single `<iframe>` | Semicolons `;` |
| **`<iframe sandbox="...">`** | Script execution, form submission, popups, origin isolation | Single `<iframe>` | Spaces ` ` |
