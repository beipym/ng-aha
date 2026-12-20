# Multi-Layer Defensive Barriers

## 1. Mental Model: Swiss Cheese Security

If you've ever seen the **Swiss Cheese Model** of safety: every single layer has holes, but when you stack three slices together, the holes don't line up.

Relying *only* on `[disabled]="isSubmitting()"` on a button is like locking your front door with a piece of tape:
- A fast double-click can fire **before** Angular's change detection disables the button.
- A user can open DevTools and remove `disabled`.
- A flaky 3G connection can trigger a browser/proxy retry.

**Multi-Layer Defensive Barriers** stack three independent walls:
1. **UI Layer:** `[disabled]="isSubmitting()"` + loading spinner (visual feedback).
2. **Stream Layer:** `exhaustMap` / `throttleTime` (drops duplicate events in JS).
3. **Server Layer:** `Idempotency-Key` + DB unique constraints (the ultimate source of truth).

---

## 2. How It Works Under the Hood

1. **Layer 1 — UI Disabling (UX, not security):**
   - Prevents 95% of accidental clicks and signals to the user *"Hey, I'm working on it."*
   - **Hole:** Angular's Signals/ChangeDetection runs *after* synchronous DOM events, so two clicks in the same frame can slip through.
2. **Layer 2 — RxJS Stream Throttling (`exhaustMap`):**
   - Even if the button isn't disabled yet, `exhaustMap` drops any second emission while the HTTP observable is in flight.
   - **Hole:** Doesn't protect against page reloads (F5), multiple tabs, or network-level retries.
3. **Layer 3 — Server Deduplication (`Idempotency-Key` + DB Constraints):**
   - Even if two identical requests somehow hit the backend, Redis/DB deduplication ensures only **one** executes.

> **💡 Aha! #1: Never Skip Layer 3 Because You Have Layers 1 & 2**
> Frontend barriers are for **UX and bandwidth**. Backend barriers are for **data integrity**. If your database doesn't enforce uniqueness or idempotency, a user on a laggy subway train *will* eventually create duplicate records.

---

## 3. Show, Don't Just Tell

```typescript
@Component({
  template: `
    <button [disabled]="isSubmitting()" (click)="submit$.next()">
      {{ isSubmitting() ? 'Processing...' : 'Pay Now' }}
    </button>
  `
})
export class CheckoutComponent {
  isSubmitting = signal(false);
  submit$ = new Subject<void>();

  constructor() {
    this.submit$.pipe(
      // Layer 2: Stream barrier (drops rapid clicks before UI even updates)
      exhaustMap(() => {
        this.isSubmitting.set(true); // Layer 1: UI barrier
        return this.paymentService.submitPayment().pipe( // Layer 3: Idempotency-Key
          finalize(() => this.isSubmitting.set(false)),
          catchError(() => EMPTY)
        );
      }),
      takeUntilDestroyed()
    ).subscribe();
  }
}
```

> **⚠️ Gotcha: Using `debounceTime(300)` Instead of `exhaustMap`**
> `debounceTime(300)` delays the *first* click by 300ms (making the UI feel sluggish) and still lets a second click through if the API takes 2 seconds! Use `exhaustMap` (or `throttleTime(1000)` for non-HTTP events), never `debounceTime` for submit buttons.

---

## 4. Quick Comparison

| Layer | Protects Against | Fails Against |
| :--- | :--- | :--- |
| **1. UI `[disabled]`** | Normal human re-clicks | Same-frame double-clicks, DevTools |
| **2. RxJS `exhaustMap`** | Same-frame clicks, impatient mashing | F5 reloads, multiple tabs, proxy retries |
| **3. Server `Idempotency-Key`** | Everything (retries, F5, multi-tab) | Nothing (if implemented with DB/Redis lock) |
