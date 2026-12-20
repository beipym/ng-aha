# Default vs. OnPush — Quick-Look Cheatsheet

> **The Vibe:** `Default` is a **Helicopter Parent** who inspects every room in the house whenever someone sneezes. `OnPush` is a **Chill Roommate** with a "Do Not Disturb" sign—they only wake up when something actually concerns them.

## The 3-Second Rules
- **`Default`:** Runs on *every* Zone.js tick (clicks, timers, HTTP, `mousemove`). Walks the **entire** component tree.
- **`OnPush`:** Skips the component **and its entire subtree** unless its `LView` is marked `Dirty`.
- **How Angular checks bindings:** Shallow `Object.is(old, new)` (basically `===`). **Never** deep equality.

## Classic Traps
- **Mutating an `@Input()` object in-place** (`user.name = 'Bob'`) → `OnPush` ignores it because the reference didn't change.
- **Clean `OnPush` parent + `Default` child** → The `Default` child is **also skipped**! You can't inspect a room if the hallway door is locked.

## When to Use What
- **`OnPush`:** 99% of your components (especially with Signals, `async` pipe, or immutable state).
- **`Default`:** Quick prototypes or wrapping gnarly legacy libs that mutate state behind your back.
