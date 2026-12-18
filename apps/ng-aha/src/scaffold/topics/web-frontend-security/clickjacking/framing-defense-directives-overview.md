# Framing Defense Directives — Quick Cheatsheet

> **Mental Model:** `X-Frame-Options` is a retired bouncer who only knows *"No one"* (`DENY`) or *"Us only"* (`SAMEORIGIN`). `CSP: frame-ancestors` is a modern bouncer who checks the **entire** ancestor chain against a real guest list.

---

## 1. The Headers You Actually Need

```http
# Modern Standard (checks ALL ancestors)
Content-Security-Policy: frame-ancestors 'none';
# or allow yourself + a partner:
Content-Security-Policy: frame-ancestors 'self' https://partner.com;

# Legacy Fallback (for ancient browsers)
X-Frame-Options: DENY
# or
X-Frame-Options: SAMEORIGIN
```

---

## 2. Key Rules & Traps

> **💡 Aha!:** `CSP: frame-ancestors` **overrides** `X-Frame-Options` in modern browsers.

> **⚠️ Gotcha #1:** `<meta http-equiv="Content-Security-Policy">` **ignores** `frame-ancestors`. It *must* be an HTTP response header.

> **⚠️ Gotcha #2:** `X-Frame-Options: ALLOW-FROM` is dead—modern browsers ignore it. Use `frame-ancestors` for partner domains.

---

## 3. Cheat Table

| Need | Use |
| :--- | :--- |
| Block all framing | `frame-ancestors 'none'` + `X-Frame-Options: DENY` |
| Same-origin only | `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN` |
| Specific partners | `frame-ancestors 'self' https://partner.com` |
