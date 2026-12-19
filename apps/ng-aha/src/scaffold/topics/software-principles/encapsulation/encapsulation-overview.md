### ⚡ Quick-Look Overview: Coupling, Cohesion & Encapsulation

**The Mental Model:**
Good software architecture is about **organizing boundaries**: keep things that change together _inside_ the same module (**high cohesion**), keep unrelated modules _independent_ (**low coupling**), and hide internal details behind clean interfaces (**encapsulation**).

1. **Low Coupling & High Cohesion:**
   - **High Cohesion:** A module's responsibilities are tightly focused and belong together (e.g., an `AuthService` only handles authentication, not formatting dates).
   - **Low Coupling:** Modules depend on each other as little as possible—ideally through narrow, stable interfaces—so changing one module doesn't trigger a cascade of edits elsewhere.

2. **Encapsulation & Information Hiding:**
   - Bundle data with the methods that operate on it, and **hide internal state and implementation details** (`private` fields, unexported helpers).
   - Callers interact only with a public contract, allowing you to refactor internals (e.g., changing a data structure or caching strategy) without breaking consumers.

3. **Law of Demeter (Principle of Least Knowledge):**
   - _"Only talk to your immediate friends; don't talk to strangers."_
   - Avoid long property/method chains like `order.getCustomer().getAddress().getZipCode()`. Instead, ask the object directly (`order.getShippingZipCode()`) so callers aren't coupled to the internal object graph.
