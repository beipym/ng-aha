# Fail-Fast vs. Fault-Tolerant Design

## 1. The Mental Model: The Smoke Detector vs. The Airplane

Imagine two very different pieces of engineering:

- **Fail-Fast** is **a smoke detector**. The second it smells burnt toast, it screams at 110 decibels. It doesn't try to "gracefully degrade" the fire or politely ignore a little carbon monoxide. Its job is to **halt immediately** so you notice the problem *before* the house burns down.
- **Fault-Tolerant** is **a commercial airplane**. If one engine catches fire mid-Atlantic, the plane doesn't just shrug and drop out of the sky ("UnhandledEngineException, goodbye!"). It isolates the bad engine, reroutes power, and lands safely on the remaining engine.

In software, **Fail-Fast** means crashing loudly at the exact moment something unexpected happens. **Fault-Tolerant** means absorbing the punch, isolating the damage, and keeping the system running (even in a degraded state).

The million-dollar senior-dev skill isn't picking one—it's knowing **where** to put the smoke detector and **where** to put the airplane.

---

## 2. How It Actually Works Under the Hood

### Fail-Fast: Crash at the Source
Instead of returning `null`, `undefined`, or a default value when something is wrong, you throw immediately—before corrupted data can travel 5 layers deep and cause a mysterious bug 20 minutes later.

```ts
// ❌ Silent failure (the "sweep it under the rug" anti-pattern)
function getDiscountRate(tier: string): number {
  if (tier === "gold") return 0.2;
  if (tier === "silver") return 0.1;
  return 0; // Oops: typo "gld" silently gives 0% discount!
}

// ✅ Fail-Fast
function getDiscountRateStrict(tier: "gold" | "silver"): number {
  if (tier === "gold") return 0.2;
  if (tier === "silver") return 0.1;
  throw new Error(`Unknown tier: ${tier}`); // Loud, immediate, unmistakable
}
```

### Fault-Tolerant: Isolate, Fallback, Recover
When an external dependency (network, third-party API, flaky microservice) fails, you don't crash the whole app. You use patterns like **timeouts, retries with exponential backoff, circuit breakers, and fallbacks**.

```ts
async function getRecommendations(userId: string): Promise<string[]> {
  try {
    return await fetchFromMLService(userId, { timeoutMs: 800 });
  } catch (err) {
    // Log the failure for observability, but don't crash the checkout page!
    logger.warn("ML service down, using fallback", { userId, err });
    return ["popular-item-1", "popular-item-2"]; // Graceful degradation
  }
}
```

> **💡 Aha! #1: Fail-Fast Is for *Bugs*; Fault-Tolerance Is for *Failures***
> - **Bug (programmer error):** Passing `null` to a non-null function, invalid state transition, missing env var at startup. **Fail fast!** You *want* this to blow up in dev/staging (or on boot) so you fix the code.
> - **Failure (operational/environment):** Wi-Fi drops, Redis times out, payment gateway returns `503`. **Be fault-tolerant!** No amount of crashing will fix a flaky network.

---

## 3. Edge Cases & Classic Dev Traps

> **⚠️ Gotcha: "Catch-All" `try/catch` Hides Bugs**
> Wrapping an entire service in `try { ... } catch { return []; }` makes your app "never crash," right? Wrong. Now a `TypeError: Cannot read properties of undefined` is silently treated the same as a network timeout. Always catch **specific** operational errors, and let unexpected programmer bugs crash (or bubble to a top-level error boundary).

> **💡 Aha! #2: Fail-Fast on Startup, Fault-Tolerant at Runtime**
> If your Node/Angular server boots up without `DATABASE_URL` or `JWT_SECRET`, **crash immediately on startup** (`process.exit(1)`). Don't wait until the first user tries to log in at 3 AM. Once running, individual request handlers should be **fault-tolerant** so one bad request doesn't take down the entire process for everyone else.

> **⚠️ Gotcha: Retrying Without Backoff = Self-DDoS**
> If a downstream service is struggling and your fault-tolerant retry loop hammers it 10 times per second with zero delay, you just turned a minor hiccup into a full outage. Always use **exponential backoff + jitter** (random delay) and a **circuit breaker** to stop calling a dead service.

---

## 4. Security & Performance Implications

| Aspect | Fail-Fast | Fault-Tolerant |
| :--- | :--- | :--- |
| **Performance** | Zero overhead—just an `if` + `throw`. Saves CPU by not processing garbage data. | Can add latency (retries, timeouts) and memory overhead (fallback caches, circuit breaker state). |
| **Security** | **Critical for auth & validation.** Never "fall back" to `isAdmin = false` if a token parser throws—reject the request immediately. | **Danger:** Naive fallbacks can accidentally bypass security checks or leak stale/cached private data. |
| **Observability** | Easy to debug—stack trace points right to the crime scene. | Harder to debug if you swallow errors without structured logging and metrics. |

---

## 5. When to Use (and When to Avoid)

**Use Fail-Fast when:**
- Validating config/env vars at application startup.
- Enforcing **preconditions/invariants** inside core domain logic.
- Handling security/auth checks (never "gracefully degrade" authentication!).

**Use Fault-Tolerant when:**
- Calling external APIs, databases, or microservices over a network.
- Rendering non-critical UI widgets (e.g., if the "Recommended for You" widget fails, the user should still be able to buy what's in their cart).
- Running background workers/queues (dead-letter queues, retries).

---

## 6. Quick Comparison Table

| Dimension | Fail-Fast | Fault-Tolerant |
| :--- | :--- | :--- |
| **Philosophy** | "Crash loud, crash early." | "The show must go on." |
| **Best For** | Bugs, bad config, invalid state | Network blips, 3rd-party outages |
| **Analogy** | Smoke detector | Airplane with redundant engines |
| **Main Risk** | Poor UX if used on transient errors | Hiding real bugs; cascading retries |
| **Key Tools** | Assertions, strict types, startup checks | Timeouts, retries + jitter, circuit breakers, fallbacks |
