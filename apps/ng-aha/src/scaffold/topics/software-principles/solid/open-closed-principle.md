# Open/Closed Principle (OCP) — The "USB Port" Rule

> **TL;DR:** Software entities should be **open for extension**, but **closed for modification**. In plain English: **add new behavior by plugging in new code, not by performing open-heart surgery on working code.**

---

## 1. The Mental Model: The USB Port

Think about your laptop's **USB-C port**.
When you buy a new mechanical keyboard, a webcam, or a tiny desk fan, do you:
- **A)** Crack open your laptop with a soldering iron and rewire the motherboard?
- **B)** Plug the new device into the USB port?

Your laptop is **closed for modification** (you don't touch the motherboard) and **open for extension** (you can plug in infinite new gadgets as long as they speak "USB").

In code, **interfaces / abstractions / strategy functions** are your USB ports. New features are the gadgets.

---

## 2. How It Works Under the Hood

Every time you write a growing `if / else` or `switch` statement on a `type` string (`'credit_card' | 'paypal' | 'crypto'`), you are **hardwiring the motherboard**. Every new payment method forces you to:
1. Open the existing, battle-tested file.
2. Risk breaking existing payment flows.
3. Re-test *all* payment methods instead of just the new one.

**OCP flips the dependency:**
Instead of the core engine knowing about every concrete implementation, the core engine defines a **contract (interface)** and delegates to whatever plugin is handed to it.

> **💡 Aha! #1: OCP is powered by Polymorphism (or Higher-Order Functions).**
> You don't need heavy Java-style class hierarchies to do OCP. In TypeScript/JS, a simple `Record<string, HandlerFn>` or an Angular `InjectionToken` with `multi: true` is pure OCP!

> **💡 Aha! #2: "Closed for modification" doesn't mean "never fix bugs."**
> If there's a bug in the core engine, obviously fix it! "Closed" means you shouldn't have to edit the core engine *just to add a new variant or feature*.

---

## 3. Show, Don't Just Tell: The Payment Trap

Here's the classic `switch` statement that grows fangs over time:

```typescript
// ❌ BAD: Every new discount type = editing this core function
function calculateDiscount(type: string, price: number): number {
  if (type === 'VIP') return price * 0.8;
  if (type === 'BLACK_FRIDAY') return price * 0.5;
  // Tomorrow: add 'NEW_YEAR', 'STUDENT', 'EMPLOYEE'...
  return price;
}
```

Now let's give it a **USB port** using a clean Strategy map:

```typescript
// ✅ GOOD: Closed for modification, open for extension
type DiscountStrategy = (price: number) => number;

const discountStrategies: Record<string, DiscountStrategy> = {
  VIP: (price) => price * 0.8,
  BLACK_FRIDAY: (price) => price * 0.5,
};

function calculateDiscount(type: string, price: number): number {
  const strategy = discountStrategies[type];
  return strategy ? strategy(price) : price;
}

// Adding a new discount? Plug it in—zero edits to calculateDiscount!
discountStrategies['STUDENT'] = (price) => price * 0.85;
```

**Output / Impact:**
- `calculateDiscount('STUDENT', 100)` → `85`
- `calculateDiscount('UNKNOWN', 100)` → `100`
- `calculateDiscount` itself? **Never touched again.**

---

## 4. Edge Cases, Gotchas & Performance/Security Implications

> **⚠️ Gotcha: Speculative Generality (Over-engineering).**
> Don't build a plugin architecture for something that only has 1 implementation and will probably never have a 2nd. **Rule of Three:** wait until you see the pattern repeat (or know for sure it will vary) before adding the abstraction.

### Performance & Bundle Size
- **Dynamic registries (`Record<string, Fn>` or Angular `multi: true`):** Make sure you don't accidentally bundle 50 unused plugins if only 2 are needed—lazy-load heavy strategies when possible.
- **Runtime overhead:** A map lookup or interface call is practically free in V8/modern engines.

### Security
- **Validate plugin keys!** If `type` comes from user input or a URL param, `discountStrategies[type]` could hit `Object.prototype` keys like `'toString'` or `'constructor'` if you use a plain `{}` instead of `new Map()` or `Object.hasOwn(...)`. Use `Map` for untrusted keys!

---

## 5. When to Use (and When to Chill)

- **Use OCP when:**
  - You have a growing list of variants (payment gateways, export formats, notification channels, validation rules).
  - You're building a library, SDK, or shared Angular service where consumers need to plug in custom behavior.
- **Chill / keep it simple when:**
  - You have a fixed, tiny set of cases (e.g., `boolean` or `'asc' | 'desc'`). A simple `if/else` is cleaner than 4 files of interfaces.

---

## 6. Quick Comparison: Hardwired vs. OCP

| Approach | Adding a New Variant | Risk of Breaking Old Code | Testability |
| :--- | :--- | :--- | :--- |
| **Giant `if / switch`** ❌ | Edit core function | High (shared file) | Must re-test everything |
| **OCP (Strategy / Plugin)** ✅ | Add new module/entry | Near zero (core untouched) | Test new plugin in isolation |
