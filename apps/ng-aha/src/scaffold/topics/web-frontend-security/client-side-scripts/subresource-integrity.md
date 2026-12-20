# Subresource Integrity (SRI): The Comprehensive Guide

## 1. What is Subresource Integrity (SRI)?

Subresource Integrity (SRI) is a security feature that enables browsers to verify that fetches for resources (e.g., from a third-party content delivery network or CDN) are delivered without unexpected manipulation. It works by allowing you to present a cryptographic hash to the browser that it can check against the actual resource it fetches.

The primary goal of SRI is to protect users from compromised third-party resources. If a CDN you rely on is hacked, or if the content delivery network serves a malicious file, the browser will detect the mismatch between the expected hash and the actual file, and will refuse to execute or render the resource.

## 2. How SRI Works

SRI works by associating a cryptographic hash with a specific resource. 

1.  **Generation:** You compute a cryptographic hash (SHA-256, SHA-384, or SHA-512) of the resource file you intend to use.
2.  **Implementation:** You embed this hash in the `integrity` attribute of a `<link>` (for stylesheets) or `<script>` tag.
3.  **Validation:** When the browser fetches the resource, it computes the hash of the fetched content. If the computed hash matches the value in the `integrity` attribute, the resource is loaded. If they do not match, the browser blocks the resource.

## 3. Generating SRI Hashes

To generate an SRI hash, you can use OpenSSL command-line tools or online generators. The hash must be prefixed with the algorithm used (e.g., `sha384-`).

### Using OpenSSL (Command Line)

**Linux / macOS:**
```bash
# For a CSS file
openssl dgst -sha384 -binary style.css | openssl base64 -A

# For a JS file
openssl dgst -sha384 -binary script.js | openssl base64 -A
```

**Windows (PowerShell):**
```powershell
# For a CSS file
$bytes = (New-Object System.Net.WebClient).DownloadData('http://example.com/style.css')
$sha = $([System.Security.Cryptography.SHA384]::Create().ComputeHash($bytes))
$hash = [System.Convert]::ToBase64String($sha)
Write-Output "sha384-$hash"
```

### Best Practices for Hashing
*   **SHA-384** is generally recommended as a good balance of security and string length.
*   **SHA-256** is acceptable and shorter.
*   **SHA-512** is also secure but results in longer strings.
*   Avoid MD5 or SHA-1, as they are no longer considered cryptographically secure.

## 4. Implementation Syntax

### Stylesheets (`<link>`)

```html
<link 
  rel="stylesheet" 
  href="https://example.com/css/theme.css" 
  integrity="sha384-09Z5m2z2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2" 
  crossorigin="anonymous"
>
```

### Scripts (`<script>`)

```html
<script 
  src="https://example.com/js/app.js" 
  integrity="sha384-09Z5m2z2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2W2" 
  crossorigin="anonymous">
</script>
```

### Dynamic Imports (`<link rel="modulepreload">`)
SRI can also be used for module preloads:
```html
<link 
  rel="modulepreload" 
  href="https://example.com/js/module.js" 
  integrity="sha384-..." 
  crossorigin="anonymous"
>
```

## 5. The Critical `crossorigin` Attribute

When using SRI, you **must** include the `crossorigin="anonymous"` attribute if the resource is served from a different origin (e.g., a CDN). 

Without `crossorigin="anonymous"`, the browser treats the request as a standard same-origin request for the purpose of error reporting and CORS. However, for SRI to function correctly on cross-origin resources, the resource must be requested with CORS headers enabled (`Access-Control-Allow-Origin`). Setting `crossorigin="anonymous"` ensures the request is made in CORS mode.

## 6. Security Considerations and Limitations

### What SRI Protects Against
*   **CDN Compromise:** If the CDN is breached and serves malicious JS/CSS, the hash mismatch prevents execution.
*   **Man-in-the-Middle (MitM):** SRI helps prevent injection of malicious code during transit, provided the initial integrity hash was securely distributed.

### What SRI Does NOT Protect Against
*   **XSS (Cross-Site Scripting):** SRI does not protect your site from XSS vulnerabilities in your own code.
*   **Compromised HTML:** If an attacker can modify your main HTML document (the one containing the `<script>` or `<link>` tags), they can simply change the `integrity` hash to match the malicious file they are serving. SRI relies on the trustworthiness of the HTML document that references it.
*   **First-Party Compromise:** SRI is designed for third-party resources. If you serve `app.js` from your own server, SRI adds little value because the attacker likely has access to your server anyway.

## 7. Dynamic SRI Generation

Maintaining static SRI hashes is tedious and prone to error whenever a dependency is updated. A common strategy is to use a build tool or script to generate and inject hashes.

### Example Build Script (Node.js)
```javascript
const crypto = require('crypto');
const fs = require('fs');
const fetch = require('node-fetch'); // hypothetical fetch

async function generateSRI(url) {
  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  const hash = crypto.createHash('sha384').update(Buffer.from(buffer)).digest('base64');
  return `sha384-${hash}`;
}
```

## 8. Browser Compatibility

SRI is supported in all modern browsers:
*   Chrome 45+
*   Firefox 43+
*   Safari 11.1+ (macOS), 14+ (iOS)
*   Edge 15+

## 9. Conclusion

Subresource Integrity is a vital defense-in-depth mechanism for web applications relying on third-party resources. While it is not a silver bullet for all security issues (especially XSS), it significantly raises the bar for attackers attempting to supply-chain attack your users via compromised CDNs.
