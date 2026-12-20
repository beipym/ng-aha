# Zoneless Architecture Configuration — Quick-Look Cheatsheet

> **The Vibe:** Taking off the **training wheels**. Lighter bundle, cleaner stack traces, faster boot—just tell Angular when state changes via Signals, `async` pipe, or `markForCheck()`.

## 3-Step Setup
1. Add `provideExperimentalZonelessChangeDetection()` (or `provideZonelessChangeDetection()`) to `app.config.ts`.
2. Remove `"zone.js"` from `angular.json` → `polyfills`.
3. Use **Signals**, `async` pipe, or `cdr.markForCheck()` for all async updates.

## Classic Trap
- **Plain `setTimeout(() => this.x = 1)`** won't update the UI anymore! Use a `signal()` instead.
