# Interceptor Order & Multi-Provider Chaining

## 1. Mental Model: The Russian Nesting Dolls (Onion Layers)

An Angular HTTP interceptor chain is **not** a one-way assembly line—it's a stack of **Russian nesting dolls** (or an onion).

- **On the way OUT (Request):** You open the dolls from outside in: `Interceptor A` -> `Interceptor B` -> `Interceptor C` -> **Network**.
- **On the way BACK (Response / Error):** You close the dolls from inside out: **Network** -> `Interceptor C` -> `Interceptor B` -> `Interceptor A`.

If `Interceptor A` is your **Logging/Error-Toast** interceptor and `Interceptor B` is your **Auth-Refresh** interceptor:
- `A` wraps `B`.
- When a `401` comes back from the network, **`B` catches it first**, refreshes the token, and retries. `A` **never even sees the `401`** unless `B`'s refresh also fails!
- Put them in the wrong order (`B` before `A`), and `A` will pop up a big red *"Unauthorized!"* toast **before** `B` even gets a chance to refresh the token.

---

## 2. How It Works Under the Hood

### Functional Interceptors (`HttpInterceptorFn` — Angular 15+)
Registered in `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`.
- Execution order is **explicit**: array order `[A, B, C]` means `A` runs first on request, `C` runs first on response.
- Tree-shakable, no DI boilerplate (just `inject()`), and easy to reason about.

### Class-Based Interceptors (`HttpInterceptor` — Legacy / `HTTP_INTERCEPTORS`)
Registered via `{ provide: HTTP_INTERCEPTORS, useClass: MyInterceptor, multi: true }`.
- Execution order is **registration order** in the providers array.
- If you have lazy-loaded modules with their own `HttpClientModule`, they can accidentally create **separate** `HTTP_INTERCEPTORS` chains!

> **💡 Aha! #1: Short-Circuiting the Chain**
> An interceptor doesn't *have* to call `next(req)`. If you have a **Cache Interceptor** and it finds a fresh response in memory, it can `return of(new HttpResponse({ body: cachedData, status: 200 }))`. The remaining interceptors and the network are **completely bypassed**.

---

## 3. Show, Don't Just Tell

```typescript
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([
        loggingInterceptor, // 1st on request, LAST on response
        authInterceptor,    // 2nd on request, 2nd on response
        cacheInterceptor,   // 3rd on request, 1st on response (can short-circuit!)
      ])
    )
  ]
};
```

```typescript
// Short-circuiting example:
export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method === 'GET' && cache.has(req.urlWithParams)) {
    // Bypasses network AND never triggers authInterceptor's 401 handler
    return of(new HttpResponse({ status: 200, body: cache.get(req.urlWithParams) }));
  }
  return next(req);
};
```

> **⚠️ Gotcha: Mixing `withInterceptors` and `withInterceptorsFromDi()`**
> If you migrate gradually and use both `withInterceptors([fnA])` and `withInterceptorsFromDi()`, Angular runs **all functional interceptors first**, then all DI class-based interceptors. You cannot interleave them (e.g., `fnA` -> `classB` -> `fnC` is impossible).

---

## 4. Recommended Production Order

1. **Correlation ID / Timing / Logging** (outermost: measures total time including retries).
2. **Global Error / Toast UI** (catches only *unhandled* errors that survived retries).
3. **Auth / Token Refresh** (attaches token, catches `401`, refreshes, retries).
4. **Retry / Backoff** (retries `503`/`504` network blips).
5. **Caching** (innermost: short-circuits before hitting the network).

---

## 5. Quick Comparison

| Feature | `HttpInterceptorFn` (`withInterceptors`) | Class-Based (`HTTP_INTERCEPTORS`) |
| :--- | :--- | :--- |
| **Order Control** | Explicit array order `[A, B, C]` | Implicit `multi: true` provider order |
| **Tree-Shaking** | ✅ Yes | ❌ No |
| **DI Access** | `inject()` inside function | Constructor injection |
| **Lazy Module Pitfall** | ✅ None (app-wide) | ⚠️ `HttpClientModule` in lazy modules splits chains |
| **Mixing Both** | Functional always run before DI classes | DI classes always run after functional |
