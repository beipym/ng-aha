# Open/Closed Principle (OCP) — Quick Overview

> **The Vibe:** Your laptop has a USB port. You don't solder a new keyboard onto the motherboard—you just plug it in.

## 🧠 The 10-Second Mental Model
**Open for extension, closed for modification.**
Add new features by **adding new code** (plugins, strategies, `multi: true` providers), not by hacking up existing, working code.

## 💡 Key "Aha!" Points
- **Kill the growing `switch`:** If adding a new `type` forces you to edit the same `if/else` block every sprint, you're violating OCP.
- **No heavy OOP required:** A simple `Map<string, StrategyFn>` or Angular `InjectionToken` gives you OCP in 5 lines.

## ⚠️ Classic Gotcha
- **Premature Abstraction:** Don't build a NASA-grade plugin system for 2 simple cases. Wait for the **Rule of Three** (or a known variation point).
- **Prototype Pollution:** If looking up strategies by untrusted user input, use `new Map()` instead of a plain `{}`.

## 🆚 Quick Cheat Table
| Pattern | What Happens When Requirements Grow? |
| :--- | :--- |
| **Hardwired `switch`** ❌ | Open-heart surgery on core code |
| **OCP (Strategy / Plugin)** ✅ | Plug in a new handler, core stays untouched |
