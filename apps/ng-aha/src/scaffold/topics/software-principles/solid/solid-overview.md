### ⚡ Quick-Look Overview: SOLID Principles

**The Mental Model:**
SOLID is a set of five object-oriented design principles that keep codebases **modular, testable, and easy to change**—preventing the "spaghetti" where touching one feature breaks three others.

1. **Single Responsibility Principle (SRP):**
   - _A module or class should have one, and only one, reason to change._
   - Separate business logic, data persistence, and UI/formatting so changes to one (e.g., switching from REST to GraphQL) don't force edits to unrelated logic.

2. **Open/Closed Principle (OCP):**
   - _Software entities should be open for extension, but closed for modification._
   - Add new behavior by introducing new implementations (e.g., strategy pattern, plugins, or new subclasses) rather than editing existing `if/else` or `switch` chains.

3. **Liskov Substitution Principle (LSP):**
   - _Subtypes must be substitutable for their base types without breaking correctness._
   - If a function expects a `Bird` or `Storage` interface, any implementation must honor the same contract (no unexpected exceptions, weakened preconditions, or broken invariants).

4. **Interface Segregation Principle (ISP):**
   - _Clients should not be forced to depend on interfaces they don't use._
   - Prefer small, focused interfaces (`Readable`, `Writable`) over bloated "god" interfaces so implementations aren't stuck stubbing out unused methods.

5. **Dependency Inversion Principle (DIP) & IoC / DI:**
   - _High-level policy should depend on abstractions, not concrete low-level details._
   - **Inversion of Control (IoC) / Dependency Injection (DI):** Instead of a service instantiating its own database or HTTP client (`new ApiClient()`), those dependencies are injected from the outside against an interface—making testing and swapping implementations trivial.
