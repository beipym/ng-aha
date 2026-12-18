# Deep Linking Synchronization — Quick Overview

> **Mental Model:** A bookmarkable recipe card. If you send the link to a friend, they should land on Step 4 with 2x garlic—not Step 1.

## The Cheat Sheet

```ts
// Sync filter to URL cleanly
this.router.navigate([], {
  relativeTo: this.route,
  queryParams: { filter: val || null }, // null deletes the param!
  queryParamsHandling: 'merge',         // keeps other params
  replaceUrl: true                      // doesn't spam Back button
});
```

## Rules of Thumb
- **💡 Aha!** Use `replaceUrl: true` for search/sort/filters so users don't have to click Back 10 times to leave the page.
- **⚠️ Gotcha:** Never put tokens/PII in URLs (they leak into server logs & browser history), and always validate `?redirectUrl=` against open redirects.
- **Rule:** If a user would expect **Refresh** or **Copy Link** to preserve it, put it in the URL.
