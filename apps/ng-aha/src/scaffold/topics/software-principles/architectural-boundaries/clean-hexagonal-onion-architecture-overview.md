# Clean / Hexagonal / Onion Architecture — Pocket Guide

A game decides whether you can jump. A controller reports a button press. If you swap controllers and suddenly gravity changes, you’ve got an architecture problem—or a very creative controller.

## 1. Three lenses, one example

- **Hexagonal:** Focus on **ports and adapters**. Angular calls `CancelOrder`; an HTTP adapter implements the `OrderStore` port.
- **Onion:** Put the **domain at the center**. The rule “shipped orders can't be canceled” doesn't know Angular or HTTP exist.
- **Clean:** Keep **source dependencies pointing inward**. The use case coordinates cancellation; the outer layer wires in the adapter.

> **💡 Aha! #1: Calls can go out; imports still point in.**
> The use case calls a store at runtime. The adapter imports and implements the use case’s contract, not the other way around.

> **⚠️ Gotcha: A client rule is not enforcement.**
> Angular can preview the result. The server must authorize and apply the rule atomically.

## 2. When to reach for it

Use it when policies evolve independently of UI or infrastructure. For a simple CRUD screen, start with a component and a service. Three architecture names are not a bulk discount on boilerplate.
