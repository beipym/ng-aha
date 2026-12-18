# Referrer Leakage (`Referrer-Policy`) — Quick-Look Cheatsheet

**Mental Model:** Stopping your browser from being a chatty Uber driver that announces `/reset-password?token=123` to every external website you visit.

## The Header
```http
Referrer-Policy: strict-origin-when-cross-origin
```

## Top 3 Policies
- **`strict-origin-when-cross-origin`** *(Recommended)*: Full URL for same-origin; **origin only** (`https://app.com/`) for cross-origin; nothing on HTTPS→HTTP.
- **`same-origin`**: Full URL for same-origin; **nothing** for cross-origin.
- **`no-referrer`**: Sends **nothing** ever.

## 💡 Aha! & ⚠️ Gotchas
- **Images & scripts leak too:** External `<img>`, `<script>`, and `<iframe>` tags on your page receive the `Referer` header.
- **Spelling trap:** Request header is `Referer` (typo); response header is `Referrer-Policy` (correct).
- **Per-link override:** Use `<a href="..." rel="noreferrer">` to strip the referrer on a single link.
- **Never use `unsafe-url`:** It literally has `unsafe` in the name.
