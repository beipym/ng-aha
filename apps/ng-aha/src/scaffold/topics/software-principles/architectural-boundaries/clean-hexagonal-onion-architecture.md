# Clean / Hexagonal / Onion Architecture Principles

Think of a game console. The game decides whether your character can jump; the controller just reports that you pressed a button. Swap the controller for a keyboard and the jump rules stay put. Now imagine the game needs to save progress: it asks for a save, but it shouldn't have to know whether the bytes land on disk or in the cloud. That's the shared idea: **keep application policy independent of the devices and frameworks that deliver it**.

## 1. Three lenses, not three folder templates

- **Hexagonal Architecture (Ports and Adapters)** asks: *How does the application talk to the outside world?* A port is a contract for an interaction. A driving adapter (Angular UI, CLI, test) invokes the application through an inbound port. A driven adapter (HTTP client, database repository) implements an outbound port the application uses. The hexagon is a drawing, not a hardware requirement for six interfaces.
- **Onion Architecture** asks: *What belongs at the center, and what may depend on it?* Put the domain model and its rules at the center, application coordination around it, and infrastructure and UI at the edge. Inner code doesn't import outer code. It's a way to protect a domain model, not a mandate to create an entity for every JSON object.
- **Clean Architecture** asks: *Which policy is more stable or more general, and which details must it not know?* Its familiar diagram distinguishes entities (general business rules), use cases (application-specific rules), interface adapters, and frameworks/drivers. Its **Dependency Rule** says source-code dependencies point inward. The diagram illustrates categories; four rings aren't mandatory.

> **💡 Aha! #1: You can apply all three to the same code.**
> “Hexagonal” explains the interaction contracts; “Onion” explains why the domain is central; “Clean” explains the direction of dependencies and distinguishes domain rules from use-case policy.

## 2. Angular example: cancel an order

Suppose shipped orders can't be canceled. Keep that rule in a domain function, and let a use case decide when to load and save. In this example, the public `execute` method is the inbound port; it doesn't need a separate interface just to look official.

```ts
// domain/order.ts
export type Status = 'pending' | 'shipped' | 'canceled';

export function cancellationFor(status: Status) {
  if (status === 'shipped') return 'blocked';
  if (status === 'canceled') return 'already-canceled';
  return 'cancel';
}

cancellationFor('shipped'); // 'blocked'
```

```ts
// application/cancel-order.ts
import { cancellationFor, type Status } from '../domain/order';

type Order = { status: Status; version: number };

// The use case defines what it needs, not how HTTP does it.
export interface OrderStore {
  load(id: string): Promise<Order | null>;
  markCanceled(id: string, expectedVersion: number): Promise<'saved' | 'conflict'>;
}

export class CancelOrder {
  constructor(private readonly orders: OrderStore) {}

  async execute(id: string) {
    const order = await this.orders.load(id);
    if (!order) return 'not-found';

    const decision = cancellationFor(order.status);
    if (decision !== 'cancel') return decision;

    const result = await this.orders.markCanceled(id, order.version);
    return result === 'saved' ? 'canceled' : 'conflict';
  }
}

// With an in-memory adapter seeded with a shipped order:
// await useCase.execute('o-7'); // 'blocked'; markCanceled isn't called
// With a pending order that ships before the write:
// await useCase.execute('o-8'); // 'conflict', if the server enforces the version
```

The Angular component translates a click into `execute(id)` and renders the result. An HTTP adapter translates `load` and `markCanceled` into requests and maps responses. Angular's providers wire them together at the **composition root**:

```ts
// app.config.ts (provider excerpt)
providers: [
  provideHttpClient(),
  HttpOrderStore, // @Injectable() adapter implementing OrderStore
  {
    provide: CancelOrder,
    useFactory: (store: HttpOrderStore) => new CancelOrder(store),
    deps: [HttpOrderStore],
  },
];
```

> **💡 Aha! #2: Runtime calls can go out while imports point in.**
> `CancelOrder` calls the HTTP adapter through `OrderStore` at runtime. But the use case doesn't import `HttpOrderStore`; the adapter imports the application's contract. The outer composition root is allowed to know both. That's dependency inversion in action, not just a diagram with unusually confident arrows.

> **⚠️ Gotcha: TypeScript interfaces disappear at runtime.**
> `inject(OrderStore)` won't work if `OrderStore` is only an interface. The factory above injects a concrete adapter in the outer layer. If you need a separate Angular DI token, create an `InjectionToken<OrderStore>` in Angular wiring, not in the plain TypeScript core.

## 3. Where the boundaries earn their keep

- **Authority and concurrency:** A browser-side rule can provide fast feedback; it cannot authorize cancellation. The server must authorize the actor and atomically check the current state and expected version when writing. A separate read and write without a server-side guard can cancel an order that shipped between them. Define what duplicate submissions mean, too: “already canceled” may be a successful no-op for the UI.
- **Data and errors:** Validate untrusted response data in the HTTP adapter. Map known business outcomes to useful application results; handle transport failures explicitly in production. A timeout after submitting could mean the write succeeded but its response was lost. Don’t blindly retry unless the operation is safe to repeat or the backend supports an idempotency mechanism.
- **Test the handoffs:** Unit-test the domain rule and use case with plain TypeScript and a fake store. Test the HTTP adapter's mappings separately. A fake can simulate `'conflict'`; only integration tests against the real server can show that concurrent updates are actually protected.
- **Performance:** An in-process interface call isn't a network hop. This example's initial read *is* one, and the write adds another for pending orders. If latency matters, issue a single cancel command and let the server load, check, and update atomically; keep any client preview advisory. Choose ports around useful operations, not around every getter.

> **💡 Aha! #3: A port should describe what the caller needs.**
> `markCanceled(id, expectedVersion)` says more about the required behavior than `request(method, url, body)`. A generic HTTP wrapper can be useful infrastructure; it isn't a business-facing port just because you put an interface on it.

## 4. When to use it—and how far to go

Use explicit boundaries when rules evolve independently of the UI, multiple entry points share a workflow, or integrations churn. For a CRUD screen that mostly displays and submits fields, a component and an API service may be enough. Add a boundary when it hides a meaningful decision or isolates a real source of change. No one gets bonus points for opening six tabs to rename a button.

> **⚠️ Gotcha: Imports are only part of the boundary.**
> A `domain/` folder can have zero Angular imports and still depend on a backend's field names or HTTP status codes. Protect the *meaning* of the contract, not only its import graph. Conversely, don't duplicate every type if there’s no meaningful distinction to protect.

## 5. Quick comparison

| Architecture | Main lens | What to look for in code |
|---|---|---|
| Hexagonal | Application boundary and external interactions | A UI drives a use case; an HTTP adapter implements a use-case port. |
| Onion | Domain-centered dependency rings | Domain rules compile without application, infrastructure, or UI code. |
| Clean | Policy levels and the Dependency Rule | Domain rules and use-case policy are distinct; outer code adapts to their contracts. |
