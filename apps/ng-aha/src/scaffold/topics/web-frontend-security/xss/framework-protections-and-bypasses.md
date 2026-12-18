# Framework Protections & Bypasses

Modern frontend frameworks like **Angular** and **React** eliminate most classic Reflected and Stored XSS by default—**as long as you stay inside their safe rendering paths**. The moment you step outside those guardrails (or misuse an escape hatch), you are back to raw DOM security.

---

## 1. How Auto-Escaping Works

### Angular
Angular treats all values bound into templates as untrusted by default:
- **Interpolation (`{{ value }}`)**: Escapes HTML special characters (`<`, `>`, `&`, `"`, `'`) into text nodes. `<script>alert(1)</script>` renders literally as text.
- **Property Binding (`[textContent]`, `[value]`, etc.)**: Sets DOM properties directly rather than parsing HTML.
- **Built-in Sanitization (`DomSanitizer`)**: For security-sensitive contexts, Angular automatically sanitizes values before rendering:
  - **HTML**: `[innerHTML]="userHtml"` strips `<script>`, `<iframe>`, `onload=`, `onerror=`, etc.
  - **Style**: `[style]="userStyle"` strips dangerous CSS (e.g., `expression()`, `url(javascript:...)`).
  - **URL**: `[href]="userUrl"` / `[src]="userUrl"` blocks `javascript:` and `data:` URIs, rewriting them to `unsafe:javascript:...`.
  - **Resource URL**: `[src]` on `<iframe>`, `<script>`, `<object>`, `<embed>`—Angular **refuses** to render any dynamic URL unless explicitly trusted.

### React
- **JSX Text (`<div>{userInput}</div>`)**: React escapes strings before inserting them into the DOM, converting `<` to `&lt;`, etc.
- **Attributes (`<a href={url}>`)**: React does **not** automatically strip `javascript:` URLs in all versions (React 16.9+ logs a warning; React 19+ blocks `javascript:` in `href`/`action`, but older apps or custom attributes remain vulnerable).

---

## 2. Common Bypasses & Escape Hatches

### A. Angular `DomSanitizer.bypassSecurityTrust*`
Angular provides five explicit bypass methods:
- `bypassSecurityTrustHtml(value)`
- `bypassSecurityTrustStyle(value)`
- `bypassSecurityTrustScript(value)`
- `bypassSecurityTrustUrl(value)`
- `bypassSecurityTrustResourceUrl(value)`

**The Trap:** Developers often call `bypassSecurityTrustHtml(userInput)` just to render rich text, links, or SVGs—completely disabling Angular's sanitizer.

```typescript
// VULNERABLE: User-controlled HTML bypasses Angular's sanitizer
this.trustedHtml = this.sanitizer.bypassSecurityTrustHtml(comment.body);
```

### B. React `dangerouslySetInnerHTML`
React's equivalent escape hatch:

```tsx
// VULNERABLE: Raw HTML injected directly into the DOM
<div dangerouslySetInnerHTML={{ __html: comment.body }} />
```

### C. Direct DOM Manipulation
Frameworks cannot protect you if you bypass their virtual DOM / template engine:
- **Angular:** `elementRef.nativeElement.innerHTML = userInput`
- **React:** `ref.current.innerHTML = userInput`
- **Vanilla APIs:** `document.write()`, `insertAdjacentHTML()`, `outerHTML`, `eval()`

### D. Unsafe URLs (`javascript:` / `data:`)
Even with auto-escaping, binding untrusted URLs to `href`, `src`, `formAction`, or `xlink:href` can execute JavaScript when clicked or loaded:

```tsx
// VULNERABLE in older React or custom components
<a href={userProfile.website}>Website</a>
// If userProfile.website === "javascript:alert(document.cookie)"
```

### E. SSR & Hydration State Injection
When serializing initial state into `<script>` tags during Server-Side Rendering (e.g., `window.__INITIAL_STATE__ = ...`), an unescaped `</script>` inside a user-controlled string breaks out of the script tag and executes arbitrary HTML/JS.

---

## 3. Safe Patterns & Fixes

### 1. Sanitize Before Bypassing
If you must render rich HTML, sanitize it with a battle-tested library like **DOMPurify** *before* passing it to `bypassSecurityTrustHtml` or `dangerouslySetInnerHTML`.

```typescript
// Angular + DOMPurify
import DOMPurify from 'dompurify';

const cleanHtml = DOMPurify.sanitize(comment.body);
this.trustedHtml = this.sanitizer.bypassSecurityTrustHtml(cleanHtml);
```

```tsx
// React + DOMPurify
import DOMPurify from 'dompurify';

<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(comment.body) }} />
```

### 2. Validate URLs Explicitly
Never trust `href` or `src` from user input without checking the protocol:

```typescript
function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}
```

### 3. Avoid `ElementRef.nativeElement` / `ref.current.innerHTML`
- In Angular, use `Renderer2` (`setProperty`, `createText`) or template bindings.
- In React, render structured JSX instead of raw HTML strings.

### 4. Enforce Trusted Types
Pair framework protections with a **Content Security Policy (CSP)** using `require-trusted-types-for 'script'`. Angular has built-in Trusted Types support (`angular` and `angular#unsafe-bypass` policies) that lets you audit or block every `bypassSecurityTrust*` call at the browser level.

---

## 4. Quick Audit Checklist
- [ ] Search the codebase for `bypassSecurityTrust` (Angular) and `dangerouslySetInnerHTML` (React).
- [ ] Verify every occurrence is wrapped with `DOMPurify.sanitize()` or strictly static/trusted data.
- [ ] Search for `.nativeElement.innerHTML`, `.current.innerHTML`, `insertAdjacentHTML`, and `document.write`.
- [ ] Check all dynamic `[href]`, `[src]`, and `href={...}` bindings for `http:` / `https:` protocol validation.
- [ ] Ensure SSR JSON serialization escapes `<` (e.g., `\u003c`).
