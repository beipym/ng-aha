# Conflict Resolution & CRDTs

_(Subject: Offline & Caching)_

## 1. The Mental Model: Two Chefs Editing the Same Recipe Offline

Imagine **Chef A** (on a plane) and **Chef B** (on a train) both edit the same offline recipe stored in `IndexedDB`:

- **Original:** `Salt: 1 tsp`, `Ingredients: [Flour, Sugar]`
- **Chef A** changes `Salt` to `2 tsp` and adds `Eggs`.
- **Chef B** changes `Salt` to `0.5 tsp` and adds `Butter`.

When both reconnect, **who wins?**

1. **Last-Write-Wins (LWW):** Whoever's timestamp is newer overwrites the entire record. **Simple, but silently deletes the other person's work.**
2. **Version / ETag (Optimistic Concurrency):** The server rejects the second save with `409 Conflict` and asks the user to **manually merge**.
3. **CRDTs (Conflict-free Replicated Data Types):** Data structures designed with **mathematical merge rules** so that _any_ two replicas can be merged in _any_ order and **always converge to the exact same state**—with zero central coordination.

> **💡 Aha! #1: CRDTs don't "prevent" conflicts—they make conflicts _mathematically impossible_ by defining a deterministic merge rule for every operation.**

---

## 2. Common Conflict Resolution Strategies

### 1. Last-Write-Wins (LWW)

- **How it works:** Attach a timestamp (or Lamport clock) to each record/field. Highest timestamp wins.
- **Gotcha:** Client system clocks can be wrong! (e.g., a user's laptop clock is 1 hour ahead and overwrites everyone).
- **Best for:** User preferences (`theme: 'dark'`), simple status flags.

### 2. Optimistic Concurrency (`ETag` / `version`)

- **How it works:** Client sends `If-Match: "v3"` (or `version: 3`). If the server is already on `v4`, it returns `409 Conflict`.
- **Best for:** Financial records, forms, or anything where silent data loss is unacceptable.

### 3. CRDTs (Automatic Merging)

Instead of overwriting whole objects, CRDTs model state as **mergeable primitives**:

- **G-Counter / PN-Counter:** Each device tracks its own increment/decrement count; total = sum of all devices. (Great for likes, inventory counts).
- **LWW-Element-Set / OR-Set (Observed-Remove Set):** Tracks `add` and `remove` operations with unique tags. In our recipe example, `Ingredients` becomes `[Flour, Sugar, Eggs, Butter]`—**neither chef's addition is lost**.
- **Text CRDTs (Yjs, Automerge):** Assign unique fractional/tree IDs to every character so two people typing in the same paragraph merge cleanly (used in Figma, Notion-style editors, Linear).

> **💡 Aha! #2: Field-level LWW + Set CRDTs cover 90% of business apps.**
> You rarely need a full rich-text CRDT. Splitting a record into **independent fields** (so Chef A editing `title` doesn't overwrite Chef B editing `status`) solves most real-world offline conflicts.

---

## 3. Angular & Local-First Libraries

If you're building an offline-first Angular app with `IndexedDB` sync:

- **Simple CRUD / Forms:** Use **Optimistic Concurrency (`version` / `ETag`)** + an Angular conflict-resolution dialog on `409`.
- **Collaborative / Local-First:** Use **Yjs** (`yjs` + `y-indexeddb`), **Automerge**, or **RxDB** (which pairs naturally with Angular/RxJS and has built-in conflict handlers).

---

## 4. Summary

- **LWW** = Simple, but can silently drop concurrent edits.
- **ETag / `409 Conflict`** = Safe for critical data, but requires UI/user intervention.
- **CRDTs** = Automatic, deterministic, offline-safe merging (ideal for collaborative state, sets, and counters).
