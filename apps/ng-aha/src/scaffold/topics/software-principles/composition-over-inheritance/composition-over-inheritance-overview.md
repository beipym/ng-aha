### ⚡ Quick-Look Overview: Composition Over Inheritance

**The Mental Model:**
Prefer **"has-a" (composition)** over **"is-a" (inheritance)** for code reuse. Inheritance locks you into a rigid compile-time hierarchy, whereas composition lets you assemble and swap behaviors dynamically at runtime.

1. **Inheritance Pitfalls:**
   - **Fragile Base Class:** Modifying a parent class can silently break subclasses that depend on its internal behavior or method call order.
   - **Tight Coupling:** Subclasses inherit _everything_ from the parent—including unwanted methods and internal state—making hierarchies hard to refactor.
   - **Diamond Problem:** In multiple-inheritance languages, inheriting from two classes that share a common ancestor creates ambiguity over which implementation wins.

2. **Composition Mechanics:**
   - **Object Composition:** Build complex objects by holding references to smaller, focused helper objects (e.g., a `UserService` _has a_ `Logger` and `Validator`).
   - **Delegation:** Forward specific method calls to an internal collaborator, exposing only what the outer class needs.
   - **Mixins / Traits:** Inject reusable, orthogonal behaviors (e.g., `Serializable`, `Timestamped`) without creating deep inheritance trees.
