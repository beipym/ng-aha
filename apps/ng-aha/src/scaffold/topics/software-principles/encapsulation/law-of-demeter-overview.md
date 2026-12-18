# Law of Demeter — Quick Overview

> **The Vibe:** "Only talk to your immediate friends, never to strangers." Don't reach into your friend's pocket to grab their wallet.

---

## 1. The 10-Second Mental Model
- **Good:** Ask the barista for a latte.
- **Bad:** Climb over the counter, open the fridge, and pour the milk yourself.

---

## 2. Spot the Difference

```typescript
// ❌ Train Wreck (Violates LoD)
const zip = order.getCustomer().getAddress().getZip();

// ✅ Tell, Don't Ask (Follows LoD)
const zip = order.getShippingZip();
```

---

## 3. Two Rules to Remember

> **💡 Aha!:** It's NOT about counting dots! `items.filter(...).map(...)` and `obs$.pipe(map(...))` have lots of dots and are **100% fine** because they stay on the same type.

> **⚠️ Gotcha:** Don't turn `User` into a 50-method pass-through wrapper just to hide `user.profile.name` on a plain DTO. Apply LoD to **behavior & services**, not data bags.

---

## 4. Cheat Sheet

| Ask Yourself | Good Sign | Bad Sign |
| :--- | :--- | :--- |
| "How many strangers do I touch?" | `customer.pay(10)` | `customer.getWallet().deduct(10)` |
| "What if the API nesting changes?" | Mapped at service boundary | `{{ a?.b?.c?.d }}` in templates |
