# Pending States & UX Coordination — Quick Overview

> **The Analogy:** The elevator door. While it's checking if someone is still walking in (`PENDING`), keep the "Go" button disabled and show a status light.

## The Cheat Sheet
- **The Trap:** When `status === 'PENDING'`, `form.valid` is `false` **AND** `form.invalid` is `false`.
- **Submit Button Rule:** Always use `[disabled]="form.invalid || form.pending"` (or `!form.valid`).
- **Spinners:** Show `@if (control.pending)` next to the input. Add a 200ms CSS `animation-delay` so fast 40ms APIs don't flicker.
- **Fast Enter Key:** If `onSubmit()` fires while `PENDING`, subscribe to `form.statusChanges.pipe(filter(s => s !== 'PENDING'), take(1))` before submitting.
