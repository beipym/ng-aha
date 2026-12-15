# `sessionStorage`: The Browser's Etch A Sketch

---

## 1. What `sessionStorage` Actually Is

If `localStorage` is a sticky note taped to your browser, `sessionStorage` is an **Etch A Sketch** handed to a single browser tab.
Write something on it, refresh the page—still there. Navigate to another site and hit the **Back** button—still there.
**Close the tab?** _Shake, shake._ Gone forever.

It shares the exact same **Web Storage API** as `localStorage` (5 methods, 1 property):

```js
sessionStorage.setItem('step', '2'); // Write
sessionStorage.getItem('step'); // Read -> '2'
sessionStorage.removeItem('step'); // Delete one
sessionStorage.clear(); // Nuke everything for this tab + origin
sessionStorage.key(0); // Get key name at index 0
sessionStorage.length; // How many items are stored
```

> **💡 Aha! #1: "Session" means _Tab_ Session, NOT _User_ Session**
> Opening a second tab to the exact same URL does **not** share `sessionStorage` with the first tab. Each tab gets its own isolated universe. That's actually its superpower: a user can have two tabs open to your app without them clobbering each other's state!

---

## 2. The Tab-Cloning Twist (The Sneakiest `sessionStorage` Fact)

You'd think a new tab always starts with an empty `sessionStorage`, right? **Mostly—except when it doesn't.**

1. **Duplicate Tab** (right-click tab → Duplicate): The browser **clones** the original tab's `sessionStorage` into the new tab.
2. **`window.open('/checkout')`** (or `<a href="/checkout" target="_blank" rel="opener">`): Same-origin tabs opened this way also get a **snapshot copy** of the opener's `sessionStorage`.

> **💡 Aha! #2: It's a _copy_, not a _shared reference_**
> Once duplicated or opened, the two tabs immediately diverge. Changing `sessionStorage` in Tab B will **never** affect Tab A.

---

## 3. No Cross-Tab Telepathy

Remember how `localStorage` fires a `storage` event in _other_ tabs when you change a key?

```js
// This will NOT fire for changes made in other tabs' sessionStorage!
window.addEventListener('storage', (event) => {
  // Only fires for localStorage (or same-tab sessionStorage in very specific cases)
});
```

> **💡 Aha! #3: Tabs can't spy on each other's `sessionStorage`**
> Because every tab has its own private `sessionStorage`, there's no cross-tab `storage` event to sync them. If you need tabs to talk, use `localStorage`, `BroadcastChannel`, or `SharedWorker`.

---

## 4. It Survives More Than You Think

Before the tab closes, `sessionStorage` is surprisingly resilient:

- **Page reload (`F5` / `Ctrl+R`)**: Survives!
- **Browser crash + "Restore closed tab" (`Ctrl+Shift+T`)**: Modern browsers usually restore `sessionStorage` too!
- **Redirecting away and coming back**: Say you're on `app.com`, redirect to `accounts.google.com` for OAuth, and redirect back to `app.com`. Your `sessionStorage` on `app.com` is **still there** waiting for you.

> **💡 Aha! #4: That's why `sessionStorage` is great for OAuth `state` & PKCE `code_verifier`**
> You generate a random `state` before redirecting to the auth provider, and verify it when they redirect back to your callback URL—all isolated to that single tab.

---

## 5. The Classic Traps (Inherited from `localStorage`)

Because `sessionStorage` uses the exact same engine under the hood, it has the exact same gotchas:

1. **Strings Only:** `sessionStorage.setItem('count', 1)` stores `"1"`. `sessionStorage.setItem('ok', false)` stores `"false"` (which is truthy!). Always use `JSON.stringify()` / `JSON.parse()` wrapped in `try/catch`.
2. **Synchronous & Blocking:** Runs on the main thread. Don't dump megabytes of JSON into it on every keystroke.
3. **5MB-ish Limit (UTF-16):** Exceeding it throws `QuotaExceededError`. Always wrap `setItem` in `try/catch`.
4. **Dot Notation Trap:** Don't do `sessionStorage.length = 'oops'`. Use `getItem` / `setItem` / `removeItem`.
5. **XSS Can Still Read It:** Any JavaScript on the page can run `JSON.stringify(sessionStorage)`. Never store high-privilege secrets if XSS is a risk.

---

## 6. When Should You Actually Use `sessionStorage`?

- **Multi-step form wizards:** User fills Step 1, refreshes by accident—data is safe. Opens a second tab to start a _different_ application—no collision!
- **Tab-specific UI state:** Scroll position, active accordion, or table filters for _this_ tab only.
- **Preventing double-submit on refresh:** Set a flag like `submitted = 'true'` for the life of the tab.
- **OAuth / Redirect flows:** Temporary `state` or `code_verifier` that shouldn't leak across tabs.

---

## 7. Quick Comparison: Pick the Right Tool

| Feature                 | `sessionStorage`          | `localStorage`          | Cookies               | `IndexedDB`             |
| :---------------------- | :------------------------ | :---------------------- | :-------------------- | :---------------------- |
| **Lifetime**            | Until tab closes          | Forever (until cleared) | Until expiry          | Forever (until cleared) |
| **Shared Across Tabs?** | No (per-tab!)             | Yes (same origin)       | Yes (same origin)     | Yes (same origin)       |
| **Capacity**            | ~5–10 MB                  | ~5–10 MB                | ~4 KB                 | Hundreds of MB+         |
| **Sent to Server?**     | No                        | No                      | Yes (every HTTP req!) | No                      |
| **Async?**              | No (Blocking)             | No (Blocking)           | No                    | Yes (Non-blocking)      |
| **Best For**            | Wizards, tab state, OAuth | Theme, drafts, UI state | Auth (`HttpOnly`)     | Offline apps, big data  |
