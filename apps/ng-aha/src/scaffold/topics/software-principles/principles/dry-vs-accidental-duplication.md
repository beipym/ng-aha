# DRY (Don't Repeat Yourself) vs. Accidental Duplication

> *"Duplication is far cheaper than the wrong abstraction."* — Sandi Metz

---

## 1. The Mental Model: Twin Strangers vs. One Person with Two Mirrors

Imagine two guys in a coffee shop wearing the exact same blue hoodie and ordering the exact same oat latte.
- **Are they the same person?** No. Tomorrow, Guy A might switch to espresso and Guy B might move to Berlin. If you handcuff them together because *"hey, they look identical today!"*, you're going to have a very bad time when Guy B boards a flight.

That's **Accidental Duplication**: two pieces of code that *happen* to look the same right now, but represent **different business concepts** that will evolve independently.

**True DRY**, on the other hand, is about **Single Source of Knowledge**:
> *"Every piece of knowledge must have a single, unambiguous, authoritative representation within a system."* — *The Pragmatic Programmer*

Notice it says **piece of knowledge**, not **lines of code**.

---

## 2. How It Works Under the Hood (Knowledge vs. Syntax)

When devs hear "DRY," they often turn into a human `Ctrl+F` machine: *"Oh! These two 4-line functions both loop over an array and check `.status === 'active'`—better merge them into `BaseFilterUtils.ts`!"*

Here's what actually happens when you merge **accidental duplication**:
1. Today, `Order` and `User` both have `status === 'active'` and `createdAt`. You merge them into `getActiveItems(items, type)`.
2. Next month, `Order` needs `paid === true` as well. You add a boolean flag: `getActiveItems(items, isOrder)`.
3. Six months later, `User` needs `emailVerified`, `Invoice` needs `notExpired`, and `getActiveItems` has 5 optional flags, 3 `if/else` branches, and nobody dares touch it.

You didn't remove duplication—you created **coupling** between unrelated domain concepts.

> **💡 Aha! #1: DRY is about *reasons to change*, not *identical characters***
> Ask: *"If the business rule for A changes, MUST B also change?"*
> - **Yes** (e.g., tax calculation formula used in Cart, Invoice, and Receipt) → **True DRY violation.** Extract it!
> - **No** (e.g., User validation and Product validation both check `name.length > 3` today) → **Accidental duplication.** Keep them separate!

> **⚠️ Gotcha: The "Shared Utils" Junk Drawer**
> Turning every 3-line similarity into a shared helper creates a `utils.ts` monster that every module depends on. One tiny change to help Feature A silently breaks Feature B.

---

## 3. Show, Don't Just Tell

### Example 1: Accidental Duplication (DO NOT Merge!)

```typescript
// ❌ Over-DRYed: Coupling User and Product just because both have `name` & `active`
function formatDisplayName(
  entity: { name: string; title?: string; active: boolean },
  isProduct: boolean
): string {
  if (!entity.active) return isProduct ? '[Discontinued]' : '[Inactive User]';
  return isProduct ? `Product: ${entity.title ?? entity.name}` : `@${entity.name}`;
}
```

```typescript
// ✅ Separate Knowledge: They look similar, but they change for different reasons
function formatUserBadge(user: { name: string; active: boolean }): string {
  return user.active ? `@${user.name}` : '[Inactive User]';
}

function formatProductLabel(product: { title: string; active: boolean }): string {
  return product.active ? `Product: ${product.title}` : '[Discontinued]';
}

console.log(formatUserBadge({ name: 'payam', active: true }));      // "@payam"
console.log(formatProductLabel({ title: 'Keyboard', active: false })); // "[Discontinued]"
```

### Example 2: True DRY Violation (DO Merge!)

```typescript
// ❌ Repeated Knowledge: VAT rate (10%) hardcoded in 3 places
const cartTotal = subtotal * 1.1;
const invoiceTotal = amount * 1.1;
const emailReceiptTotal = price * 1.1;
// When VAT changes to 12%, you'll definitely miss one of these at 5 PM on a Thursday.
```

```typescript
// ✅ Single Source of Knowledge: One authoritative place
const VAT_RATE = 0.1;

export function applyVat(amount: number): number {
  return amount * (1 + VAT_RATE);
}

console.log(applyVat(100)); // 110
```

> **💡 Aha! #2: The Rule of Three**
> - **1st time:** Just write it.
> - **2nd time:** Wince, copy it, and move on.
> - **3rd time:** *Now* you have enough data to see if it's truly the same knowledge—and what the right abstraction actually looks like.

---

## 4. When to Apply DRY vs. Leave Duplication Alone

- **Extract (True DRY)** when:
  - It's the **same business rule, formula, or domain constant** (tax rates, auth token parsing, date formatting standard).
  - Changing it in one place *must* change it everywhere.
- **Keep Separate (Accidental Duplication)** when:
  - Two features just happen to share **structure or coincidence** today.
  - Extracting it requires **boolean flags** (`isAdmin`, `isProduct`, `skipCheck`) to handle differences.
  - You're writing **tests**—a little repetition in test setup makes each test readable in isolation without jumping through 4 helper files.

> **⚠️ Gotcha: Tests are meant to be DAMP, not DRY**
> **DAMP** = *Descriptive And Meaningful Phrases*. In unit tests, repeating 5 lines of setup is *better* than hiding it in a magic `beforeEach` factory that makes every test a mystery novel.

---

## 5. Quick Comparison: True DRY vs. Accidental Duplication

| Dimension | True DRY | Accidental Duplication |
| :--- | :--- | :--- |
| **What's shared?** | Same business knowledge / rule | Coincidental syntax / structure |
| **Reason to change** | Always changes together | Changes independently |
| **If merged...** | Simplifies maintenance | Creates tight coupling & flag soup |
| **Best action** | Extract to one authoritative place | Leave separate (until Rule of Three proves otherwise) |
