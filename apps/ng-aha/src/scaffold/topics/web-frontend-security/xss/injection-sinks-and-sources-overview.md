# Injection Sinks & Sources — Quick-Look Cheatsheet

> **TL;DR:** **Sources** bring untrusted data in (`location.search`, `location.hash`, `postMessage`). **Sinks** decide whether that data stays harmless text or becomes executable code.

---

## The Danger List (Avoid with Untrusted Data)

* **HTML Sinks:** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write()` → `<img src=x onerror=...>` executes!
* **JS Execution Sinks:** `eval()`, `new Function()`, `setTimeout("string", 100)` → runs raw JS.
* **URL Sinks:** `location.href`, `a.href`, `window.open()` → `javascript:alert(1)` executes!

---

## The Safe Zone

* **`textContent`** (and Angular `{{ }}`): Treats everything as literal text. Zero HTML parsing, zero JS execution, faster than `innerText`.
* **Need HTML?** Sanitize first with **DOMPurify** before touching `innerHTML`.
* **Need URLs?** Whitelist `http:` / `https:` protocols only.
* **Need `setTimeout`?** Pass a **function**, never a string.
