# Liskov Substitution Principle (LSP) — The "Don't Lie on Your Resume" Rule

> **TL;DR:** If `Child` extends `Parent` (or implements `Interface`), you must be able to swap `Child` in wherever `Parent` is expected **without the caller noticing, crashing, or needing special `if (x instanceof Child)` checks**.

---

## 1. The Mental Model: The "Rubber Duck" Test

Imagine you hire a **Delivery Driver** whose job description says:
- `driveTo(address)`
- `deliverPackage()`

Then an applicant shows up: a **Toy Remote-Control Car**. Technically it has wheels, right?
You hand it a 20kg box and call `deliverPackage()`. It **explodes** (throws `NotImplementedError`).

In real life, if it looks like a duck, quacks like a duck, **but needs batteries and throws an exception when you put it in a pond**, it's a **bad abstraction**. That's an LSP violation.

---

## 2. How It Works Under the Hood (Behavioral Subtyping)

Barbara Liskov's rule isn't just about TypeScript/compiler types—it's about **behavior** (contracts):
1. **Preconditions cannot be strengthened:** A subtype can't demand *more* than the parent (e.g., Parent accepts any `number`, Child throws if `number < 100`).
2. **Postconditions cannot be weakened:** A subtype can't deliver *less* than the parent promised (e.g., Parent guarantees a non-empty array, Child returns `null`).
3. **No surprise exceptions:** Don't throw new, unexpected errors like `throw new Error('Not supported')` in a method the parent promised would work.

> **💡 Aha! #1: The TypeScript compiler won't catch LSP violations.**
> TypeScript only checks **shapes** (method names and types). It has no idea that your `ReadOnlyStorage.save()` throws `Error("Cannot save!")`. LSP is a **behavioral** contract.

> **💡 Aha! #2: "IS-A" in real life ≠ "IS-A" in code.**
> In math, a **Square** IS-A **Rectangle**. In mutable OOP code, a `Square` extending `Rectangle` breaks LSP because setting `width = 5` on a `Square` secretly mutates `height = 5` too—violating `Rectangle`'s contract that `width` and `height` are independent!

---

## 3. Show, Don't Just Tell: The Classic Bird Trap

```typescript
// ❌ BAD: Penguin is forced to lie about flying
class Bird {
  fly(): string {
    return 'Flying high!';
  }
}

class Penguin extends Bird {
  fly(): string {
    throw new Error('I cannot fly, stop asking!'); // 💥 Surprise!
  }
}

function makeBirdFly(bird: Bird) {
  console.log(bird.fly()); // Crashes when passed a Penguin!
}
```

**The Fix:** Split the capability so nobody has to lie:

```typescript
// ✅ GOOD: Honest contracts
interface Bird {
  eat(): string;
}

interface FlyingBird extends Bird {
  fly(): string;
}

class Sparrow implements FlyingBird {
  eat() { return 'Pecking seeds'; }
  fly() { return 'Flying high!'; }
}

class Penguin implements Bird {
  eat() { return 'Eating fish'; }
  swim() { return 'Zooming underwater!'; }
}

function makeBirdFly(bird: FlyingBird) {
  console.log(bird.fly()); // Guaranteed to work. Penguin can't even be passed here!
}
```

---

## 4. Edge Cases, Gotchas & Performance/Security Implications

> **⚠️ Gotcha: `instanceof` checks are an LSP smell.**
> Whenever you see `if (storage instanceof LocalStorage) { ... } else { ... }` in a consumer, it's a flashing neon sign that `Storage` broke LSP and the caller had to work around it.

### Security & Reliability
- **Silent no-ops are worse than crashes:** Returning `undefined` or doing nothing in `ReadOnlyRepo.delete()` when the caller expects deletion to succeed can cause **data-integrity bugs** or **security gaps** (e.g., thinking a session was revoked when it wasn't).

### Performance
- **No runtime cost:** LSP is purely a design/contract discipline. In fact, removing `instanceof` branches and defensive workarounds makes hot paths *cleaner and faster*.

---

## 5. When to Use (and When to Chill)

- **Enforce LSP strictly when:**
  - Designing base classes, interfaces, or Angular abstract services/tokens that multiple implementations will plug into.
- **Chill / rethink inheritance when:**
  - You're tempted to override a parent method with `throw new Error('Unsupported')` or `// do nothing`. That's your cue to **prefer composition over inheritance** or split the interface (which leads right into ISP!).

---

## 6. Quick Comparison: Honest vs. Dishonest Subtypes

| Scenario | LSP Status | What Happens at Runtime |
| :--- | :--- | :--- |
| `Penguin extends Bird` (`fly()` throws) | ❌ Violated | Caller crashes unexpectedly |
| `ReadOnlyList` implements `MutableList` (`add()` is a no-op) | ❌ Violated | Silent data loss / caller lied to |
| `Sparrow implements FlyingBird` | ✅ Honored | Swappable, predictable, zero surprises |
