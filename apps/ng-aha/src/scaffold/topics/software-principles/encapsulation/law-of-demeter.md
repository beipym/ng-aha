# Law of Demeter (Principle of Least Knowledge)

> **The TL;DR:** "Only talk to your immediate friends, never to strangers." Stop reaching through `a.getB().getC().doThing()`—it's a train wreck waiting to derail.

---

## 1. The Mental Model: Ordering Coffee vs. Reaching Behind the Counter

When you walk into a coffee shop and want a latte:
- **Following the Law of Demeter:** You talk to the **barista** ("One latte, please"), and you hand them your **card**. You don't care which espresso machine they use, where the milk is stored, or how the POS terminal talks to Visa.
- **Violating the Law of Demeter:** You lean over the counter, grab the barista's **apron**, pull out their **store keys**, unlock the **fridge**, grab the **milk carton**, and pour it yourself.

If the coffee shop moves the fridge to the back room tomorrow, your morning routine **completely breaks**.

---

## 2. Under the Hood: What "Immediate Friends" Actually Means

Formally, a method `m` of an object `O` should only call methods on:
1. `O` itself (`this.helper()`)
2. `m`'s own parameters (`param.doSomething()`)
3. Any objects `m` creates (`const x = new Foo(); x.bar()`)
4. `O`'s direct component/injected fields (`this.service.fetch()`)

Everything else—especially objects returned by *another* object's method (`a.getB().getC()`)—is a **stranger**.

> **💡 Aha! #1: It's About Coupling, Not Counting Dots**
> People call it the "One Dot Rule," but that's a myth! Fluent APIs like `items.filter(...).map(...).reduce(...)` or RxJS `obs$.pipe(map(...), filter(...))` have *lots* of dots, and they're **100% fine** because every dot returns the *same type* (an Array or an Observable), not a different stranger's internal object.

---

## 3. Show, Don't Just Tell: The Code

### ❌ The Trap: The "Train Wreck" (`a.getB().getC()`)

```typescript
// ❌ Paperboy reaches into Customer's Wallet!
class Paperboy {
  collectPayment(customer: Customer, amount: number) {
    // Train wreck: Paperboy knows Customer has a Wallet, AND Wallet has cash!
    const wallet = customer.getWallet();
    if (wallet.getCash() >= amount) {
      wallet.deduct(amount);
    } else {
      throw new Error('Not enough cash!');
    }
  }
}
```

**Why this hurts:**
- If `Customer` switches from `Wallet` to `ApplePay`, `Paperboy` breaks—even though `Paperboy` shouldn't care *how* a customer stores money.
- Testing `Paperboy` now requires mocking `Customer` **and** `Wallet`.

### ✅ The Fix: "Tell, Don't Ask"

```typescript
// ✅ Paperboy just asks Customer to pay. How? None of Paperboy's business!
class Customer {
  #wallet = new Wallet(50);

  pay(amount: number): void {
    if (this.#wallet.getCash() < amount) {
      throw new Error('Not enough cash!');
    }
    this.#wallet.deduct(amount);
  }
}

class Paperboy {
  collectPayment(customer: Customer, amount: number) {
    customer.pay(amount); // Clean! Zero knowledge of Wallet.
  }
}
```

---

## 4. Edge Cases & Classic Dev Traps

> **⚠️ Gotcha: Wrapper Hell (The "Delegation Bloat" Trap)**
> If you blindly obey the Law of Demeter everywhere, you can end up writing 20 pass-through methods on `User` just to forward calls to `User.profile` (`user.getAvatar()`, `user.getBio()`, `user.getTheme()`...).
> **Rule of thumb:** If `Profile` is a pure data structure (DTO) with no behavior, `user.profile.avatar` is totally fine. Apply LoD to **behavior and services**, not plain data bags.

> **💡 Aha! #2: Angular Templates Love Violating LoD**
> Writing `{{ user?.company?.address?.city }}` in an Angular template couples your UI to 3 layers of backend JSON nesting. If the API flattens `company.address`, your template silently renders nothing. Map API responses into flat view-models at the service boundary!

---

## 5. Performance, Testing & When to Use It

- **Testing:** Mocking `customer.pay()` takes 1 line. Mocking `customer.getWallet().getCash()` takes a nested mock object.
- **Performance:** Zero runtime cost—in fact, it often *reduces* unnecessary intermediate object allocations.
- **When to relax it:** Fluent builders, RxJS pipes, Array methods, and plain DTOs/interfaces.

---

## 6. Quick Comparison Table

| Pattern | Example | Violates LoD? | Why? |
| :--- | :--- | :--- | :--- |
| **Train Wreck** | `order.getCustomer().getAddress().getZip()` | ✅ Yes | Reaches through 3 strangers' internals |
| **Fluent / RxJS** | `obs$.pipe(map(...), filter(...))` | ❌ No | Same abstraction (Observable) all the way |
| **Plain DTO** | `user.profile.avatarUrl` | ❌ No (practical) | Pure data structure, no hidden behavior |
| **Tell, Don't Ask** | `order.shipToCustomer()` | ❌ No | Talks only to immediate friend |
