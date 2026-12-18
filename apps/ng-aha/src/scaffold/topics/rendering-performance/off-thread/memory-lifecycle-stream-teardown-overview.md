# Memory Lifecycle & Stream Teardown — Quick-Look Cheatsheet

**Mental Model:** Checking out of a hotel without returning the keycard or turning off the faucet = zombie DOM nodes hoarding RAM.

## The Modern Teardown Toolkit
```typescript
export class MyComponent {
  private destroyRef = inject(DestroyRef);

  constructor() {
    // 1. Inside constructor: no args needed
    interval(1000).pipe(takeUntilDestroyed()).subscribe();
  }

  ngOnInit() {
    // 2. Outside constructor: pass DestroyRef
    this.data$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();

    // 3. Non-RxJS cleanup (timers, listeners, 3rd-party libs)
    this.destroyRef.onDestroy(() => this.chart.destroy());
  }
}
```

## Quick Rules
- **`async` pipe & `toSignal()`** auto-unsubscribe—no `takeUntilDestroyed()` needed.
- **Unbounded caches:** Use `WeakMap` or max-size eviction.
- **Detached DOM:** Never store `ElementRef` / DOM nodes in long-lived singleton services.
