# Immutability Patterns: The Etch A Sketch vs. The Polaroid Camera

## 1. Mental Model First: Etch A Sketch vs. Polaroid Camera

- **In-Place Mutation** is an **Etch A Sketch**. You keep the exact same plastic frame and just shake/redraw the lines inside it. If someone glances at the frame from across the room (`===`), it looks like the exact same Etch A Sketch.
- **Immutability** is a **Polaroid Camera**. Want to change someone's hat in the photo? You don't erase the Polaroid—you snap a **brand-new Polaroid**. Angular's `OnPush` sees a new physical photo in your hand (`old !== new`) and immediately says, "Ooh, new picture! Let me look at it!"

---

## 2. Under the Hood: Shallow Copies & Structural Sharing

You don't need to `structuredClone()` your entire app state on every keystroke. Angular only needs **the reference along the path that changed** to be new. This is called **Structural Sharing**:

- **Arrays:** Use `.map()`, `.filter()`, `[...arr, newItem]`, or `.toSorted()` (ES2023) instead of `.push()`, `.pop()`, `.splice()`, or `.sort()`.
- **Objects:** Use object spread `{ ...obj, prop: newValue }`.
- **Nested Objects:** Spread each level down to the property you're changing.

> **💡 Aha! #1: Shallow copies are cheap!**
> `{ ...user, name: 'Payam' }` only creates a tiny new wrapper object. All other nested properties (like `user.permissions` or `user.avatar`) still point to the exact same memory addresses. Zero deep-cloning overhead!

> **💡 Aha! #2: `Array.prototype.sort()` mutates in-place!**
> Calling `this.items.sort()` returns the *same* array reference. `OnPush` won't flinch. Always do `[...this.items].sort()` or `this.items.toSorted()`.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
// State: { user: { name: 'Ali', role: 'Dev' }, tags: ['angular', 'ts'] }

// ❌ IN-PLACE MUTATION (OnPush ignores this!)
this.state.user.name = 'Payam';
this.state.tags.push('rxjs');
// this.state === this.state -> true!

// ✅ IMMUTABLE UPDATE (OnPush wakes up!)
this.state = {
  ...this.state,
  user: {
    ...this.state.user,
    name: 'Payam'
  },
  tags: [...this.state.tags, 'rxjs']
};
// oldState !== newState -> true!
```

> **⚠️ Gotcha: `Object.freeze()` in dev mode**
> If you want to catch accidental mutations early, `Object.freeze(state)` (or using NgRx/SignalStore) will throw a loud `TypeError` in strict mode the moment someone tries `state.user.name = 'oops'`.

---

## 4. Performance, Edge Cases & When to Use/Avoid

- **Performance:** Creating shallow copies is $O(k)$ where $k$ is the number of keys on that single object—practically free compared to Angular walking 500 DOM nodes.
- **When to use:** Always with `OnPush`, NgRx, Signals, and `@Input()`s.
- **When to avoid:** Tight `requestAnimationFrame` loops (e.g., 60fps canvas/game physics) where allocating thousands of objects per second causes Garbage Collection (GC) pauses. In those cases, mutate in-place and detach from CD!

---

## 5. Quick Comparison Table

| Operation | Mutating (❌ Avoid with `OnPush`) | Immutable (✅ Use with `OnPush`) |
| :--- | :--- | :--- |
| **Add to array** | `arr.push(x)` | `[...arr, x]` |
| **Remove from array** | `arr.splice(i, 1)` | `arr.filter((_, idx) => idx !== i)` |
| **Update array item** | `arr[i].name = 'x'` | `arr.map((item, idx) => idx === i ? { ...item, name: 'x' } : item)` |
| **Sort array** | `arr.sort()` | `[...arr].sort()` or `arr.toSorted()` |
| **Update object** | `obj.a = 1` | `{ ...obj, a: 1 }` |
