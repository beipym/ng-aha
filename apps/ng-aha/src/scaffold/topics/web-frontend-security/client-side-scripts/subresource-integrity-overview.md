# Subresource Integrity (SRI) Cheatsheet

## What is it?
A security feature (`integrity` attribute) that ensures a browser fetches a resource (JS/CSS) from a third party without unexpected manipulation.

## Syntax
`<script src="..." integrity="sha384-..." crossorigin="anonymous"></script>`

## Quick Commands

### Generate SHA-384 Hash (OpenSSL)
**Linux/Mac:**
`openssl dgst -sha384 -binary file.js | openssl base64 -A`

### Generate SHA-256 Hash (OpenSSL)
**Linux/Mac:**
`openssl dgst -sha256 -binary file.js | openssl base64 -A`

### Generate Hash (Browser Console)
Copy-paste this into the console to fetch and hash a resource:
```javascript
fetch('https://example.com/file.js')
  .then(res => res.arrayBuffer())
  .then(buf => {
    const hash = crypto.subtle.digest('SHA-384', buf)
      .then(h => 'sha384-' + btoa(String.fromCharCode(...new Uint8Array(h))));
    hash.then(console.log);
  });
```

## Key Rules
1.  **Always use `crossorigin="anonymous"`** with SRI on external resources.
2.  **Do not** use SRI for scripts on your own domain (it won't stop XSS).
3.  **Update hashes** whenever the file content changes.
4.  **Use SHA-384 or SHA-512** for best security.
