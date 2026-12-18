# Deep Linking Synchronization (Nested URL State & Browser History)

## 1. The Mental Model: The Bookmarkable Recipe Card

Imagine you're cooking from a 10-step recipe. You're on Step 4, you've doubled the garlic, and you've filtered out dairy. If you **bookmark** that page and send the link to a friend, what should happen when they open it?

They shouldn't land on Step 1 with default ingredients. They should land on **Step 4, 2x garlic, dairy-free**.

**Deep linking synchronization** means treating the URL (path + query params + hash) as the **single source of truth** for shareable UI state, kept in lockstep with the browser's Back/Forward history stack.

---

## 2. How It Works Under the Hood

Deep linking isn't just `/users/42`. In complex apps, it's:
- **Path Params:** Identity (`/projects/99/board`)
- **Query Params:** View state (`?tab=backlog&sort=priority&filter=mine`)
- **Browser History (`pushState` vs. `replaceState`):** Deciding whether a state change deserves a new "Back" button entry.

```ts
// Angular: Syncing filter state to URL without spamming browser history
@Component({ /* ... */ })
export class TaskBoardComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // 1. Read initial & changing URL state reactively
  filter$ = this.route.queryParamMap.pipe(
    map((params) => params.get('filter') ?? 'all')
  );

  // 2. Update URL when user types/clicks
  onFilterChange(newFilter: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { filter: newFilter === 'all' ? null : newFilter }, // null removes it!
      queryParamsHandling: 'merge', // Keep ?tab=backlog intact!
      replaceUrl: true, // 💡 Don't pollute Back button for every filter tweak!
    });
  }
}
```

> **💡 Aha! #1: `pushState` vs. `replaceState` Is a UX Superpower**
> If a user types `"angular"` into a search box and you push 7 history entries (`a`, `an`, `ang`, ...), hitting the Back button 7 times to leave the page will make them throw their laptop. Use `replaceUrl: true` for incremental/ephemeral UI updates (search, sort, hover), and `replaceUrl: false` (default) for intentional navigation (opening a modal, switching tabs).

---

## 3. Edge Cases, Security & Performance

- **Infinite Sync Loops:** Component reads URL -> updates local Signal/Store -> effect sees Store changed -> writes to URL -> Router emits -> Component reads URL... **Boom.** Break the loop by making the URL the *only* writer, or by checking equality before navigating.
- **URL Length Limits:** Browsers cap URLs around ~2,000–8,000 characters (and servers/proxies often reject >8KB headers). Never serialize huge JSON objects or 500 selected IDs into query params—store a short `viewId` on the server or `sessionStorage` instead.
- **Security (Open Redirects & XSS):** Never blindly pass a `?redirectUrl=` query param to `window.location.href = redirectUrl`! An attacker can craft `?redirectUrl=https://evil.com`. Always validate that redirect URLs are relative paths starting with `/` (and not `//evil.com`).

> **⚠️ Gotcha: `queryParamsHandling: 'merge'` Doesn't Remove Keys**
> If you pass `{ filter: undefined }` with `merge`, the old `filter` stays in the URL. You must explicitly pass `null` (`{ filter: null }`) to delete a query parameter.

---

## 4. When to Use vs. Avoid

- **Sync to the URL when:**
  - Users will **bookmark**, **refresh**, or **share** the exact view (search results, active tab, pagination, selected item).
  - The browser Back button should undo the action.
- **Keep it out of the URL when:**
  - It's sensitive data (tokens, passwords, PII—URLs are logged in browser history and server access logs!).
  - It's transient UI noise (tooltip open, hover state, drag-and-drop coordinates).

---

## 5. Quick Comparison

| State Type | Where It Lives | History Entry? | Shareable? |
| :--- | :--- | :--- | :--- |
| **Resource Identity** | Path (`/users/42`) | Yes (`pushState`) | Yes |
| **View / Filter** | Query Params (`?sort=asc`) | Usually `replaceUrl: true` | Yes |
| **Ephemeral UI** | Component State (Signal) | No | No |
| **Sensitive / Huge** | Memory / Server Session | No | No (by design) |
