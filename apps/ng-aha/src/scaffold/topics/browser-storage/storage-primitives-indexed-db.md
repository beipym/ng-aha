## IndexedDB Basics [Core]

IndexedDB is a low-level, asynchronous, transactional, NoSQL object database built into the browser. It stores structured-cloneable JavaScript objects (`Blob`, `File`, `ArrayBuffer`, `Map`, `Set`, `Date`, typed arrays, nested objects).

### Core Concepts

1. **Database & Versioning**:
   - Identified by `(origin, name)` and an integer `version` (starts at `1`).
   - Schema changes (creating/deleting object stores or indexes) can **only** happen inside the `upgradeneeded` event when opening with a higher version.
2. **Object Stores**:
   - Equivalent to tables/collections.
   - **Key Path** (`keyPath: 'id'`): In-line keys extracted from the stored object.
   - **Key Generator** (`autoIncrement: true`): Auto-generated monotonically increasing integer keys.
   - **Out-of-line keys**: Passed explicitly as the second argument to `store.put(value, key)`.
3. **Indexes**:
   - Secondary lookup structures on an object store (`store.createIndex('by_email', 'email', { unique: true })`).
   - `multiEntry: true`: If the indexed property is an array, each element is indexed separately.
   - **Compound indexes**: `keyPath: ['tenantId', 'createdAt']` for multi-column range queries.
4. **Transactions & Auto-Commit Semantics**:
   - Modes: `'readonly'`, `'readwrite'`, `'versionchange'`.
   - Multiple `'readonly'` transactions can run concurrently; `'readwrite'` transactions on overlapping object stores are serialized.
   - **Auto-commit**: An IDB transaction **automatically commits** when the event loop returns and no pending IDB requests remain. **Never** `await` a non-IDB Promise (like `fetch()` or `setTimeout()`) inside an active IDB transaction—it will commit/close before the `await` resolves, throwing `TransactionInactiveError`.
5. **Cursors & Key Ranges**:
   - `IDBKeyRange.only(x)`, `bound(low, high, lowerOpen, upperOpen)`, `lowerBound()`, `upperBound()`.
   - `store.openCursor(range, 'next' | 'prev')` iterates lazily without loading all records into memory.

### Wrappers: `idb` vs `Dexie.js`

#### `idb` (by Jake Archibald)

A minimal (~1.2 KiB) Promise wrapper over raw IndexedDB. Preserves IDB semantics without hiding them.

```ts
import { openDB } from 'idb';

const db = await openDB('app-db', 1, {
  upgrade(db) {
    const store = db.createObjectStore('tasks', { keyPath: 'id', autoIncrement: true });
    store.createIndex('by_status', 'status');
  },
});

await db.put('tasks', { title: 'Write docs', status: 'open' });
const openTasks = await db.getAllFromIndex('tasks', 'by_status', 'open');
```

#### `Dexie.js`

A full-featured ORM-like wrapper with fluent query syntax, automatic schema diffing, bulk operations, and reactive `liveQuery` observables.

```ts
import Dexie, { type EntityTable } from 'dexie';

interface Task {
  id?: number;
  title: string;
  status: 'open' | 'done';
}

const db = new Dexie('app-db') as Dexie & { tasks: EntityTable<Task, 'id'> };
db.version(1).stores({ tasks: '++id, status' }); // ++id = autoIncrement, status = indexed

await db.tasks.add({ title: 'Write docs', status: 'open' });
const openTasks = await db.tasks.where('status').equals('open').toArray();
```
