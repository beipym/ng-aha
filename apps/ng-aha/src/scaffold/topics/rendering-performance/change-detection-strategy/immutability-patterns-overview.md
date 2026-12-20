# Immutability Patterns — Quick-Look Cheatsheet

> **The Vibe:** Mutating in-place is an **Etch A Sketch** (same frame, `OnPush` can't tell anything changed). Immutability is a **Polaroid Camera** (snap a new photo, `OnPush` immediately notices).

## The Golden Rule
Change the **reference** of whatever you're updating, using **shallow copies** (`...`). Don't deep-clone!

## Cheat Sheet: Replace This With That
- `arr.push(x)` → `[...arr, x]`
- `arr.splice(i, 1)` → `arr.filter((_, idx) => idx !== i)`
- `arr.sort()` → `[...arr].sort()` or `arr.toSorted()`
- `obj.a = 1` → `{ ...obj, a: 1 }`

## Classic Trap
- **`arr.sort()` and `arr.reverse()` mutate in-place** and return the *same* array reference. `OnPush` will completely ignore them!
