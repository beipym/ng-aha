# Transport Security (HSTS): The Browser's "No-HTTP" Tattoo

## 1. Mental Model: The VIP Club With a Permanent Bouncer

Imagine you walk into a high-end club (`https://yourbank.com`). The bouncer at the door leans in and whispers:

> *"Listen, for the next year, if you ever try to walk up to the sketchy back-alley entrance (`http://yourbank.com`), don't even bother. Just teleport straight to the armored front door (`https://`). Even if a shady guy on the street hands you a flyer saying 'Free drinks at the back alley!', ignore him."*

That's **HSTS (`Strict-Transport-Security`)**. It's not a server-side redirect—it's a **sticky, browser-enforced memory** that says: *"Never, under any circumstances, talk to this domain over plain HTTP again."*

---

## 2. How It Actually Works Under the Hood

Normally, when a user types `example.com` in the address bar, the browser's default instinct is often to try `http://example.com` first (or follow an `http://` link), get a `301 Moved Permanently` redirect to `https://example.com`, and then load the site.

That **one single plain-HTTP request** is a goldmine for an attacker on the same Wi-Fi (MITM / SSL-stripping attack). They intercept the `http://` request, never let it upgrade to `https://`, and proxy everything through their own machine while the user sees a normal-looking site.

With HSTS:
1. The user visits `https://example.com` **once** over a valid HTTPS connection.
2. The server responds with the `Strict-Transport-Security` header.
3. The browser writes `example.com` + an expiration timestamp into its local **HSTS store** (a tiny internal database).
4. Next time the user types `http://example.com` or clicks an `http://` link, the browser **doesn't even send the HTTP packet**. It internally rewrites the request to `https://example.com` *before* it ever hits the network card (often shown as `307 Internal Redirect` in DevTools).

```http
# Server response over HTTPS
HTTP/1.1 200 OK
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

> **💡 Aha! #1: The `307 Internal Redirect` Illusion**
> Open Chrome DevTools -> Network tab on an HSTS-enabled site when you force `http://`. You'll see a `307 Internal Redirect` with `Non-Authoritative-Reason: HSTS`. **Zero bytes** went over the wire for that `http://` request. The browser literally talked to itself and upgraded the URL.

> **⚠️ Gotcha: HSTS Headers Over HTTP Are Ignored!**
> If your server sends `Strict-Transport-Security` over plain `http://`, the browser **throws it in the trash**. Why? Because an attacker could spoof it over HTTP and DoS your users. HSTS is *only* accepted over a valid, trusted HTTPS connection.

---

## 3. The Three Directives (And What They Actually Do)

### `max-age=<seconds>` (Required)
How long (in seconds) the browser remembers the rule.
- `max-age=31536000` = 1 year (the standard production value).
- `max-age=0` = **"Forget me!"** Tells the browser to immediately delete the domain from its HSTS store.

### `includeSubDomains` (Optional, but spicy)
Applies the HSTS rule to **every** subdomain (`api.example.com`, `staging.example.com`, `legacy-printer.example.com`).

> **⚠️ Gotcha: The `includeSubDomains` Trap**
> If you turn on `includeSubDomains` and you have *one* forgotten internal tool at `old-admin.example.com` that only runs HTTP (or has an expired/self-signed cert), **your users are locked out**. With HSTS active, browsers **do not** show the "Proceed anyway (unsafe)" button on certificate errors. It's a hard brick wall.

### `preload` (The Point of No Return)
`preload` is **not** an HTTP spec directive that browsers obey on its own. It's a **consent flag** telling browser vendors (Chrome, Firefox, Safari, Edge): *"Hey, I'm ready. Hardcode my domain into your browser's source code."*

Why? Remember the **TOFU (Trust On First Use)** problem: HSTS only protects you *after* your first HTTPS visit. Preloading ships your domain inside the browser binary itself, so even the **very first visit ever** is forced to HTTPS.

To actually get preloaded, you must:
1. Serve a valid certificate.
2. Redirect all `http://` traffic to `https://` on the same host.
3. Serve HSTS on the **root domain** with:
   - `max-age=31536000` (at least 1 year)
   - `includeSubDomains`
   - `preload`
4. Submit your domain at [hstspreload.org](https://hstspreload.org/).

> **💡 Aha! #2: Preload Is a Tattoo, Not a Sticky Note**
> Getting *onto* the HSTS preload list takes days/weeks. Getting *off* it requires submitting a removal request and waiting for browser release cycles—which can take **months** to reach users. Never add `preload` just to "see what happens."

---

## 4. Practical Implementation (Show, Don't Just Tell)

### Nginx
```nginx
server {
    listen 443 ssl http2;
    server_name example.com *.example.com;

    # Start small! 5 minutes (300s) for testing, then ramp up.
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
```
> **⚠️ Gotcha: Don't Forget `always` in Nginx!**
> Without `always`, Nginx only adds `add_header` to `200`, `201`, `204`, `206`, `301`, `302`, `303`, `304`, `307`, `308` responses. Error pages (`404`, `500`) won't get the header.

### Node.js / Express (with `helmet`)
```js
import helmet from 'helmet';

app.use(
  helmet.hsts({
    maxAge: 31536000,        // 1 year in seconds
    includeSubDomains: true, // Covers api.example.com, etc.
    preload: false,          // Keep false until you're 100% sure
  })
);
```

### Checking Your Browser's HSTS Cache (Chrome/Edge)
Want to see if your domain is stuck in HSTS?
Go to: `chrome://net-internals/#hsts`
- **Query HSTS/PKP domain**: Check if `example.com` is cached.
- **Delete domain security policies**: Nuke it locally when you accidentally bricked `localhost` or a staging domain.

---

## 5. Security & Performance Implications

- **Security:** Kills SSL-stripping attacks, protects session cookies from leaking over accidental `http://` links, and blocks users from clicking through bad-cert warnings (which stops naive phishing/MITM).
- **Performance:** Eliminates the `http://` -> `https://` `301` round-trip entirely on repeat visits (or *all* visits if preloaded). Faster initial load!
- **When to AVOID it:**
  - Local development (`localhost` usually doesn't need it, and if you enable it, you'll hate yourself when switching to an HTTP dev server).
  - Domains with legacy HTTP-only subdomains you can't upgrade yet (avoid `includeSubDomains`).

---

## 6. Quick Comparison Table

| Feature / Directive | What It Does | Protects First Visit? | Reversible? | Risk Level |
| :--- | :--- | :--- | :--- | :--- |
| **`max-age=300`** | Enforces HTTPS for 5 mins | ❌ No (TOFU) | ✅ Easy | 🟢 Low (Great for testing) |
| **`max-age=31536000`** | Enforces HTTPS for 1 year | ❌ No (TOFU) | ⚠️ Send `max-age=0` | 🟡 Medium |
| **`includeSubDomains`** | Applies to all `*.domain.com` | ❌ No (TOFU) | ⚠️ Send `max-age=0` | 🟠 High (Breaks HTTP subdomains) |
| **`preload`** | Hardcodes domain into browsers | ✅ **Yes!** | ❌ Takes months | 🔴 Very High (Permanent-ish) |
