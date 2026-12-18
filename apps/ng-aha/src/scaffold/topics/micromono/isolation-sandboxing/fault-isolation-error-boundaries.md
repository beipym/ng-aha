# Fault Isolation & Error Boundaries (Fallback Shells for Crashed Remotes)

## 1. The Mental Model: Watertight Bulkheads on a Submarine

Why didn't the Titanic stay afloat? Because the water spilled over the top of one compartment into the next. Modern submarines use **sealed watertight bulkheads**: if Compartment 3 springs a leak, you slam the hatch shut. Compartment 3 is toast, sure—but the rest of the submarine keeps cruising.

In a micro-frontend (MFE) architecture, **Fault Isolation & Error Boundaries** are your watertight bulkheads. If the `analytics-widget` Remote crashes with `Cannot read properties of undefined (reading 'chart')`, your `checkout` button and `navbar` must stay 100% alive.

---

## 2. How It Works Under the Hood

There are **two** places a Remote can die:
1. **Load Time:** The Remote's server is down, CORS fails, or `remoteEntry.js` 404s.
2. **Runtime:** The Remote loads fine, then throws an unhandled exception during rendering or in an async effect.

### Catching Load-Time Crashes (Fallback Shell)
Wrap your dynamic import / `loadRemoteModule` in a `.catch()` that returns a safe, lightweight **Fallback Component** instead of letting the router explode:

```ts
// Host: Graceful fallback when a Remote fails to download
async function loadSafeRemote(remoteName: string, exposedModule: string) {
  try {
    return await loadRemoteModule({ remoteName, exposedModule });
  } catch (err) {
    // Log to Sentry/Datadog, then return a harmless placeholder
    console.error(`[MFE Bulkhead] ${remoteName} failed to load:`, err);
    return { default: RemoteUnavailableFallbackComponent };
  }
}
```

### Catching Runtime Crashes (Error Boundaries)
- **React:** Wrap each Remote mount in a class-based `ErrorBoundary` (`componentDidCatch` / `getDerivedStateFromError`).
- **Angular:** Angular doesn't have React-style template `<ErrorBoundary>` out of the box—an uncaught error in a child component bubbles up to the global `ErrorHandler`. To isolate a Remote, either:
  - Wrap the Remote's bootstrap/mount in a `try/catch` + custom `ErrorHandler` provided at the Remote's wrapper injector, OR
  - Mount the Remote inside an `<iframe>` / Web Component with its own isolated error boundary.

> **💡 Aha! #1: Global `window.onerror` Doesn't Tell You *Which* Remote Died**
> By default, an unhandled error in a Remote just hits `window.onerror` on the Host. If you have 5 Remotes on one dashboard, wrapping each Remote's mount point in its own boundary lets you replace *only* the broken widget with a "Retry" button instead of showing a full-page crash screen.

---

## 3. Edge Cases, Security & Performance

- **The "Retry" Button Trap:** If a Remote crashed because `remoteEntry.js` 404'd, and the browser cached that 404 or Module Federation cached the failed promise, clicking "Retry" might immediately return the *cached* failure. Append a cache-buster or reset the federation container if you support hot-retrying.
- **Silent Infinite Loops:** Error boundaries catch *thrown exceptions*, not `while(true)` loops or memory leaks. Only an `<iframe>` (or Web Worker) gives you true CPU/process-level isolation.
- **Security (Error Message Leakage):** Never render raw `err.stack` or internal server URLs in your Fallback UI in production—show a friendly *"This section is temporarily unavailable"* message and ship the stack trace to your telemetry tool.

> **⚠️ Gotcha: Shared State Corruption Before Crash**
> If a Remote mutates a **shared global store** right before crashing, the Error Boundary will hide the broken UI, *but the corrupted state remains in the Host*. Keep Remote state isolated!

---

## 4. When to Use vs. Avoid

- **Use Fault Isolation when:**
  - Loading third-party or independently deployed Remotes.
  - Rendering non-critical dashboard widgets (ads, recommendations, analytics) alongside critical flows (checkout, auth).
- **Avoid over-engineering it when:**
  - A Remote *is* the entire page (e.g., `/login` failed to load—you can't really "isolate" a dead login page, just show a clean full-page retry).

---

## 5. Quick Comparison

| Failure Type | Where It Happens | How to Isolate | User Sees |
| :--- | :--- | :--- | :--- |
| **Network / 404** | `loadRemoteModule()` | `try/catch` returning Fallback Component | "Widget unavailable [Retry]" |
| **Render Crash** | Component tree | React `ErrorBoundary` / Scoped `ErrorHandler` | Contained fallback box |
| **Infinite Loop / Freeze** | Main JS thread | `<iframe>` (process/frame isolation) | Only that frame freezes |
