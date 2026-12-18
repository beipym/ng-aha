# Contract Enforcement — Quick Overview

Think of **Design by Contract** as running a strict nightclub:
- **Preconditions** = **The Bouncer** (checked at the door; if you fail, it's *your* fault).
- **Postconditions** = **The Coat-Check Receipt** (guaranteed on the way out; if it's wrong, it's *the club's* fault).
- **Invariants** = **The Laws of Physics** (must hold before and after every public action—e.g., capacity never goes negative).

## The 30-Second Cheatsheet

| Concept | When It Runs | Who's to Blame? |
| :--- | :--- | :--- |
| **Precondition** | Function **entry** | **Caller** |
| **Postcondition** | Function **exit** | **Callee** |
| **Invariant** | **Entry & exit** of public methods | **The Class** |

## Golden Rules
- **Fail fast, blame accurately:** Contracts tell you *who* broke the deal, not just *that* something broke.
- **Keep it O(1) on hot paths:** Don't `isSorted(millionItems)` on every call in production.
- **Guard your boundaries:** Keep preconditions active in production for untrusted inputs (APIs, forms); don't leak internal invariant errors to users.
- **Don't leak mutable references:** Returning `this.items` directly lets callers bypass your invariants behind your back.
