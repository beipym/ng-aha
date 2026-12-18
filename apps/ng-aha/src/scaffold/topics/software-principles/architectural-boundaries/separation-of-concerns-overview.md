# Separation of Concerns — Pocket Guide

Your waiter takes the order; your chef cooks it. Neither should need to know the other’s keyboard shortcuts.

## 1. The rule

**Separate decisions that change for different reasons.** A new coupon policy, a redesign, and an API rename shouldn’t all send you to the same method.

## 2. Angular checkout in one breath

- **Component/template:** Manage interaction and show the preview.
- **Pricing function:** Compute the preview without Angular or HTTP.
- **API adapter:** Translate requests and responses.
- **Server:** Recompute the authoritative price and enforce eligibility.

```ts
pricing.totalCents(5000, 1200); // 3800 cents; no Angular needed
```

> **💡 Aha! #1: Different files don’t guarantee different concerns.**
> If a pricing rule needs a component instance to run, moving it to `utils.ts` didn’t fix the dependency.

> **⚠️ Gotcha: Don’t build a layer cake for a toggle.**
> Keep code together when it changes together. And never mistake a client preview for a trusted price.
