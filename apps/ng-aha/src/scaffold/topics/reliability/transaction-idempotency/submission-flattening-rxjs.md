# Submission Flattening with RxJS (`exhaustMap` vs. `switchMap`)

## 1. Mental Model: The Revolving Door vs. The Locked Bathroom

- **`switchMap` is a Revolving Door:** Someone walks in (`POST /pay`), and before they finish, another click comes in. `switchMap` **kicks the first person out** (cancels the browser's XHR/fetch) and lets the second person in. Great for search-as-you-type; **catastrophic** for payments.
- **`exhaustMap` is a Locked Bathroom:** Someone walks in (`POST /pay`) and locks the door. Anyone else knocking on the door (`click`, `click`, `click`) is **completely ignored** until the first person unlocks the door and walks out.

---

## 2. How It Works Under the Hood

When you bind a form's submit button to an RxJS stream:

* **`switchMap(payload => http.post(...))`**:
  - Unsubscribes from the previous inner Observable on every new emission.
  - Angular's `HttpClient` calls `xhr.abort()`.
  - **The Catch:** `xhr.abort()` only cancels the *browser's* listening socket. If the TCP packet already hit your backend, **the server still processes the first `POST /pay`**! Meanwhile, `switchMap` fires a *second* `POST /pay`. Result: **2 charges, 1 UI response**.
* **`exhaustMap(payload => http.post(...))`**:
  - Ignores all new outer emissions while the inner Observable is active (not yet `complete` or `error`).
  - Once the HTTP call finishes (or errors out), the lock releases automatically, and the next click is accepted.

> **💡 Aha! #1: `xhr.abort()` Does Not Roll Back Your Database**
> Developers often think `switchMap` "cancels" a backend request. It doesn't. It just hangs up the phone while the waiter is already swiping your credit card. **Never use `switchMap` for mutations (`POST`, `PUT`, `PATCH`, `DELETE`).**

---

## 3. Show, Don't Just Tell

```typescript
// ❌ DANGEROUS: Double-click = 2 backend charges, 1st response ignored
submit$.pipe(
  switchMap((data) => this.http.post('/api/orders', data))
).subscribe();

// ✅ SAFE: Double-click = 1st request runs, 2nd click is dropped at the door
submit$.pipe(
  exhaustMap((data) =>
    this.http.post('/api/orders', data).pipe(
      // Always catchError INSIDE exhaustMap so the outer stream doesn't die!
      catchError((err) => {
        this.toast.error('Order failed, please try again');
        return EMPTY;
      })
    )
  )
).subscribe();
```

> **⚠️ Gotcha: Putting `catchError` Outside `exhaustMap`**
> If `http.post()` errors and you don't catch it *inside* `exhaustMap`, the error bubbles up and **kills the entire `submit$` stream**. The user clicks "Submit" again, and literally nothing happens. Always handle errors inside the inner pipe and return `EMPTY` (or `of(null)`).

---

## 4. When to Use Which Flattening Operator

| Operator | Behavior on New Click | Best Use Case |
| :--- | :--- | :--- |
| **`exhaustMap`** | Ignores new clicks until current finishes | **Form submissions, Payments, Login, Delete** |
| **`switchMap`** | Cancels previous, starts new | **Typeahead search, Tab switching, Filters** |
| **`concatMap`** | Queues clicks one-by-one in order | **Sequential saves, Ordered step-by-step jobs** |
| **`mergeMap`** | Runs all clicks in parallel | **Independent bulk actions (e.g., liking 5 posts)** |
