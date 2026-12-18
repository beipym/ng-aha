# Interface Segregation Principle (ISP) — The "Don't Make Me Buy the Cable Bundle" Rule

> **TL;DR:** **No client should be forced to depend on methods it does not use.** Split fat, bloated interfaces into small, focused, role-specific ones.

---

## 1. The Mental Model: The Cable TV Bundle

You just want to watch **live football**.
So you call the cable company, and they say:
*"Sure! Here's our Platinum Package: 400 channels including 24/7 Knitting, Underwater Basket Weaving, and Polka Hits—all for $120/month."*

You don't watch 399 of those channels, **yet you're paying for them, maintaining them, and getting billed when they change.**

ISP is **à la carte**: give consumers *only* the tiny interface they actually need.

---

## 2. How It Works Under the Hood

When you create a **Fat Interface** (say, `Worker` with `work()`, `eat()`, `sleep()`, `takeVacation()`), every class that implements it is forced to implement *all* of those methods—even a `RobotWorker` that doesn't eat or sleep.

That causes two nasty problems:
1. **Coupling to unused code:** If `eat()`'s signature changes, `RobotWorker` has to be edited and recompiled/re-tested even though it doesn't care about eating.
2. **Forced LSP violations:** `RobotWorker` ends up throwing `NotImplementedError` in `eat()`, which breaks LSP too!

> **💡 Aha! #1: ISP and LSP are best friends.**
> Fat interfaces (violating ISP) *force* implementers to lie or throw `NotImplementedError` (violating LSP). Splitting the interface fixes both at once!

> **💡 Aha! #2: In Angular/TypeScript, ISP applies to *both* `interface`s and `@Input()` / Service APIs.**
> If a component only needs `user.name` and `user.avatar`, don't force it to accept a massive `FullAdminUserWithPermissionsAndBilling` object. Accept `{ name: string; avatar: string }` (or a slim `UserPreview` interface).

---

## 3. Show, Don't Just Tell: The Fat Printer Trap

```typescript
// ❌ BAD: Fat interface forces BasicPrinter to fake features it doesn't have
interface SmartMachine {
  print(doc: string): void;
  scan(doc: string): string;
  fax(doc: string): void;
}

class BasicPrinter implements SmartMachine {
  print(doc: string) { console.log('Printing:', doc); }
  scan() { throw new Error('No scanner!'); } // 💥 Forced to lie
  fax() { throw new Error('No fax!'); }      // 💥 Forced to lie
}
```

Now let's **segregate** the interfaces by capability:

```typescript
// ✅ GOOD: Small, focused, à la carte interfaces
interface Printer {
  print(doc: string): void;
}

interface Scanner {
  scan(doc: string): string;
}

class BasicPrinter implements Printer {
  print(doc: string) { console.log('Printing:', doc); }
}

class AllInOneOfficeBeast implements Printer, Scanner {
  print(doc: string) { console.log('Printing:', doc); }
  scan(doc: string) { return `Scanned: ${doc}`; }
}
```

**Output / Impact:**
- `BasicPrinter` only implements `print()`. Zero fake methods, zero runtime surprises.
- Functions that only need printing accept `Printer`, not `AllInOneOfficeBeast`.

---

## 4. Edge Cases, Gotchas & Performance/Security Implications

> **⚠️ Gotcha: "Micro-Interface" Overload.**
> Don't turn a cohesive 4-method `UserRepository` (`getById`, `save`, `delete`, `list`) into 4 separate 1-method interfaces (`UserGetter`, `UserSaver`, `UserDeleter`, `UserLister`) unless different clients *actually* need them separately. Segregate by **client need**, not by method count.

### Performance & Bundle Size
- **Better tree-shaking & lazy loading:** Smaller, focused service interfaces mean you don't accidentally pull in heavy dependencies (like a PDF/Scanner module) just because a component injected a bloated `MegaService`.

### Security (Principle of Least Privilege)
- **ISP = Least Privilege for code:** Passing a slim `ReadOnlyUser` interface instead of a full `UserAdminService` ensures a UI component *literally cannot* call `deleteUser()`—even by accident.

---

## 5. When to Use (and When to Chill)

- **Use ISP when:**
  - Different consumers only use a subset of a large interface.
  - You catch yourself writing `// not supported` or `throw new Error('Not implemented')` in an implementation.
- **Chill / keep it together when:**
  - All consumers genuinely use the same cohesive group of methods.

---

## 6. Quick Comparison: Fat Interface vs. ISP

| Approach | Implementer Experience | Consumer Coupling | Risk of LSP Violations |
| :--- | :--- | :--- | :--- |
| **Fat Interface** ❌ | Forced to implement/stub unused methods | Coupled to things it doesn't use | High |
| **ISP (Slim Interfaces)** ✅ | Implements only what it actually does | Depends only on what it needs | Low |
