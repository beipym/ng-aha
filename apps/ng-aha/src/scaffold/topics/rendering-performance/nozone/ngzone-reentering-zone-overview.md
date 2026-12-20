# Re-entering the Zone (`NgZone.run()`) — Quick-Look Cheatsheet

**Mental Model:** Blowing an airhorn to wake Angular up *only* when the finalized UI update actually happens.

## Syntax
```typescript
this.ngZone.runOutsideAngular(() => {
  window.addEventListener('scroll', () => {
    const shouldShow = window.scrollY > 300;
    if (shouldShow !== this.showBackToTop) {
      // ✅ Re-enter ONLY when state actually changes
      this.ngZone.run(() => {
        this.showBackToTop = shouldShow;
      });
    }
  });
});
```

## Quick Rules
- **Guard first:** Never call `ngZone.run()` unconditionally inside a high-frequency event.
- **Signals:** In Zone-based apps, updating a `signal()` outside the zone still needs `ngZone.run()` to schedule a tick.
- **Alternative:** Use `cdr.detectChanges()` if you only want to update the current component and its children.
