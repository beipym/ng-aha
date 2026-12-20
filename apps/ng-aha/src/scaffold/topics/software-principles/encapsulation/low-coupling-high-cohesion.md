# Low Coupling & High Cohesion [Core]

> **The TL;DR:** Keep things that change together *in the same box* (High Cohesion), and keep different boxes *barely knowing each other exist* (Low Coupling).

---

## 1. The Mental Model: LEGO Bricks vs. Superglue

Imagine two ways to build a spaceship:

1. **The Superglue Method (High Coupling, Low Cohesion):** You take a toaster, a bicycle wheel, and a TV remote, and you superglue them together while wiring the toaster's heating element directly into the TV remote's volume button. Now, if you want to change the TV channel, your bread burns. If you want to swap the wheel, you have to saw the toaster in half.
2. **The LEGO Method (Low Coupling, High Cohesion):** Every brick has a single, clear job (a wheel is just a wheel; a cockpit is just a cockpit—**High Cohesion**). And they only connect through standardized, tiny bumps (**Low Coupling**). You can pop off the red wing and snap on a blue wing without the engine even noticing.

In software, **Cohesion** is about *what's inside* a module, and **Coupling** is about *how much modules depend on each other*.

---

## 2. Under the Hood: What They Actually Mean

### High Cohesion ("Birds of a feather...")
A module, class, or component has **high cohesion** when everything inside it belongs together and works toward one clear responsibility.
- **High Cohesion:** An `AuthService` that handles `login()`, `logout()`, and `refreshToken()`.
- **Low Cohesion:** A `UtilsService` (aka the "Junk Drawer") that has `formatDate()`, `calculateTax()`, `playSound()`, and `resetPassword()`.

### Low Coupling ("Don't call me, I'll call you")
Two modules have **low coupling** when changing one rarely forces you to change the other.
- **Low Coupling:** Component A emits an event or calls a small interface; it has zero clue *how* Service B stores data (localStorage? HTTP? Carrier pigeon?).
- **High Coupling:** Component A reaches into Service B's private-ish state, mutates an array directly, and expects Service B to have a specific SQL column name.

> **💡 Aha! #1: They Are Two Sides of the Same Coin**
> You can't really have one without the other. If you have **Low Cohesion** (a giant `GodService` doing 15 unrelated things), *everything* in your app has to depend on it—which instantly creates **High Coupling**! Conversely, if you split things into tiny, focused, **High Cohesion** pieces, they naturally need fewer connections between them (**Low Coupling**).

---

## 3. Show, Don't Just Tell: The Code

### ❌ The Trap: High Coupling + Low Cohesion

Here's a classic "everything is tangled" Angular-style service:

```typescript
// ❌ Low Cohesion (does auth, UI toast, AND analytics)
// ❌ High Coupling (hardcoded to specific implementations)
@Injectable({ providedIn: 'root' })
export class CheckoutManager {
  constructor(
    private http: HttpClient,
    private toast: MatSnackBar, // Coupled to Angular Material!
  ) {}

  processOrder(cart: any[]) {
    const total = cart.reduce((sum, item) => sum + item.price, 0);

    // Direct HTTP call + hardcoded URL + UI logic mixed in
    this.http.post('https://api.shop.com/v1/orders', { total }).subscribe({
      next: () => {
        this.toast.open('Order placed!'); // Surprise: breaks in SSR or headless tests!
        localStorage.setItem('lastOrder', String(total)); // Coupled to browser storage!
      }
    });
  }
}
```

**Why this hurts:**
- Want to unit test `processOrder`? You now have to mock `HttpClient`, `MatSnackBar`, *and* `localStorage`.
- Want to switch from `MatSnackBar` to a custom toast? You're editing `CheckoutManager`—a file that's supposed to be about *money*, not *popups*.

### ✅ The Fix: High Cohesion + Low Coupling

Separate the **what** (business logic) from the **how** (UI, storage, HTTP):

```typescript
// 1. High Cohesion: Pure pricing/order logic. Zero UI, zero storage.
export class OrderCalculator {
  calculateTotal(items: { price: number }[]): number {
    return items.reduce((sum, item) => sum + item.price, 0);
  }
}

// 2. Low Coupling: Depend on an abstraction (interface), not a concrete library.
export interface Notifier {
  notify(message: string): void;
}

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  constructor(
    private http: HttpClient,
    @Inject(NOTIFIER_TOKEN) private notifier: Notifier
  ) {}

  placeOrder(total: number) {
    return this.http.post('/api/orders', { total }).pipe(
      tap(() => this.notifier.notify('Order placed!'))
    );
  }
}
```

Now `OrderCalculator` can be tested with a 2-line plain TypeScript test, and `CheckoutService` doesn't care if `Notifier` uses `MatSnackBar`, `console.log`, or a Slack bot.

---

## 4. Edge Cases & Classic Dev Traps

> **⚠️ Gotcha: Over-Decoupling (The "Lasagna" Anti-Pattern)**
> You *can* have too much of a good thing. If you create an interface, a factory, an adapter, and an event bus just to add two numbers together, you've traded spaghetti code for **lasagna code**—layers upon layers of indirection where nobody can find where the actual work happens.
> **Rule of thumb:** Decouple at *boundaries* (UI ↔ Business Logic, App ↔ External APIs), not between two helper functions in the same feature.

> **💡 Aha! #2: Coupling Isn't Just Imports—It's *Assumptions***
> Even if Module A doesn't import Module B, they can still be **temporally coupled** (e.g., "You *must* call `init()` before calling `run()`, or it crashes") or **data coupled** (e.g., both hardcode the magic string `'USER_ROLE_ADMIN'`). Hidden coupling is the sneakiest kind.

---

## 5. Performance, Testing & When to Use It

- **Testing:** High cohesion + low coupling = fast, isolated unit tests without 40 lines of `TestBed` mocking.
- **Bundle Size / Tree-Shaking:** In modern bundlers (like Vite/esbuild), low coupling means unused features can actually be tree-shaken out instead of dragging the entire app's dependency graph along.
- **When to relax it:** Prototypes, 50-line scripts, or code that is genuinely throwaway. Don't architect a space shuttle for a paper airplane.

---

## 6. Quick Comparison Table

| Dimension | High Coupling / Low Cohesion | Low Coupling / High Cohesion |
| :--- | :--- | :--- |
| **Mental Model** | Superglued toaster-bike-remote | Standardized LEGO bricks |
| **Change Impact** | Edit 1 file → break 5 unrelated features | Edit 1 file → 1 file changes |
| **Testing** | Needs massive mocks & `TestBed` setup | Fast, isolated, minimal mocks |
| **Code Reuse** | Copy-paste (too tangled to import) | Plug-and-play across features |
| **Main Risk** | Unmaintainable "Big Ball of Mud" | Over-engineering ("Lasagna Code") |
