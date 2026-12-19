Browser Storage

1. Storage Primitives & APIs

   localStorage [Core]
   sessionStorage [Core]
   Cookies (HTTP vs JS-accessible) [Core]
   IndexedDB Basics (object stores, indexes, transactions, idb / Dexie wrappers) [Core]
   Cache Storage API [Core]
   Origin Private File System (OPFS) [Advanced]
   Client-Side Databases (SQLite WASM, PGlite, DuckDB-WASM) [Advanced]

2. Scope, Lifecycle & Persistence

   Origin Scoping vs Site Scoping (SameSite) [Core]
   Persistence & Expiration (session vs persistent, Max-Age/Expires) [Core]
   Incognito / Private Mode Behavior [Core]
   bfcache Interactions [Next]
   Clear-Site-Data Header [Next]

3. Quotas, Eviction & Partitioning

   Storage Quotas & navigator.storage.estimate() [Core]
   Eviction Policies (Best-Effort vs Persistent Storage via persist()) [Core]
   Storage Partitioning (3rd-party context isolation) [Advanced]

4. Performance & Cross-Tab Coordination

   Synchronous vs Asynchronous I/O & Serialization Overhead [Next]
   Cross-Tab Communication (storage event, BroadcastChannel) [Next]
   Web Locks API (navigator.locks) [Advanced]

5. Security & Privacy

   Token Storage Trade-offs (Cookies vs localStorage vs In-Memory) [Core]
   XSS & CSRF as They Relate to Storage [Core]
   Backend-for-Frontend (BFF) Pattern [Core]
   CryptoKey in IndexedDB [Advanced]

6. Offline Patterns & Data Sync

   Offline Caching Strategies (Cache-First, Network-First, Stale-While-Revalidate) [Next]
   Background Sync & Outbox Pattern [Next]
   Conflict Resolution & CRDTs [Advanced]

7. Debugging, Tooling & Telemetry

   Browser DevTools (Application tab, quota inspection, simulating eviction) [Next]
   Storage Error Handling (QuotaExceededError, corruption recovery) [Next]
   Production Telemetry (measuring quota usage & storage failures) [Next]
