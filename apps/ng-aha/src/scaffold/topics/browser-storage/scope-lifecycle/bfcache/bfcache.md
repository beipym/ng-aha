# bfcache (Back/Forward Cache) Interactions — The Next.js Edition

---

## 1. The Mental Model: A Restaurant That Keeps Your Table

Imagine a restaurant with a **VIP back room**. When you leave to use the restroom, the staff doesn't clear your table. They keep your food warm, your drink full, and your seat reserved. When you come back, you sit right down — no waiting, no re-ordering. Everything is exactly as you left it.

**bfcache is that back room for your browser.**

When you navigate away from a page (back or forward), the browser doesn't tear it down. It freezes the entire page state — DOM, JavaScript heap, scroll position, even `fetch` in-flight state — and parks it in memory. When you hit Back, it _thaws_ the page instead of rebuilding it.

Next.js takes this further: it layers its own **Client Router Cache** on top, so even client-side navigations can skip network requests entirely. Two caches, one goal: make Back feel instant.

> **💡 Aha! #1:** bfcache isn't a Next.js feature — it's a _browser_ feature. Next.js just makes it play nicer with its hydration model. The browser does the heavy lifting; Next.js tries not to break it.

---

## 2. How It Actually Works Under the Hood

### The Browser Side

| Event      | When It Fires                                          | `persisted`                |
| ---------- | ------------------------------------------------------ | -------------------------- |
| `pagehide` | Page is entering bfcache (or unloading)                | `true` if entering bfcache |
| `pageshow` | Page is restored from bfcache (or fresh load)          | `true` if from bfcache     |
| `unload`   | **Deprecated for bfcache** — blocks caching if present | N/A                        |

The flow:

1. User clicks Back/Forward.
2. Browser checks bfcache eligibility.
3. If eligible: fires `pagehide` with `event.persisted === true`, freezes the page.
4. On return: fires `pageshow` with `event.persisted === true`, thaws the page.
5. **No network request. No HTML parse. No JS re-execution.** Just... resume.

> **💡 Aha! #2:** The `persisted` boolean is your only reliable signal. `document.visibilityState` can also be `'prerender'` in some bfcache scenarios, but `persisted` is the canonical check.

### The Next.js Side

Next.js has **two** client-side caches:

- **Router Cache**: Stores RSC payloads and static parts for dynamic pages. Default TTL: **30 seconds** (dev) / **5 minutes** (prod) for dynamic segments.
- **Prefetch Cache**: Stores full page payloads for `<Link>` prefetches. TTL: **30 seconds** in dev, **5 minutes** in prod (can be disabled).

When you navigate back via `<Link>`, Next.js checks its router cache first. If it hits, you get instant rendering. If it misses, it falls through to... bfcache (browser-level). If _that_ misses (e.g., full page load, hard navigation), you get a network request.

> **💡 Aha! #3:** Next.js Router Cache and browser bfcache are **different layers**. Router Cache = Next.js remembers your data. bfcache = browser remembers your _entire page_. They can both fire, and they can conflict.

---

## 3. The `pageshow` / `pagehide` Lifecycle in Practice

Here's what you actually write in a Next.js app:

```tsx
// app/use-client-lifecycle.ts
'use client';

import { useEffect } from 'react';

export function useBackForwardHandler() {
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        console.log('🧊 Restored from bfcache!');
        // Re-validate stale data here
        refetchIfStale();
      }
    }

    function onPageHide(event: PageTransitionEvent) {
      if (event.persisted) {
        console.log('🥶 Freezing into bfcache...');
        // Save critical state before freeze
        saveDraftToStorage();
      }
    }

    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);
}
```

> **⚠️ Gotcha:** `unload` is **dead** for bfcache. If you register an `unload` handler, Chrome/Firefox will **refuse to cache your page**. Use `pagehide` instead. Always.

---

## 4. Edge Cases That Will Bite You

### 4.1 Stale Authentication Tokens

This is the #1 bfcache horror story. User logs out, navigates to `/login`, then hits Back. If bfcache restores `/dashboard` with the old token in memory, you've got a security hole.

```tsx
// The WRONG way:
const token = localStorage.getItem('token'); // Reads stale token from bfcache!

// The RIGHT way:
function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) {
    // Re-check auth status server-side or via SWR/React Query
    queryClient.invalidateQueries({ queryKey: ['auth'] });
  }
}
```

> **⚠️ Gotcha:** bfcache restores the **exact JS heap** from when you left. Any variable, closure, or cached value is frozen in time. If your token expired 10 minutes ago, bfcache doesn't know that.

