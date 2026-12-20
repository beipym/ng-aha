# Interface Segregation Principle (ISP) — Quick Overview

> **The Vibe:** Don't force someone who just wants to watch football to buy a 400-channel cable bundle.

## 🧠 The 10-Second Mental Model
**No client should be forced to depend on methods it does not use.**
Split fat interfaces into small, focused, role-specific ones.

## 💡 Key "Aha!" Points
- **ISP prevents LSP violations:** Fat interfaces force classes like `BasicPrinter` to throw `NotImplementedError` on `fax()`. Split the interface and nobody has to lie.
- **Least Privilege for code:** Passing a slim `ReadOnlyUser` interface instead of a `MegaUserService` stops components from calling methods they shouldn't touch.

## ⚠️ Classic Gotcha
- **One-method-per-interface madness:** Don't split a cohesive `Repository` into 4 separate interfaces unless different callers actually use them separately. Segregate by **client need**, not method count.

## 🆚 Quick Cheat Table
| Pattern | Verdict |
| :--- | :--- |
| `MegaService` with 20 methods, caller uses 2 | ❌ ISP Violation |
| Slim `Printer` + `Scanner` interfaces | ✅ ISP Honored |
