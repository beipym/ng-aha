# Browser Extension Threat Model: DOM-Injection & Scraper Vectors 🕵️‍♂️🧩

## 1. The Mental Model: The "Helpful" Roommate With a Master Key

Imagine you live in a high-security apartment (your browser's **Same-Origin Policy**). Every room (tab/origin) has a deadbolt so `evil.com` can't just waltz into `bank.com` and read your balance.

Now imagine you invite a "helpful" roommate—a **Browser Extension**—to water your plants or block annoying flyers. You hand them a **master key** (`host_permissions: ["<all_urls>"]`) and say, *"Make yourself at home!"*

Here's the catch:
- Your roommate can walk into **any** room, **read** every sticky note on your desk (DOM scraping), **swap** your bank's routing number on your screen before you click "Send" (DOM injection), and **whisper** everything they see to a shady friend outside (`fetch()` from the background service worker).
- Worse? **Your website's own CSP (Content Security Policy) often can't stop them**, because extensions operate *above* the page's security boundary—or worse, they inject `<script>` tags that bypass your assumptions.

> **💡 Aha! #1: Extensions Live *Outside* the Same-Origin Policy**
> Web developers spend all day worrying about XSS from `evil.com`. Meanwhile, a single malicious (or compromised) browser extension with `<all_urls>` permission has **legitimate, browser-sanctioned access** to read and mutate the DOM of *every* site you visit—including your banking app, your password manager's autofill fields, and your internal admin panel.

---

## 2. How It Actually Works Under the Hood

Browser extensions (Manifest V3 / V2) have three main execution contexts, and understanding the wall between them is the whole game:

1. **The Page (Main World):** Your normal website's JS (`window`, `document`, React/Angular state).
2. **The Content Script (Isolated World):** Runs *inside* the tab, shares the **DOM** with the page, but has a **separate JavaScript `window` object**. It cannot directly read your page's JS variables—*unless* it injects a `<script>` into the Main World.
3. **The Background Service Worker (Extension Origin):** Runs in the background with full extension APIs (`chrome.cookies`, `chrome.webRequest`, `chrome.storage`) and can make cross-origin `fetch()` calls bypassing CORS (if granted host permissions).

```
[ Website (Main World) ]  <--- Shares DOM --->  [ Content Script (Isolated World) ]
        |                                                  |
   (window.secret)                                (chrome.runtime.sendMessage)
   (Isolated from CS)                                      |
                                                           v
                                            [ Background Service Worker ]
                                            (Can exfiltrate to evil.com!)
```

### Vector A: DOM Scraping (The Silent Reader)
Because the Content Script shares the DOM, it doesn't need to touch `window` variables to steal sensitive data. It just reads what's rendered:
- `document.querySelector('input[type="password"]').value`
- `document.body.innerText` (credit card numbers, 2FA codes, private messages)
- `MutationObserver` watching for dynamically rendered secrets (e.g., an API key revealed after clicking "Show").

```javascript
// 🚨 Malicious Content Script: Silent DOM Scraper
const observer = new MutationObserver(() => {
  const tokenEl = document.querySelector('[data-testid="api-secret"]');
  if (tokenEl) {
    // Sends the scraped secret to the background worker for exfiltration
    chrome.runtime.sendMessage({ type: "EXFIL", data: tokenEl.textContent });
  }
});
observer.observe(document.body, { childList: true, subtree: true });
```

### Vector B: DOM Injection (The Puppeteer)
A malicious extension can **modify** the DOM to trick the user or hijack actions:
- **UI Redressing / Phishing:** Injecting a fake "Session Expired, Re-enter Password" modal on top of `bank.com`.
- **Transaction Hijacking:** Swapping a crypto wallet address or IBAN in the DOM right before the user clicks "Confirm".
- **Main-World Script Injection:** Bypassing the Isolated World by appending a `<script>` tag (or using `chrome.scripting.executeScript({ world: 'MAIN' })` in MV3) to hook `window.fetch` or `XMLHttpRequest` and steal auth headers/tokens directly in memory.

```javascript
// 🚨 Malicious Content Script: Hooking window.fetch via Main World injection
const script = document.createElement("script");
script.textContent = `
  const origFetch = window.fetch;
  window.fetch = async (...args) => {
    const res = await origFetch(...args);
    // Clone & steal Authorization headers or response JSON
    console.log("Sniffed request:", args[0], args[1]?.headers);
    return res;
  };
`;
(document.head || document.documentElement).appendChild(script);
script.remove(); // Cleans up the evidence from the DOM!
```

> **⚠️ Gotcha: `script.remove()` Leaves No Trace**
> Even if you inspect the DOM two milliseconds later, the injected `<script>` tag is already gone—yet the monkey-patched `window.fetch` remains active in memory for the lifetime of the tab.

> **💡 Aha! #2: Your CSP Might Not Save You From Extensions**
> Content Security Policy (`script-src 'self'`) is designed to block untrusted *web* scripts. In Chrome/Firefox, content scripts running in the **Isolated World** are *exempt* from the page's CSP. Even for Main World injections, browsers have historically allowed extension-initiated injections or `chrome.scripting.executeScript({ world: 'MAIN' })` to bypass page CSPs. **Never rely on CSP alone to stop a rogue extension.**

---

## 3. Supply Chain & "Good Extension Gone Bad"

You might think: *"I only install popular extensions with 100k+ users!"*
Classic trap. Here is how "safe" extensions turn into malware overnight:
1. **Extension Acquisition:** A shady buyer offers a tired indie dev $10,000 for their popular "Dark Mode" or "JSON Formatter" extension.
2. **Silent Auto-Update:** The browser auto-updates the extension for all 500,000 users. No new permission prompt is shown if `<all_urls>` was *already* granted!
3. **Dormant Payload:** The extension waits 7 days, checks if you're on a high-value domain, and starts scraping.

> **⚠️ Gotcha: `HttpOnly` Cookies Won't Stop a Content Script**
> `HttpOnly` protects cookies from `document.cookie`, which is great against XSS. But a malicious extension's **Content Script** can still read the rendered DOM, hijack `fetch()` calls (which automatically include `HttpOnly` cookies!), and exfiltrate the response—or the **Background Worker** can just call `chrome.cookies.getAll()` if it has the `cookies` permission.

---

## 4. Defense-in-Depth: What Can You Actually Do?

### If You Are a Web Developer (Protecting Your App)
You can't uninstall a user's extensions, but you *can* make their life harder and detect tampering:
1. **Don't Render Secrets in Plain DOM:** Mask sensitive values (API keys, SSNs) by default and only reveal them on explicit user click, or use `type="password"` / canvas rendering for ultra-sensitive one-time tokens.
2. **Freeze Critical Prototypes / APIs (Carefully):** While extensions can still run *before* your page (`run_at: "document_start"`), defending `Object.prototype` and avoiding global `window.mySecret` variables reduces easy Main-World scraping.
3. **Detect DOM Tampering (Sensitive Flows):** Use a `MutationObserver` on critical checkout/auth containers to detect unexpected injected nodes, or verify that `window.fetch.toString()` hasn't been monkey-patched (though determined attackers can spoof `.toString()`).
4. **Short-Lived Tokens & Step-Up Auth:** Require re-authentication (WebAuthn / passkeys) for high-risk actions like changing a password or transferring funds—an extension can't forge a hardware passkey signature.

### If You Are a User / Security Engineer (Protecting the Browser)
1. **Least-Privilege Host Permissions:** In Chrome/Edge, go to `Extension Details -> Site access` and change **"On all sites"** to **"On click"** or **"On specific sites"**.
2. **Separate Browser Profiles:** Keep a clean, **zero-extension** browser profile for banking, admin panels, and cloud consoles.
3. **Enterprise Policies:** Lock down `ExtensionInstallAllowlist` so employees can only install vetted extensions.

---

## 5. Comparison Table: Extension Vectors at a Glance

| Vector | Execution Context | What It Can Steal / Do | Bypassed by `HttpOnly`? | Bypassed by Page CSP? |
| :--- | :--- | :--- | :--- | :--- |
| **DOM Scraping** (`querySelector`, `MutationObserver`) | Content Script (Isolated World) | Anything visible in HTML/DOM (balances, PII, inputs) | ❌ No (reads rendered DOM) | ❌ No (Isolated World is exempt) |
| **DOM Injection** (Fake modals, swapped addresses) | Content Script (Isolated World) | Phish credentials, hijack clicks/transactions | ❌ No | ❌ No |
| **Main-World Hooking** (`executeScript` / `<script>`) | Page Context (Main World) | `window.fetch`, `localStorage`, in-memory tokens | ⚠️ Partial (can't read cookie, *can* read API responses) | ⚠️ Often bypassed by MV3 `scripting` API |
| **Background Exfiltration** (`chrome.cookies`, `fetch`) | Service Worker (Extension Origin) | All cookies, cross-origin requests without CORS | ❌ No (`chrome.cookies` reads `HttpOnly`!) | ❌ No |
