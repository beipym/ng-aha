# `@for` & `track` — Quick-Look Cheatsheet

**Mental Model:** `track` is a coat-check ticket. Without a unique ID, Angular burns down the coat room and rebuilds it every time someone walks in.

## Syntax
```html
@for (item of items(); track item.id) {
  <div>{{ $index }}: {{ item.name }}</div>
} @empty {
  <p>Nothing to see here.</p>
}
```

## The Rules
- **No imports needed:** Built into Angular 17+ templates.
- **`track` is mandatory:** Won't compile without it.
- **Use a stable primitive ID:** `track item.id` (best).
- **Avoid `track $index`:** Unless the list is 100% static (never sorted, filtered, or prepended).
- **Avoid `track item`:** If you replace objects with fresh copies (`{ ...item }`), Angular recreates the DOM.

## Free Variables Inside `@for`
`$index`, `$count`, `$first`, `$last`, `$even`, `$odd` — use them directly, no `let` required.
