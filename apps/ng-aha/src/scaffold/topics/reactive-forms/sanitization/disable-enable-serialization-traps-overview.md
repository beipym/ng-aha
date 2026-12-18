# Disable/Enable Serialization Traps — Quick Overview

`form.value` acts like an invisible-ink scanner: **it completely omits any `disabled` control**. If you lock a pre-filled field with `control.disable()`, `form.value` will silently drop it from your API payload.

## `form.value` vs. `form.getRawValue()`
```typescript
// username is disabled with value 'payam'
form.value;        // { role: 'admin' }  <-- username vanished!
form.getRawValue(); // { username: 'payam', role: 'admin' } <-- intact!
```

> **💡 Aha!:** `form.getRawValue()` also gives you strict, non-partial TypeScript types (`T` instead of `T | undefined`).
> **⚠️ Gotcha:** Never use `[disabled]` in HTML with Reactive Forms—use `control.disable()` in TS, or `readonly` in HTML if you want it locked *and* validated.
