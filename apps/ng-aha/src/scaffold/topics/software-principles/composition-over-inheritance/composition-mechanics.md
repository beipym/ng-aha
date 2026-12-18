# Composition Mechanics: Building With LEGOs Instead of Welding Steel

---

## 1. The Mental Model: A Restaurant Kitchen vs. One Giant Chef

Inheritance tries to build a **Super-Chef** who *is* a baker, *is* a grill master, and *is* a dishwasher—all welded into one person. Change how the dishwasher works, and somehow the soufflé collapses.

**Composition** is a **restaurant kitchen**:
- The **Head Chef** (your main class) doesn't know how to bake bread or wash dishes.
- Instead, they **have** a Baker, a Grill Master, and a Dishwasher (collaborators).
- Need a new dessert? Hire a Pastry Chef. Need to swap the oven? Only the Baker cares.

You don't *inherit* capabilities—you **assemble** them.

---

## 2. Mechanism #1: Object Composition (Has-A)

Object composition is the cleanest, most boringly reliable pattern in software: a class holds references to other objects (often injected via constructor) and uses them to get work done.

```ts
interface Logger {
  log(msg: string): void;
}

class ConsoleLogger implements Logger {
  log(msg: string) {
    console.log(`[LOG] ${msg}`);
  }
}

class OrderService {
  // Composition: OrderService *has a* Logger (it does NOT extend Logger)
  constructor(private readonly logger: Logger) {}

  placeOrder(id: string) {
    this.logger.log(`Order ${id} placed`);
  }
}

const service = new OrderService(new ConsoleLogger());
service.placeOrder('42'); // [LOG] Order 42 placed
```

> **💡 Aha! #1: Dependency Injection Is Just Object Composition on Steroids**
> When Angular injects `HttpClient` into your service constructor, that's **object composition**. You get loose coupling, trivial unit testing (pass a mock `Logger`), and zero fragile base class headaches.

---

## 3. Mechanism #2: Delegation (Forwarding)

**Delegation** is when Object A receives a method call and hands it off to Object B to actually do the work.

- **Manual Delegation:** You write a thin wrapper method that forwards the call.
- **Dynamic Delegation:** Using JS `Proxy` (or language features like Kotlin's `by`) to forward calls automatically.

```ts
class Printer {
  print(doc: string) {
    return `Printing: ${doc}`;
  }
}

class OfficeAssistant {
  private printer = new Printer();

  // Manual delegation: explicit, type-safe, zero magic
  print(doc: string) {
    return this.printer.print(doc);
  }
}

const assistant = new OfficeAssistant();
console.log(assistant.print('Q4 Report')); // Printing: Q4 Report
```

> **⚠️ Gotcha: Delegation ≠ Inheritance (`this` Stays Separate)**
> In delegation, `this` inside `Printer.print()` is the `Printer` instance, **not** `OfficeAssistant`. That's a *feature*—`Printer` can't accidentally poke at `OfficeAssistant`'s private state. (If `Printer` *needs* a callback to the caller, pass it explicitly as an argument.)

---

## 4. Mechanism #3: Mixins (The "Copy-Paste" & Class-Factory Tricks)

Mixins let you **bolt reusable behaviors onto a class** without a rigid parent-child tree. In JS/TS, there are two ways—one trap, one solid pattern.

### The Trap: `Object.assign` Mixins
```ts
const CanFly = {
  fly() { return `${this.name} is flying!`; }
};

class Duck {
  constructor(public name: string) {}
}

Object.assign(Duck.prototype, CanFly);
// Works at runtime, but TypeScript has NO IDEA `duck.fly()` exists!
// Also: getters/setters get evaluated once and flattened into static values.
```

### The Solid Pattern: Class-Factory Mixins (TypeScript)
A function that takes a base class `T` and returns a new class extending `T`:

```ts
type Constructor<T = {}> = new (...args: any[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
  };
}

class User {
  constructor(public name: string) {}
}

const TimestampedUser = Timestamped(User);
const u = new TimestampedUser('Payam');

console.log(u.name);      // 'Payam'
console.log(u.createdAt); // 2026-12-18T...
```

> **💡 Aha! #2: Mixins Are Just Runtime Inheritance Chains**
> `Timestamped(User)` literally creates an anonymous subclass at runtime! Stack 3 mixins (`A(B(C(Base)))`), and you've built a 4-level prototype chain—which means **name collisions** still happen, and the **outermost** mixin silently wins.

> **⚠️ Gotcha: Mixin Constructor Arguments**
> TypeScript requires mixin constructors to use `(...args: any[]) => T`. If your mixin needs its *own* constructor parameters, things get ugly fast. Keep mixins stateless or initialize properties with defaults.

---

## 5. Performance, Security & Edge Cases

- **Performance:** Object composition adds one tiny pointer hop (`this.logger.log(...)`), which modern JITs (V8) inline effortlessly. `Proxy`-based dynamic delegation, however, *does* bypass some JIT optimizations—avoid `Proxy` in hot loops.
- **Memory:** Holding 5 small collaborator instances uses slightly more memory than 1 monolithic class, but in 99% of apps it's negligible.
- **Encapsulation / Security:** Composition is **strictly safer** than inheritance. Collaborators can only touch what you expose via public interfaces—no `protected` backdoors.
- **Over-Composition (Boilerplate):** If you have to write 20 pass-through delegation methods just to expose `Printer`'s API, you might be hiding a missing abstraction (or you actually *do* want a simple helper).

---

## 6. Comparison: Object Composition vs. Delegation vs. Mixins

| Feature | Object Composition | Delegation | Mixins (Class-Factory) |
| :--- | :--- | :--- | :--- |
| **How it works** | Holds collaborator (`has-a`) | Forwards calls to collaborator | Wraps base class in a factory |
| **Coupling** | Very loose (interface-based) | Loose (explicit forwarding) | Medium (prototype chain + name collisions) |
| **TypeScript Support** | First-class, effortless | First-class, effortless | Good, but `(...args: any[])` is clunky |
| **Testability** | Trivial (swap/mock dependencies) | Trivial | Harder (baked into class hierarchy) |
| **When to use** | **Default choice** for services, logic, state | Exposing a subset of another object's API | Cross-cutting traits (e.g., `Timestamped`, `Disposable`) |
| **When to avoid** | Almost never | When forwarding 20+ methods verbatim | When mixins need constructor args or collide on names |
