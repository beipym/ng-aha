# Trusted Types & Context-Aware Encoding — Overview

## Trusted Types API
Enforces typed objects (`TrustedHTML`, `TrustedScript`, `TrustedScriptURL`) instead of raw strings at DOM XSS sinks.

```http
Content-Security-Policy:
  require-trusted-types-for 'script';
  trusted-types default angular my-sanitizer;
```

- **Rollout:** Start with `Content-Security-Policy-Report-Only`.
- **Policy:** `trustedTypes.createPolicy('my-sanitizer', { createHTML: (s) => DOMPurify.sanitize(s) })`.
- **Angular:** Uses `angular`, `angular#bundler`, and `angular#unsafe-bypass`.

---

## Context-Aware Output Encoding
HTML-entity encoding only works in **HTML body**. Match encoding to the exact parser:

| Context | Defense |
| :--- | :--- |
| **HTML Body** | Entity-encode `& < > " '` |
| **HTML Attribute** | Always quote attributes + entity-encode |
| **JS / `<script>` JSON** | `JSON.stringify()` + escape `<` (`\u003c`), `>` (`\u003e`), `&` (`\u0026`) |
| **URL** | `encodeURIComponent()` for params; allowlist `http:`/`https:` for `href`/`src` |
| **CSS** | Avoid dynamic CSS; hex-encode & block `url()` / `expression()` |

**Nested contexts:** Encode innermost → outermost (e.g., URL → JS → HTML attribute), or eliminate inline handlers.
