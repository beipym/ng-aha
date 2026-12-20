# Signals vs. Zone.js Overhead: The Town Crier vs. The Laser Pointer

## 1. Mental Model First: The Town Crier vs. The Laser Pointer

- **Zone.js** is a **Town Crier** who monkey-patches every clock, doorbell, and mailbox in town (`setTimeout`, `addEventListener`, `fetch`, `Promise`). Whenever *anything* happens—even a `mousemove` or a 10ms animation timer—the Town Crier rings a giant bell: *"SOMETHING HAPPENED! EVERYONE CHECK YOUR HOUSES!"* Angular then walks the component tree top-to-bottom.
- **Signals** (`signal()`, `computed()`, `effect()`) are a **Laser Pointer**. When `count.set(5)` runs, it doesn't wake up the whole town. It shines a laser directly at the exact `computed()`s and templates that read `count()`, saying: *"Hey, just you two—your value changed."*

---

## 2. Under the Hood: Monkey-Patching vs. Fine-Grained Reactivity

1. **Zone.js Overhead:**
   - **Startup & Bundle:** ~35KB+ minified, plus monkey-patching global browser APIs on boot.
   - **Runtime:** Every async callback triggers `onInvokeTask` → `ApplicationRef.tick()` → top-down tree traversal.
   - **Async/Await Gotcha:** Native `async/await` compiles to native `Promise`s, which Zone.js *cannot* always patch cleanly without downleveling or special flags.
2. **Signals (`signal()`, `computed()`, `effect()`):**
   - **Push-Pull Glitch-Free Graph:** When a `signal` updates, it **pushes** a "maybe dirty" notification to its dependents synchronously, but `computed()`s only **pull** (re-evaluate) lazily when someone actually reads them!
   - **Template Tracking:** Reading `count()` in a template registers that `LView` as a consumer. In Zoneless Angular, only that view (and its ancestors in `OnPush` / local CD) gets marked dirty.

> **💡 Aha! #1: `computed()` is lazy AND memoized!**
> If you have `double = computed(() => count() * 2)` and nobody reads `double()` in a template or `effect()`, changing `count.set(10)` does **zero** math. It only computes when read!

> **💡 Aha! #2: `effect()` runs asynchronously, NOT synchronously!**
> Calling `count.set(5)` schedules `effect()` to run during the next change detection / microtask flush—and if you call `count.set(1)`, `count.set(2)`, `count.set(3)` in the same function, `effect()` only runs **once** with `3`!

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
const count = signal(1);
const doubled = computed(() => {
  console.log('Computing doubled...');
  return count() * 2;
});

// 1. Update signal
count.set(2);
// Output: (silence!) — Lazy! Nobody read doubled() yet.

// 2. Read it twice
console.log(doubled()); // Output: "Computing doubled..." -> 4
console.log(doubled()); // Output: 4 (cached! No recomputation!)
```

> **⚠️ Gotcha: Writing to a signal inside an `effect()`**
> By default, Angular throws an error if you call `.set()` inside an `effect()` to prevent infinite loops. If you truly need it, pass `{ allowSignalWrites: true }` (Angular 16–18) or better yet, replace the `effect()` with a `computed()`.

---

## 4. Quick Comparison Table

| Feature | Zone.js | Signals (`signal`, `computed`, `effect`) |
| :--- | :--- | :--- |
| **Mental Model** | Town Crier (broadcasts everything) | Laser Pointer (surgical precision) |
| **How it detects changes** | Monkey-patches browser async APIs | Explicit `.set()` / `.update()` graph |
| **Granularity** | Whole-app `tick()` | Exact consumer views & `computed()`s |
| **Bundle / Boot Cost** | ~35KB + global patching | Built-in, zero monkey-patching |
| **Native `async/await`** | Needs workarounds | Works natively out of the box |
