# Low Coupling & High Cohesion — Quick Overview

> **The Vibe:** Keep things that belong together in the same room (**High Cohesion**), and make sure different rooms only talk through the intercom (**Low Coupling**).

---

## 1. The 10-Second Mental Model
- **High Cohesion:** A kitchen drawer that *only* holds cutlery. (Not a junk drawer with batteries, soy sauce, and a screwdriver.)
- **Low Coupling:** LEGO bricks. You can swap the red wing for a blue wing without rebuilding the whole spaceship.

---

## 2. Spot the Difference

```typescript
// ❌ Low Cohesion + High Coupling (The Junk Drawer)
class OrderManager {
  placeOrder(cart) {
    const total = /* calc */;
    this.http.post('/orders', total);
    this.snackBar.open('Done!');      // Why does OrderManager know about UI?!
    localStorage.setItem('x', total); // Why does it know about browser storage?!
  }
}

// ✅ High Cohesion + Low Coupling (LEGO Bricks)
class OrderCalculator { calculateTotal(cart) { /* pure logic */ } }
class OrderService    { constructor(private notifier: Notifier) {} }
```

---

## 3. Two Rules to Remember

> **💡 Aha!:** Low cohesion *causes* high coupling. A "God Service" that does 10 unrelated things forces every component in your app to depend on it.

> **⚠️ Gotcha:** Don't over-decouple! Creating 6 interfaces and an event bus for a 10-line feature isn't "clean architecture"—it's **lasagna code**. Decouple at boundaries (UI ↔ Logic ↔ API), not everywhere.

---

## 4. Cheat Sheet

| Concept | Ask Yourself... | Good Sign | Bad Sign |
| :--- | :--- | :--- | :--- |
| **High Cohesion** | "Do all these methods belong together?" | One clear job per file/class | `UtilsService` / `ManagerService` |
| **Low Coupling** | "If I change X, does Y break?" | Swapping implementations is easy | 40 lines of mocks just to run 1 test |
