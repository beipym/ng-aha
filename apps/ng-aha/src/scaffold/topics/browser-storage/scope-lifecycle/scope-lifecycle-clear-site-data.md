## `Clear-Site-Data` Header [Next]

`Clear-Site-Data` is an HTTP response header (requires HTTPS / secure context) that instructs the browser to synchronously purge client-side data for the **origin** (or site, for cookies).

### Syntax & Directives

```http
Clear-Site-Data: "cache", "cookies", "storage", "executionContexts"
```

Or wildcard:

```http
Clear-Site-Data: "*"
```

| Directive                 | What It Clears                                                                                                          |
| :------------------------ | :---------------------------------------------------------------------------------------------------------------------- |
| **`"cache"`**             | HTTP disk/memory cache for the origin.                                                                                  |
| **`"cookies"`**           | All cookies for the **origin's host/domain** (including `HttpOnly` cookies). Also clears channel IDs / token bindings.  |
| **`"storage"`**           | `localStorage`, `sessionStorage`, `IndexedDB`, `Cache Storage`, `OPFS`, and unregisters Service Workers for the origin. |
| **`"executionContexts"`** | Reloads all open browsing contexts (tabs/iframes) belonging to the origin.                                              |
| **`"*"`**                 | Clears all of the above (plus client hints / prefetch caches where supported).                                          |

### Practical Use Cases & Caveats

- **Logout Endpoints**: Returning `Clear-Site-Data: "cookies", "storage"` on `POST /logout` guarantees a clean slate even if client-side JS fails to clear `localStorage` or `IndexedDB`.
- **Performance Impact**: Clearing `"cache"` or `"storage"` can block the response/navigation while the browser synchronously purges large IndexedDB/OPFS stores.
- **Browser Support**: Widely supported in Chromium and Firefox; Safari has partial/evolving support (notably, verify `"storage"` and `"executionContexts"` behavior in target WebKit versions).
