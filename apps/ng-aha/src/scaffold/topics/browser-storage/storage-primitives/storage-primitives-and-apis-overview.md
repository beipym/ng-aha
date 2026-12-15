# Client-Side Storage Primitives & APIs

A deep-dive reference covering browser storage mechanisms from core synchronous key-value stores to advanced Origin Private File System (OPFS) and WASM-backed client-side databases.

---

## Comparison Matrix

| Primitive            | Execution Model                                      | Thread Access                                | Data Model                       | Typical Quota                                 | Persistence / Eviction                                     |
| :------------------- | :--------------------------------------------------- | :------------------------------------------- | :------------------------------- | :-------------------------------------------- | :--------------------------------------------------------- |
| **`localStorage`**   | Synchronous (blocking)                               | Main thread only                             | String key-value (UTF-16)        | ~5–10 MiB / origin                            | Persistent until cleared (subject to Safari ITP 7-day cap) |
| **`sessionStorage`** | Synchronous (blocking)                               | Main thread only                             | String key-value (UTF-16)        | ~5–10 MiB / origin                            | Per-tab session (cleared on tab close)                     |
| **Cookies**          | Sync (`document.cookie`) / Async (`CookieStore`)     | Main thread (JS) / HTTP headers              | String key-value                 | ~4 KiB / cookie                               | `Max-Age` / `Expires` or session                           |
| **`IndexedDB`**      | Asynchronous (event/Promise)                         | Main thread + Workers                        | Object stores (structured clone) | Shared origin quota (up to ~60–80% free disk) | Persistent (best-effort; `persist()` for durable)          |
| **Cache Storage**    | Asynchronous (Promise)                               | Main thread + Workers (SW)                   | `Request` → `Response`           | Shared origin quota                           | Persistent (best-effort; `persist()` for durable)          |
| **OPFS**             | Async (`WritableStream`) / Sync (`SyncAccessHandle`) | Main + Workers (Sync: Dedicated Worker only) | Hierarchical byte files          | Shared origin quota                           | Persistent (best-effort; `persist()` for durable)          |
| **Client-Side DBs**  | Async (Worker RPC)                                   | Worker (typically)                           | Relational / Columnar (SQL)      | Backed by OPFS / IDB                          | Inherits backing store persistence                         |

---
