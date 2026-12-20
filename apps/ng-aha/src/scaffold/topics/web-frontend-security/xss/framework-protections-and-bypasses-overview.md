# Framework Protections & Bypasses — Overview

## Default Protections
| Framework | Safe by Default | Built-in Sanitization |
| :--- | :--- | :--- |
| **Angular** | `{{ expr }}`, `[textContent]` | `DomSanitizer` on `[innerHTML]`, `[style]`, `[href]`, `[src]` |
| **React** | `{expr}` in JSX | Escapes text nodes; `href="javascript:..."` needs care in older versions |

---

## The Escape Hatches (Where XSS Happens)
- **Angular:**
  - `DomSanitizer.bypassSecurityTrustHtml()` / `Script` / `Style` / `Url` / `ResourceUrl`
  - `elementRef.nativeElement.innerHTML = ...`
- **React:**
  - `dangerouslySetInnerHTML={{ __html: ... }}`
  - `ref.current.innerHTML = ...`
- **Both:**
  - Unvalidated `href` / `src` (`javascript:...`, `data:...`)
  - Unescaped `</script>` in SSR `window.__STATE__` JSON

---

## Safe Fixes
1. **Sanitize first:** Wrap untrusted HTML with `DOMPurify.sanitize(html)` *before* `bypassSecurityTrustHtml` or `dangerouslySetInnerHTML`.
2. **Allowlist URLs:** Only permit `http:`, `https:`, and `mailto:` via `new URL(input)`.
3. **Stay in the framework:** Use Angular `Renderer2` / templates or React JSX instead of `.innerHTML`.
4. **Enforce CSP Trusted Types:** `require-trusted-types-for 'script'` catches raw DOM sinks at the browser level.
