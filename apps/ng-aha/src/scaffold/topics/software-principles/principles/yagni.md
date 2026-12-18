# YAGNI (You Aren't Gonna Need It)

> *"Always implement things when you actually need them, never when you just foresee that you need them."* — Ron Jeffries (Extreme Programming)

---

## 1. The Mental Model: Packing for a 2-Day Trip Like You're Moving to Mars

Imagine you're going on a 2-day weekend trip to a hotel.
- **Non-YAGNI packing:** You pack a winter parka, scuba gear, a sewing machine, and three spare blenders—"just in case" it snows in July, you discover a coral reef in the hotel pool, or you suddenly need to make a smoothie. Now you're paying $150 in excess baggage fees and dragging a 90-pound suitcase up the stairs.
- **YAGNI packing:** You pack two shirts, a toothbrush, and a charger. If you somehow *do* need a scuba mask later, you buy one *when you're actually standing by the ocean*.

In software, **YAGNI** means: **do not build, abstract, or configure features until there is a real, immediate requirement for them.** Speculative code isn't "future-proofing"—it's **dead weight** you have to test, maintain, and debug today.

---

## 2. How It Works Under the Hood (The Hidden Cost of "Just In Case")

Every line of unused "future-proof" code has **four invisible taxes**:

1. **Cost of Building:** Time spent writing, typing, and wiring it up instead of shipping actual value.
2. **Cost of Carrying:** Every future refactor, dependency upgrade, or type change has to drag that unused code along.
3. **Cost of Delay:** While you were building a generic multi-tenant notification engine, the actual feature you needed to ship slipped by a week.
4. **Cost of Being Wrong:** When the future *does* arrive, the real requirements almost never match what you guessed 6 months ago—so you end up rewriting it anyway.

> **💡 Aha! #1: YAGNI is about *features & abstractions*, NOT *code quality***
> Skipping tests, ignoring error handling, or writing spaghetti code is **not** YAGNI. YAGNI says: *"Don't build the feature we don't need yet."* It does **not** say: *"Write garbage for the feature we DO need."*

> **⚠️ Gotcha: "But it's only 10 extra lines!"**
> Famous last words. Those 10 lines add a config flag, an extra branch in your unit tests, a new edge case in CI, and a mental speedbump for every dev who reads the file for the next 3 years.

---

## 3. Show, Don't Just Tell

### Example 1: The Speculative Config & Strategy Pattern

```typescript
// ❌ Non-YAGNI: We only send emails via SendGrid today,
// but someone built a full multi-provider plugin system "for later."
type MailProvider = 'sendgrid' | 'ses' | 'mailgun' | 'smtp';

interface MailAdapter {
  send(to: string, body: string): Promise<void>;
}

class MailService {
  constructor(private adapters: Record<MailProvider, MailAdapter>) {}

  async send(provider: MailProvider, to: string, body: string) {
    // 3 unused adapters sitting in the codebase, untested or faked
    return this.adapters[provider].send(to, body);
  }
}
```

```typescript
// ✅ YAGNI: We use SendGrid today. Call SendGrid today.
async function sendEmail(to: string, body: string): Promise<void> {
  await sendGridClient.send({ to, text: body });
}

// Output: Ships in 5 minutes, 0 dead branches, trivial to swap later.
```

### Example 2: Unused Parameters & "Future" Flags

```typescript
// ❌ Non-YAGNI: Adding flags nobody asked for
function getUsers(includeArchived = false, sortBy?: string, dryRun = false) {
  // `dryRun` is never passed anywhere in the entire repo
  if (dryRun) return [];
  // ...
}
```

```typescript
// ✅ YAGNI: Only what's actually called right now
function getUsers() {
  return db.users.findMany({ where: { archived: false } });
}
```

> **💡 Aha! #2: Good modular code is *already* easy to extend later**
> You don't need to pre-build plugins to be ready for change. Clean, small functions with clear boundaries are **naturally** easy to refactor when a second use case actually shows up.

---

## 4. When to Use YAGNI (and the Rare Exceptions)

- **Use YAGNI by default** for:
  - Feature flags, admin panels, and "nice-to-have" options nobody requested.
  - Generic frameworks, plugin systems, and multi-provider adapters with only 1 provider.
  - Premature microservices or splitting a monolith "in case we get 10M users tomorrow."
- **Exceptions (when you *should* plan ahead):**
  - **Public APIs & Database Schemas:** Breaking changes here hurt real users or require painful migrations. Designing clean contracts upfront is smart, not anti-YAGNI.
  - **Security & Compliance:** Auth, input validation, and audit logging aren't "speculative"—they're mandatory.

> **⚠️ Gotcha: Don't confuse YAGNI with "never refactor"**
> YAGNI means *don't build it before you need it*. The moment you *do* need it, you refactor cleanly to support it.

---

## 5. Quick Comparison: YAGNI vs. Speculative Engineering

| Dimension | YAGNI | Speculative ("Just In Case") |
| :--- | :--- | :--- |
| **Trigger** | Real, current requirement | Hypothetical future scenario |
| **Codebase Size** | Lean, only what's used | Bloated with dead branches |
| **Maintenance** | Low—only active code exists | High—unused code still rots |
| **Accuracy** | 100% matched to actual need | Usually wrong when the future arrives |
| **Delivery Speed** | Fast | Delayed by imaginary edge cases |
