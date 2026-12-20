# Template Expression Cost: Stop Making Angular Do Pushups on Every Mouse Move

Imagine hiring a world-class chef, and every time someone in the restaurant **blinks**, you force the chef to re-bake the entire wedding cake from scratch.

That's what happens when you put a **method call** inside an Angular template—especially inside a `@for` loop. Every time Change Detection (CD) runs (mouse moves, timers, clicks, HTTP responses), Angular has no idea if `formatPrice(item.price)` returns the same value, so it **re-runs it every single time**.

---

## 1. Why Method Calls in Templates Hurt

In Angular's default Change Detection, templates are re-evaluated whenever an event fires. Because JavaScript functions can have side effects or read external state, Angular **cannot** assume `getFullName(user)` is pure.

```html
<!-- ❌ Runs on EVERY change detection cycle, for EVERY row! -->
@for (user of users(); track user.id) {
  <div>{{ getFormattedName(user) }}</div>
}
```

If you have 100 users and move your mouse across a button, `getFormattedName` might run **100+ times** for no reason.

> **💡 Aha! #1: Even `OnPush` doesn't save you completely**
> `ChangeDetectionStrategy.OnPush` reduces how *often* the component checks, but whenever that component *does* check (e.g., an `@Input()` changed or an event fired inside it), every method call in its template still executes for every item in the loop.

---

## 2. Pure Pipes vs. `computed()` Signals

You have two main weapons to memoize (cache) template work: **Pure Pipes** and **`computed()` Signals**.

### Option A: Pure Pipes (`pure: true`, the default)
Angular caches the result of a pure pipe based on its **input arguments** (using `===` reference equality). If the inputs haven't changed, the pipe's `transform()` method **does not run**.

```typescript
@Pipe({ name: 'fullName', standalone: true, pure: true })
export class FullNamePipe implements PipeTransform {
  transform(first: string, last: string): string {
    // Only runs when `first` or `last` reference changes!
    return `${first} ${last}`.toUpperCase();
  }
}
```
```html
<!-- ✅ Cached per-item by Angular's pipe instance -->
@for (user of users(); track user.id) {
  <div>{{ user.first | fullName:user.last }}</div>
}
```

### Option B: `computed()` Signals
`computed()` creates a **lazy, memoized** signal derived from other signals. It only recalculates when one of its tracked signal dependencies actually changes—and it caches the result across *all* readers, even outside the template.

```typescript
users = signal<User[]>([...]);

// ✅ Recalculates ONLY when `users()` changes
formattedUsers = computed(() =>
  this.users().map(u => ({
    ...u,
    displayName: `${u.first} ${u.last}`.toUpperCase()
  }))
);
```
```html
@for (user of formattedUsers(); track user.id) {
  <div>{{ user.displayName }}</div>
}
```

> **⚠️ Gotcha: Mutating an object breaks Pure Pipes**
> Pure pipes check `===` (reference equality). If you do `user.first = 'Bob'` without creating a new `user` object, a pipe taking `user` (`user | fullName`) **won't** re-run! Always pass primitives or use immutable updates.

---

## 3. Edge Cases & When to Use Which

- **Pure Pipe wins** when the transformation is **UI-specific** (formatting dates, currency,truncating text) and you want to reuse it across many unrelated templates.
- **`computed()` wins** when the transformation is **state/business logic** (filtering a list, sorting, calculating totals) or when multiple parts of your component need the derived data.
- **What about getters (`get fullName()`)?** A getter is just a method in disguise! It runs on every CD cycle just like `getFullName()`. Don't let the missing `()` fool you.

> **💡 Aha! #2: Don't over-optimize trivial property access**
> `{{ user.name }}` or `{{ user.isActive ? 'Yes' : 'No' }}` is dirt cheap. Save pipes and `computed()` for loops, array allocations (`.filter()`, `.map()`), and heavy formatting.

---

## 4. Comparison: Methods vs. Pure Pipes vs. `computed()`

| Approach | Cached / Memoized? | Runs on every CD? | Best For |
| :--- | :--- | :--- | :--- |
| **Method / Getter** | ❌ No | ✅ Yes | Avoid in templates (especially loops) |
| **Pure Pipe** | ✅ Yes (per-arg `===`) | ❌ Only on arg change | Reusable UI formatting |
| **`computed()` Signal** | ✅ Yes (dependency graph) | ❌ Only on signal change | Derived state, filtering, sorting |
