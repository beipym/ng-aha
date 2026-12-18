# Encapsulation & Information Hiding — Quick Overview

> **The Vibe:** **Encapsulation** puts the engine parts under the hood. **Information Hiding** locks the hood so nobody pokes the spark plugs while you're driving.

---

## 1. The 10-Second Mental Model
- **Encapsulation:** Grouping data + methods into one unit (like a car's engine + controls).
- **Information Hiding:** Exposing *only* the steering wheel and pedals (`public` API), while hiding the wiring (`#private` / `asReadonly()`).

---

## 2. Spot the Difference

```typescript
// ❌ Encapsulated, NOT hidden (TypeScript `private` disappears at runtime!)
class Wallet {
  private cash = 100; // (wallet as any).cash still works in JS!
}

// ✅ Encapsulated AND hidden
class SafeWallet {
  #cash = 100; // Real JS runtime private field
  get balance() { return this.#cash; }
  spend(n: number) { if (n <= this.#cash) this.#cash -= n; }
}
```

---

## 3. Two Rules to Remember

> **💡 Aha!:** Returning a private array directly (`get items() { return this.#items; }`) leaks your internals—callers can `.push()` to it! Return a copy or `signal.asReadonly()`.

> **⚠️ Gotcha:** Writing `get x()` and `set x(v)` for every private field with zero validation is just `public x` wearing a trench coat.

---

## 4. Cheat Sheet

| Term | Meaning | Tooling |
| :--- | :--- | :--- |
| **Encapsulation** | Bundle data + behavior | `class`, closure, Angular service |
| **Information Hiding** | Hide internals, protect invariants | `#field`, `asReadonly()`, `readonly` |
