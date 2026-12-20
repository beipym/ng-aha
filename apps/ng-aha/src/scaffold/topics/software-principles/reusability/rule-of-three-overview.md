# Rule of Three — Quick Overview

> **The TL;DR:** Write it once. Copy-paste it twice (and wince). Refactor on the **third** time.

## The Mental Model
One stray Allen wrench on the counter is fine. Two is quirky. Three means it's time to buy a drawer organizer.

## The 3-Step Playbook
1. **1st time:** Just write the code. Don't be a hero.
2. **2nd time:** Copy-paste it. Feel a tiny pang of guilt. Ship it anyway.
3. **3rd time:** Now you actually know what varies and what doesn't. Extract the shared abstraction.

## Golden Rules
- **💡 Aha!:** Duplication is cheaper than the *wrong* abstraction.
- **⚠️ Gotcha:** Don't merge **coincidental duplication** (e.g., `OrderTimeout` and `SessionTimeout` both being `30m`—they'll diverge later).
- **Exception:** Abstract on **1** for security, auth, or money math. Never copy-paste a permission check!
