# Injection Sinks & Sources (`innerHTML`, `outerHTML`, `document.write`, `eval()` vs `textContent`)

> **The Mental Model: The Meat Grinder**
> A **Source** is where raw ingredients enter your kitchen (URL params, `localStorage`, `postMessage`, user input). A **Sink** is the appliance you feed them into. Feed a suspicious potato into `textContent` (a salad bowl) and it's just a weird potato. Feed it into `innerHTML` or `eval()` (an industrial meat grinder) and it turns into active JavaScript.

---

## 1. Sources: Where Untrusted Data Enters

A **Source** is any JavaScript property or API that an attacker can influence:

* **URL & Navigation:** `location.search`, `location.hash`, `location.href`, `document.referrer`
* **Client Storage:** `localStorage`, `sessionStorage`, `IndexedDB` (if compromised earlier)
* **Cross-Context Messaging:** `window.name`, `postMessage` (`event.data`)
* **User/API Input:** Form fields, WebSocket messages, unvalidated API responses

> **💡 Aha! #1: `location.hash` is a stealth Source**
> Anything after `#` stays in the browser. Server logs and WAFs never see it, making `location.hash` the #1 favorite Source for DOM-based XSS.

---

## 2. Dangerous Sinks: Where Data Becomes Code

### A. HTML Sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`)
These parse strings as **HTML**, creating DOM nodes and firing event handlers (`onerror`, `onload`).

```typescript
const name = new URLSearchParams(location.search).get('name') ?? '';

// ❌ HTML Sink: parses tags and executes event handlers
el.innerHTML = `Hello, ${name}`;
// If name = "<img src=x onerror=alert('pwned')>" -> executes JS!
```

* **`outerHTML`:** Same danger as `innerHTML`, except it replaces the **entire element** itself, not just its children.
* **`document.write()`:** The dinosaur of sinks. Writes directly to the HTML parser stream—and if called *after* the page has loaded, it **wipes the entire document** first.

### B. Execution Sinks (`eval()`, `new Function()`, `setTimeout(string)`)
These take a string and execute it **directly as JavaScript**—no HTML tags needed.

```typescript
const expr = location.hash.slice(1);

// ❌ Execution Sink: runs arbitrary JS
eval(expr);               // Runs immediately
setTimeout(expr, 100);    // Runs string as code (always pass a function instead!)
```

> **⚠️ Gotcha: `setTimeout` and `setInterval` have a hidden `eval()` mode**
> Passing a **string** as the first argument (`setTimeout("doThing()", 100)`) invokes `eval()` under the hood. Always pass a **function reference** (`setTimeout(() => doThing(), 100)`).

### C. Navigation Sinks (`location.href`, `window.open`, `a.href`)
Assigning a `javascript:` URL to a navigation sink executes code when clicked or navigated:

```typescript
// ❌ Navigation Sink
link.href = userProvidedUrl; // If "javascript:alert(1)" -> XSS on click!
```

---

## 3. The Safe Sink: `textContent` (and `innerText`)

`textContent` treats the string as **plain text**, never as HTML or JS. The browser automatically escapes `<`, `>`, and `&` at the rendering level.

```typescript
const name = '<img src=x onerror=alert(1)>';

// ✅ Safe Sink: renders literal text, zero execution
el.textContent = `Hello, ${name}`;
// Output on screen: Hello, <img src=x onerror=alert(1)>
```

* **Angular note:** `{{ value }}` in templates compiles down to `textContent` under the hood—safe by default.

> **💡 Aha! #2: `textContent` vs `innerText`**
> Both are safe against XSS, but `textContent` is **faster** because it doesn't trigger a CSS layout/reflow calculation to figure out what's "visible." Use `textContent` by default.

---

## 4. Quick Comparison Table

| Sink | What It Parses | XSS Risk | Safe Alternative |
| :--- | :--- | :--- | :--- |
| `innerHTML` / `outerHTML` | HTML | **High** (event handlers) | `textContent` or `DOMPurify.sanitize()` |
| `document.write()` | HTML stream | **High** (+ wipes page) | `createElement()` + `textContent` |
| `eval()` / `new Function()` | JavaScript | **Critical** | `JSON.parse()` (for data), real functions |
| `setTimeout(str, ms)` | JavaScript | **Critical** | `setTimeout(fn, ms)` |
| `location.href` / `a.href` | URL | **High** (`javascript:`) | Validate protocol (`https:` / `http:` only) |
| `textContent` | Plain text | **None** | — (It *is* the safe alternative) |