### 4.2 `setTimeout` / `setInterval` Weirdness

Timers are **paused** during bfcache freeze. When you return, they resume — but the elapsed time is gone. A `setTimeout(fn, 5000)` that had 2 seconds left when frozen will still have 2 seconds when thawed, not 5.

```js
// User leaves after 1s of a 5s timer
// bfcache freezes. Timer has 4s remaining.
// User returns 10 minutes later.
// Timer fires in ~4s (not immediately, not after full 10min).
```

> **💡 Aha! #4:** This is actually _feature_ not a bug for things like animations or progress bars. But for "check if session expired" logic? It's a disaster. Use `Date.now()` comparisons, not timer counts.

### 4.3 Form State Preservation

bfcache preserves form inputs _as they were_. This is usually great (user doesn't lose their typed email), but can be surprising:

```tsx
// User types "john@" in search, navigates away, comes back.
// Search box still shows "john@" — bfcache restored it.
// But your React state might think it's "" if you didn't sync properly.
```

### 4.4 Service Worker Interference

If you have a Service Worker with `fetch` handlers, it can intercept navigation requests _before_ bfcache gets a chance. Your bfcache entry might be created, but the SW's response could override the cached state.

> **⚠️ Gotcha:** SW + bfcache = complexity. Test both paths (SW active vs. SW disabled) separately.

---

## 5. Security & Performance Implications

### Security

- **Token/credential exposure**: Frozen pages retain old auth tokens in JS memory.
- **DOM manipulation**: Malicious extensions or injected scripts could theoretically read frozen DOM state.
- **Mitigation**: Always re-validate auth on `pageshow` with `persisted === true`. Never trust frozen credentials.

### Performance

- **Memory pressure**: bfcache entries consume RAM. Browsers limit total bfcache size (~500MB in Chrome).
- **Eviction**: Oldest/least-used pages get evicted first. Large pages with heavy JS are more likely to be evicted.
- **Next.js mitigation**: The Router Cache reduces reliance on bfcache for client-side navs, meaning less memory pressure on the browser's bfcache.

> **💡 Aha! #5:** Next.js 14+ actually _reduces_ bfcache reliance by using its own Router Cache for client-side navigation. This means bfcache is mainly useful for **full page navigations** (e.g., typing a URL, opening in new tab, or hard redirects).

---

## 6. When to Use / When to Avoid

### ✅ USE bfcache (or let it happen naturally)

- Content pages (blog posts, docs, articles)
- E-commerce product pages (users frequently browse back/forward)
- Any page where re-fetching is expensive
- Pages with complex forms users might accidentally leave

### ❌ AVOID / EXPECT ISSUES WITH bfcache

- Real-time dashboards (stocks, trading, live scores)
- Apps with aggressive auto-refresh
- Pages with complex WebSocket state
- Authenticated flows where token expiry matters

> **💡 Aha! #6:** You can't truly _disable_ bfcache (browsers don't expose an API for that), but you CAN use `pagehide` + `persisted` to detect and handle restoration gracefully. That's the Next.js way.

---

## 7. Practical Patterns for Next.js

### Pattern 1: Revalidate on Restore

```tsx
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function useBfcacheRevalidation() {
  const router = useRouter();

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        // Invalidate React Query / SWR caches
        queryClient.refetchQueries({ type: 'active' });

        // Or force a full router refresh for critical pages
        // router.refresh()
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [router]);
}
```

### Pattern 2: Save/Restore Critical State

```tsx
'use client';
import { useEffect, useRef } from 'react';

export function useBfcacheState() {
  const savedRef = useRef<any>(null);

  useEffect(() => {
    const handlePageHide = (event: PageTransitionEvent) => {
      if (event.persisted) {
        // Save critical state before freeze
        savedRef.current = {
          scrollY: window.scrollY,
          formData: getFormData(),
          timestamp: Date.now(),
        };
        // Optionally persist to sessionStorage as backup
        sessionStorage.setItem('bfcache-backup', JSON.stringify(savedRef.current));
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted && savedRef.current) {
        // Restore state
        restoreFormData(savedRef.current.formData);
        window.scrollTo(0, savedRef.current.scrollY);
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);
}
```

### Pattern 3: Detecting bfcache in Next.js Middleware (Server-Side)

You can't control bfcache from middleware, but you CAN control what your Server Components return:

```tsx
// app/layout.tsx
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {/* This wrapper component runs on every navigation */}
        <BfcacheHandler>{children}</BfcacheHandler>
      </body>
    </html>
  );
}
```

---

## 8. Debugging bfcache

Chrome DevTools → Application → **Back/Forward Cache** panel shows:

- Which pages are cached
- Why they were evicted
- Memory usage

You can also use the `PerformanceObserver`:

```js
// Check bfcache eligibility
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.name === 'navigation' && entry.type === 'back_forward') {
      console.log('Navigation was back/forward, check bfcache!');
    }
  }
});
observer.observe({ type: 'navigation', buffered: true });
```

> **⚠️ Gotcha:** Chrome's bfcache panel shows "eligible" but the page might still be evicted due to memory pressure. Always test on low-memory devices.

---

## 9. Comparison Table: All the Caches

| Cache                      | Layer   | Scope                       | TTL                          | Controlled By |
| -------------------------- | ------- | --------------------------- | ---------------------------- | ------------- |
| **Browser bfcache**        | Browser | Full page (DOM + JS)        | Browser-managed (~500MB cap) | Browser       |
| **Next.js Router Cache**   | Next.js | RSC payloads + static parts | 30s (dev) / 5min (prod)      | Next.js       |
| **Next.js Prefetch Cache** | Next.js | Full page payloads          | 30s (dev) / 5min (prod)      | Next.js       |
| **HTTP Cache**             | Network | Static assets               | `Cache-Control` headers      | Server        |
| **Service Worker Cache**   | Network | Anything SW caches          | SW-managed                   | Developer     |

---

## 10. Quick Reference Cheat Sheet

```
┌─────────────────────────────────────────────────┐
│  bfcache Quick Debug Commands                   │
├─────────────────────────────────────────────────┤
│  chrome://flags/#back-forward-cache            │
│  → Enable/disable bfcache for testing          │
│                                                 │
│  DevTools → Application → Back/Forward Cache   │
│  → See cached pages and eviction reasons       │
│                                                 │
│  Performance panel → Back/Forward Cache track  │
│  → Visualize bfcache hits/misses              │
└─────────────────────────────────────────────────┘
```

---

## 11. Summary: The Golden Rules

1. **Never use `unload`** — use `pagehide` with `persisted` check.
2. **Always revalidate auth** on bfcache restore.
3. **Don't fight bfcache** — embrace it and handle restoration gracefully.
4. **Use `Date.now()`** for time-sensitive logic, not timers.
5. **Test on real devices** — desktop bfcache behavior ≠ mobile.
6. **Remember**: bfcache is a _browser_ feature; Next.js just plays nice with it.

> **💡 Aha! #7:** The best bfcache strategy isn't "disable it" or "fight it." It's "detect it, validate it, and gracefully restore." That's the Next.js philosophy in a nutshell.

---

# v2

# bfcache (Back/Forward Cache) Interactions [Next]

## 1. The Mental Model: Pausing a Video Game vs. Rebooting

Think of **bfcache (Back/Forward Cache)** as **putting your video game console into Sleep Mode** instead of turning it off.

- **Normal HTTP Cache:** You turned the console off. When you press Back, the browser boots the game from scratch, re-parses HTML/CSS/JS (maybe from disk cache), re-runs `DOMContentLoaded`, and rebuilds the world.
- **bfcache:** You hit **Pause / Sleep**. The browser freezes the _entire_ page in RAM—DOM tree, JavaScript heap, scroll position, form inputs, and even paused timers. When the user hits Back or Forward, the browser **unfreezes** the exact same page in **0–50ms**.

> **💡 Aha! #1: bfcache is an _in-memory snapshot_, not a network cache.**
> Your `window` object, JS variables, closures, and DOM state don't get recreated—they literally **resume** from where they were frozen.

---

## 2. How It Works Under the Hood

When a user navigates away from Page A to Page B:

1. Instead of destroying Page A, the browser **freezes** Page A's execution:
   - JavaScript tasks, `setTimeout`/`setInterval`, `requestAnimationFrame`, and pending promises are **paused**.
   - The DOM, CSSOM, and JS heap stay intact in memory.
2. `pagehide` fires on Page A. If `event.persisted` is `true`, the page is entering bfcache.
3. When the user clicks **Back** from Page B:
   - Page A is **restored** from memory.
   - `pageshow` fires on Page A with `event.persisted === true`.
   - Paused timers and tasks **resume** as if no time passed (or catch up, depending on the timer).

```js
// Detect when a page is restored from bfcache:
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    console.log('Resumed from bfcache! JS heap & DOM are still alive.');
    // Re-sync stale UI (e.g., auth state, cart count, live prices)
  } else {
    console.log('Fresh page load.');
  }
});

// Detect when a page is being frozen into bfcache:
window.addEventListener('pagehide', (event) => {
  if (event.persisted) {
    console.log('Going into bfcache. Clean up temporary connections!');
  } else {
    console.log('Page is being permanently unloaded.');
  }
});
```

> **⚠️ Gotcha: `DOMContentLoaded` and `load` DO NOT fire on bfcache restore!**
> If you only initialize analytics, auth checks, or WebSocket reconnects inside `DOMContentLoaded`, they **will not run** when a user hits Back. Always use `pageshow` (checking `event.persisted`) for logic that must run on back/forward navigation.

---

## 3. What Silently Breaks bfcache (The Classic Dev Traps)

Browsers are strict: if freezing a page could leave something in a broken or inconsistent state, the browser **refuses to use bfcache** and falls back to a full reload.

### 1. `unload` Event Listeners (The #1 Killer)

Adding `window.addEventListener("unload", ...)`—even in a third-party script—historically **disables bfcache** in many browsers because `unload` implies the page is being torn down, which contradicts freezing it.

- **Fix:** Use `pagehide` or `visibilitychange` instead.

### 2. `Cache-Control: no-store`

If your server sends `Cache-Control: no-store` on the HTML document, browsers will **never** put that page in bfcache (since `no-store` signals sensitive data that must not be cached anywhere).

- **Fix:** Only use `no-store` on truly sensitive pages (e.g., banking/checkout confirmation), not on every route by default.

### 3. Open Connections & Locks

- **Open IndexedDB transactions** or `versionchange` listeners.
- **Active WebSockets, WebRTC, or `BroadcastChannel`** (in some browsers, or if they hold locks).
- **Web Locks API** (`navigator.locks.request(...)`) held across navigation.
- **Fix:** Close or pause these in `pagehide`, and reopen them in `pageshow`!

```js
let socket;

function connect() {
  socket = new WebSocket('wss://example.com/live');
}

window.addEventListener('pageshow', (e) => {
  if (e.persisted || !socket) connect();
});

window.addEventListener('pagehide', () => {
  socket?.close(); // Don't block bfcache with an open socket
  socket = null;
});
```

> **💡 Aha! #2: `beforeunload` doesn't _always_ block bfcache, but it's risky.**
> `beforeunload` is only meant for "Are you sure you want to leave?" prompts when there are unsaved changes. Add it _only_ when the form is actually dirty, and remove it once saved.

---

## 4. Debugging bfcache in the Real World

You don't have to guess why bfcache didn't trigger:

1. **Chrome DevTools:** `Application` → `Back/forward cache` → click **"Test back/forward cache"**. It will navigate away, navigate back, and tell you the exact **NotRestoredReasons** (e.g., `unload` listener, `Cache-Control: no-store`, open WebSocket).
2. **Programmatic Monitoring (`NotRestoredReasons` API):**
   ```js
   const navEntry = performance.getEntriesByType('navigation')[0];
   console.log(navEntry?.notRestoredReasons);
   // Returns structured reasons why the previous page wasn't restored from bfcache
   ```

---

## 5. When to Embrace (and When to Avoid) bfcache

### Embrace It When:

- You want **instant Back/Forward navigation** (huge win for Core Web Vitals, especially **INP** and **LCP** on back navigations).
- Users frequently bounce between a list/search page and detail pages.

### Avoid / Opt Out When:

- The page displays **strictly confidential data** (e.g., bank balances, medical records) where hitting Back after logout must _never_ show stale sensitive UI—use `Cache-Control: no-store`.
- You _do_ use bfcache on auth-gated pages, **always** re-verify session/auth state in `pageshow` when `event.persisted === true` and redirect if logged out.

---

## 6. Quick Comparison Table

| Feature / Behavior              | Normal Navigation / HTTP Cache        | bfcache (Back/Forward Cache)                  |
| :------------------------------ | :------------------------------------ | :-------------------------------------------- |
| **What's cached?**              | Raw network responses (HTML/CSS/JS)   | **Entire live page** (DOM + JS heap + scroll) |
| **Restore speed**               | Fast-ish (still parses & executes JS) | **Instant** (0–50ms, just unfreezes RAM)      |
| **`DOMContentLoaded` / `load`** | Fires every time                      | **Does NOT fire** on restore                  |
| **Events to listen to**         | `DOMContentLoaded`, `load`            | `pageshow` (`event.persisted`), `pagehide`    |
| **JS timers & state**           | Reset from scratch                    | **Paused & resumed** with exact same state    |
| **Killed by `unload`?**         | No                                    | **Yes** (use `pagehide` / `visibilitychange`) |
| **Killed by `no-store`?**       | Skips HTTP cache                      | **Skips bfcache completely**                  |
