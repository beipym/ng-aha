## Origin Private File System (OPFS) [Advanced]

OPFS (`navigator.storage.getDirectory()`) provides a private, origin-isolated, hierarchical file system optimized for high-performance, low-level byte I/O—invisible to the user's OS file manager.

### API Surface

- **Handles**: `FileSystemDirectoryHandle` (`getDirectoryHandle`, `getFileHandle`, `removeEntry`, `values()`) and `FileSystemFileHandle` (`getFile()`, `createWritable()`, `createSyncAccessHandle()`).
- **Main Thread / Async (`FileSystemWritableFileStream`)**:
  - `const writable = await fileHandle.createWritable();`
  - Writes to a temporary swap file and atomically swaps on `writable.close()`. Good for whole-file writes, poor for random-access/append-heavy workloads.
- **Dedicated Worker / Sync (`FileSystemSyncAccessHandle`)**:
  - **Only available inside Dedicated Web Workers** (`const accessHandle = await fileHandle.createSyncAccessHandle()`).
  - Provides **synchronous**, in-place random-access byte I/O directly on the underlying file:
    - `accessHandle.read(buffer, { at: offset })`
    - `accessHandle.write(buffer, { at: offset })`
    - `accessHandle.truncate(newSize)`
    - `accessHandle.flush()`
    - `accessHandle.getSize()`
    - `accessHandle.close()`
  - **Locking**: Acquiring a `SyncAccessHandle` takes an exclusive lock on the file until `close()` is called.

### Why OPFS Matters

Before OPFS, WASM modules (SQLite, FFmpeg, DuckDB) had to emulate filesystems over IndexedDB, suffering from async-to-sync impedance mismatches and structured-clone/transaction overhead. OPFS `SyncAccessHandle` delivers near-native disk I/O speeds for WASM linear memory.
