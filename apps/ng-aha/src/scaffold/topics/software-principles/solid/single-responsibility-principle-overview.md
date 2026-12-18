# Single Responsibility Principle (SRP) — Quick Overview

> **The Vibe:** Don't hire one person to be your Chef, Accountant, and Instagram Manager. Give each job to one specialist.

## 🧠 The 10-Second Mental Model
**SRP = One module, one boss (actor).**
It does *not* mean "a class can only have one method." It means **only one stakeholder/reason should be able to force this file to change.**

## 💡 Key "Aha!" Points
- **It's about people, not line count:** A 200-line PDF formatter = 1 responsibility. A 20-line class that calculates tax, calls an API, and sends an email = 3 responsibilities.
- **Testability jackpot:** When logic is separated from HTTP/UI/Email, you can unit-test pure math without mocking the entire universe.

## ⚠️ Classic Gotcha
- **Over-splitting (Ravioli Code):** Don't create `AddTwoNumbersService.ts`. If two things *always* change together for the same reason, keep them together!

## 🆚 Quick Cheat Table
| Pattern | Rule of Thumb |
| :--- | :--- |
| **God Class** ❌ | 1 file, 4 bosses, endless merge conflicts |
| **SRP** ✅ | 1 file = 1 actor / reason to change |
| **Over-engineered** ⚠️ | 14 files just to validate a login form |
