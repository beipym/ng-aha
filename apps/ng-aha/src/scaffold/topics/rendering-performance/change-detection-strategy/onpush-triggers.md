# Triggers for OnPush Checks: Who's Allowed to Knock on the Door?

## 1. Mental Model First: The VIP Guest List

If an `OnPush` component is a Chill Roommate with a "Do Not Disturb" sign, they aren't *completely* unreachable. They have a **VIP Guest List** of exactly 5 things allowed to knock on their door and wake them up for Change Detection. If you're not on the list, you're talking to a brick wall.

---

## 2. The 5 Official Triggers (Under the Hood)

When any of these happen, Angular marks the `OnPush` component's `LView` as **Dirty** (and walks *up* the tree marking ancestors dirty too, so top-down traversal can actually reach it!):

1. **An `@Input()` reference changes:**
   - The parent passes a new value/reference (`Object.is(old, new) === false`).
   - *Note:* Changing a property *inside* an object doesn't count.
2. **A DOM event fires inside the component or its children:**
   - `(click)`, `(input)`, `(keyup)`, etc., bound in the template.
   - **Important:** `HostListener` events also count!
3. **The `async` pipe emits a new value:**
   - Under the hood, `AsyncPipe` calls `this._ref.markForCheck()` every time the Observable/Promise emits.
4. **Manual `ChangeDetectorRef.markForCheck()` or `detectChanges()`:**
   - `markForCheck()`: Marks this component + all ancestors dirty, waiting for the next CD cycle.
   - `detectChanges()`: Runs CD **synchronously right now** on this component and its children (bypasses waiting for Zone.js).
5. **A Signal read in the template changes (Angular 16+):**
   - Reading `mySignal()` inside an `OnPush` template registers a reactive dependency; when `mySignal.set()` runs, Angular marks that view dirty.

> **💡 Aha! #1: A DOM event in a child wakes up the `OnPush` ancestors too.**
> When you click a button in a deeply nested `OnPush` grandchild, Angular marks the grandchild **and every ancestor up to the root** as dirty. Otherwise, the top-down traversal would get blocked at the parent!

> **💡 Aha! #2: `setTimeout` or `HttpClient.get()` inside an `OnPush` component does NOT trigger it!**
> Zone.js *will* run `ApplicationRef.tick()` after `setTimeout` finishes, **but** your `OnPush` component's `Dirty` flag is still `false`. So Angular walks right past it.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
@Component({
  selector: 'app-counter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p>Count: {{ count }}</p>
    <button (click)="increment()">+1 (Works!)</button>
  `
})
export class CounterComponent implements OnInit {
  count = 0;
  private cdr = inject(ChangeDetectorRef);

  ngOnInit() {
    // ❌ SURPRISE: Zone.js ticks, but OnPush skips this component!
    setTimeout(() => {
      this.count = 99; // UI still shows 0!
    }, 1000);

    // ✅ FIX: Tell Angular this branch is dirty
    setTimeout(() => {
      this.count = 100;
      this.cdr.markForCheck(); // UI updates to 100!
    }, 2000);
  }

  increment() {
    this.count++; // ✅ DOM event in template -> marks dirty automatically!
  }
}
```

> **⚠️ Gotcha: `detectChanges()` vs `markForCheck()`**
> Calling `detectChanges()` inside a tight loop or `ngOnChanges` can cause redundant renders or `NG0100` errors. Use `markForCheck()` 95% of the time; save `detectChanges()` for detached views or synchronous third-party DOM measurements.

---

## 4. Quick Comparison Table

| Trigger | Marks Ancestors? | Runs Immediately? | Common Use Case |
| :--- | :--- | :--- | :--- |
| **`@Input()` ref change** | N/A (Parent is already running) | Next CD tick | Parent-to-child data flow |
| **DOM Event (`(click)`)** | Yes | Yes (via Zone.js) | User interactions |
| **`async` pipe** | Yes (calls `markForCheck()`) | Next CD tick | RxJS streams in templates |
| **`markForCheck()`** | Yes | Next CD tick | `setTimeout`, WebSockets, manual async |
| **`detectChanges()`** | No (local subtree only) | **Immediately (sync)** | Detached views, urgent DOM reads |
