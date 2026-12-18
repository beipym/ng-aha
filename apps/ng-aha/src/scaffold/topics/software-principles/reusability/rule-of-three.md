# The Rule of Three: When Copy-Paste Stops Being Cute

## 1. The Mental Model: The "Junk Drawer" vs. The "Label Maker"

Imagine you move into a new apartment.
- **Day 1:** You have one stray Allen wrench. You toss it on the counter. Whatever.
- **Day 2:** You find a second Allen wrench. You toss it next to the first one. Still fine—maybe they're just hanging out.
- **Day 3:** You find a *third* Allen wrench, plus a mystery battery and a soy sauce packet. Now you have a **problem**. It's time to buy a drawer organizer and break out the label maker.

In software engineering, **the Rule of Three** (popularized by Martin Fowler in *Refactoring*) is that exact moment with the label maker:

> **1st time:** Just write the code.
> **2nd time:** Wince a little, copy-paste it anyway, and move on.
> **3rd time:** Stop. Refactor it into a shared abstraction.

Why not abstract on the 1st or 2nd time? Because **premature abstraction is way more expensive than a little bit of duplication**.

---

## 2. How It Actually Works Under the Hood

When you see two pieces of code that look similar, your senior-dev instincts scream *"DRY! Don't Repeat Yourself!"*

Hold your horses. With only **two** examples, you don't actually know what varies and what stays the same. You're guessing at the shape of the future.

```ts
// Example 1: User profile page
function formatUserBadge(user: { firstName: string; lastName: string }) {
  return `${user.firstName} ${user.lastName}`.trim();
}

// Example 2: Admin table (2nd time—copy-paste & wince!)
function formatAdminRow(admin: { firstName: string; lastName: string }) {
  return `${admin.firstName} ${admin.lastName}`.trim();
}
```

At two occurrences, you *might* be tempted to build `formatPersonName(person, options)` with 6 flags. Then the **3rd** occurrence arrives:

```ts
// Example 3: Invoice PDF
function formatBillingContact(contact: { companyName: string; firstName?: string }) {
  // Surprise! Companies don't have a lastName.
  return contact.companyName || contact.firstName || 'Valued Customer';
}
```

If you had abstracted at #2, your "clean" `formatPersonName` would now be full of `if (isCompany)` hacks. Waiting until #3 lets you see the **real pattern** (or realize they weren't the same concept at all!).

> **💡 Aha! #1: Duplication is cheaper than the wrong abstraction.**
> Sandi Metz famously put it: *"Prefer duplication over the wrong abstraction."* Duplicated code is easy to delete or change independently. A bad shared abstraction couples unrelated features together like two people handcuffed in a three-legged race.

---

## 3. Edge Cases, Traps & Performance/Security Implications

### When to Break the Rule (and Abstract Early)
- **Security & Auth:** Never copy-paste JWT verification, permission checks, or sanitization logic. One missed update = a CVE. Abstract on **Rule of One**.
- **Business-Critical Math:** Tax calculations, currency rounding, or pricing rules. If one copy drifts, someone loses money.
- **Complex Boilerplate:** A 40-line HTTP retry wrapper? Yeah, don't copy-paste that twice.

### When to Ignore the Rule (and Keep Duplicating)
- **Coincidental Duplication:** Two functions happen to have the same 3 lines *today*, but they belong to different domains (e.g., `OrderTimeout` vs. `SessionTimeout` both being `30 * 60 * 1000`). If you merge them into `DEFAULT_TIMEOUT`, changing one breaks the other!

> **⚠️ Gotcha: The "Shared Utils" Junk Drawer**
> When you finally refactor on the 3rd occurrence, don't dump it into `utils/helpers.ts` with a vague name like `processData()`. Give it a domain-specific name and home, or you've just traded copy-paste for a global dumping ground.

### Performance & Bundle Size
- In frontend apps (Angular, React, etc.), 3 small copies of a 4-line helper won't hurt your bundle size—gzip eats repetitive text for breakfast.
- Conversely, over-abstracting into a mega-generic function with 10 configuration branches *can* hurt tree-shaking and readability.

---

## 4. Show, Don't Just Tell: The 3-Step Evolution

Let's watch a real-world Angular/TypeScript example evolve:

```ts
// 1st time: Just write it.
const activeUsers = users.filter(u => u.status === 'active' && !u.deletedAt);

// 2nd time: Copy-paste, feel slightly guilty, ship the feature.
const activeAdmins = admins.filter(a => a.status === 'active' && !a.deletedAt);

// 3rd time: Okay, now we see the real pattern!
// Notice all three check `status === 'active'` and `!deletedAt`.
interface Activatable {
  status: string;
  deletedAt?: Date | null;
}

export function isActiveRecord<T extends Activatable>(record: T): boolean {
  return record.status === 'active' && !record.deletedAt;
}

// Clean, typed, and zero guesswork:
const activeUsers = users.filter(isActiveRecord);
const activeAdmins = admins.filter(isActiveRecord);
const activeVendors = vendors.filter(isActiveRecord);
```

> **💡 Aha! #2: Wait for the 3rd case to design the API.**
> By the 3rd occurrence, you've seen enough real-world callers to know the exact TypeScript interface (`Activatable`) you actually need—no speculative `options?: { includeDeleted?: boolean }` flags required.

---

## 5. Quick Comparison: Rule of One vs. Two vs. Three

| Approach | When to Use | Risk | Verdict |
| :--- | :--- | :--- | :--- |
| **Rule of One** (Abstract immediately) | Security, auth, money/tax math | Over-engineering, wrong abstraction | Only for high-stakes logic |
| **Rule of Two** (Strict DRY) | Almost never | Guessing the wrong shared API | Too eager; causes coupling |
| **Rule of Three** (Fowler's Sweet Spot) | General app & UI logic | Tiny, temporary duplication | **Default choice** |
| **Rule of Four+** (Never abstract) | Coincidental / unrelated domains | Drift if they *are* actually coupled | Fine if domains truly differ |
