# CQS & CQRS — Advanced

Think of a theater box office. “Which seats are free?” looks at the seating chart. “Reserve B12” changes who can sit there. If refreshing the chart buys another ticket, you don’t have a query; you have an unusually aggressive sales funnel. **CQS separates those two intentions at the operation level. CQRS lets the read and write sides use different models.**

## 1. CQS: What does this operation promise?

In Bertrand Meyer's classic formulation, a **query** returns information without changing observable state; a **command** changes state and returns no value. That is an API design discipline, not a requirement for separate classes, databases, or endpoints.

```ts
class Seat {
  #reserved = false;

  isAvailable(): boolean { return !this.#reserved; } // query
  reserve(): void {                                 // command
    if (this.#reserved) throw new Error('Seat taken');
    this.#reserved = true;
  }
}

const seat = new Seat();
console.log(seat.isAvailable()); // true
seat.reserve();
console.log(seat.isAvailable()); // false
seat.reserve();                  // throws Error: Seat taken
```

> **💡 Aha! #1: A query can return a different answer without being a command.**
> A query can observe a clock or data changed by another actor. “Doesn't change business state” does not mean “always returns the same value.” Logging and cache fills may be acceptable implementation effects in practical APIs; charging an account or marking a message as read is not housekeeping.

> **⚠️ Gotcha: Not every useful API follows strict CQS.**
> `stack.pop()` both removes and returns an item. Replacing it with `peek()` then `remove()` can introduce a race on a shared stack. Likewise, returning an acknowledgment, ID, or committed version from a command is a pragmatic departure from strict CQS. It doesn't break CQRS. Preserve atomic semantics before polishing your taxonomy.

## 2. CQRS: What does each side need to model?

For order cancellation, the **write model** cares about ownership, allowed state transitions, and concurrent updates. The **read model** for the order list cares about dates, friendly labels, filtering, and pagination. These can be different shapes and paths even if both use PostgreSQL and live in one deployable app. A read DTO built by a query over the same tables is a reasonable starting point; merely renaming CRUD methods doesn't buy much.

```ts
// Write-side input. The server obtains the actor from authentication.
type CancelOrder = { orderId: string; expectedVersion: number };

// Success acknowledgment from this synchronous command handler.
type CancelReceipt = { orderId: string; committedVersion: number };

// Read-side DTO, shaped for a screen, not for enforcing a transition.
type OrderRow = {
  id: string;
  statusLabel: string;
  canCancel: boolean; // UI hint, not permission
  version: number;   // order version represented by this row
};
```

Under the hood, the command handler loads authoritative state, checks authorization and domain rules, and writes with an atomic version check (or another appropriate concurrency mechanism). Two requests based on version 7 cannot both win a conditional update from that version. A rejected command doesn't advance the version. Query handlers authorize and return read data; they don't approve writes. A stale `canCancel: true` is a UI problem, not a permission grant.

> **💡 Aha! #2: CQRS is not event sourcing.**
> CQRS splits models. Event sourcing stores events as the source of truth and reconstructs state from them. You can store current order state, publish an `OrderCanceled` event, and maintain a projection without event-sourcing anything. You can also use CQRS without a broker, asynchronous projections, or separate databases.

## 3. When reads lag behind writes

With an asynchronous projection, a successful write doesn't imply that the order list has caught up. One practical implementation writes the order and an **outbox record in the same transaction**. A relay publishes the record; a consumer updates the read model. This closes the gap where a committed write could otherwise lose its notification. It doesn't guarantee exactly-once delivery: a relay can publish again after crashing before recording success.

Make consumption idempotent. For example, a projection built from complete per-order snapshots can atomically reject versions older than or equal to the stored version. For **delta** events, blindly keeping only the highest version can lose updates; preserve per-order sequencing or detect gaps and repair/replay. Monitor projection lag and failed deliveries, and plan how to rebuild from a reliable source—including deletions.

```ts
// Angular-facing example; resolve only after the write commits.
const receipt = await api.cancel({ orderId: 'o-7', expectedVersion: 7 });
// Example receipt: { orderId: 'o-7', committedVersion: 8 }

const row = await api.getOrderRow(receipt.orderId);
// Possible result: { id: 'o-7', statusLabel: 'Pending', canCancel: true, version: 7 }

const syncing = row.version < receipt.committedVersion;
// true in this example: display 'Canceled — syncing list', not 'Cancel failed'.
```

> **💡 Aha! #3: Commit and visibility are separate milestones.**
> For read-your-writes UX, use a bounded refresh with backoff, a push update, or a read endpoint that explicitly serves authoritative data. Don't spin forever, and don't let a version-7 response overwrite a version-8 UI state. The comparison works only if the row version represents the same order version as the receipt.

> **⚠️ Gotcha: “Accepted” is not “committed.”**
> If an endpoint returns `202 Accepted` for a queued command, use an operation ID and display “Cancellation requested” until the outcome is known. If a request times out, its outcome may be unknown. For safe retries, define a server-side idempotency contract (e.g., scope the key to the caller and operation, bind it to the payload, and deduplicate atomically with the write). A version check prevents the same stale write from winning twice; it doesn't tell the client whether its first try won.

## 4. Adoption: Split only as far as the problem demands

- **Start with CQS** where explicit intent makes code easier to reason about. In Angular, methods like `loadOrders()` and `cancelOrder()` can clarify intent; two services alone don't imply CQRS.
- **Separate models first** when writes have real invariants or reads need substantially different shapes. Keep one datastore and use direct queries or synchronously maintained read data if transactional visibility matters. Reading a replica can still introduce lag.
- **Project asynchronously** when measured read load, expensive joins, or independently scaled workloads justify it *and* the product can tolerate stale views. A projection can speed reads but add write amplification, storage, lag, and operational work. Separate query authorization matters: a stale projection shouldn't restore access that was revoked on the write side.
- **Test the boundary:** test command invariants and stale versions, query filters and access controls, duplicate deliveries, out-of-order events, and the UI case where a write succeeds before its result appears in a list.

## 5. Quick comparison

| Idea | What it separates | What it doesn't require |
|---|---|---|
| CQS | Queries that observe vs. commands that change state | Separate models or stores |
| CQRS | Models for changing state vs. retrieving it | Event sourcing, a broker, or eventual consistency |
| Async read projection | Committing a write vs. making it visible in a read model | Event sourcing; current state plus an outbox can be enough |
| Event sourcing | An authoritative event history vs. state derived from it | CQRS as a mandatory architecture |
