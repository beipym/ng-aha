# Clear-Site-Data Header

## 1. The Mental Model: The Nuclear "Men in Black" Neuralyzer

Think of the **`Clear-Site-Data`** HTTP response header as **the browser's Men in Black neuralyzer**.

Normally, when a user logs out, your server deletes their session cookie and hopes your frontend JavaScript remembers to clean up `localStorage`, `IndexedDB`, and Service Worker caches. If you miss one spot, stale user data lingers on the machine.

With `Clear-Site-Data`, the server sends a single HTTP response header on `/logout` and says:  
**"Wipe everything for this origin—cookies, storage, caches, all of it. Right now."**

> **💡 Aha! #1: It's a _server-driven_ origin wipe, not a client-side script.**
> Even if your frontend JS crashes mid-logout, the browser itself enforces the cleanup the moment it reads the HTTP response header.

---

## 2. How It Works Under the Hood

When a browser receives an HTTPS response containing `Clear-Site-Data`, it parses the comma-separated list of **directives** (wrapped in double quotes) and synchronously or asynchronously nukes those storage buckets for the **entire origin** (e.g., `https://app.example.com`).

### The Directives

- **`"cache"`:** Clears the HTTP cache for the origin.
- **`"cookies"`:** Deletes all cookies for the origin (including `HttpOnly` cookies that JS can't even touch!).
- **`"storage"`:** Wipes `localStorage`, `sessionStorage`, `IndexedDB`, Service Worker registrations, Cache API, and WebSQL/FileSystem.
- **`"executionContexts"`:** Reloads all open tabs/iframes on that origin so in-memory JS state doesn't survive.
- **`"*"`:** The wildcard—wipes **all** of the above.

```http
HTTP/1.1 200 OK
Content-Type: application/json
Clear-Site-Data: "cache", "cookies", "storage"
```

Or the full nuclear option:

```http
Clear-Site-Data: "*"
```

> **⚠️ Gotcha: Double quotes are MANDATORY!**
> `Clear-Site-Data: cookies, storage` (without quotes) is **silently ignored** by browsers. Every directive must be a quoted string: `"cookies"`, `"storage"`, `"*"`.

---

## 3. Classic Dev Traps & Edge Cases

### 1. HTTPS Only (Secure Contexts)

`Clear-Site-Data` is **completely ignored** over plain `http://` (except `http://localhost` for local dev). It requires a secure context (`https://`).

### 2. It's Origin-Wide, Not Path-Scoped

If you send `Clear-Site-Data: "storage"` from `https://example.com/admin/logout`, it doesn't just clear `/admin`—it wipes `localStorage` and `IndexedDB` for **all of `https://example.com`**.

### 3. Performance Cliff: `"cache"` and `"*"`

Using `"cache"` or `"*"` forces the browser to dump every cached JS bundle, CSS file, and image for your origin. The user's next page load will be a **cold cache** hit.

- **Better for logout:** `Clear-Site-Data: "cookies", "storage"` (keeps static assets cached while nuking all user data).

### 4. Browser Quirks & `"executionContexts"`

`"executionContexts"` forces open tabs on the same origin to reload, which can abruptly interrupt a user if they have another tab open. Use it only when you _must_ kill in-memory JS state (e.g., high-security banking/admin apps).

```js
// Example: Express/Node.js logout endpoint
app.post('/logout', (req, res) => {
  // 1. Invalidate server-side session
  req.session.destroy();

  // 2. Tell the browser to wipe cookies + client storage (keep static HTTP cache)
  res.setHeader('Clear-Site-Data', '"cookies", "storage"');
  res.status(200).json({ ok: true });
});
```

> **💡 Aha! #2: It's the _only_ clean way to wipe `HttpOnly` cookies + `IndexedDB` + Service Workers in one shot.**
> Client-side `document.cookie` can't touch `HttpOnly` cookies, and `localStorage.clear()` doesn't touch `IndexedDB` or Service Workers. `Clear-Site-Data` handles all of them atomically.

---

## 4. When to Use (and When to Avoid) It

### Use It When:

- **User Logout (`/logout`):** Guaranteeing zero leftover PII, auth tokens, or offline caches on shared/public devices.
- **Account Switching:** Ensuring User B never sees User A's cached IndexedDB or `localStorage` data.
- **Emergency Cache/SW Recovery:** If you shipped a broken Service Worker that's trapping users on a buggy version, serving `Clear-Site-Data: "storage"` on a recovery endpoint unregisters it cleanly.

### Avoid It When:

- **Normal page loads:** Never put it on regular routes—you'll destroy performance and log users out.
- **Multi-app same-origin setups:** If `example.com/app1` and `example.com/app2` share an origin, wiping `"storage"` on `app1` logout will nuke `app2` as well.

---

## 5. Quick Comparison Table

| Directive                 | What It Wipes                                                             | Keeps Static Assets Cached? | Use Case                                      |
| :------------------------ | :------------------------------------------------------------------------ | :-------------------------- | :-------------------------------------------- |
| **`"cookies"`**           | All cookies (including `HttpOnly`)                                        | Yes                         | Auth session cleanup                          |
| **`"storage"`**           | `localStorage`, `sessionStorage`, `IndexedDB`, Service Workers, Cache API | Yes                         | Full client-state & offline-data wipe         |
| **`"cache"`**             | Browser HTTP cache                                                        | **No**                      | Force-busting stale HTTP responses            |
| **`"executionContexts"`** | Reloads all open tabs/iframes on origin                                   | N/A                         | Killing in-memory JS state                    |
| **`"*"`**                 | Everything above                                                          | **No**                      | Nuclear reset (security incident / full wipe) |
