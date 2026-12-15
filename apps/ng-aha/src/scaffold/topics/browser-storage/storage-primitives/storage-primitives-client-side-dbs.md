## Client-Side Databases [Advanced]

### SQLite WASM (`@sqlite.org/sqlite-wasm` / `wa-sqlite`)

- **Architecture**: Runs SQLite compiled to WebAssembly inside a Dedicated Worker.
- **VFS (Virtual File System) Backends**:
  - **`opfs`**: Uses `SyncAccessHandle` via a single-file lock. Fast, but blocks other tabs from opening the same DB simultaneously.
  - **`opfs-sahpool` (`AccessHandlePoolVFS`)**: Pre-allocates a pool of `SyncAccessHandle`s in OPFS. Fastest VFS; avoids async `getFileHandle` overhead during transactions. Single-tab only.
  - **`IDBBatchAtomicVFS`** (`wa-sqlite`): Stores 4 KiB/8 KiB SQLite pages in IndexedDB. Slower than OPFS, but works in environments without `SyncAccessHandle` (e.g., Safari main thread / older browsers).
- **Multi-Tab Coordination**: Use `SharedWorker` or `BroadcastChannel` + `navigator.locks` (Web Locks API) to elect a single writer tab/worker.

### PGlite

- **Architecture**: Full PostgreSQL compiled to WASM running in **single-user mode** (no separate postmaster process).
- **Capabilities**: Real Postgres SQL dialect, `JSONB`, CTEs, window functions, extensions (`pgvector`, `pg_trgm`, `live` reactivity).
- **Persistence**:
  - `memory://` (ephemeral)
  - `idb://my-db` (IndexedDB)
  - `opfs-ahp://my-db` (OPFS AccessHandlePool, Worker-only)
- **Use Case**: Local-first apps needing Postgres parity and sync (e.g., ElectricSQL) without maintaining a separate SQLite schema.

### DuckDB-WASM

- **Architecture**: Columnar, vectorized OLAP (analytical) database compiled to WASM.
- **Capabilities**:
  - Zero-copy **Apache Arrow** IPC integration for passing large result sets to JS/visualization libraries.
  - Direct querying of **Parquet, CSV, and JSON** files.
  - **HTTP Range Requests (`httpfs`)**: Can query remote Parquet files hosted on S3/CDN by fetching only the required row-group byte ranges—no need to download the entire dataset.
- **Use Case**: In-browser BI dashboards, data exploration, ETL, and large-scale aggregations (millions of rows) without a backend query engine.
