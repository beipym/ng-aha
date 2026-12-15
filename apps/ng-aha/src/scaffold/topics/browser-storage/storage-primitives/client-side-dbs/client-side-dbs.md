# Client-Side Databases: Running a Real Database Inside the Browser

Wait—didn't we just talk about `IndexedDB` and `OPFS`? Yes! Those are the **storage primitives** the browser gives you.

**Client-Side Databases** are what happens when developers say: _"Cool, thanks for the raw storage, now give me SQL, reactive queries, sync, and a developer experience that doesn't make me cry."_

Welcome to the world of **SQLite-in-Wasm**, **DuckDB-Wasm**, **PGlite**, **RxDB**, and **Dexie.js**—where your browser tab literally runs a real database engine locally.

---

## 1. Why Run a Database _Inside_ the Browser?

For 20 years, the web worked like this:

1. User clicks a button.
2. Browser sends a request across the ocean to a server.
3. Server queries Postgres.
4. Server sends JSON back.
5. Browser renders it.

With a **client-side database**, the data lives **right next to the UI**:

- **0ms latency:** Queries happen in microseconds, not 150ms network round-trips.
- **Offline-first:** Plane mode? Subway tunnel? Your app still works 100%.
- **Local-first (Sync Engines):** Apps like Linear, Figma, and Notion feel _instant_ because they read/write to a local database first, then sync with the server in the background.

> **Aha! Moment:** A client-side database isn't about _replacing_ your backend database—it's about giving every user's browser its own **local, ultra-fast replica** so the UI never waits on the network.

---

## 2. The 4 Flavors of Client-Side Databases

### 1. IndexedDB Wrappers (`Dexie.js`, `idb`)

- **What they are:** Friendly JavaScript APIs sitting directly on top of IndexedDB.
- **Vibe:** "I just want clean `async/await`, TypeScript types, and simple queries without writing `onupgradeneeded`."
- **Example (`Dexie.js`):**
  ```js
  import Dexie from 'dexie';

  const db = new Dexie('MyApp');
  db.version(1).stores({
    todos: '++id, title, done', // ++id = auto-increment
  });

  await db.todos.add({ title: 'Buy coffee', done: false });
  const pending = await db.todos.where('done').equals(0).toArray();
  ```

### 2. SQLite in Wasm (`sqlite-wasm`, `wa-sqlite`)

- **What it is:** The actual C codebase of **SQLite** compiled to WebAssembly, using **OPFS** as its virtual hard drive.
- **Vibe:** "Give me real SQL, `JOIN`s, `GROUP BY`, transactions, and full-text search—right in the browser."
- **Aha! Moment:** Remember how OPFS gives Web Workers `createSyncAccessHandle()`? That's literally what makes SQLite-in-Wasm fast enough to rival native apps.

### 3. Postgres in Wasm (`PGlite`)

- **What it is:** Literally **PostgreSQL** compiled to WebAssembly (~3MB gzipped), persisting to IndexedDB or OPFS.
- **Vibe:** "I want Postgres `JSONB`, `pgvector`, and exact SQL parity between my backend and my browser."

### 4. Analytics in Wasm (`DuckDB-Wasm`)

- **What it is:** An in-browser columnar analytical database.
- **Vibe:** "The user just dropped a 200MB CSV/Parquet file into the browser, and I want to run `SELECT AVG(price) GROUP BY category` in 40 milliseconds without uploading anything to a server."

---

## 3. Reactive & Sync-Ready Databases (`RxDB`, `ElectricSQL`, `PowerSync`, `Zero`)

Once you have a database in the browser, the next question is:
_"How do I keep it in sync with my backend Postgres/MongoDB without losing my mind?"_

That's where **sync engines** and **reactive databases** come in:

- **Reactive queries:** Your React/Vue/Svelte component subscribes to a query. When _any_ tab or background sync updates a row, the UI updates automatically.
- **Conflict resolution:** If you edit a note offline on your laptop and also edit it on your phone, sync engines use timestamps, CRDTs, or server-authoritative rules to merge them cleanly.

---

## 4. When Should You Use One? (And When Should You NOT?)

**Use a client-side database when:**

- You're building an **offline-first** or **local-first** app (notes, tasks, CRM, POS, field-work apps).
- You need **complex queries** (`JOIN`s, aggregations, full-text search) on thousands of local records.
- You're processing **large user files** locally (CSVs, Parquet, audio/video metadata) without wanting to pay for server bandwidth.

**Skip it when:**

- You're building a simple blog, marketing site, or standard CRUD app where a normal `fetch()` + React Query / TanStack Query cache is plenty.
- Your data is **highly sensitive** and shouldn't sit on a shared/public computer's disk.

---

## 5. Quick Cheat Sheet: Picking Your Tool

| Need                                     | Best Pick                          |
| :--------------------------------------- | :--------------------------------- |
| Simple, clean IndexedDB with TypeScript  | **Dexie.js**                       |
| Real SQL + `JOIN`s + tiny footprint      | **SQLite Wasm** (backed by OPFS)   |
| Exact PostgreSQL compatibility           | **PGlite**                         |
| Crunching huge CSVs / Parquet in-browser | **DuckDB-Wasm**                    |
| Full offline + multi-device sync         | **RxDB / PowerSync / ElectricSQL** |

---

## TL;DR

- **IndexedDB** and **OPFS** are the browser's _raw storage engines_.
- **Client-side databases** (Dexie, SQLite-Wasm, PGlite, DuckDB-Wasm) sit on top of them to give you **real queries, 0ms local reads, and offline-first superpowers**.
- Pair them with **OPFS** when you need Wasm/SQL speed, or **IndexedDB** when you want simple JS object storage.
