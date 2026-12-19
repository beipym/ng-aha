### ⚡ Quick-Look Overview: Code Reusability vs. Premature Abstraction

**The Mental Model:**
Duplication is far cheaper than the **wrong abstraction**. Trying to predict future reuse before you understand the real-world variations creates rigid, over-parameterized code that hurts every caller.

1. **Rule of Three:**
   - Don't abstract on the first or second occurrence.
   - **1st time:** Just write it. **2nd time:** Copy/adapt it and take note. **3rd time:** Now you have enough real examples to see the actual shared pattern—refactor into a clean abstraction.

2. **AHA Programming (Avoid Hasty Abstractions):**
   - Optimize for **changeability**, not just line-count reduction.
   - Prefer a little duplication over forcing two diverging use cases into a single shared helper full of boolean flags (`isAdmin`, `skipValidation`, `mode: 'compact' | 'full'`).
   - If an abstraction has grown twisted by edge-case flags, **inline it back** into the callers and start fresh.

3. **Premature Optimization:**
   - _"Premature optimization is the root of all evil"_ (Donald Knuth).
   - Don't sacrifice readability, clarity, or maintainability for micro-optimizations (clever bit-twiddling, manual caching, complex memoization) without **profiling data** proving a real bottleneck.
   - Write clean, idiomatic code first; **measure** with DevTools/profilers; optimize only the hot paths that actually matter.
