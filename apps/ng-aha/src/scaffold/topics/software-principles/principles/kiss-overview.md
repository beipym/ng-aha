# KISS (Keep It Simple, Stupid) — Quick Overview

> *"If you can't explain your code to a tired teammate at 4:55 PM on a Friday, it's too complex."*

## The Mental Model
Don't bring a 47-function Swiss Army knife to chop an onion. Bring a **chef's knife**.

## Core Rules
- **Solve today's problem**, not the imaginary 2029 enterprise edition.
- **Boring > Clever:** Early returns and plain `if`s beat nested ternaries and "look how smart I am" one-liners.
- **Simple ≠ Short:** 5 clear lines beat 1 cryptic line.
- **Rule of Three:** Don't build a shared abstraction until you've needed it 3 times.

## Classic Trap
> **⚠️ Gotcha:** Duplicating 10 lines of code is *way* cheaper than maintaining the wrong abstraction with 6 boolean flags.

## The 3-Second Test
Before you commit, ask:
1. Can a junior dev understand this without asking me?
2. Did I add any layer "just in case"?
3. If this breaks in production, can I find the bug in 2 minutes?

If not—**subtract until it hurts, then stop.**
