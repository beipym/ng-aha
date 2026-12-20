# Template Expression Cost — Quick-Look Cheatsheet

**Mental Model:** Calling a method in a template is like forcing a chef to re-bake a wedding cake every time someone blinks.

## The Golden Rule
**Never** put method calls, getters, or `.filter()`/`.map()` directly in `@for` loops.

```html
<!-- ❌ Runs on every Change Detection cycle -->
@for (u of users(); track u.id) {
  <span>{{ formatUser(u) }}</span>
}

<!-- ✅ Cached by Pure Pipe -->
@for (u of users(); track u.id) {
  <span>{{ u.first | fullName:u.last }}</span>
}

<!-- ✅ Cached by computed() Signal -->
@for (u of formattedUsers(); track u.id) {
  <span>{{ u.displayName }}</span>
}
```

## Quick Pick
- **Pure Pipe:** Reusable UI formatting (dates, currency, strings).
- **`computed()`:** Derived state (filtering, sorting, totals).
- **Getter (`get foo()`):** Still a method! Avoid for heavy work.
