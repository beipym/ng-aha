# Incognito / Private Mode Behavior [Core]

## 1. The Mental Model: The Self-Destructing Hotel Room

Think of **Incognito / Private Mode** as **checking into a hotel room under a temporary alias where the room self-destructs the second you check out**.

- **Inside the room:** You can leave sticky notes (`localStorage`),order room service (`cookies`), and rearrange the furniture (`IndexedDB`). The moment you close the last Incognito window, the hotel incinerates the room.
- **Outside the room:** The **hotel lobby security cameras** (your ISP, corporate/school network, Wi-Fi router), the **delivery drivers** (the websites you visit and their servers), and **any packages you mail** (downloads, bookmarks) **still know you were there**.

> **💡 Aha! #1: Incognito is local amnesia, not online invisibility.**
> It protects your browsing history _from the person who uses your laptop next_, not from your ISP, your employer, Google, or the website you're logging into.

---

## 2. How It Works Under the Hood

When you open a normal browser window, it reads from and writes to your **persistent user profile** on disk. When you open an Incognito/Private window, the browser spins up an **ephemeral, isolated storage partition** (mostly in RAM, or in a temporary directory that gets wiped on exit).

Here is what happens to every major browser storage mechanism:

### Storage & State Lifecycle

1. **Cookies:** Stored in memory for the Incognito session. Sent on requests _within_ that session, then **wiped** when the last Incognito window closes.
2. **`localStorage` & `sessionStorage`:** Both work normally _during_ the session, but `localStorage` is **cleared** when the last Incognito window closes (making it behave like a multi-tab `sessionStorage`).
3. **IndexedDB & Cache API:** Isolated to the Incognito partition and **destroyed** on exit. (Some older browser versions used to disable IndexedDB in private mode, throwing `QuotaExceededError` or `SecurityError`—modern browsers allow it in memory with smaller quotas.)
4. **Service Workers:** Allowed in modern Chromium/Firefox/Safari, but scoped to the ephemeral partition and **unregistered** when the session ends.
5. **HTTP Cache & DNS Cache:** Isolated per session and discarded on close.

> **⚠️ Gotcha: "Last Window" Means _All_ Incognito Windows!**
> If you open two Incognito windows, they **share the same ephemeral session**. Closing Window A does _not_ wipe cookies if Window B is still open. The wipe only triggers when the **last** Incognito window closes.

```js
// Run this in Tab 1 of an Incognito window:
localStorage.setItem('secret', '42');
document.cookie = 'session=abc123; path=/';

// Open Tab 2 (or a second Incognito window) on the same origin:
console.log(localStorage.getItem('secret')); // "42"
console.log(document.cookie); // "session=abc123"

// Now close ALL Incognito windows, reopen Incognito, and check again:
console.log(localStorage.getItem('secret')); // null
console.log(document.cookie); // ""
```

---

## 3. What _Still_ Leaks (The Classic Dev & User Traps)

### A. Downloads & Bookmarks Survive

If you download a PDF or bookmark a page in Incognito, **those files and bookmarks stay on your machine** after you close the window. The browser only forgets _that you downloaded them_ from its Downloads history list.

### B. Your Network & IP Address Are Wide Open

- **ISP / Wi-Fi / Employer:** Sees every domain you connect to (via DNS/SNI, even over HTTPS).
- **Websites:** See your real IP address, user agent, screen resolution, and timezone.

### C. Browser Fingerprinting Still Works

Even with zero cookies, sites can still identify your device using canvas fingerprinting, WebGL, installed fonts, hardware concurrency, and screen dimensions.

> **💡 Aha! #2: Incognito != VPN != Tor.**
>
> - **Incognito:** Hides activity from _local device users_.
> - **VPN:** Hides traffic from _your ISP / local network_ (shifts trust to the VPN provider).
> - **Tor:** Hides your IP and identity from _both_ your network and the destination server.

### D. Extensions Are Usually Disabled (Until They Aren't)

By default, browsers disable extensions in Incognito because extensions can read page content and log your history. However, if you explicitly toggle **"Allow in Incognito"** for an extension, that extension can still track everything you do.

---

## 4. Developer Edge Cases & Security/Performance Implications

### 1. Storage Quotas Are Smaller

Because Incognito storage often lives in RAM, browsers enforce **much tighter storage quotas** than in normal mode.

```js
// Check available quota in Incognito vs Normal mode:
const estimate = await navigator.storage.estimate();
console.log({
  usageMB: (estimate.usage / 1024 / 1024).toFixed(2),
  quotaMB: (estimate.quota / 1024 / 1024).toFixed(2),
});
// Normal mode: quotaMB might be 10,000+ MB (gigabytes)
// Incognito:   quotaMB is often capped much lower (e.g., a few hundred MB or a % of RAM)
```

> **⚠️ Gotcha: Don't try to "detect" Incognito to block users.**
> Historically, devs tried to detect Incognito by checking `window.RequestFileSystem` or `IndexedDB` errors. Browsers actively patch these side-channels as **privacy bugs**. Write defensive storage code (`try/catch` around `localStorage` / `IndexedDB`) instead of trying to fingerprint private mode.

### 2. Third-Party Cookies & Tracking

Most modern browsers (Safari, Firefox, and increasingly Chrome) block third-party cookies or partition storage aggressively in Incognito. If your app relies on third-party iframes for auth (e.g., embedded OAuth widgets), **test them in Incognito**—they are the first thing to break.

### 3. HSTS (HTTP Strict Transport Security)

If you visit `example.com` in normal mode and it sets an HSTS header, some browsers will _still_ upgrade `http://example.com` to `https://example.com` in Incognito (to prevent downgrade attacks), though they avoid writing _new_ HSTS entries from Incognito back to your normal profile.

---

## 5. When to Use (and When to Avoid) Incognito

### Use It When:

- **Testing clean-slate auth flows:** Checking how your app behaves for a first-time, logged-out user without nuking your own cookies.
- **Multiple accounts:** Logging into a second account on the same service without logging out of your primary account.
- **Using a shared/public computer:** Preventing the next person from auto-logging into your sessions.
- **Bypassing stale cache/service workers:** Quickly verifying a deployment without fighting your local Service Worker cache.

### Avoid Relying on It When:

- You need **network-level privacy** (use a VPN or Tor).
- You're doing **heavy offline-first work** with massive IndexedDB caches (you'll hit RAM/quota limits faster).
- You're **at work** and don't want IT to see what domains you're visiting (they still see the DNS/TLS traffic).

---

## 6. Quick Comparison Table

| Feature / Behavior              | Normal Mode                    | Incognito / Private Mode                           |
| :------------------------------ | :----------------------------- | :------------------------------------------------- |
| **Cookies & `localStorage`**    | Persisted on disk              | Ephemeral (wiped when _all_ private windows close) |
| **Browsing History**            | Saved to profile               | Not saved locally                                  |
| **Downloads & Bookmarks**       | Saved to disk & history        | Saved to disk (removed from history list)          |
| **Extensions**                  | Enabled                        | Disabled by default (unless explicitly allowed)    |
| **Storage Quota**               | High (disk-based)              | Lower (often RAM-capped)                           |
| **ISP / Employer Visibility**   | Full visibility                | **Full visibility** (no change)                    |
| **Website IP / Fingerprinting** | Full visibility                | **Full visibility** (no change)                    |
| **Shared Across Tabs?**         | Yes, across all normal windows | Yes, _only_ across open Incognito windows          |
