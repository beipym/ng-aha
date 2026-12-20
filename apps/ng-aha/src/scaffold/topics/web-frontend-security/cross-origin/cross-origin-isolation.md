# Modern Cross-Origin Isolation: COOP, COEP & CORP (The Hazmat Suit)

## 1. The Mental Model: Building a Cleanroom After Spectre

Back in 2018, the **Spectre** CPU vulnerability ruined the party: attackers realized that if *any* cross-origin data (like an `<img>` or an `<iframe>`) shared the same OS process as their malicious JS, they could use high-resolution timers (`SharedArrayBuffer`, `performance.now()`) to read secrets straight out of CPU cache.

Browsers panicked and locked away the fast toys (`SharedArrayBuffer`, high-res timers).
To get them back, your site has to put on a **full hazmat suit** called **Cross-Origin Isolation** (`window.crossOriginIsolated === true`).

Think of the three headers like this:
- **COOP (`Cross-Origin-Opener-Policy`):** *"Nobody else is allowed in my OS process / browsing context group."* (Locks the **door** to popups/tabs.)
- **COEP (`Cross-Origin-Embedder-Policy`):** *"I refuse to embed any cross-origin resource unless it explicitly says it's safe."* (Checks **everything coming into** the cleanroom.)
- **CORP (`Cross-Origin-Resource-Policy`):** *"Hey, I'm a resource (image/script/font), and here's who is allowed to embed me."* (The **permission slip** on the resource itself.)

---

## 2. COOP (`Cross-Origin-Opener-Policy`): Protecting the Tab

When you open a popup (`window.open('https://other.com')`) or someone opens you, both pages normally share a **browsing context group** and can hold a `window.opener` reference to each other.

Setting **COOP** on your HTML document severs that link for cross-origin windows:

```http
Cross-Origin-Opener-Policy: same-origin
```

- `same-origin`: Only same-origin pages can share your browsing context group. Cross-origin popups open in a **separate process**, and `window.opener` becomes `null`.
- `same-origin-allow-popups`: Keeps your isolation, *unless* you open a popup (useful for OAuth flows like "Sign in with Google", though it **does not** grant `crossOriginIsolated`!).
- `unsafe-none` *(default)*: Classic behavior.

> **⚠️ Gotcha: COOP Breaks OAuth Popups!**
> If your app uses `Cross-Origin-Opener-Policy: same-origin` and opens a Google/GitHub OAuth popup, `window.opener` will be `null` and `postMessage` back to your app will fail.

---

## 3. COEP (`Cross-Origin-Embedder-Policy`): Strict Bouncer for Embeds

COEP tells the browser: *"Do NOT load any cross-origin `<img>`, `<script>`, `<iframe>`, or `<video>` into my page unless it explicitly opts in via **CORP** or **CORS**."*

```http
Cross-Origin-Embedder-Policy: require-corp
```
*(Or the newer `credentialless`, which loads cross-origin resources without cookies/credentials so they don't need CORP!)*

```javascript
// Check if your hazmat suit is zipped up:
console.log(window.crossOriginIsolated); // true! (Requires BOTH COOP + COEP)

if (window.crossOriginIsolated) {
  const sab = new SharedArrayBuffer(1024); // ✅ Unlocked!
}
```

> **💡 Aha! #1: You Need BOTH COOP + COEP for `crossOriginIsolated`**
> Setting only COEP? `crossOriginIsolated` is `false`. Setting only COOP? Still `false`. You need **both**:
> - `Cross-Origin-Opener-Policy: same-origin`
> - `Cross-Origin-Embedder-Policy: require-corp` (or `credentialless`)

---

## 4. CORP (`Cross-Origin-Resource-Policy`): The Resource's Permission Slip

CORS is for `fetch()`/`XHR`. **CORP** is for **embedded resources** (`<img>`, `<script>`, `<link>`, `<video>`)—and it's also what satisfies COEP!

A server hosting an image/script sends:

```http
Cross-Origin-Resource-Policy: same-origin | same-site | cross-origin
```

- `same-origin`: Only exact same-origin pages can embed this resource.
- `same-site`: Subdomains (`app.example.com` and `cdn.example.com`) can embed it.
- `cross-origin`: Anyone—including pages with `COEP: require-corp`—can embed it.

> **⚠️ Gotcha: Third-Party CDNs Without CORP**
> Turn on `COEP: require-corp` and suddenly half your third-party images/analytics scripts vanish with `ERR_BLOCKED_BY_RESPONSE.NotSameOriginAfterDefaultedToSameOriginByCoep`. If a CDN doesn't send `CORP: cross-origin` (or CORS headers with `crossorigin="anonymous"`), COEP blocks it. That's why `COEP: credentialless` was invented!

---

## 5. COOP vs. COEP vs. CORP at a Glance

| Header | Set On | What It Controls | Needed for `crossOriginIsolated`? |
| :--- | :--- | :--- | :--- |
| **COOP** | HTML Document | Isolates tab/popup process (`window.opener`). | ✅ Yes (`same-origin`) |
| **COEP** | HTML Document | Blocks cross-origin embeds lacking CORP/CORS. | ✅ Yes (`require-corp` or `credentialless`) |
| **CORP** | Resources (`img`, `js`, `css`) | Declares who is allowed to embed this resource. | Indirectly (embeds need it under `require-corp`) |
