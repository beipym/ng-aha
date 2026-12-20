# Infinite Scrolling & Data Slicing: The Lazy Librarian

## 1. Mental Model First: The Lazy Librarian

If you have 1,000,000 records in a database, you don't download all 1,000,000 rows on page load. You hire a **Lazy Librarian** (`DataSource<T>`):
- The **Viewport** (`CollectionViewer`) taps the librarian on the shoulder and says: *"Hey, the user is currently looking at books #40 through #60."* (`viewChange: Observable<ListRange>`)
- The **Librarian** (`DataSource<T>`) checks their shelf. If books #40–#60 aren't fetched yet, they run to the back room (HTTP API), grab that page/cursor, slot it into the cache, and hand the updated list back to `*cdkVirtualFor`.

---

## 2. Under the Hood: `CollectionViewer`, `DataSource<T>`, and Pagination

1. **`CollectionViewer`:** An interface implemented by `CdkVirtualScrollViewport`. Its only job is exposing `viewChange: Observable<ListRange>` (which emits `{ start: number, end: number }` as the user scrolls).
2. **`DataSource<T>`:** An abstract class with two methods:
   - `connect(collectionViewer: CollectionViewer): Observable<readonly T[]>` — Called when `*cdkVirtualFor` mounts. Subscribe to `collectionViewer.viewChange`, fetch missing pages/cursors, and emit the full (sparse) array!
   - `disconnect(): void` — Called on destroy. Clean up subscriptions here!
3. **Cursor-Based vs. Offset Pagination:**
   - **Offset (`page=3&size=50`):** Easy to map `Math.floor(range.end / pageSize)` to a page number, even if the user drags the scrollbar straight to the bottom.
   - **Cursor (`after=abc123`):** Great for real-time feeds, **but** you can't jump to row #50,000 without fetching pages 1..999 first. For cursor APIs, append new chunks as `range.end` approaches `cachedData.length - threshold`.

> **💡 Aha! #1: `DataSource.connect()` must emit the *entire* array (with `undefined` placeholders for unfetched slots), NOT just the new page!**
> `*cdkVirtualFor` indexes into the array by `start..end`. If you only emit the 20 new items, Angular thinks the total list length is 20! Keep a sparse array `cachedData = Array.from({ length: totalCount })` and splice new pages into it.

> **💡 Aha! #2: Deduplicate in-flight requests!**
> `viewChange` emits rapidly. Track `fetchedPages = new Set<number>()` (or `isLoading` for cursor) so you don't fire 12 identical HTTP requests for Page 2.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
export class PaginatedDataSource extends DataSource<Item | undefined> {
  private pageSize = 50;
  private cachedData = Array.from<Item | undefined>({ length: 1000 });
  private fetchedPages = new Set<number>();
  private dataStream = new BehaviorSubject<(Item | undefined)[]>(this.cachedData);
  private sub = new Subscription();

  connect(collectionViewer: CollectionViewer): Observable<(Item | undefined)[]> {
    this.sub.add(
      collectionViewer.viewChange.subscribe(range => {
        const startPage = Math.floor(range.start / this.pageSize);
        const endPage = Math.floor(range.end / this.pageSize);

        for (let page = startPage; page <= endPage; page++) {
          this.fetchPage(page);
        }
      })
    );
    return this.dataStream.asObservable();
  }

  disconnect(): void {
    this.sub.unsubscribe();
  }

  private fetchPage(page: number) {
    if (this.fetchedPages.has(page)) return; // ✅ Deduplicate!
    this.fetchedPages.add(page);

    // Simulate HTTP call
    this.api.getPage(page, this.pageSize).subscribe(items => {
      this.cachedData.splice(page * this.pageSize, this.pageSize, ...items);
      this.dataStream.next(this.cachedData);
    });
  }
}
```

> **⚠️ Gotcha: Render `undefined` gracefully in your template!**
> While Page 3 is loading, `item` in `*cdkVirtualFor="let item of dataSource"` will be `undefined`. Always show a skeleton/spinner when `!item` instead of crashing on `{{ item.name }}`!

---

## 4. Quick Comparison Table

| Approach | Random Scroll Jump? | Real-Time Feed Safe? | Complexity |
| :--- | :--- | :--- | :--- |
| **Offset/Page `DataSource`** | ✅ Yes (sparse array) | ⚠️ Can duplicate/skip rows | Medium |
| **Cursor-Based `DataSource`** | ❌ Sequential only | ✅ Rock solid | Low–Medium |
| **Load-all-at-once Array** | ✅ Yes | ❌ Stale | Trivial (small data only) |
