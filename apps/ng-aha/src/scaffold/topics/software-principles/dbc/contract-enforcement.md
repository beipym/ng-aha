# Contract Enforcement (Preconditions, Postconditions, Invariants)

## 1. The Mental Model: The Bouncer, the Receipt, and the House Rules

Imagine you walk into an exclusive, slightly eccentric nightclub:

- **Preconditions** are **the bouncer at the door**. Before you even step inside, the bouncer checks: *"Are you 21+? Do you have a ticket? Are you wearing shoes?"* If you fail, you don't get in—and it's **your** fault (the caller's bug), not the club's.
- **Postconditions** are **the guarantee on your coat-check receipt**. When you hand over your jacket, the club promises: *"When you leave, you will get back the exact same jacket, unharmed, or we owe you a new one."* If you get back a half-eaten sandwich instead, that's **the club's** fault (the callee's bug).
- **Invariants** are **the laws of physics inside the club**. No matter how wild the party gets, *the number of people inside can never be negative*, and *the VIP lounge capacity never exceeds 20*. These truths must hold **before** a method runs, **after** it finishes, and **between** every public operation.

That's **Design by Contract (DbC)**—coined by Bertrand Meyer for Eiffel, and practiced (often informally, sometimes with libraries) in TypeScript, Java, Rust, and beyond. Instead of scattering `if (!x) throw` randomly like confetti, you formalize *who is responsible for what*.

---

## 2. How It Actually Works Under the Hood

Contract enforcement isn't magic—it's just **runtime assertions** (or compile-time type/static checks) placed at specific boundaries:

1. **Preconditions** run at the **entry** of a function or method.
2. **Postconditions** run at the **exit** (every `return` path, or in a `finally`/wrapper).
3. **Invariants** run at **both entry and exit** of every public method (and after construction).

```ts
class BankAccount {
  private balance: number;

  constructor(initialBalance: number) {
    // Precondition: caller can't open an account with negative money
    if (initialBalance < 0) {
      throw new Error("Precondition failed: initialBalance must be >= 0");
    }
    this.balance = initialBalance;
    this.checkInvariant();
  }

  withdraw(amount: number): number {
    this.checkInvariant(); // Entry invariant check

    // Precondition: valid withdrawal amount
    if (amount <= 0 || amount > this.balance) {
      throw new Error(`Precondition failed: invalid amount ${amount}`);
    }

    const oldBalance = this.balance;
    this.balance -= amount;

    // Postcondition: balance decreased by exact amount
    if (this.balance !== oldBalance - amount) {
      throw new Error("Postcondition failed: math broke!");
    }

    this.checkInvariant(); // Exit invariant check
    return this.balance;
  }

  private checkInvariant(): void {
    if (this.balance < 0 || !Number.isFinite(this.balance)) {
      throw new Error(`Invariant violated: balance is ${this.balance}`);
    }
  }
}
```

> **💡 Aha! #1: Contracts Assign Blame, Not Just Errors**
> A plain `throw new Error("Bad state")` tells you *something* broke. A contract tells you **who** broke it:
> - **Precondition failed?** The **caller** sent garbage. Fix the call site.
> - **Postcondition failed?** The **function** itself is buggy. Fix the implementation.
> - **Invariant failed?** The **class** corrupted its own state (or leaked a mutable reference).

---

## 3. Deep Dive: The Three Pillars & Their Traps

### A. Preconditions (Caller's Duty)
- **What:** Conditions that must be true *before* a function executes.
- **In TypeScript:** Types (`amount: number`) handle *shape*, but contracts handle *value ranges* (`amount > 0`, `user.role === 'admin'`).
- **Rule of thumb:** Never silently fix bad preconditions unless the API is explicitly "forgiving" (like CSS). Fail fast and loud.

### B. Postconditions (Callee's Duty)
- **What:** Guarantees about the return value and side effects *after* the function finishes.
- **Often needs `old` state:** Notice `const oldBalance = this.balance` above. You frequently need a snapshot of state *before* mutation to verify the postcondition.

> **⚠️ Gotcha: Postconditions on Async Functions**
> If your method is `async`, a `try { ... } finally { checkPostcondition() }` will run even if the promise **rejects**! Make sure you only check success postconditions on the happy path—unless you also have an *exceptional postcondition* (e.g., "even if the payment fails, the order status must not remain `PROCESSING`").

### C. Invariants (The Class's Sacred Vows)
- **What:** Conditions that must *always* be true for an object's observable state.
- **Temporary violation is okay:** Inside `transfer(from, to, amount)`, the total money in the system might momentarily dip between `from.withdraw()` and `to.deposit()`. That's fine—as long as the invariant holds **before** the public method starts and **after** it finishes.

> **💡 Aha! #2: The Re-entrancy Trap**
> If Method A calls an external callback (or emits an Angular `EventEmitter` / RxJS `Subject`) *while* the object's invariant is temporarily broken, and that callback calls Method B on the **same object**, Method B will see a corrupted state! Always restore invariants **before** calling out to external code.

> **⚠️ Gotcha: Reference Leaks Break Invariants Silently**
> If your class has an invariant like `this.items.length <= 5` and you expose `getItems() { return this.items; }`, a caller can do `account.getItems().push(6, 7, 8)` and shatter your invariant without ever calling a method. Return a shallow copy (`[...this.items]`) or `ReadonlyArray<T>`.

---

## 4. Security & Performance Implications

| Aspect | The Reality |
| :--- | :--- |
| **Performance** | Checking `balance >= 0` takes nanoseconds. Checking `isSorted(millionItemsArray)` on every call will melt your CPU. **Keep hot-path contracts O(1)**, or strip expensive checks in production builds. |
| **Security** | **Never** rely on compile-time types or dev-only assertions for **security boundaries** (API inputs, auth, payments). Preconditions at trust boundaries *must* stay active in production. |
| **Error Leakage** | Don't leak internal invariant details (`Invariant failed: SQL row count 0`) to end users. Log the contract violation internally; return a generic `400`/`500` externally. |

---

## 5. When to Use (and When to Avoid)

**Use Contract Enforcement when:**
- Building core domain models (banking, inventory, state machines, game physics).
- Writing shared libraries or SDKs where callers *will* misuse your API.
- You want self-documenting code that screams its assumptions.

**Avoid (or dial back) when:**
- Writing simple CRUD glue code where TypeScript types + Zod/Valibot at the API boundary already do the job.
- You're tempted to assert things that TypeScript's compiler already guarantees (e.g., `if (typeof x !== 'string')` in strict TS—unless `x` comes from `any`/`JSON.parse`).

---

## 6. Quick Comparison Table

| Contract Type | Checked When? | Whose Fault if It Fails? | Typical Example |
| :--- | :--- | :--- | :--- |
| **Precondition** | Function **entry** | **Caller** (bad input/state) | `amount > 0 && amount <= balance` |
| **Postcondition** | Function **exit** | **Callee** (buggy logic) | `returnVal.id !== undefined` |
| **Invariant** | **Before & after** every public method | **Class** (corrupted state / leaked ref) | `this.items.length <= this.maxCapacity` |
