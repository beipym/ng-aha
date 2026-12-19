# Interceptor Order & Multi-Provider Chaining — Quick Overview

> **Mental Model:** Interceptors are **Russian nesting dolls**. Request goes **outside-in** (`A -> B -> C -> Network`). Response/Errors come back **inside-out** (`Network -> C -> B -> A`).

## The Golden Order
`[loggingInterceptor, errorToastInterceptor, authInterceptor, cacheInterceptor]`
- **Why?** `authInterceptor` must catch `401` and retry *before* `errorToastInterceptor` sees it and scares the user.

## Key Rules
1. **Functional (`withInterceptors`):** Explicit array order, tree-shakable, uses `inject()`.
2. **Class-Based (`HTTP_INTERCEPTORS`):** Legacy `multi: true` order; watch out for lazy modules splitting the chain.
3. **Short-Circuiting:** Returning `of(new HttpResponse(...))` without calling `next(req)` skips the network and all inner interceptors.
4. **No Interleaving:** If you mix both styles via `withInterceptorsFromDi()`, **all** functional interceptors run before **all** class-based ones.
