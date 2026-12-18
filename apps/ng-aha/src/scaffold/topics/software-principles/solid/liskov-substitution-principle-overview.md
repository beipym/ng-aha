# Liskov Substitution Principle (LSP) — Quick Overview

> **The Vibe:** If it looks like a duck and quacks like a duck, **don't** throw `NotImplementedError` when someone puts it in a pond.

## 🧠 The 10-Second Mental Model
**Subtypes must be 100% swappable for their parent type without breaking the caller.**
If you have to add `if (x instanceof SpecialChild)` or catch surprise `UnsupportedError`s, you broke LSP.

## 💡 Key "Aha!" Points
- **TypeScript won't save you:** TS checks *types*, not *behavior*. A `ReadOnlyRepo` that implements `Repo.save()` by throwing an error compiles fine—and explodes at runtime.
- **Math ≠ Code:** A `Square` is a `Rectangle` in geometry, but in mutable code it breaks `Rectangle`'s contract (changing `width` shouldn't secretly change `height`).

## ⚠️ Classic Gotcha
- **Overriding with `throw` or a silent no-op:** If a child can't fulfill the parent's contract, **don't inherit from it**. Split the interface or use composition.

## 🆚 Quick Cheat Table
| Code Smell | Verdict |
| :--- | :--- |
| `throw new Error('Not supported')` in a subclass | ❌ LSP Violation |
| `if (item instanceof SubType)` in caller | ❌ LSP Violation |
| Subtype honors every promise of parent | ✅ LSP Honored |
