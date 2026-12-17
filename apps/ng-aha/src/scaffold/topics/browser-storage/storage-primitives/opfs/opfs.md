# OPFS (Origin Private File System): A Secret Hard Drive Inside Your Browser

If `localStorage` is a sticky note, `cookies` are a VIP wristband, and `IndexedDB` is a climate-controlled NoSQL warehouse, **OPFS (Origin Private File System)** is a **private, high-speed SSD partition** tucked away inside the browser just for your website.

No database schemas. No `JSON.stringify`. No SQL. Just **real files and folders**—bytes on disk—at near-native speed.

Let's unpack what OPFS is, why it's a huge deal for web apps (especially WebAssembly, video editors, and SQLite-in-the-browser), and how to use it.

---

## 1. What Is OPFS, Really?

OPFS is part of the **File System Access API**, and it gives your origin (`https://your-app.com`) its own **sandboxed, virtual file system** on the user's actual disk.

Two key words in the name:

- **Origin:** Scoped strictly to your site's origin (other sites can't touch it).
- **Private:** The user **cannot** see these files in Finder or Windows Explorer. There are no scary "Allow this site to view your files?" permission popups—because it's completely isolated from their personal Documents/Downloads folders.

> **Aha! Moment:** Because OPFS is private to your origin, the browser doesn't have to ask the user for permission to read/write files, and it can optimize disk access aggressively without worrying about another app editing the file at the same time.

---

## 2. Why OPFS Exists (When We Already Have IndexedDB)

Wait—can't IndexedDB already store `Blob`s and `File`s? Yes! So why did browser engineers build OPFS?

1. **Byte-level random access:** In IndexedDB, if you want to change 10 bytes in the middle of a 500MB video file, you have to read/rewrite the whole `Blob`. In OPFS, you can seek to byte `240,000,000` and overwrite just those 10 bytes.
2. **Blazing-fast synchronous I/O (in Web Workers):** Inside a Web Worker, OPFS gives you `createSyncAccessHandle()`, which is **3–4x faster** than IndexedDB for heavy reads/writes.
3. **Wasm & SQLite's best friend:** Languages like C, Rust, and SQLite expect a POSIX-like file system (`fopen`, `fread`, `fwrite`, `fseek`). OPFS lets SQLite run _inside the browser_ at near-native speed!

---

## 3. Practical Example: Reading & Writing Files (Main Thread)

On the main thread, OPFS is **asynchronous** (`Promise`-based) so it never freezes the UI.

```js
// 1. Get the root directory of your origin's private file system
const root = await navigator.storage.getDirectory();

// 2. Create (or open) a folder
const notesDir = await root.getDirectoryHandle('notes', { create: true });

// 3. Create (or open) a file inside it
const fileHandle = await notesDir.getFileHandle('todo.txt', { create: true });

// 4. Write to the file
const writable = await fileHandle.createWritable();
await writable.write('1. Learn OPFS\n2. Build something cool');
await writable.close(); // IMPORTANT: Always close to flush changes to disk!

// 5. Read the file back
const file = await fileHandle.getFile();
const text = await file.text();
console.log(text);
```

> **Aha! Moment:** Notice `await writable.close()`. Under the hood, `createWritable()` writes to a temporary swap file and **atomically swaps** it into place when you call `.close()`. If your tab crashes mid-write, your original file isn't corrupted!

---

## 4. The Speed Secret: `createSyncAccessHandle()` in Web Workers

If you're building something heavy—like an in-browser video editor, a game engine, or SQLite—you don't want `async` overhead on every tiny read/write.

Inside a **Web Worker**, you can open a **synchronous access handle**:

```js
// worker.js
const root = await navigator.storage.getDirectory();
const fileHandle = await root.getFileHandle('data.bin', { create: true });

// Only available in Web Workers!
const accessHandle = await fileHandle.createSyncAccessHandle();

const encoder = new TextEncoder();
const data = encoder.encode('Hello at warp speed!');

// Synchronous write at byte offset 0
accessHandle.write(data, { at: 0 });
accessHandle.flush();

// Synchronous read
const buffer = new Uint8Array(data.byteLength);
accessHandle.read(buffer, { at: 0 });

console.log(new TextDecoder().decode(buffer));

// Always close when done so other tabs/workers can access the file
accessHandle.close();
```

---

## 5. Common Gotchas

1. **Safari / Private Browsing quirks:** OPFS works in all modern browsers (Chrome, Edge, Firefox, Safari 15.2+), though `createWritable()` on the main thread had later Safari support than `createSyncAccessHandle()` in Workers.
2. **Exclusive locks:** While a `SyncAccessHandle` is open on a file, **no other tab or worker** can open a `SyncAccessHandle` or `Writable` on that same file until `.close()` is called.
3. **It's still subject to storage quotas:** Just like IndexedDB, OPFS shares the origin's storage quota. You can check how much space you have with `await navigator.storage.estimate()`.

---

## 6. The Complete Browser Storage Lineup

| Feature                | Cookies       | `localStorage` | IndexedDB               | **OPFS**                                            |
| :--------------------- | :------------ | :------------- | :---------------------- | :-------------------------------------------------- |
| **Mental Model**       | VIP Wristband | Sticky Note    | NoSQL Warehouse         | **Private SSD Partition**                           |
| **Capacity**           | ~4 KB         | ~5–10 MB       | Hundreds of MBs – GBs   | **Hundreds of MBs – GBs**                           |
| **Data Types**         | Strings       | Strings        | Objects, Blobs, Dates   | **Raw bytes / Files / Folders**                     |
| **Random Byte Access** | No            | No             | No                      | **Yes (`at: offset`)**                              |
| **Speed (Heavy I/O)**  | Slow          | Blocks UI      | Fast                    | **Fastest (especially in Workers)**                 |
| **Best For**           | Auth/Session  | UI prefs       | Structured offline data | **SQLite, Wasm, media editing, large binary files** |

---

## TL;DR

- Use **OPFS** when you need **real files, byte-level seeks, or maximum I/O speed** (e.g., SQLite in Wasm, video/audio/image editors, large binary caches).
- Use **`createWritable()`** on the main thread for simple async file writes, and **`createSyncAccessHandle()`** in a Web Worker when you need warp speed.
- Always **`.close()`** your handles!
