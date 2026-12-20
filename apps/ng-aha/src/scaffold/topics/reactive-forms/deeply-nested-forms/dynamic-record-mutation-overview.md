# Dynamic Record Mutation — Quick Overview

> **The Analogy:** A train with detachable cars. Use the official coupling tools (`push`, `removeAt`, `setControl`)—never weld cars onto `controls[]` by hand.

## The Cheat Sheet
- **Add / Remove:** `arr.push(ctrl)`, `arr.insert(i, ctrl)`, `arr.removeAt(i)`, `arr.clear()`.
- **Never mutate `arr.controls` directly:** It skips parent linking and validation updates.
- **Swapping:** Use `arr.setControl(i, b, { emitEvent: false })` then `arr.setControl(j, a)`.
- **Template Tracking:** Use `@for (ctrl of arr.controls; track ctrl)` instead of `track $index` so swapping/removing doesn't nuke input focus.
- **`patchValue()` Trap:** `patchValue` won't grow or shrink a `FormArray`—resize it manually first.
