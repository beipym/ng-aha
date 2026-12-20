### ⚡ Quick-Look Overview: Architectural Boundaries & Domain Isolation

**The Mental Model:**
Your core business logic shouldn't care whether it's talking to Postgres or MongoDB, or triggered by a REST API, a CLI, or a UI. Architectural boundaries **isolate the domain** at the center so infrastructure and delivery mechanisms remain swappable plugins.

1. **Separation of Concerns (SoC):**
   - Divide a system into distinct layers or modules—such as **UI/presentation**, **application/domain logic**, and **data/infrastructure**—so each part addresses a single concern and can evolve independently.

2. **Clean / Hexagonal (Ports & Adapters) / Onion Architecture:**
   - **The Dependency Rule:** Dependencies always point **inward** toward the domain core. The domain defines interfaces (**ports**), and outer layers implement them (**adapters** for databases, HTTP clients, UI frameworks).
   - **Payoff:** Core business rules are pure, framework-agnostic, and fast to unit test without spinning up a database or browser.

3. **CQS & CQRS (Command-Query Separation):**
   - **CQS (Method Level):** Every function should either be a **Command** (mutates state, returns `void`) or a **Query** (returns data, has zero side effects)—never both.
   - **CQRS (System Level):** Separates the **write model** (commands, validation, domain invariants) from the **read model** (denormalized, fast queries), allowing each side to scale and optimize independently.
