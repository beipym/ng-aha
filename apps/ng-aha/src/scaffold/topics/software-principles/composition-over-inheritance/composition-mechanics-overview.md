# Composition Mechanics — Quick-Look Cheatsheet

> **Mental Model:** Instead of welding a baker, grill master, and dishwasher into one mutant Super-Chef (inheritance), run a **restaurant kitchen** where the Head Chef coordinates specialists (composition).

---

## The 3 Mechanics

1. **Object Composition (`has-a`)**
   - Pass collaborators into the constructor (Dependency Injection).
   - **Pros:** Loose coupling, trivial mocking, zero fragile base classes.
   - **Verdict:** Your default 90% choice.

2. **Delegation (Forwarding)**
   - Object A receives a call and hands it to Object B (`this.printer.print(doc)`).
   - `this` stays separate—Object B can't poke at Object A's private state.

3. **Mixins (Class-Factory Pattern)**
   - `const TimestampedUser = Timestamped(User);`
   - Great for small, stateless cross-cutting traits.
   - **Trap:** Still creates a prototype chain at runtime—last mixin wins on name collisions!

---

## Quick Callouts

> **💡 Aha!** Angular's Dependency Injection *is* object composition—your service doesn't `extend HttpClient`, it *asks* for one.

> **⚠️ Gotcha:** Avoid `Object.assign(Class.prototype, mixin)` in TypeScript—it breaks type safety and flattens getters/setters. Use class-factory mixins instead.

---

## Quick Comparison

| | Object Composition | Delegation | Mixins |
| :--- | :--- | :--- | :--- |
| **Coupling** | Very loose | Loose | Medium |
| **TS Ergonomics** | Effortless | Effortless | Clunky constructors |
| **Best For** | Services & business logic | Forwarding specific APIs | Stateless traits |
