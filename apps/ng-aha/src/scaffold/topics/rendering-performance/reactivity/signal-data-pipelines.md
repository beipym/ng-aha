# Signal-Based Data Pipelines: The Smart Excel Spreadsheet

## 1. Mental Model First: The Smart Excel Spreadsheet

Think of a **Signal-Based Data Pipeline** like an **Excel Spreadsheet**:
- `signal()` cells are your **raw inputs** (e.g., `price = 100`, `taxRate = 0.1`).
- `computed()` cells are **formulas** (`total = =A1 * (1 + B1)`).
- If you change `price`, Excel doesn't recalculate the entire workbook—it only recalculates the exact formula cells that depend on `price`, and **caches** the result until an input changes again.

---

## 2. Under the Hood: Memoized Transformations & Dynamic Dependencies

1. **Memoization (`computed()`):**
   - Stores the last computed value. Subsequent reads return the cached value in $O(1)$ time until one of its tracked signals changes.
2. **Dynamic Dependency Tracking:**
   - `computed()` only tracks signals that were **actually executed** during its last run! If an `if` branch skips `signalB()`, then changing `signalB()` won't even dirty that `computed()`.
3. **Custom Equality (`equal`):**
   - Pass `{ equal: (a, b) => ... }` to `signal()` or `computed()` to prevent downstream updates when a transformation produces an equivalent object/array.

> **💡 Aha! #1: `computed()` short-circuits on `if` branches!**
> If `showDetails()` is `false` in `computed(() => showDetails() ? heavyCalc(data()) : 'Hidden')`, changing `data()` will **not** trigger `heavyCalc` at all until `showDetails()` becomes `true`.

> **💡 Aha! #2: Avoid creating new objects in `computed()` without `equal` if downstream is sensitive!**
> `computed(() => ({ sum: a() + b() }))` creates a new `{}` reference every time `a` or `b` changes. If `a` goes `1 -> 2` and `b` goes `2 -> 1`, `sum` is still `3`, but `{}` is a new reference unless you pass `equal`.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
const items = signal<Item[]>([...]);
const search = signal('');
const sortAsc = signal(true);

// ✅ Clean, memoized, glitch-free pipeline
const filtered = computed(() => {
  const q = search().toLowerCase();
  return items().filter(i => i.name.toLowerCase().includes(q));
});

const sorted = computed(() => {
  const dir = sortAsc() ? 1 : -1;
  return [...filtered()].sort((a, b) => a.name.localeCompare(b.name) * dir);
});
```

> **⚠️ Gotcha: Calling `.set()` inside `computed()`**
> `computed()` is **pure**—never mutate state or call `.set()` inside it. If you need side effects, use `effect()`.

---

## 4. Quick Comparison Table

| Pattern | Memoized? | Lazy? | Best For |
| :--- | :--- | :--- | :--- |
| **`computed()`** | ✅ Yes | ✅ Yes | Derived state, filtering, sorting, totals |
| **Template method `getTotal()`** | ❌ No (runs every CD!) | ❌ No | Avoid! Replace with `computed()` |
| **RxJS `combineLatest` + `map`** | ⚠️ Only with `shareReplay` | ❌ Eager if subscribed | Async streams, HTTP, WebSockets |
