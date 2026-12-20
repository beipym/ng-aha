# CQS & CQRS — Pocket Guide

“Is seat B12 free?” reads the chart. “Reserve B12” changes it. Refreshing the page should not count as a second date.

## 1. Know the split

- **CQS = split operations.** Queries return information without changing business state; commands change it. Strict CQS commands don't return values; practical APIs often return a receipt.
- **CQRS = split models.** The write model enforces cancellation rules; the read model gives Angular a sortable order list. One database can serve both. Event sourcing is optional.

```ts
const receipt = await cancelOrder('o-7'); // committedVersion: 8
const row = await getOrderRow('o-7');     // may still show version: 7
```

> **💡 Aha! #1: “Saved” and “visible in this list” aren't the same thing.**
> With an async projection, show that the list is syncing rather than declaring the command failed.

> **⚠️ Gotcha: `canCancel` is a hint, not a permission slip.**
> Recheck authorization and state on the write side. Start with separate models in one store; add async projections only when their payoff earns the extra plumbing.
