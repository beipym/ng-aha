### ⚡ Quick-Look Overview: Design by Contract (DbC) & Defensive Programming

**The Mental Model:**
Software components interact through **explicit agreements**. By defining what a function expects, what it guarantees, and how it reacts when those guarantees are violated, you catch bugs at the exact boundary where they occur instead of letting silent corruption spread.

1. **Contract Enforcement (Design by Contract):**
   - **Preconditions:** What the _caller_ must guarantee before calling a function (e.g., `amount > 0`, non-null user ID).
   - **Postconditions:** What the _function_ guarantees upon returning (e.g., returned list is sorted, balance is updated).
   - **Invariants:** Conditions that must _always_ hold true for an object or system state before and after any operation (e.g., `account.balance >= 0`).

2. **Fail-Fast vs. Fault-Tolerant Design:**
   - **Fail-Fast:** Validate inputs immediately at the boundary and throw/abort loudly on invalid state. Prevents silent data corruption and makes root-cause debugging trivial.
   - **Fault-Tolerant:** At system edges (network calls, third-party APIs, UI rendering), degrade gracefully—use retries, fallbacks, circuit breakers, or error boundaries so a single failure doesn't crash the entire application.

3. **Robustness Principle (Postel's Law):**
   - _"Be conservative in what you do, be liberal in what you accept from others."_
   - **Senders:** Emit strict, well-formed, spec-compliant outputs.
   - **Receivers:** Tolerate minor, harmless variations in external inputs (e.g., extra whitespace, unknown optional fields) without breaking—while still rejecting genuinely invalid or unsafe data.
