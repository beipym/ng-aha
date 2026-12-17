### ⚡ Quick-Look Overview: Conflict Resolution & CRDTs

**The Core Problem (Two Chefs, One Recipe):**
When two devices edit the same `IndexedDB` record offline and reconnect, you have three ways to decide who wins:

1. **Last-Write-Wins (LWW):** Highest timestamp wins.
   - _Pros/Cons:_ Dead simple, but **silently drops** the other person's edits—and client clocks can be wrong.
   - _Use for:_ Preferences (`theme: 'dark'`), simple status flags.
2. **Optimistic Concurrency (`ETag` / `version`):** Client sends `If-Match: "v3"`. If the server is on `v4`, it returns `409 Conflict` for manual resolution.
   - _Pros/Cons:_ Zero silent data loss, but requires a UI merge flow.
   - _Use for:_ Forms, financial records, critical CRUD.
3. **CRDTs (Conflict-free Replicated Data Types):** Data structures with **mathematical merge rules** so any two replicas merge in any order and **always converge** to the exact same state.
   - **Counters (`G-Counter` / `PN-Counter`):** Each device tracks its own count; total = sum.
   - **Sets (`OR-Set` / `LWW-Element-Set`):** Tracks `add`/`remove` with unique tags so concurrent additions (e.g., `Eggs` + `Butter`) both survive.
   - **Text CRDTs (`Yjs`, `Automerge`):** Character-level IDs for real-time collaborative editing.

**The Practical Takeaway:**

- You rarely need a full rich-text CRDT—**field-level LWW + Set CRDTs** cover ~90% of business apps.
- In Angular, pair **`ETag` / `409`** for standard CRUD, or **`RxDB` / `Yjs` (`y-indexeddb`)** for local-first & collaborative apps.
