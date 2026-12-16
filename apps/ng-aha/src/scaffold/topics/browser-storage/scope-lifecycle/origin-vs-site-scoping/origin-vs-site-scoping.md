# 🏠 Origin Scoping vs. Site Scoping: The Gated Community Guide to SameSite

_Or: Why Your Web App Lives in an Apartment but Your Cookies Live in the Neighborhood._

---

## 1. The Analogy: Apartment Unit vs. Gated Neighborhood 🏢

Welcome, brave developer! Grab a ☕ and let's talk about one of the most misunderstood (and most important!) concepts in web security: the difference between **Origin Scoping** and **Site Scoping**.

Think of it like this:

- **Origin** = Your **Apartment Unit**. You've got your own door, your own furniture (your data), and nobody else's stuff works here. Your `localStorage`? That's your couch. Your `IndexedDB`? That's your fridge. It all lives _inside your unit_. If your neighbor in 4B has a fridge, **you can't touch it**. Period.

- **Site** = The **Gated Neighborhood**. Everyone who lives on `example.com` (and all its subdomains) is part of the neighborhood. The neighborhood has a **gate** (that's your security boundary), and some shared community facilities live at the gate level. **Cookies** are like the neighborhood pool pass — they work for everyone in the gated community, not just your specific apartment.

> **💡 Aha! Moment:** _Cookies don't care which apartment you live in. They care which neighborhood you're in. This single fact is the source of about 40% of all web debugging sessions._

The reason this matters is that modern browsers enforce these two scopes differently, and **SameSite** cookies live in the _Site_ scope. If you conflate them, you'll write auth flows that work on localhost but explode in production. (Ask me how I know. 🙃)

---

## 2. Origin Scoping: Your Apartment Door 🔐

### The Exact Formula

```
Origin = scheme + "://" + host + ":" + port
```

That's it. **All three parts must match exactly** for two origins to be considered "same-origin." Change even ONE piece, and congratulations — you're now in a brand-new apartment across the hall!

### Concrete Examples: How One Change = New Origin

| URL                            | Scheme  | Host              | Port            | Same Origin?         |
| ------------------------------ | ------- | ----------------- | --------------- | -------------------- |
| `https://app.example.com`      | `https` | `app.example.com` | `443` (default) | ✅ Baseline          |
| `http://app.example.com`       | `http`  | `app.example.com` | `80` (default)  | ❌ Different scheme! |
| `https://api.example.com`      | `https` | `api.example.com` | `443`           | ❌ Different host!   |
| `https://app.example.com:8080` | `https` | `app.example.com` | `8080`          | ❌ Different port!   |
| `https://app.example.com`      | `https` | `app.example.com` | `443`           | ✅ Yes!              |

> **💡 Aha! Moment:** _Your SPA on `https://app.example.com` cannot directly `fetch()` data from `https://api.example.com` without CORS. That's not a bug — it's Origin Scoping doing its job!_

### Origin-Scoped Storage APIs

These APIs are locked inside your apartment (origin). No cross-origin access. Ever.

| API                                   | Scope     | Notes                                                                   |
| ------------------------------------- | --------- | ----------------------------------------------------------------------- |
| **`localStorage`**                    | 🔒 Origin | Persists until you (or the user) clear it. Lives in your unit only.     |
| **`sessionStorage`**                  | 🔒 Origin | Per-tab. Goes when the tab closes. Your daylocker.                      |
| **IndexedDB**                         | 🔒 Origin | The big storage unit in your basement. Structured, transactional, huge. |
| **OPFS (Origin-Private File System)** | 🔒 Origin | File-system-like storage. Only accessible from your origin.             |
| **Cache Storage**                     | 🔒 Origin | Used by Service Workers. Your unit's pantry for network responses.      |
| **Service Workers**                   | 🔒 Origin | Registered per-origin. Can't control another unit's apartment.          |

All of these are **strictly origin-scoped**. This is enforced by the **Same-Origin Policy (SOP)** — the browser's bouncer at the door of your apartment. 🚪

---

## 3. Site Scoping: The Gated Community 🏘️

### The Exact Formula

```
Site = scheme + eTLD+1
```

Where **eTLD+1** = "effective Top-Level Domain + one more label."

Sounds complicated? It's simpler than you think. Let me break it down.

### What is eTLD+1?

The **eTLD+1** is the "registered domain" — the part people actually buy and own. It's calculated by taking the domain and stripping away anything that's part of the **Public Suffix List (PSL)**.

The **Public Suffix List** is a community-maintained list of domain suffixes that are NOT registrable. Without it, the browser couldn't tell the difference between `co.uk` (part of the TLD) and `example.co.uk` (the actual registered domain).

### Examples of eTLD+1 Calculation

| Domain                        | PSL Suffix    | eTLD+1 (the Site)              |
| ----------------------------- | ------------- | ------------------------------ |
| `www.example.com`             | `.com`        | `example.com`                  |
| `shop.example.co.uk`          | `.co.uk`      | `example.co.uk`                |
| `user.github.io`              | `.github.io`  | `user.github.io` ← Wait, WHAT? |
| `myapp.vercel.app`            | `.vercel.app` | `myapp.vercel.app`             |
| `deep.sub.domain.example.org` | `.org`        | `example.org`                  |

> **💡 Aha! Moment:** _For `user.github.io`, the PSL includes `github.io` as a public suffix! So `user.github.io` IS the eTLD+1. This means `alice.github.io` and `bob.github.io` are on DIFFERENT sites. SameSite cookies DON'T flow between them._

### Schemeful Same-Site

Here's where it gets spicy 🌶️. Modern browsers (since ~2020) treat **`http` and `https` as different sites**, even if the domain is the same. This is called **Schemeful Same-Site**.

- `https://example.com` and `http://example.com` → **Different sites!**
- A SameSite cookie set on `https://example.com` will NOT be sent to `http://example.com`.

This was a HUGE security fix. Without it, an attacker who could downgrade a connection to HTTP could steal SameSite cookies.

---

## 4. The Side-by-Side Comparison Table 📊

Let's settle this once and for all. The question is: for each pair, are they **Same-Origin** AND **Same-Site**?

| URL A                     | URL B                      | Same Origin? | Same Site?  | Why?                                                                         |
| ------------------------- | -------------------------- | ------------ | ----------- | ---------------------------------------------------------------------------- |
| `https://app.example.com` | `https://api.example.com`  | ❌           | ✅          | Different host (origin), same eTLD+1 (site)                                  |
| `https://app.example.com` | `https://app.example.com`  | ✅           | ✅          | Identical! Obviously.                                                        |
| `http://example.com`      | `https://example.com`      | ❌           | ❌ (Modern) | Different scheme = different origin AND different site (Schemeful Same-Site) |
| `https://example.com:443` | `https://example.com:8080` | ❌           | ✅          | Different port = different origin, but cookies ignore ports entirely         |
| `https://alice.github.io` | `https://bob.github.io`    | ❌           | ❌          | `github.io` is on PSL, so each user gets their own site                      |
| `https://a.example.co.uk` | `https://b.example.co.uk`  | ❌           | ✅          | Different host, but same registered domain `example.co.uk`                   |
| `https://example.com`     | `https://example.com/shop` | ✅           | ✅          | Same origin! Path doesn't matter.                                            |
| `https://www.example.com` | `https://example.com`      | ❌           | ✅          | `www` is a subdomain → different origin, same site                           |

> **💡 Aha! Moment:** _Cookies don't care about ports at all. A cookie for `example.com:443` will be sent to `example.com:8080`. This is by spec, not a bug. Origin cares about ports; Site does not._

---

## 5. Cookies & SameSite: The Weirdo Uncle of Web Security 🍪

### Why Cookies Are the Weirdo Uncle

Cookies are the OG of the web (literally, 1994 called). They were designed long before we cared about cross-site security. As a result:

- **Cookies are Site-scoped, NOT Origin-scoped.**
- A cookie set by `https://api.example.com` can be read by `https://app.example.com` (if the cookie's domain allows it).
- This is different from `localStorage`, which is strictly origin-locked.

It's like your neighborhood pool pass: everyone in the gated community can use it, regardless of which apartment they live in. Your apartment neighbors can't use your pool pass, but your _cousin two streets over in the same neighborhood_? Totally fine.

### The SameSite Attribute

The `SameSite` cookie attribute controls when cookies are sent in cross-site requests. It's the gate guard for the neighborhood.

#### `SameSite=Strict` 🚪🔒

The cookie is **only sent in same-site requests**. If the user clicks a link from `evil.com` to `yoursite.com`, the cookie is NOT sent.

```
Set-Cookie: session=abc123; SameSite=Strict; Secure
```

- **Pro:** Maximum CSRF protection. The cookie never leaves the neighborhood.
- **Con:** If a user clicks a link from an external site to your site, they'll appear logged out on first load. (They'll be logged in on the next request, but it can be confusing.)

> **💡 Aha! Moment:** _SameSite=Strict means "don't send this cookie even if the user navigates here from another site." It's the "no outsiders" policy for your pool._

#### `SameSite=Lax` 🚪🔓 (The Default Since 2020!)

The cookie is sent in same-site requests AND **top-level navigations** (like clicking a link), but NOT in cross-site subrequests (like images, iframes, or XHR/fetch).

```
Set-Cookie: session=abc123; SameSite=Lax; Secure
```

- **Pro:** CSRF protection for dangerous methods (POST, PUT, DELETE), while still allowing users to navigate to your site from elsewhere.
- **Con:** Slightly less secure than Strict for CSRF (though still blocks most attacks).

> **💡 Aha! Moment:** _Lax was created because Strict was too strict! Users kept complaining about being logged out when following links. Lax is the compromise: "You can walk through the front gate, but don't try to use the pool."_

#### `SameSite=None; Secure` 🌍🔓

The cookie is sent in **ALL contexts** — same-site, cross-site, top-level, subrequests, everything.

```
Set-Cookie: session=abc123; SameSite=None; Secure
```

- **Pro:** Required for cross-site embedding (iframes, third-party widgets, etc.).
- **Con:** NO CSRF protection from SameSite. You MUST implement your own (tokens, etc.).
- **⚠️ IMPORTANT:** `Secure` is MANDATORY with `SameSite=None`. The cookie can only be sent over HTTPS. Browsers will reject it otherwise.

> **💡 Aha! Moment:** _If you're using `SameSite=None`, you're basically saying "I trust the entire internet to send my cookies." Better have a REALLY good CSRF plan!_

### How CSRF Works (and How SameSite Blocks It)

1. User is logged into `bank.com` (cookie is set).
2. User visits `evil.com` (unbeknownst to them).
3. `evil.com` contains a form that POSTs to `bank.com/transfer`.
4. Browser includes the `bank.com` cookie automatically.
5. Bank processes the transfer. 💸

With `SameSite=Lax` (or Strict):

- Step 4 fails! The browser says "Nope, this is a cross-site POST. Cookie stays home." 🛑

With `SameSite=None`:

- Step 4 succeeds! The cookie flies to `bank.com` no matter what. 🚀

---

## 6. Common Gotchas & "Aha!" Moments 💥

### Gotcha #1: localhost vs 127.0.0.1

These are **different origins** AND **different sites**!

- `http://localhost:3000` → origin is `localhost`
- `http://127.0.0.1:3000` → origin is `127.0.0.1`

Your `localStorage` for localhost is completely separate from your `localStorage` for 127.0.0.1. Cookies? Same story — they're site-scoped and the "site" is different.

> **💡 Aha! Moment:** _You can be "on localhost" and still have a completely separate storage universe just by using the IP address instead. Pick one and stick with it (or be prepared to debug twice)._

### Gotcha #2: Ports Are Ignored by Cookies

- Cookie for `example.com:443` → sent to `example.com:8080` ✅
- Origin check for `example.com:443` vs `example.com:8080` → ❌ Different origins!

Cookies don't care about ports. `localStorage` cares. This leads to weird bugs where cookies "work" but `fetch` calls fail due to CORS.

### Gotcha #3: The `Domain=.example.com` Footgun 🦶

```
Set-Cookie: session=abc; Domain=.example.com
```

The leading dot is technically ignored by modern browsers, but the `Domain` attribute makes the cookie available to ALL subdomains:

- `app.example.com` ✅
- `api.example.com` ✅
- `anything-you-want.example.com` ✅

This is often what you want, but be careful: if ANY subdomain is compromised, the attacker gets the cookie too.

> **💡 Aha! Moment:** _Setting `Domain=.example.com` is like giving your pool pass to every single address in the neighborhood. Convenient? Yes. Secure? Debatable._

### Gotcha #4: The Public Suffix List Saves the Day 🆘

Without the PSL, a browser might think `co.uk` is registrable. That would mean:

- `evil.co.uk` could set a cookie that looks like it's for `example.co.uk`!

The PSL prevents this by telling browsers: "Hey, `.co.uk` is NOT a registrable domain. The actual registered domain is `example.co.uk`."

> **💡 Aha! Moment:** _The PSL is the difference between "I own example.com" and "I own a random subdomain of a country's TLD." Without it, the internet would be much more chaotic (and much less secure)._

### Gotcha #5: github.io Subdomains Are Different Sites

Because `github.io` is on the PSL, every GitHub Pages user gets their own "site":

- `alice.github.io` → site is `alice.github.io`
- `bob.github.io` → site is `bob.github.io`

SameSite cookies do NOT flow between them. This is by design (you wouldn't want Alice's GitHub Pages session cookie leaking to Bob's!).

---

## 7. Quick-Reference Cheat Sheet 📋

### Origin Scoping (Your Apartment)

| Concept          | Scope  | Rule                      |
| ---------------- | ------ | ------------------------- |
| `localStorage`   | Origin | Strictly locked to origin |
| `sessionStorage` | Origin | Strictly locked to origin |
| `IndexedDB`      | Origin | Strictly locked to origin |
| OPFS             | Origin | Strictly locked to origin |
| Cache Storage    | Origin | Strictly locked to origin |
| Service Workers  | Origin | Registered per-origin     |

### Site Scoping (The Neighborhood)

| Concept         | Scope | Rule                              |
| --------------- | ----- | --------------------------------- |
| Cookies         | Site  | eTLD+1 based (ignores subdomains) |
| SameSite=Strict | Site  | Only same-site requests           |
| SameSite=Lax    | Site  | Same-site + top-level navigations |
| SameSite=None   | Site  | Everything (requires Secure!)     |

### The Golden Rules

1. **Origin = scheme + host + port** (all three must match)
2. **Site = scheme + eTLD+1** (check the PSL!)
3. **Cookies ignore ports** (but origins don't!)
4. **Schemeful Same-Site means http ≠ https** (even for the same domain)
5. **PSL makes github.io / vercel.app / co.uk special** (each user gets their own site)
6. **SameSite=None is "trust everyone"** (have a CSRF plan!)
7. **localhost ≠ 127.0.0.1** (different origins, different sites)

---

## TL;DR for People Who Skim 🏃

- **Origin** = Your apartment. Private. Locked. SOP keeps everyone out.
- **Site** = Your neighborhood. Shared pool pass (cookies). Gate guards (SameSite) decide who gets in.
- **Cookies** are the weirdo uncle who doesn't respect apartment boundaries.
- **SameSite** is the gate guard for the neighborhood.
- **PSL** is the HOA that decides what counts as "the neighborhood."

Now go forth and scope responsibly! 🎉

---

_May your cookies always be Secure and your SameSite always be Lax (until you really need None)._ 💪
