# DIP, IoC & DI — Quick Overview

> **The Vibe:** Don't solder your lamp directly into the wall. Use a **wall socket** (interface) and **plug it in** (DI).

## 🧠 The 10-Second Mental Model
- **DIP (Principle):** High-level logic & low-level details both depend on **abstractions** (interfaces).
- **IoC (Concept):** The framework wires your app ("don't call us, we'll call you").
- **DI (Pattern):** Pass dependencies *in* (`constructor(private api: ApiPort)`) instead of `new`-ing them inside.

## 💡 Key "Aha!" Points
- **DI ≠ Angular:** `new CheckoutService(fakeGateway)` is already DI. Angular's `Injector` just automates it at scale.
- **The arrow flips:** High-level code *owns* the interface; low-level adapters implement it.

## ⚠️ Classic Gotcha
- **Over-abstracting pure helpers:** Don't create `IStringFormatter` for a pure utility function. Save DIP for **boundaries** (HTTP, DB, Storage, SDKs).
- **Circular Dependencies (`NG0200`):** `A` injects `B` injects `A` = boom. Extract a shared service!

## 🆚 Quick Cheat Table
| Term | One-Liner |
| :--- | :--- |
| **DIP** | Depend on interfaces, not concrete classes |
| **IoC** | Container controls creation & wiring |
| **DI** | Inject dependencies from the outside |
