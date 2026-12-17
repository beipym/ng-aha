In web development and browser security, an **origin** (often called a **site origin**) is the exact combination of three parts of a URL:

1. **Scheme (protocol):** e.g., `http://` or `https://`
2. **Host (domain/subdomain or IP):** e.g., `example.com` or `api.example.com`
3. **Port:** e.g., `:443`, `:80`, `:3000` _(if omitted, the browser uses the default port for the scheme—`80` for HTTP, `443` for HTTPS)_

Paths, query parameters, and hash fragments are **not** part of the origin.

For example, the URL:
`https://app.example.com:443/dashboard?tab=1#top`
has the origin:
`https://app.example.com`

---

### Same-Origin vs. Cross-Origin

Two URLs share the **same origin** only if all three parts match. Comparing against `https://example.com/page1`:

| URL                              | Same Origin? | Why?                                 |
| :------------------------------- | :----------- | :----------------------------------- |
| `https://example.com/page2`      | **Yes**      | Same scheme, host, and port (443)    |
| `http://example.com/page1`       | **No**       | Different scheme (`http` vs `https`) |
| `https://api.example.com/page1`  | **No**       | Different host (subdomain differs)   |
| `https://example.com:8080/page1` | **No**       | Different port (`8080` vs `443`)     |

---

### Why It Matters

Browsers use the origin as the fundamental security boundary:

- **Same-Origin Policy (SOP):** By default, scripts running on one origin cannot read responses, DOM elements, `localStorage`, or cookies belonging to another origin.
- **CORS (Cross-Origin Resource Sharing):** A server must explicitly opt in (via headers like `Access-Control-Allow-Origin`) to let another origin read its responses.

---

### "Origin" vs. "Site"

In modern browser specs (like `SameSite` cookies), **site** and **origin** are slightly different:

- **Origin** = `scheme + host + port` (strict).
- **Site** = `scheme + eTLD+1` (e.g., `https://example.com`, ignoring subdomains and ports).

So `https://app.example.com` and `https://api.example.com` are **cross-origin**, but **same-site**.
