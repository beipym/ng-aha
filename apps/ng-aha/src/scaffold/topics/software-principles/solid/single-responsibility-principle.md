# Single Responsibility Principle (SRP) — The "One Job, One Boss" Rule

> **TL;DR:** SRP does **not** mean "a class or function can only do one tiny thing." It means **a module should have one, and only one, reason to change**—i.e., it answers to **one actor** (one stakeholder or business role).

---

## 1. The Mental Model: The Swiss Army Knife vs. The Chef's Knife

Imagine hiring a **restaurant employee** who is simultaneously:
1. The **Head Chef** (cooks the food),
2. The **Accountant** (calculates payroll & taxes), and
3. The **Social Media Manager** (posts food pics on Instagram).

Everything works fine on Tuesday. Then on Wednesday:
- The **IRS** changes tax rules → you have to retrain your Chef.
- **Instagram** changes its image aspect ratio → you accidentally break the soup recipe.
- The **Chef** quits → nobody can run payroll or post memes.

That's a **God Class** (or a **God Component** in Angular). It has **three different bosses** (actors), so three unrelated departments can force it to change.

**SRP** is the antidote: **One module, one boss.** If the tax code changes, only the Accountant's file gets touched. The Chef keeps chopping onions in peace.

---

## 2. What SRP Actually Means Under the Hood

Robert C. Martin (Uncle Bob) originally phrased SRP as:
> *"A class should have one, and only one, reason to change."*

Later, he clarified what "reason to change" really means:
> *"A module should be responsible to one, and only one, **actor**."*

An **actor** is a group of users or stakeholders who want the system to change in the same way (e.g., Finance, HR, Ops, or in frontend terms: UI/Design, API/Backend Contract, Analytics).

> **💡 Aha! #1: SRP is about *people* (actors), not *lines of code*.**
> A 200-line class that only handles PDF invoice formatting has **one** responsibility. A 30-line class that formats a date, logs to Sentry, and fires an HTTP request has **three** responsibilities—even though it's tiny.

> **💡 Aha! #2: "Do One Thing" ≠ SRP.**
> "Do one thing" is a **function-level** rule (extracting helpers so a function is readable). SRP is an **architecture-level** rule about **coupling** between different business concerns. You can have a class with 5 methods (`create`, `read`, `update`, `delete`, `validate`) that still obeys SRP if all 5 serve the **exact same actor**.

---

## 3. Show, Don't Just Tell: The Classic Trap

Here's a classic "looks innocent, ages like milk" TypeScript/Angular-style service:

```typescript
// ❌ BAD: 3 bosses in one trench coat
class OrderService {
  calculateTotal(items: Item[]): number {
    // Actor 1: Pricing / Finance team
    return items.reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  saveToDatabase(order: Order): void {
    // Actor 2: Backend / Persistence team
    this.http.post('/api/orders', order).subscribe();
  }

  sendConfirmationEmail(order: Order): void {
    // Actor 3: Marketing / Comms team
    this.mailer.send(order.customerEmail, 'Thanks for your order!');
  }
}
```

**Why this hurts:**
- Marketing wants HTML templates → you're editing `OrderService` and risking a merge conflict with Finance.
- You want to unit-test `calculateTotal` → now you have to mock `HttpClient` and `MailerService` just to add two numbers.

Now let's split it by **actor**:

```typescript
// ✅ GOOD: Each class has one boss
class OrderPricingCalculator {
  calculateTotal(items: Item[]): number {
    return items.reduce((sum, i) => sum + i.price * i.qty, 0);
  }
}

class OrderRepository {
  constructor(private http: HttpClient) {}
  save(order: Order): void {
    this.http.post('/api/orders', order).subscribe();
  }
}

class OrderNotifier {
  constructor(private mailer: MailerService) {}
  sendConfirmation(order: Order): void {
    this.mailer.send(order.customerEmail, 'Thanks for your order!');
  }
}
```

**Output / Impact:**
- Testing `OrderPricingCalculator`? Zero mocks. Pure math.
- Marketing changes email copy? `OrderPricingCalculator` and `OrderRepository` don't even recompile in your mental model.

---

## 4. Edge Cases, Gotchas & Performance/Security Implications

> **⚠️ Gotcha: Over-splitting ("Class Explosion" / Ravioli Code).**
> If you split *every single method* into its own file (`UserNameValidator.ts`, `UserEmailValidator.ts`, `UserAgeValidator.ts`), you didn't achieve clean architecture—you built a **maze**. Group things that **change together for the same reason** (high cohesion).

### Performance & Bundle Size
- **Tree-shaking wins:** Splitting unrelated responsibilities (e.g., heavy PDF generation vs. lightweight data formatting) lets bundlers drop unused code instead of shipping the whole kitchen sink.
- **Tiny overhead:** More classes/files mean slightly more DI boilerplate, which is negligible at runtime in modern JS/TS engines.

### Security & Blast Radius
- **Smaller blast radius:** When authentication/token logic lives in its own `AuthTokenService` instead of being mixed into `UserProfileService`, security audits are 10x easier and accidental token leaks in UI/logging code are far less likely.

---

## 5. When to Use (and When to Chill)

- **Use SRP strictly when:**
  - Different teams or business stakeholders own different parts of the logic.
  - You're writing core domain logic, shared services, or anything that needs fast, mock-free unit tests.
- **Chill / keep it together when:**
  - You're prototyping a quick throwaway script.
  - Two pieces of logic **always** change together for the exact same reason (splitting them just creates shotgun surgery).

---

## 6. Quick Comparison: SRP vs. Its Misunderstood Cousins

| Concept | What It Actually Means | Classic Mistake |
| :--- | :--- | :--- |
| **SRP** (Single Responsibility) | One module = **one actor / reason to change** | Thinking it means "one method per class" |
| **SoC** (Separation of Concerns) | Split distinct layers (UI vs. Data vs. Logic) | Mixing HTML/CSS/SQL in one file |
| **Cohesion** | Things that change together stay together | Scattering 3 related helpers across 3 files |
| **DRY** (Don't Repeat Yourself) | One source of truth for *knowledge* | Merging two unrelated things just because their code looks similar |
