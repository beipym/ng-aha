# `NgZone.runOutsideAngular()` — Quick-Look Cheatsheet

**Mental Model:** Sneaking past an airport security guard who re-scans the whole terminal every time someone taps their foot.

## Syntax
```typescript
private ngZone = inject(NgZone);

ngOnInit() {
  this.ngZone.runOutsideAngular(() => {
    window.addEventListener('scroll', () => {
      // High-frequency work, ZERO Angular Change Detection
    });
  });
}
```

## The Rules
- **Wrap the registration**, not just the callback body.
- **Direct DOM / Canvas / 3rd-party libs** (D3, Three.js, Chart.js) love this.
- **Template bindings (`{{ prop }}`) won't update** while outside the zone.
- **Still clean up listeners** (`DestroyRef` / `removeEventListener`) to avoid leaks.
