# Clickjacking Mechanics: Transparent `<iframe>` Overlays & Target Manipulation

> **The TL;DR:** Clickjacking is the art of tricking a user into clicking something they can't see—like a hidden "Delete My Account" button—while they *think* they're clicking "Claim Free Pizza."

---

## 1. The Mental Model: The Invisible Glass Door

Imagine walking into a bakery and seeing a shiny **"Free Donut"** button on the counter. You reach out and press it.

What you *didn't* see is that someone taped a crystal-clear sheet of glass right over the counter, and glued a **"Transfer $500 to Bob"** button directly underneath your finger—aligned to the exact millimeter. Your finger hits the glass, the hidden button clicks, and Bob gets your rent money.

That is **Clickjacking** (officially: *UI Redressing*). The browser isn't "hacked" in the traditional sense; it's just faithfully delivering your click to whatever element happens to be on top of the CSS stack.

---

## 2. How It Works Under the Hood

At its core, a classic clickjacking attack only needs three ingredients:
1. **A decoy page** (the attacker's site, e.g., `evil-quiz.com`).
2. **A victim page** loaded inside an `<iframe>` (e.g., `your-bank.com/transfer`).
3. **CSS positioning** to make the `<iframe>` invisible (`opacity: 0`) and float it *above* the decoy button (`z-index: 9999`).

```html
<!-- Attacker's page: evil-quiz.com -->
<style>
  .decoy-btn {
    position: absolute;
    top: 200px;
    left: 150px;
    z-index: 1; /* Sits BEHIND the invisible iframe */
  }

  .victim-frame {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0.0001; /* Practically invisible, still clickable! */
    z-index: 9999;   /* Sits ON TOP of the decoy */
  }
</style>

<button class="decoy-btn">Claim Free Donut 🍩</button>

<!-- The victim's "Confirm Transfer" button is aligned to (150px, 200px) -->
<iframe class="victim-frame" src="https://your-bank.com/transfer?to=bob&amount=500"></iframe>
```

> **💡 Aha! #1: `opacity: 0` vs `visibility: hidden` vs `display: none`**
> Beginners often try `display: none` or `visibility: hidden` and wonder why the click goes straight through to the decoy.
> - `display: none` removes the element from the layout tree—no box, no click.
> - `visibility: hidden` keeps the box, but browsers **ignore pointer events** on hidden elements.
> - `opacity: 0` (or `0.0001` for older browser quirks) tells the compositor: *"Paint this with 0% alpha, but keep it 100% interactive."*

---

## 3. Target Manipulation & Advanced Tricks

A single static click is just Level 1. Attackers get creative when a target button moves, requires confirmation, or needs text input:

- **Iframe Cropping (`overflow: hidden`):** Instead of loading the whole victim page, the attacker wraps the `<iframe>` in a tiny `50x30px` `div` with `overflow: hidden` and negative margins. Now only the exact "Authorize" button is exposed—and it can even follow the user's mouse cursor!
- **Double-Click / Multi-Step Hijacking:** Need two clicks (e.g., "Delete" -> "Are you sure?")? The decoy asks the user to *"Double-click to start the game!"* On click #1, JavaScript shifts the `<iframe>` coordinates so click #2 lands on "Yes, I'm sure."
- **Drag-and-Drop / Strokejacking:** The attacker asks the user to drag a puzzle piece across the screen. Meanwhile, the user is actually dragging sensitive text (like an OAuth token or API key) from a hidden `<iframe>` into an attacker-controlled `<input>`.

> **⚠️ Gotcha: `SameSite` Cookies Won't Save You Here (Usually)**
> Don't confuse **CSRF** with **Clickjacking**!
> - In **CSRF**, the attacker forges a background request; `SameSite=Lax` blocks cookies on cross-site `POST`s.
> - In **Clickjacking**, the user is *literally interacting with the real `<iframe>`*—though modern browsers *do* partition third-party cookies by default (and `SameSite=Lax` blocks cookies in cross-site `<iframe>`s).
> - **However**, if the user's session cookie is `SameSite=None; Secure`, or if the action doesn't rely on cookies (e.g., OAuth consent screens, Web3 wallet popups, or local-network router admin panels), the `<iframe>` still works!

---

## 4. How to Defend Against It

You have two main weapons—and one of them is the modern standard.

### A. `Content-Security-Policy: frame-ancestors` (The Modern Standard)
Set this HTTP response header on your server:

```http
# Block ALL framing (even by yourself)
Content-Security-Policy: frame-ancestors 'none';

# Allow only your own origin
Content-Security-Policy: frame-ancestors 'self';

# Allow yourself + specific trusted partners
Content-Security-Policy: frame-ancestors 'self' https://trusted-partner.com;
```

### B. `X-Frame-Options` (The Legacy Fallback)
```http
X-Frame-Options: DENY
# or
X-Frame-Options: SAMEORIGIN
```
> **💡 Aha! #2: `X-Frame-Options` is a Dead-End for Multiple Domains**
> `X-Frame-Options: ALLOW-FROM https://example.com` was deprecated and is ignored by modern browsers. If you need to allow *any* specific third-party domain to embed you, you **must** use `CSP frame-ancestors`.

### C. Why Frame-Busting JS (`if (top !== self)`) Fails
Back in 2010, devs wrote:
```javascript
if (window.top !== window.self) {
  window.top.location = window.self.location;
}
```
Attackers laughed and added one attribute:
```html
<iframe src="https://victim.com" sandbox="allow-forms"></iframe>
```
Without `allow-top-navigation` in `sandbox`, your frame-busting script throws a security error and **dies silently**, while the victim's form still works.

---

## 5. Quick Comparison: Defense Mechanisms

| Defense | Scope | Multi-Domain Support | Bypassable by `sandbox`? | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **`CSP: frame-ancestors`** | HTTP Header | ✅ Yes (list origins) | ❌ No | **Use this.** |
| **`X-Frame-Options`** | HTTP Header | ❌ No (`DENY`/`SAMEORIGIN` only) | ❌ No | Legacy fallback. |
| **JS Frame-Busting** | Client Script | ⚠️ Manual | ✅ Yes (`sandbox` kills it) | **Never rely on it.** |
| **`SameSite=Lax` Cookies** | Cookie Attribute | N/A | N/A | Helps, not a framing defense. |
