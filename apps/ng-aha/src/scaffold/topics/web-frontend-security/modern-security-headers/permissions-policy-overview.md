# `Permissions-Policy` — Quick Overview

> **The Mental Model:** It's a **hotel keycard** for your web app. Even if a shady third-party script or iframe sneaks into your page, it can't walk into the user's webcam, mic, or USB ports unless you put it on the VIP list.

---

## The Syntax in 10 Seconds

```http
Permissions-Policy: camera=(), microphone=(self), geolocation=(self "https://maps.example.com")
```

* `()` → **Nobody.** Not even you.
* `(self)` → **Only your origin.** Iframes get the boot.
* `(self "https://...")` → **You + that specific origin.**
* `*` → **Everyone.** (Wild West mode—avoid.)

---

## Key Rules & Traps

* **It's a ceiling, not a grant:** `camera=(self)` doesn't skip the user's permission prompt; it just blocks anyone *not* on the list from even asking.
* **Commas, not semicolons:** Unlike CSP, `Permissions-Policy` separates directives with `,` (commas). Use `;` and the browser will quietly ignore you.
* **Parent always wins:** An `<iframe allow="camera *">` cannot override a parent header that says `camera=()`.
* **Not just hardware:** You can also block `autoplay=()`, `payment=()`, `usb=()`, and ad-tracking like `browsing-topics=()`.

---

## Copy-Paste Baseline (For Most Apps)

```http
Permissions-Policy: camera=(), microphone=(), geolocation=(), usb=(), payment=(), browsing-topics=()
```
*(Swap `()` for `(self)` on whatever your app actually needs.)*
