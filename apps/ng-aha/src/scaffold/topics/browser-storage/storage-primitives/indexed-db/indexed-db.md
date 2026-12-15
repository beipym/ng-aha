# IndexedDB: The Browser's Full-Blown NoSQL Warehouse

If `localStorage` is a sticky note on your fridge and `cookies` are a VIP wristband you wear to the club, **IndexedDB** is a literal **climate-controlled warehouse with a forklift, barcode scanners, and an indexing system**.

It is a full-blown, asynchronous, transactional, NoSQL object database built right into the browser. You can store **gigabytes** of structured data—JavaScript objects, arrays, `File`s, `Blob`s (images, audio, PDFs)—and query them by indexes without freezing the user interface.

Let's unpack why it exists, why its raw API feels like it was designed in 1998, and how to actually enjoy using it.

---

## 1. Why Does IndexedDB Even Exist?

`localStorage` is great until you hit its walls:

1. **The 5MB Ceiling:** Try storing 500 offline articles or a couple of high-res images. Boom—`QuotaExceededError`.
2. **Strings Only:** Everything must be `JSON.stringify`'d going in and `JSON.parse`'d coming out.
3. **Synchronous (The UI Freezer):** Reading 4MB of JSON from `localStorage` blocks the main thread. Your animations stutter, clicks lag, and users think your app crashed.
4. **No Search:** Want all todos where `completed === false`? You have to load _all_ todos, parse _all_ of them, and `.filter()` in memory.

IndexedDB fixes **all four**:

- **Huge storage:** Typically up to ~50% of free disk space (or a large origin quota, easily hundreds of MBs to GBs).
- **Rich types:** Store objects, `Date`s, `Map`s, `Set`s, `ArrayBuffer`s, `Blob`s, and `File`s directly—no `JSON.stringify` needed (it uses the _Structured Clone Algorithm_).
- **Asynchronous:** Runs off the main thread's critical path. Your UI stays silky smooth at 60fps.
- **Indexed queries:** Create indexes on properties (like `email` or `createdAt`) and look up records in milliseconds.

> **Aha! Moment:** IndexedDB isn't just "bigger `localStorage`." It's an **offline-first database engine** inside the browser. Apps like Figma, Notion, Google Docs, and Spotify's web player rely on it to feel instant even when your Wi-Fi drops.

---

## 2. The Mental Model: Warehouse Architecture

Before touching any code, learn the 4-level hierarchy. Once this clicks, everything else makes sense:

1. **Database (`IDBDatabase`):** The whole warehouse (e.g., `"MyAppDB"`). Has a name and a **version** number (`1`, `2`, `3`...).
2. **Object Store (`IDBObjectStore`):** Like a _table_ in SQL or a _collection_ in MongoDB (e.g., `"users"`, `"notes"`).
3. **Key:** Every record needs a unique primary key (either a property on the object like `id`, or auto-generated `1, 2, 3...`).
4. **Index (`IDBIndex`):** A secondary lookup table on a specific property (e.g., index `"notes"` by `"tag"` or `"updatedAt"` so you can query fast without scanning every record).

And **everything** happens inside a **Transaction (`IDBTransaction`)**:

- `"readonly"` — Fast, multiple can run at the same time.
- `"readwrite"` — Locks the object store(s) involved so two operations don't step on each other's toes.
- `"versionchange"` — The _only_ time you're allowed to create/delete object stores or indexes (like database migrations).

---

## 3. The "Aha!" Weirdness: Why the Raw API Feels Clunky

Here's the honest truth: **IndexedDB was designed before JavaScript had `Promise`s and `async/await`.**

So instead of:

```js
const user = await db.get('users', 42); // Wishful thinking!
```

The raw API uses **event-based requests** (`onsuccess`, `onerror`, `onupgradeneeded`):

```js
const request = store.get(42);
request.onsuccess = () => console.log(request.result);
request.onerror = () => console.error(request.error);
```

