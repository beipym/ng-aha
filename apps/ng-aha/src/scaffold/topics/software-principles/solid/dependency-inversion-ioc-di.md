# Dependency Inversion Principle (DIP) & IoC / DI — The "Wall Socket" Rule

> **TL;DR:**
> - **DIP (Principle):** High-level business logic shouldn't depend on low-level details (like `MySQL` or `localStorage`). **Both** should depend on abstractions (interfaces).
> - **IoC (Concept):** "Don't call us, we'll call you"—the framework/container controls the wiring, not your class.
> - **DI (Pattern):** Passing dependencies *into* a class (usually via constructor) instead of `new`-ing them inside.

---

## 1. The Mental Model: The Wall Socket

Imagine if your **lamp** had its power cord **soldered directly into the copper wires inside your living room wall**.
- Want to move the lamp to the bedroom? **Break open the drywall.**
- Want to swap in a fan? **Call an electrician.**

Instead, we have a **Wall Socket (an abstraction / interface)**:
- The **house wiring** (low-level detail) conforms to the socket standard.
- The **lamp** (high-level policy) conforms to the socket standard.
- **You** (the DI container / Angular) plug the lamp into the socket.

Neither the lamp nor the wall cares about the other's internals—they both just agree on the **plug shape**.

---

## 2. How It Works Under the Hood: DIP vs. IoC vs. DI

People mix these three up constantly. Here's how they fit together:

1. **DIP (The Design Principle):**
   - *"High-level modules should not depend on low-level modules. Both should depend on abstractions."*
   - In practice: `CheckoutService` depends on `PaymentGateway` (interface), **not** `StripeSdk` (concrete class).
2. **IoC (Inversion of Control — The Mindset):**
   - Normally, your code calls a library (`new StripeSdk()`). With IoC, a container/framework (like Angular's `Injector`) instantiates and wires things up for you.
3. **DI (Dependency Injection — The Mechanism):**
   - The actual technique of handing dependencies in via `constructor(private gateway: PaymentGateway)` or `inject(PAYMENT_GATEWAY)`.

> **💡 Aha! #1: You can do DI *without* a framework.**
> Passing a dependency into a function or constructor (`new CheckoutService(new MockGateway())`) IS Dependency Injection. Angular's `@Injectable()` / `Injector` is just an **automated DI container** so you don't have to wire 500 classes by hand.

> **💡 Aha! #2: "Inversion" means the *ownership* of the interface flips.**
> Normally, high-level `CheckoutService` imports low-level `StripeSdk` (top depends on bottom). With DIP, `CheckoutService` **owns** the `PaymentGateway` interface, and `StripeSdkAdapter` imports and implements it (bottom depends on top!).

---

## 3. Show, Don't Just Tell: Hardwired vs. Inverted

```typescript
// ❌ BAD: High-level CheckoutService is soldered to StripeSdk
class CheckoutService {
  private stripe = new StripeSdk('sk_live_123'); // 💥 Hardwired!

  pay(amount: number) {
    this.stripe.chargeCard(amount);
  }
}
// Testing pay() without hitting real Stripe? Good luck!
```

Now let's **invert** it with DIP + DI:

```typescript
// ✅ GOOD: Abstraction owned by high-level domain
interface PaymentGateway {
  charge(amount: number): Promise<void>;
}

// High-level module depends ONLY on the interface
class CheckoutService {
  constructor(private gateway: PaymentGateway) {} // 🔌 DI!

  async pay(amount: number) {
    await this.gateway.charge(amount);
  }
}

// Low-level detail conforms to the abstraction
class StripeGateway implements PaymentGateway {
  async charge(amount: number) { /* real Stripe call */ }
}

// In tests: swap in a fake in 1 line!
const fakeGateway: PaymentGateway = { charge: async () => {} };
const service = new CheckoutService(fakeGateway);
```

---

## 4. Edge Cases, Gotchas & Performance/Security Implications

> **⚠️ Gotcha: Service Locator Anti-Pattern.**
> Calling `injector.get(SomeService)` everywhere inside methods instead of declaring dependencies in the constructor/top-level `inject()` hides what your class actually needs and makes testing painful. Prefer explicit constructor/field injection.

### Security & Testing
- **Zero-risk testing:** Swapping `StripeGateway` or `HttpClient` for an in-memory fake means your unit tests run in milliseconds with zero network calls or accidental real charges.

### Performance & Bundle Size
- **Tree-shakable DI:** In Angular, `providedIn: 'root'` + `InjectionToken`s let the bundler drop unused implementations when they aren't referenced.
- **Circular dependencies:** If `ServiceA` injects `ServiceB` and `ServiceB` injects `ServiceA`, the DI container will throw `NG0200: Circular dependency`. That's usually a sign to extract a shared third service or use an event/observable.

---

## 5. When to Use (and When to Chill)

- **Use DIP + DI when:**
  - Talking to external boundaries: HTTP, `localStorage`, databases, payment SDKs, analytics, `Date.now()` / `Math.random()` in testable logic.
- **Chill / skip the interface when:**
  - Calling pure, deterministic utilities (like `lodash`, `date-fns`, or a pure math helper). You don't need an `IMathAdder` interface to add two numbers.

---

## 6. Quick Comparison: DIP vs. IoC vs. DI

| Term | What It Is | Analogy |
| :--- | :--- | :--- |
| **DIP** | Design principle (depend on abstractions) | The **Wall Socket** standard |
| **IoC** | Architectural control flow ("we'll call you") | **Plug-and-play** instead of soldering |
| **DI** | The wiring technique (constructor / `inject()`) | **Plugging** the lamp into the socket |
