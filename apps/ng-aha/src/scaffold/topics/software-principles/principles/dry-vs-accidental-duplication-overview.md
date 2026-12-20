# DRY vs. Accidental Duplication — Quick Overview

> *"Copy-paste is a sin; premature abstraction is a felony."*

## The Mental Model
Two strangers wearing the same blue hoodie aren't the same person. Don't handcuff them together.

## Core Rules
- **DRY = Single Source of Knowledge**, *not* "never write two similar lines."
- **Ask the magic question:** *"If A's business rule changes, MUST B change too?"*
  - **Yes** → Extract it (True DRY).
  - **No** → Keep them separate (Accidental Duplication).
- **Rule of Three:** Write it once, copy it twice, abstract on the third *only if* they share the same reason to change.
- **Keep tests DAMP:** Descriptive > DRY in unit tests.

## Classic Trap
> **⚠️ Gotcha:** The moment your shared helper needs a boolean flag (`isUser`, `isProduct`, `skipValidation`) to handle differences, you didn't apply DRY—you coupled two unrelated things.

## The 3-Second Test
Before extracting a shared helper:
1. Do these two places represent the **exact same business rule**?
2. Can I name the helper cleanly without `And` or `Or`?
3. Does it need zero boolean flags?

If not—**let it duplicate.**
