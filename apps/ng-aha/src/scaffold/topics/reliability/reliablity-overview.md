Topic: Network Resilience and Reliability (Offline & Sync)

1. HTTP Interceptor Pipelines & Concurrent Token Refresh

   Single-Flight Token Refresh Coordination (Handling simultaneous 401s without duplicate refreshes) [Core]
   RxJS Queueing & Replay Flow (BehaviorSubject, filter, take(1), switchMap mutex pattern) [Core]
   Failure Cascade & Session Invalidation (Aborting queued requests, clearing state, secure logout) [Core]
   Interceptor Order & Multi-Provider Chaining (HttpInterceptorFn vs. class-based, short-circuiting) [Next]

2. Duplicate Transaction Prevention & Idempotency Architecture

   Idempotency Key Strategies (Generating & persisting Idempotency-Key UUIDs across retries/reloads) [Core]
   Submission Flattening with RxJS (exhaustMap vs. switchMap cancellation risks) [Core]
   Multi-Layer Defensive Barriers (UI disabling + stream throttling + server deduplication) [Next]
   Reconciliation after Client-Side Timeouts (Handling HTTP 0/504 via status polling instead of blind retry) [Core]

3. Distributed Tracing, Observability & Request Correlation

   Trace & Correlation Identifiers (X-Correlation-ID, X-Request-ID, W3C traceparent) [Next]
   Client-Side Log Aggregation (API failure forensics, timings, frontend-to-backend log correlation) [Next]
   Context Preservation Across Thread Handoffs (Maintaining trace metadata across RxJS & Web Workers) [Advanced]

4. Resilient Error Handling & Retry Topologies

   Selective Exponential Backoff Retries (retry({ count, delay }) strictly on safe/idempotent requests) [Core]
   Non-Retryable vs. Retryable Classifications (0/503/429 vs. POST mutations & 403) [Core]
   Global Error Interception (Mapping HTTP status codes to UI notifications, maintenance shields, telemetry) [Next]

5. Offline Capabilities, Storage & Background Synchronization

   Network Connectivity Sensing (navigator.onLine, online/offline events, optimistic UI) [Next]
   Outbox Pattern with IndexedDB (Staging offline requests in a durable FIFO queue) [Next]
   Reconnection Replay & Conflict Resolution (Sequencing queued payloads, stale timestamps, 409 Conflict) [Advanced]
   Service Workers & Background Sync (App shell caching & SyncManager API) [Advanced]
