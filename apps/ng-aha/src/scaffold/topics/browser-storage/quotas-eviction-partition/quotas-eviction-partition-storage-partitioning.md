## Storage Partitioning (3rd-Party Context Isolation) [Advanced]

Historically, browser storage was keyed only by **Origin**. If `tracker.com` was embedded via an `<iframe>` on `news.com` and `shop.com`, both frames shared the exact same `localStorage`, `IndexedDB`, and `Cache Storage`, enabling cross-site tracking.

### How Partitioning Works

Modern browsers (Chrome, Firefox, Safari) now key storage by a **Storage Key** consisting of:

```
Storage Key = (Top-Level Site, Frame Origin, [Ancestor Chain Bit])
```

- **Top-Level Site**: The eTLD+1 (scheme + registrable domain) of the top-level tab URL.
- **Frame Origin**: The `(scheme, host, port)` of the embedded `<iframe>`.
- **Ancestor Chain Bit** (in Chromium): Distinguishes whether a same-origin frame is nested inside a cross-site frame (`a.com` -> `b.com` -> `a.com` is partitioned differently from `a.com` -> `a.com` to prevent same-origin bypasses).

### What Is Partitioned?

- `localStorage` & `sessionStorage`
- `IndexedDB`
- `Cache Storage`
- `OPFS`
- `BroadcastChannel`, `SharedWorker`, `Web Locks API` (`navigator.locks`)
- Service Workers (registered per partition)

### Impact on Real-World Apps

1. **Embedded Auth / Widgets**: An OAuth widget or payment `<iframe>` (`auth.provider.com`) embedded on `app1.com` cannot read the `localStorage` or `IndexedDB` session it wrote when embedded on `app2.com` or visited directly at `auth.provider.com`.
2. **Cookies & CHIPS**:
   - Standard third-party cookies are blocked or partitioned.
   - **`Partitioned` attribute (CHIPS)**: `Set-Cookie: sid=abc; Secure; SameSite=None; Partitioned` explicitly opts a cookie into per-top-level-site partitioning.
3. **Storage Access API (`document.requestStorageAccess()`)**:
   - Allows an embedded cross-site `<iframe>` (with user gesture/interaction) to request unpartitioned access to its first-party cookies/storage when legitimately needed (e.g., federated login).
