# Signal-Based Data Pipelines — Quick-Look Cheatsheet

> **The Vibe:** A **Smart Excel Spreadsheet**. Raw `signal()`s are input cells; `computed()`s are memoized formulas that only recalculate when their exact inputs change.

## Key Rules
- **Chain `computed()`s** for filtering, sorting, and formatting—zero wasted work.
- **Dynamic tracking:** Signals inside unvisited `if` branches aren't tracked.
- **Keep `computed()` pure:** No `.set()`, no HTTP calls, no side effects.

## Classic Trap
- **Replacing `computed()` with a class method `getTotal()`** in your template—methods re-run on *every* CD cycle; `computed()` caches the answer!
