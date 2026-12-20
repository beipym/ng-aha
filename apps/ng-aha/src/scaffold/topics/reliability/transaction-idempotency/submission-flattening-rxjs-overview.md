# Submission Flattening with RxJS — Quick Overview

> **Mental Model:** `switchMap` is a **revolving door** (kicks the first request out). `exhaustMap` is a **locked bathroom** (ignores all knocks until the first person is done).

## The Golden Rules
1. **Mutations = `exhaustMap`:** Always use `exhaustMap` for `POST`/`PUT`/`PATCH`/`DELETE`. `switchMap` calls `xhr.abort()`, which hangs up the phone *after* the server already started charging the card.
2. **Reads = `switchMap`:** Save `switchMap` for search bars, filters, and route params.
3. **Catch Errors *Inside* `exhaustMap`:** If an HTTP error escapes `exhaustMap`, your `submit$` stream dies permanently and the button stops working.
