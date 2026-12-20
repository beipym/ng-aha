# Trusted Types API & Context-Aware Output Encoding (Advanced)

DOM XSS happens when untrusted strings reach dangerous browser sinks (`innerHTML`, `eval`, `script.src`). **Trusted Types** locks down the sinks at the browser level, while **Context-Aware Output Encoding** ensures data is safely represented for the exact parser context it enters.

---

## 1. Trusted Types API (`require-trusted-types-for 'script'`)

### How It Works
When enabled via CSP, the browser **rejects raw strings** in DOM XSS sinks and throws a `TypeError` unless the value is a typed object (`TrustedHTML`, `TrustedScript`, or `TrustedScriptURL`) produced by an approved policy.

```http
Content-Security-Policy:
  require-trusted-types-for 'script';
  trusted-types default angular angular#unsafe-bypass my-sanitizer;
```

- `require-trusted-types-for 'script'`: Enforces Trusted Types on all DOM XSS sinks.
- `trusted-types ...`: Allowlists which policy names can be created via `trustedTypes.createPolicy()`. Without this, any script could create a passthrough policy.

### The Three Trusted Types & Their Sinks
| Type | Protects Sinks |
| :--- | :--- |
| **`TrustedHTML`** | `element.innerHTML`, `outerHTML`, `insertAdjacentHTML()`, `document.write()`, `iframe.srcdoc` |
| **`TrustedScript`** | `eval()`, `Function()`, `setTimeout(str)`, `setInterval(str)`, `script.textContent` |
| **`TrustedScriptURL`** | `script.src`, `Worker()`, `SharedWorker()`, `importScripts()` |

### Creating a Policy
```typescript
import DOMPurify from 'dompurify';

const sanitizerPolicy = window.trustedTypes?.createPolicy('my-sanitizer', {
  createHTML: (input: string) => DOMPurify.sanitize(input, { RETURN_TRUSTED_TYPE: false }),
  createScriptURL: (input: string) => {
    const url = new URL(input, window.location.origin);
    if (url.origin !== window.location.origin) {
      throw new TypeError(`Blocked untrusted script URL: ${input}`);
    }
    return url.toString();
  }
});

// Usage:
element.innerHTML = sanitizerPolicy.createHTML(userHtml) as unknown as string;
```

### Rollout Strategy & Angular Integration
1. **Start in Report-Only Mode:**
   ```http
   Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; report-uri /csp-reports;
   ```
2. **Use `default` Policy as a Temporary Shim:** If third-party libraries write raw strings to `innerHTML`, a `default` policy intercepts them automatically.
3. **Angular Built-in Policies:** Angular ships with `angular`, `angular#bundler`, and `angular#unsafe-bypass`. Auditing or omitting `angular#unsafe-bypass` in your CSP lets you strictly block `DomSanitizer.bypassSecurityTrust*` at the browser level.

---

## 2. Context-Aware Output Encoding

HTML-entity encoding (`&lt;`, `&gt;`) **only** protects the HTML body context. Using it in JavaScript, URL, or CSS contexts either breaks functionality or leaves XSS wide open.

### The 5 Parser Contexts

| Context | Example | Required Encoding / Defense |
| :--- | :--- | :--- |
| **1. HTML Body** | `<div>USER</div>` | Escape `&`, `<`, `>`, `"`, `'` to HTML entities (`&lt;`, etc.). |
| **2. HTML Attribute** | `<input value="USER">` | **Always quote attributes.** Escape `"`, `'`, `&`, `<`, `>`. Unquoted attributes break on spaces (`onmouseover=alert(1)`). |
| **3. JavaScript / JSON** | `<script>const x = ...;</script>` | `JSON.stringify()` alone is **unsafe** in `<script>` (`</script>` closes the tag). Escape `<` → `\u003c`, `>` → `\u003e`, `&` → `\u0026`. |
| **4. URL** | `<a href="USER">` / `?q=USER` | Use `encodeURIComponent()` for query params. For full URLs (`href`/`src`), **allowlist protocols** (`http:`, `https:`, `mailto:`). |
| **5. CSS** | `style="color: USER"` | Avoid dynamic CSS. If unavoidable, hex-encode non-alphanumerics (`\XX `) and block `url()`, `expression()`, `-moz-binding`. |

### Nested (Polyglot) Contexts
When data passes through multiple parsers, **encode in reverse order of execution** (innermost context first, outermost last):

```html
<!-- Context: URL inside JS string inside HTML attribute -->
<button onclick="navigate('...')">Go</button>
```
1. **URL-encode** the parameter (`encodeURIComponent`).
2. **JS-escape** the string (`\u0027`, `\u003c`, etc.).
3. **HTML-attribute-encode** the result (`&quot;`, `&amp;`, etc.).

*(Better yet: avoid inline event handlers completely and use `addEventListener` + `data-*` attributes.)*
