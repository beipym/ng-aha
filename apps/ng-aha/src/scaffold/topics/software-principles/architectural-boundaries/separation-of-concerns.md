# Separation of Concerns (SoC) — Core

Imagine a restaurant where the waiter takes your order, cooks your pasta, and audits the cash register. Dinner still happens—until you ask for another fork. Separation of Concerns gives each job a home and makes the handoffs explicit.

## 1. Separate decisions, not just files

A **concern** is an area of responsibility: deciding what a discount means, rendering a total, or talking to a payment API. SoC organizes code so you can understand and change one concern without having to learn or rewrite unrelated ones.

A good first question: **What would make this code change?** A new pricing policy, a redesign, and a new API contract are different pressures. When they all hit the same function, that function becomes the office printer: everyone needs it, nobody trusts it.

> **💡 Aha! #1: A file boundary is not necessarily a concern boundary.**
> A `CheckoutService` that still reads DOM fields, calculates discounts, and sends HTTP requests is the same tangle wearing a name badge.

## 2. See it in an Angular checkout

Keep the pricing decision independent of Angular so the same inputs produce the same result without a browser, injector, or HTTP server.

```ts
// pricing.ts — domain rule; inputs are validated integer cents
export function totalCents(subtotal: number, discount: number): number {
  return Math.max(0, subtotal - discount);
}

console.log(totalCents(5000, 1200)); // 3800
console.log(totalCents(500, 1200));  // 0, not -700
```

The component owns interactive state and derives a preview. The template handles display. At submission, send the cart reference and coupon to the server—not a client-calculated price as an authority.

```ts
// Inside the Angular component; pricing.ts has no Angular import.
readonly subtotal = signal(5000);
readonly discount = signal(1200);
readonly preview = computed(() => totalCents(this.subtotal(), this.discount()));

// Call in a test or another method:
// this.preview();            // 3800
// this.discount.set(700);
// this.preview();            // 4300
```

A `CheckoutApi` adapter can translate the submission into an HTTP request and map the response. If checkout later needs to coordinate stock checks, payment, and retries, give that **workflow** a home of its own. Don’t create an orchestration layer just to forward one call.

> **💡 Aha! #2: Coordination is a concern, too.**
> Someone must decide what happens when stock disappears after the preview. The pricing function shouldn’t know, and the HTTP adapter shouldn’t make that product decision by accident.

## 3. What actually enforces the separation?

- **Dependencies:** The component can import the pricing function, but pricing doesn’t import the component, signals, or HTTP. That asymmetry is what keeps the rule reusable and testable. Folder names aren’t force fields; import rules can enforce the direction in larger projects.
- **Contracts:** Keep data crossing the boundary explicit. If the server returns `total_cents`, map it at the API boundary rather than teaching every template the wire format. If the wire format is already stable and suitable, skip the ceremonial mapper.
- **Tests:** Test the pricing rule with ordinary function calls. Test reactive display and user interaction at the component level. Check request and response mapping at the adapter boundary, and keep an integration test for the complete handoff.
- **Performance:** Angular’s `computed` is lazy and memoized: reading again without a dependency change can reuse the cached result; changing a dependency invalidates it for the next read. SoC itself is not a speed optimization. Watch for boundaries that duplicate state, repeat expensive mapping, or add network round trips.

> **⚠️ Gotcha: A type annotation is not runtime validation.**
> `number` accepts `NaN`, fractional values, and unsafe integers. Validate incoming amounts and enforce assumptions at the appropriate boundary. Integer cents avoid fractional-cent representation for whole-cent amounts, but tax and percentage discounts still need explicit rounding rules.

## 4. Where it helps—and where to stop

- **Separate when change pressures differ.** A redesign shouldn’t rewrite coupon policy; a backend field rename shouldn’t ripple through the UI. Extract decisions you need to test independently or that are obscured by rendering and I/O.
- **Keep things together when they change together.** A local toggle and the section it opens can live in one component. SoC doesn’t forbid nearby code; it forbids making unrelated decisions inseparable.
- **Treat trust separately from architecture.** An Angular preview is useful UX, not enforcement. The server must authenticate and authorize the operation, check coupon eligibility, and recompute the payable amount from authoritative data. If totals change, return the authoritative result and handle that explicitly in the UI.

> **💡 Aha! #3: One decision can show up on both sides of the wire.**
> A client may mirror pricing logic for responsiveness. The separation is between *preview* and *authority*. Use shared test cases or server-generated quotes if drift is costly.

> **⚠️ Gotcha: DRY can glue unrelated concerns together.**
> Two areas may have identical code today but different rules tomorrow. Extract a shared abstraction when they represent the same decision, not just the same punctuation.

## 5. Quick comparison

| Idea | Question it answers | Checkout example |
|---|---|---|
| Separation of Concerns | Which decisions should be independently changeable? | Pricing, rendering, and HTTP mapping stay distinct. |
| Single Responsibility Principle | What change pressure should this module answer to? | Pricing changes when pricing policy changes. |
| Layering | How are responsibilities grouped, and which way may dependencies go? | The UI uses pricing; pricing doesn’t import the UI. |
