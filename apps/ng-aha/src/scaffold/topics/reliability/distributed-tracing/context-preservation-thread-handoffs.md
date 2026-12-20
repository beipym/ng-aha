# Context Preservation Across Thread Handoffs (RxJS & Web Workers)

## 1. Mental Model: The Relay Race Baton

In synchronous code, context is easy—everyone is standing in the same room.
In async RxJS streams and **Web Workers**, your code hops across microtasks, macrotasks (`timer`), and **completely separate OS threads** (`Worker`).

A Web Worker has **no access** to Angular's `inject()`, `Zone.js`, `localStorage`, or your singleton `TraceContextService`. It's like a runner in a relay race on a different track: if you don't **physically hand them the baton** (`correlationId`) in `postMessage()`, they're running blind.

---

## 2. How It Works Under the Hood

1. **Across RxJS Async Boundaries (`switchMap`, `timer`, `debounceTime`):**
   - **Trap:** Storing `currentCorrelationId` in a mutable global/service field. If User clicks Button A (`trace-1`) and 50ms later clicks Button B (`trace-2`), Button A's `switchMap` callback wakes up and reads `trace-2` instead of `trace-1`!
   - **Fix:** Capture `const traceId = ...` in a **closure** at the start of the stream, or pass it down the RxJS pipeline as part of the payload (`{ data, traceId }`).
2. **Across Web Workers (`postMessage`):**
   - Workers run in an isolated global scope (`DedicatedWorkerGlobalScope`).
   - Wrap every worker message in an **envelope**: `{ traceId, spanId, type, payload }`.
   - The Worker extracts `traceId`, includes it in any logs/errors it emits back, and returns it in the response envelope.

> **💡 Aha! #1: Closures Beat Mutable Service State in RxJS**
> Never rely on a mutable `this.activeTraceId` property inside an async RxJS chain. Two overlapping user actions will overwrite each other's trace ID. **Bind the trace ID to the stream's closure or payload** so it's immutable for that execution.

---

## 3. Show, Don't Just Tell

```typescript
// ✅ Envelope pattern for Web Worker handoff
export interface WorkerEnvelope<T> {
  traceId: string;
  payload: T;
}

// Main Thread (Angular Service)
runHeavyCalculation(data: number[]): Observable<number> {
  const traceId = crypto.randomUUID(); // Captured in closure!

  return new Observable((subscriber) => {
    const handler = (event: MessageEvent<WorkerEnvelope<number>>) => {
      if (event.data.traceId === traceId) { // Match exact request!
        subscriber.next(event.data.payload);
        subscriber.complete();
      }
    };
    this.worker.addEventListener('message', handler);
    this.worker.postMessage({ traceId, payload: data } satisfies WorkerEnvelope<number[]>);

    return () => this.worker.removeEventListener('message', handler);
  });
}
```

> **⚠️ Gotcha: `Zone.js` Does Not Cross Web Workers**
> Even if you use `Zone.current` for async context tracking in Angular, `Zone.js` **stops at the Web Worker boundary**. Explicit envelope passing (`{ traceId, payload }`) is the only reliable way to preserve trace context across threads.

---

## 4. Quick Comparison

| Boundary | Mutable Service Field | Closure / Payload Envelope |
| :--- | :--- | :--- |
| **Overlapping RxJS Streams** | ❌ Races & overwrites | ✅ Isolated per stream |
| **Web Worker (`postMessage`)** | ❌ Inaccessible in Worker | ✅ Works across threads |
| **Response Matching** | ❌ Can't tell which job finished | ✅ `event.data.traceId === traceId` |
