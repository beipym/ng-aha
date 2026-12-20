# Web Workers for Data Processing — Quick-Look Cheatsheet

**Mental Model:** Hire a sous-chef (background thread) to peel 50 lbs of potatoes so the head chef (UI thread) doesn't freeze.

## Syntax
```typescript
// Guard for SSR!
if (typeof Worker !== 'undefined') {
  const worker = new Worker(new URL('./app.worker', import.meta.url));
  worker.onmessage = ({ data }) => this.result.set(data);
  worker.postMessage(heavyPayload);
}
```

## Quick Rules
- **No DOM access:** Workers can't touch `window`, `document`, or Angular services.
- **Reuse workers:** Don't `new Worker()` on every click; wrap it in a singleton service.
- **Watch serialization cost:** `postMessage` clones data. Use `ArrayBuffer` transferables for huge binary payloads.
- **Use for:** 10k+ row sorting/filtering, CSV parsing, batch validation, crypto.