It's verbose, a little clunky, and feels like writing 2011-era XHR code. **That's why almost nobody writes raw IndexedDB in production**—they either wrap it in a tiny Promise helper or use a library like [`idb`](https://github.com/jakearchibald/idb) (by Jake Archibald, ~1.2KB) or `Dexie.js`.

Still, knowing the raw API gives you X-ray vision when debugging in Chrome DevTools. Let's build a real example!

---

## 4. Practical Example: A Tiny Offline Notes App (Raw API)

Let's open a database, create an object store with an index, add a note, and query it.

### Step 1: Open (and Migrate) the Database

```js
function openDB() {
  return new Promise((resolve, reject) => {
    // Name: 'NotesDB', Version: 1
    const request = indexedDB.open('NotesDB', 1);

    // Runs ONLY when the DB is created for the first time,
    // or when the version number increases (e.g. 1 -> 2).
    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('notes')) {
        // Create 'notes' store with 'id' as the primary key (auto-incrementing)
        const store = db.createObjectStore('notes', {
          keyPath: 'id',
          autoIncrement: true,
        });

        // Create an index on 'tag' so we can query notes by tag fast
        store.createIndex('by_tag', 'tag', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
```

> **Aha! Moment:** `onupgradeneeded` is your **migration runner**. If you need a new object store or index later, you bump the version from `1` to `2` and handle the upgrade inside `onupgradeneeded`. You _cannot_ create object stores anywhere else!

### Step 2: Add a Note (`readwrite` Transaction)

```js
async function addNote(title, tag) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('notes', 'readwrite');
    const store = tx.objectStore('notes');

    const request = store.add({
      title,
      tag,
      createdAt: new Date(), // Real Date object! No JSON.stringify needed!
    });

    request.onsuccess = () => resolve(request.result); // Returns the new id
    tx.onerror = () => reject(tx.error);
  });
}

await addNote('Buy oat milk', 'groceries');
await addNote('Learn IndexedDB', 'dev');
```

### Step 3: Query by Index (`readonly` Transaction)

```js
async function getNotesByTag(tag) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('notes', 'readonly');
    const store = tx.objectStore('notes');
    const index = store.index('by_tag');

    const request = index.getAll(tag);

    request.onsuccess = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  });
}

const devNotes = await getNotesByTag('dev');
console.log(devNotes);
// [{ id: 2, title: 'Learn IndexedDB', tag: 'dev', createdAt: Date(...) }]
```

---

## 5. Common Gotchas (Save Yourself 2 Hours of Debugging)

1. **Auto-committing transactions:**
   An `IDBTransaction` automatically commits as soon as the current microtask/event loop finishes with no pending requests. **Never `await` a `fetch()` or `setTimeout()` inside an open IndexedDB transaction**, or you'll get `TransactionInactiveError`! Fetch your data _first_, then open the transaction.

2. **Private/Incognito Mode:**
   IndexedDB works in Incognito/Private windows, **but** everything is wiped when the private session closes, and storage quotas may be tighter.

3. **Tab-to-tab Version Conflicts:**
   If Tab A has `NotesDB` v1 open and Tab B tries to open `NotesDB` v2, Tab B's `onupgradeneeded` will **block** until Tab A closes its connection (or handles `db.onversionchange`).

4. **Same-Origin Policy:**
   Just like `localStorage`, IndexedDB is strictly scoped to the **origin** (`protocol + domain + port`). `https://app.example.com` cannot read `https://example.com`'s IndexedDB.

---

## 6. How Real Projects Use It: `idb`

With Jake Archibald's tiny `idb` wrapper, the exact same code becomes clean `async/await`:

```js
import { openDB } from 'idb';

const db = await openDB('NotesDB', 1, {
  upgrade(db) {
    const store = db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
    store.createIndex('by_tag', 'tag');
  },
});

await db.add('notes', { title: 'Use idb!', tag: 'dev', createdAt: new Date() });
const devNotes = await db.getAllFromIndex('notes', 'by_tag', 'dev');
```

Night and day, right?

---

## 7. Quick Comparison: The Browser Storage Trio

| Feature                | Cookies                  | `localStorage`        | IndexedDB                            |
| :--------------------- | :----------------------- | :-------------------- | :----------------------------------- |
| **Capacity**           | ~4 KB per cookie         | ~5–10 MB              | Hundreds of MBs – GBs                |
| **Sent to Server?**    | **Yes** (every request)  | No                    | No                                   |
| **Data Types**         | Strings only             | Strings only          | Objects, Blobs, Files, Dates, etc.   |
| **Sync or Async?**     | Sync (`document.cookie`) | Sync (blocks UI)      | **Async** (non-blocking)             |
| **Querying / Indexes** | None                     | Key-only              | **Full indexes & ranges**            |
| **Best For**           | Auth tokens, session IDs | Theme, small UI prefs | Offline apps, caches, large datasets |

---

## TL;DR

- Use **Cookies** for tiny data the **server** needs on every request (auth/session).
- Use **`localStorage`** for tiny, simple **UI preferences** (dark mode, sidebar state).
- Use **IndexedDB** when you have **lots of data**, **binary files/Blobs**, **offline-first** needs, or **indexed queries**—and wrap it with `idb` or `Dexie.js` so your future self doesn't cry.
