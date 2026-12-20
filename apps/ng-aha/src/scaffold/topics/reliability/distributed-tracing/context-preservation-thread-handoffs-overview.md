# Context Preservation Across Thread Handoffs — Quick Overview

> **Mental Model:** A Web Worker is a runner on a **different track**. They can't see Angular's DI or `Zone.js`—you have to **physically hand them the baton** (`traceId`) in `postMessage()`.

## The Golden Rules
1. **No Mutable `this.activeTraceId`:** Overlapping RxJS streams will overwrite each other. Capture `traceId` in a **closure** or attach it to the stream's payload.
2. **Use a Worker Envelope:** Always send `{ traceId, payload }` to `worker.postMessage()` and echo `traceId` back in the response.
3. **Correlate Responses:** Check `event.data.traceId === traceId` so concurrent worker jobs don't mix up their results.
