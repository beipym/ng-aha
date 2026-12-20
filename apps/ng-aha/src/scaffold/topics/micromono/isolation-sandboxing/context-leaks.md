# Context Leaks (Global Namespace Collisions, Uncleaned Timers/Listeners)

## 1. The Mental Model: Checking Out of a Hotel Without Returning Your Key

Imagine checking out of a hotel, but leaving the TV on, the shower running, and your name still on the room's whiteboard. The next guest walks in, trips over your luggage, and gets billed for your pay-per-view movies.

In single-page apps and micro-frontends, **Context Leaks** happen when a feature or Remote unmounts, but leaves behind **timers, event listeners, or global `window` properties**. The UI is gone, but the ghost of that component keeps running in the background—leaking memory and corrupting the next route.

---

## 2. How It Works Under the Hood

### 1. Uncleaned Timers & Subscriptions
```ts
// ❌ LEAK: Component unmounts, but interval keeps firing every second forever!
ngOnInit() {
  setInterval(() => {
    this.analytics.ping(); // Holds 'this' (the entire component) in memory!
  }, 1000);
}

// ✅ CLEAN: Angular 16+ DestroyRef / takeUntilDestroyed
private destroyRef = inject(DestroyRef);

ngOnInit() {
  const id = setInterval(() => this.analytics.ping(), 1000);
  this.destroyRef.onDestroy(() => clearInterval(id));
}
```

### 2. Global Namespace Collisions (`window.*`)
If Remote A sets `window.APP_CONFIG = { env: 'billing' }` and Remote B sets `window.APP_CONFIG = { env: 'orders' }`, whoever loaded last wins—and Remote A silently reads Remote B's config.

> **💡 Aha! #1: `removeEventListener` Fails Silently If You Pass a New Function**
> Writing `window.addEventListener('resize', () => this.onResize())` and later calling `window.removeEventListener('resize', () => this.onResize())` **does nothing**. Those are two different arrow function references! Always store the exact function reference (or use `AbortController`).

```ts
// Pro tip: AbortController cleans up ALL listeners at once!
const controller = new AbortController();

window.addEventListener('resize', onResize, { signal: controller.signal });
document.addEventListener('keydown', onKey, { signal: controller.signal });

// On unmount:
controller.abort(); // Removes both listeners cleanly!
```

---

## 3. Edge Cases, Security & Performance

- **Detached DOM Nodes:** If a global listener holds a reference to a DOM element that was removed from the page, the browser's Garbage Collector **cannot** free that element—or its entire parent subtree.
- **Zombie WebSockets:** Leaving a WebSocket open when a user navigates away from a live dashboard wastes bandwidth and server connections, and can trigger state updates on unmounted components.
- **Security (Global Pollution):** Anything attached to `window` is readable and writable by any third-party script (analytics, chat widgets, browser extensions). Never store auth tokens or sensitive user data on `window`.

> **⚠️ Gotcha: Third-Party Libraries That Mutate `document.body`**
> Charting libraries, old jQuery plugins, and modal backdrops love appending `<div class="tooltip">` to `document.body` and forgetting to remove them on destroy. Always call `chart.destroy()` in `ngOnDestroy` / `useEffect` cleanup.

---

## 4. When to Use vs. Avoid

- **Always clean up:** `setInterval`, `setTimeout` (if long-lived), `addEventListener` on `window`/`document`, RxJS `Subscription`s, `WebSocket`s, `IntersectionObserver`s.
- **Never use `window.*` for app state:** Use scoped DI, Module Federation shared singletons, or namespaced symbols if you *must* attach metadata to `window`.

---

## 5. Quick Comparison

| Leak Type | Symptom | Fix |
| :--- | :--- | :--- |
| **Uncleaned `setInterval`** | CPU spikes, duplicate API calls after route change | `clearInterval` in `DestroyRef` / `useEffect` |
| **Global `window` Listeners** | Memory grows on every navigation | `AbortController` (`{ signal }`) |
| **Namespace Collision** | Random config/data overwritten by another MFE | Avoid `window.*`; use scoped DI / closures |
| **RxJS Subscriptions** | Ghost callbacks firing on dead components | `takeUntilDestroyed()` or `async` pipe |
