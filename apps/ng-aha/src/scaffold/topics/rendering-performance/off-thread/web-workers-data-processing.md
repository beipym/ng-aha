# Web Workers for Data Processing: Hire a Sous-Chef Instead of Freezing the Kitchen

Imagine you're a head chef plating 50 dishes, and someone hands you a 50-pound bag of potatoes to peel. If you stop plating to peel potatoes yourself, **every customer in the restaurant starves** until you're done.

In Angular, the **main thread** is the head chef—it handles UI rendering, animations, clicks, and Change Detection. If you filter 50,000 rows, sort a massive dataset, or run batch validation on the main thread, the browser **freezes** (jank, dropped frames, unresponsive clicks). A **Web Worker** is your sous-chef: a separate background thread that peels the potatoes and hands you the finished bowl via `postMessage()`.

---

## 1. How Web Workers Work in Angular

Angular CLI has first-class support for Web Workers (`ng generate web-worker <name>`).

- **Separate thread:** Runs in a completely isolated global scope (`self`, not `window`).
- **No DOM access:** A Web Worker **cannot** touch `document`, `window`, `localStorage`, or Angular components.
- **Communication:** Strictly asynchronous via `worker.postMessage(data)` and `worker.onmessage`.

```typescript
// data-processor.worker.ts
/// <reference lib="webworker" />

addEventListener('message', ({ data }) => {
  // Heavy CPU work: 50,000-row filter + sort
  const filtered = data.rows
    .filter((r: any) => r.amount > data.minAmount)
    .sort((a: any, b: any) => b.amount - a.amount);

  postMessage(filtered);
});
```

```typescript
// dashboard.component.ts
const worker = new Worker(new URL('./data-processor.worker', import.meta.url));

worker.onmessage = ({ data }) => {
  this.processedRows.set(data); // Updates UI smoothly!
};

worker.postMessage({ rows: this.rawRows(), minAmount: 100 });
```

> **💡 Aha! #1: Structured Clone vs. Transferable Objects**
> By default, `postMessage(data)` **copies** the entire object using the Structured Clone algorithm. If you send a 50MB JSON array, cloning it can freeze the main thread *anyway*! For binary data (`ArrayBuffer`, `Uint8Array`), pass it as a **Transferable** (`worker.postMessage(buffer, [buffer])`) to move ownership in $O(1)$ with zero copying.

---

## 2. Edge Cases & Classic Dev Traps

### Trap A: Spawning a New Worker on Every Request
Creating `new Worker(...)` spins up a brand-new OS thread and downloads/parses the worker script. Reuse a **single** long-lived worker instance (e.g., inside an `@Injectable({ providedIn: 'root' })` service) and terminate it only when no longer needed (`worker.terminate()`).

### Trap B: Sending Functions or Class Instances
Structured Clone **cannot** serialize functions, DOM nodes, or prototype methods. If you send a class instance, it arrives on the other side as a plain JSON object—all methods are stripped!

> **⚠️ Gotcha: SSR (Server-Side Rendering)**
> `Worker` does **not** exist in Node.js! Always guard with `typeof Worker !== 'undefined'` or `isPlatformBrowser(this.platformId)` before instantiating a Web Worker, or your SSR build will crash.

---

## 3. When to Use (and Avoid) Web Workers

- **Use it for:** Filtering/sorting 10,000+ rows, CSV/Excel/JSON parsing, batch form/schema validation, image/canvas pixel manipulation, crypto/hashing.
- **Avoid it for:** Small arrays (< 1,000 items), simple API calls (HTTP is already async!), or anything needing DOM access.

---

## 4. Comparison: Main Thread vs. Web Worker

| Aspect | Main Thread | Web Worker |
| :--- | :--- | :--- |
| **UI Responsiveness** | Freezes on heavy CPU work | Always 60fps smooth |
| **DOM / `window` Access** | ✅ Full access | ❌ None |
| **Data Passing** | Direct memory reference | `postMessage` (Structured Clone / Transferable) |
| **SSR Safe?** | N/A | Needs `typeof Worker !== 'undefined'` |
