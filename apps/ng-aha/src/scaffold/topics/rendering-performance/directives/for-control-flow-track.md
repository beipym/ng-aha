# `@for` Built-in Control Flow & `track`: Stop Nuke-and-Paving Your DOM

Imagine you're running a coat check at a busy nightclub. A new VIP walks in, and instead of just hanging their jacket on hook #42, you **fire all the staff, burn down the coat room, rebuild it from scratch, and re-hang every single coat**.

That's what Angular does when you render a list without proper identity tracking. `@for` with `track` is the coat-check ticket system: it tells Angular *"Hey, item #42 is still the same coat—just move it, don't incinerate it."*

---

## 1. How `@for` Works Under the Hood

`@for` isn't just syntactic sugar for `*ngFor`—it's a **compiler-level built-in control flow** introduced in Angular 17.

- **No imports needed:** You don't need `CommonModule` or `NgFor` in your standalone component's `imports` array.
- **Uses `ngOnChanges`? Nope, it uses a diffing algorithm:** Under the hood, Angular compiles `@for` into `ɵɵrepeaterCreate` and `ɵɵrepeater` instructions that run a fast list-diffing algorithm (similar to `IterableDiffer`, but leaner and tighter).
- **Mandatory `track`:** Unlike `*ngFor` where `trackBy` was an optional afterthought nobody wrote until production caught fire, `@for` **refuses to compile** without a `track` expression.

```html
@for (user of users(); track user.id; let idx = $index, e = $even) {
  <app-user-card [user]="user" [rowNumber]="idx" [isEven]="e" />
} @empty {
  <p>Nobody's here. Just you and the tumbleweeds.</p>
}
```

> **💡 Aha! #1: `@empty` is built right in**
> No more wrapping your list in `@if (users().length > 0)` or `*ngIf="users.length; else emptyTpl"`. `@empty` renders automatically when the iterable is empty (`length === 0` or `null`/`undefined`).

---

## 2. The `track` Expression: What It Actually Does

`track` computes a **unique key** for each item in the collection. When the array reference changes (e.g., a signal updates or an observable emits), Angular compares the new keys against the old keys:

1. **Same key, same position:** Do nothing. Keep the DOM node and component instance alive.
2. **Same key, new position:** Move the existing DOM node. Zero component destruction/recreation.
3. **New key:** Create a new DOM node and instantiate the component.
4. **Missing key:** Destroy the DOM node and run `ngOnDestroy` / `DestroyRef` callbacks.

> **⚠️ Gotcha: `track $index` is a trap for dynamic lists**
> Using `track $index` is fine if your list is **100% static** (never sorted, filtered, or prepended). The moment you insert an item at index `0`, *every single item* shifts its index. Angular thinks item 0 became item 1, item 1 became item 2, etc.—so it mutates every DOM node or, worse, keeps stale component state (like an open dropdown or focused `<input>`) attached to the wrong data!

---

## 3. Edge Cases & Classic Dev Traps

### Trap A: Tracking by Object Reference (`track item`)
If you write `track item` and your backend returns a fresh JSON array on every poll, every object has a **new memory reference**. Angular sees 100% new keys and **nukes and rebuilds the entire DOM** on every poll.

```typescript
// ❌ Fresh object references on every poll -> full DOM recreation!
users.set(apiResponse.map(u => ({ ...u })));
```
```html
<!-- ❌ Bad if objects are recreated -->
@for (user of users(); track user) { ... }

<!-- ✅ Good: stable primitive ID -->
@for (user of users(); track user.id) { ... }
```

### Trap B: Duplicate Keys
If two items produce the same `track` key (e.g., `track user.role` when two users are `'admin'`), Angular will log a **runtime warning in dev mode** (`NG0955`) and may behave unpredictably when items are added/removed.

> **💡 Aha! #2: Implicit Context Variables**
> Inside `@for`, you get `$index`, `$count`, `$first`, `$last`, `$even`, and `$odd` for free. You don't even have to alias them with `let` unless you want a shorter name—you can use `$index` directly in the template!

---

## 4. Performance & Security Implications

- **Performance:** Proper `track` turns $O(n)$ DOM destruction/creation into $O(1)$ moves or no-ops. Preserves CSS transitions, scroll position, and `<input>` focus.
- **Memory Leaks:** Because `@for` destroys removed views cleanly, `DestroyRef` and `ngOnDestroy` fire reliably when keys disappear.
- **Security:** No direct XSS vector, but watch out for **stale state** if you use `track $index` on lists containing sensitive user inputs (e.g., a form field's value lingering on the wrong row after a delete).

---

## 5. Comparison: `@for` vs. `*ngFor`

| Feature | `@for` (Built-in) | `*ngFor` (Legacy Directive) |
| :--- | :--- | :--- |
| **Imports** | None required | Requires `CommonModule` or `NgFor` |
| **`track` / `trackBy`** | **Mandatory** (`track expr`) | Optional (`trackBy: fn`) |
| **Empty state** | Built-in `@empty` block | Needs `*ngIf` + `ng-template` |
| **Diffing speed** | Faster (compiler-optimized) | Slightly slower (`IterableDiffer`) |
| **Implicit vars** | `$index`, `$count`, `$first`, `$last`, `$even`, `$odd` | `index`, `count`, `first`, `last`, `even`, `odd` |
