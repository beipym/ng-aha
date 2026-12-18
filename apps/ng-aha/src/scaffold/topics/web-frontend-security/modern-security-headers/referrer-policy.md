# Referrer Leakage (`Referrer-Policy`): Stop Oversharing Where You Came From

## 1. Mental Model: The Chatty Uber Driver

Imagine you leave a secret meeting at `https://yourapp.com/reset-password?token=super_secret_123` and hop into an Uber to visit `https://random-blog.com`.

Without a `Referrer-Policy`, your browser is like a **chatty Uber driver** who walks into `random-blog.com` and announces:
> *"Hey! Payam just came from `https://yourapp.com/reset-password?token=super_secret_123`!"*

Now `random-blog.com`'s server logs—and every third-party analytics script on that page—have your password-reset token.

`Referrer-Policy` is you telling the driver:
> *"Tell them I came from `yourapp.com`—or better yet, tell them nothing at all. Keep the URL path and query string to yourself."*

---

## 2. How It Actually Works Under the Hood

Whenever a user clicks a link, submits a form, or loads an external image/script/iframe, the browser automatically attaches a `Referer` HTTP header (yes, famously misspelled in the 1990s HTTP spec, and we're stuck with it forever) to the outgoing request.

`Referrer-Policy` controls **how much** of the current URL is included in that `Referer` header (and in `document.referrer` in JavaScript).

### What Can Leak?
- **Password reset / magic login tokens:** `/auth/callback?token=xyz`
- **Internal user IDs / emails:** `/users/payam@company.com/billing`
- **Search queries:** `/search?q=confidential+project`
- **Admin panel routes:** `/super-secret-admin-v2/dashboard`

```http
# Server response
HTTP/1.1 200 OK
Referrer-Policy: strict-origin-when-cross-origin
```

> **💡 Aha! #1: Modern Browsers Changed the Default!**
> Years ago, browsers defaulted to `no-referrer-when-downgrade`, which leaked **full URLs + query strings** to every HTTPS site you linked to. Today, Chrome, Firefox, and Safari default to **`strict-origin-when-cross-origin`**. Still, setting it explicitly guarantees consistent behavior across older browsers, embedded WebViews, and strict security audits.

> **⚠️ Gotcha: Third-Party Assets Leak Too!**
> It's not just `<a href="...">` links. If your page at `/reset?token=123` loads an external `<img src="https://cdn.other.com/logo.png">` or `<script src="...">`, that external CDN receives your `Referer` header!

---

## 3. The Policy Values You Actually Need to Know

1. **`no-referrer`**
   - Sends **nothing**. Ever. Not even to your own domain.
   - *Use when:* Maximum privacy (e.g., banking, healthcare, sensitive admin panels).
2. **`same-origin`**
   - Sends the **full URL** to your own origin (`https://app.com` -> `https://app.com`), and **nothing** to external sites.
   - *Use when:* Your internal analytics need full paths, but outsiders get zero info.
3. **`strict-origin-when-cross-origin`** *(The Gold Standard Default)*
   - **Same-origin:** Sends full URL (`/dashboard?tab=2`).
   - **Cross-origin (HTTPS -> HTTPS):** Sends *only* the origin (`https://app.com/`), stripping path & query params.
   - **Downgrade (HTTPS -> HTTP):** Sends **nothing**.
4. **`unsafe-url`**
   - Sends the **full URL + query string** everywhere, even over plain HTTP.
   - *Use when:* Never. Seriously, it has `unsafe` right in the name.

---

## 4. Practical Implementation (Show, Don't Just Tell)

### HTTP Header (Nginx)
```nginx
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

### Node.js / Express (`helmet`)
```js
import helmet from 'helmet';

app.use(
  helmet.referrerPolicy({
    policy: 'strict-origin-when-cross-origin',
  })
);
```

### Per-Link Override in HTML
Need to keep `strict-origin-when-cross-origin` globally, but hide *everything* on one specific external link?
```html
<a href="https://external-site.com" rel="noreferrer">
  Click me (zero referrer sent!)
</a>
```

> **💡 Aha! #2: `Referer` vs `Referrer-Policy`**
> - The **request** header is spelled `Referer` (3 R's, historical typo).
> - The **response** header is spelled `Referrer-Policy` (4 R's, fixed in the modern spec).
> Don't let that trip you up in curl/Nginx configs!

---

## 5. Quick Comparison Table

| Policy | Same-Origin | Cross-Origin (HTTPS → HTTPS) | Downgrade (HTTPS → HTTP) |
| :--- | :--- | :--- | :--- |
| **`no-referrer`** | Nothing | Nothing | Nothing |
| **`same-origin`** | Full URL | Nothing | Nothing |
| **`strict-origin-when-cross-origin`** | Full URL | Origin only (`https://site.com/`) | Nothing |
| **`origin`** | Origin only | Origin only | Origin only |
| **`unsafe-url`** | Full URL | Full URL 😱 | Full URL 😱 |
