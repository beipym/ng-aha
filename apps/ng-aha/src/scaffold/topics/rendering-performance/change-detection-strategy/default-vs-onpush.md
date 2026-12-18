# Default vs. OnPush Mechanics: The Helicopter Parent vs. The Chill Roommate

## 1. Mental Model First: The Helicopter Parent vs. The Chill Roommate

Imagine Angular's Change Detection (CD) is a parent checking if the kids' rooms are clean:

- **`ChangeDetectionStrategy.Default`** is the **Helicopter Parent**. Every time *anything* happens in the house—someone sneezes in the kitchen, a mouse clicks in the basement, a `setTimeout` fires in the garage—the parent storms through **every single room in the house**, top to bottom, checking every single drawer (`===` / `Object.is` on every template binding) just in case something changed.
- **`ChangeDetectionStrategy.OnPush`** is the **Chill Roommate**. They put a "Do Not Disturb" sign on their door. They only wake up and clean their room if you:
  1. Slide a **brand-new** item under their door (`@Input()` reference changes),
  2. Knock on their door directly (a DOM event inside their component or subtree), or
  3. Explicitly yell their name (`markForCheck()` / `async` pipe).

Otherwise? The parent walks right past their door and skips their entire wing of the house.

---

## 2. Under the Hood: Tree Traversal, Subtree Skipping & Dirty Checking

Angular's component tree is a **directed acyclic graph (tree)** of `LView`s (Logical Views). When `ApplicationRef.tick()` runs (usually triggered by `Zone.js` after an async task finishes, or by `ChangeDetectorRef` / signals):

1. **Top-Down Traversal:** Angular starts at the root `LView` and walks down.
2. **Default Strategy:** Angular checks *every* binding in the component's template using `Object.is(oldValue, newValue)` (essentially `===` except `NaN === NaN` is `true` and `+0 !== -0`). Even if nothing changed, it still evaluates every expression and then **recurses into all child components**.
3. **OnPush Strategy:** Angular checks a bitmask flag on the `LView` called `LViewFlags.Dirty` (and `CheckAlways` is off).
   - If the `LView` is **not dirty**, Angular **skips checking this component's template AND skips its entire subtree**!
   - If the `LView` **is dirty**, Angular checks its template bindings, clears the `Dirty` flag, and then **recurses into its children** (which themselves might be `Default` or `OnPush`).

> **💡 Aha! #1: `OnPush` doesn't mean "never check"—it means "skip this subtree unless marked dirty."**
> If a parent is `OnPush` and *not* dirty, even a `Default` child inside it gets skipped! The helicopter parent can't inspect a room if the hallway door to that wing is locked.

> **💡 Aha! #2: Angular's "dirty" check is a shallow `Object.is` (basically `===`), NOT deep equality.**
> Angular never deep-clones or deep-compares objects. If you mutate `user.name = 'Payam'` on the same object reference, `Object.is(oldUser, newUser)` is `true`—Angular shrugs and moves on.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>{{ user.name }} (renders: {{ logRender() }})</p>`
})
export class UserCardComponent {
  @Input() user!: { name: string };

  logRender() {
    console.log('UserCard checked!');
    return '';
  }
}
```

Now watch what happens in the parent:

```typescript
// ❌ TRAP 1: In-place mutation
this.user.name = 'Payam 2.0';
// Output: (silence) — UserCard is NOT checked because `user === user` is true!

// ✅ FIX 1: New reference
this.user = { ...this.user, name: 'Payam 2.0' };
// Output: "UserCard checked!" — New reference != old reference, so Angular marks it dirty.
```

> **⚠️ Gotcha: ExpressionChangedAfterItHasBeenCheckedError (NG0100)**
> In **dev mode**, Angular runs a *second* verification pass right after CD finishes. If a `Default` component (or a dirty `OnPush` component) changes a bound value *during* CD (e.g., inside `ngAfterViewInit` or a getter that mutates state), Angular throws `NG0100`. `OnPush` doesn't make you immune—it just makes you less likely to trip over it in untouched subtrees.

---

## 4. Performance, Edge Cases & When to Use/Avoid

- **Performance:** In a 500-component app, `Default` checks all 500 components on every mousemove/timer/HTTP response. `OnPush` lets Angular skip 95% of the tree in $O(1)$ per skipped subtree.
- **Edge Case — `Default` inside `OnPush`:** If `Parent (OnPush)` is clean, `Child (Default)` is **skipped**. If `Parent (OnPush)` *is* dirty, `Child (Default)` is checked.
- **Edge Case — `OnPush` inside `Default`:** `Parent (Default)` is always checked, but it **skips** `Child (OnPush)` unless `Child` is dirty.
- **When to use `OnPush`:** Almost everywhere! Especially presentational/dumb components, large lists, dashboards, and anything using RxJS `async` pipe or Angular Signals.
- **When to avoid `OnPush`:** Rarely—only if you're integrating a legacy third-party library that mutates objects in-place outside Angular's awareness and you don't want to wrap it yet.

---

## 5. Quick Comparison Table

| Feature | `ChangeDetectionStrategy.Default` | `ChangeDetectionStrategy.OnPush` |
| :--- | :--- | :--- |
| **Mental Model** | Helicopter Parent | Chill Roommate |
| **Tree Traversal** | Checks every node, every tick | Skips clean subtrees completely |
| **Binding Check** | `Object.is(old, new)` on every tick | `Object.is(old, new)` only when dirty |
| **In-Place Mutation** | Works (until it hurts perf) | Ignored unless another trigger fires |
| **Best For** | Quick prototypes, legacy code | Production apps, large trees, Signals/RxJS |
