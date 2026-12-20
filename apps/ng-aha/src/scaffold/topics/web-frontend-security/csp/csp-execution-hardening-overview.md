# CSP Execution Hardening — Quick-Look Cheatsheet

> **Mental Model:**
> - **Nonce** = Single-use VIP wristband stamped per request.
> - **Hash** = Biometric fingerprint of an exact, unchanging script.
> - **`'unsafe-inline'`** = Propping the back door open with a brick.
> - **`'unsafe-eval'`** = Letting anyone hand the DJ a napkin with code to run.

## The Rules of Thumb

1. **Use Nonces (`'nonce-...'`)** if you have a server/SSR/edge worker generating HTML per request.
   - *Trap:* **Never** cache HTML containing a nonce.
   - *Angular tip:* Set `ngCspNonce` on `<app-root>` or provide `CSP_NONCE`.
2. **Use Hashes (`'sha256-...'`)** if you serve static HTML (S3, CDN, static SPA).
   - *Trap:* Even one extra space or newline changes the hash—generate them at build time.
3. **Add `'strict-dynamic'`** so your nonce-trusted boot script can load lazy chunks without whitelisting every CDN domain.
4. **Ditch `'unsafe-inline'`** (note: modern browsers ignore `'unsafe-inline'` automatically whenever a nonce or hash is present).
5. **Ditch `'unsafe-eval'`**—never pass strings to `setTimeout("...")`, and use AOT compilation (modern Angular doesn't need it).

## Copy-Paste Hardened `script-src`

```http
# SSR / Dynamic HTML
Content-Security-Policy: script-src 'nonce-RANDOM_PER_REQUEST' 'strict-dynamic';

# Static SPA (with build-time script hash)
Content-Security-Policy: script-src 'self' 'sha256-BASE64_HASH_HERE' 'strict-dynamic';
```
