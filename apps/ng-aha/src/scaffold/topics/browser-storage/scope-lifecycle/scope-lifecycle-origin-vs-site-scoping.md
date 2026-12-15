## Origin Scoping vs Site Scoping (`SameSite`) [Core]

Browsers use two distinct security boundaries for storage: **Origin** and **Site**.

| Boundary          | Definition                                            | Examples (compared to `https://app.example.com:8443`)                                                                                                                           | Used By                                                                |
| :---------------- | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------- |
| **Origin**        | `(scheme, host, port)`                                | `https://api.example.com` -> **Cross-Origin**<br>`http://app.example.com` -> **Cross-Origin**<br>`https://app.example.com:443` -> **Cross-Origin**                              | `localStorage`, `sessionStorage`, `IndexedDB`, `Cache Storage`, `OPFS` |
| **Site** (eTLD+1) | `(scheme, registrable domain)` via Public Suffix List | `https://api.example.com` -> **Same-Site**<br>`https://app.example.com:443` -> **Same-Site** (ports ignored)<br>`http://app.example.com` -> **Cross-Site** (schemeful SameSite) | Cookies (`SameSite`), Storage Partitioning key                         |

### Key Mechanics

- **Schemeful Same-Site**: Modern browsers include the scheme (`http` vs `https`) in site comparisons. `http://example.com` and `https://example.com` are **cross-site**.
- **Public Suffix List (PSL)**: Prevents `github.io` or `co.uk` from being treated as a single site. `a.github.io` and `b.github.io` are **cross-site** because `github.io` is on the PSL.
- **Storage Partitioning (State Partitioning)**:
  - Historically, an `<iframe>` from `tracker.com` embedded on `news.com` and `shop.com` shared the same `localStorage` and `IndexedDB`.
  - Modern browsers (Chrome, Firefox, Safari) partition storage by **(Top-Level Site, Frame Origin)**.
  - Result: `tracker.com` inside `news.com` gets an isolated storage bucket from `tracker.com` inside `shop.com`.
- **Cookie Scoping**:
  - Cookies are **not** port-scoped or protocol-scoped by default (though `Secure` restricts to HTTPS).
  - **Host-only cookie** (no `Domain` attribute): Sent only to the exact host (`app.example.com`).
  - **Domain cookie** (`Domain=example.com`): Sent to `example.com` and all subdomains (`api.example.com`, `a.b.example.com`).
  - **`SameSite` attribute**: Controls whether cookies are attached to **cross-site** requests (`Strict`, `Lax`, `None; Secure`), independent of which domain owns the cookie.
