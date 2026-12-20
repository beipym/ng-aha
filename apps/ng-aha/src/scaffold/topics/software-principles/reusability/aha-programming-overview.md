# AHA Programming — Quick Overview

> **The TL;DR:** **A**void **H**asty **A**bstractions. Prefer a little duplication over a bad, premature abstraction.

## The Mental Model
Don't build a 47-function Swiss Army Knife just because you needed a butter knife twice.

## The Playbook
1. **Start simple:** Write the code for the specific case in front of you.
2. **Resist early DRY:** Two things looking similar *today* doesn't mean they'll evolve together *tomorrow*.
3. **Abstract when it's obvious:** Wait until the real shared pattern is clear, then use **composition** instead of a pile of boolean flags.

## Golden Rules
- **💡 Aha!:** Optimize for *ease of change*, not for *fewer lines of code*.
- **⚠️ Gotcha:** If a shared abstraction has 6 boolean props (`isCompact`, `hideHeader`...), **inline it back** into the callers and split it up.
- **Exception:** Still abstract immediately for security, auth, and money math.
