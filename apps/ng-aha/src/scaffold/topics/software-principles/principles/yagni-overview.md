# YAGNI (You Aren't Gonna Need It) — Quick Overview

> *"The cheapest, fastest, and most reliable components are those that aren't there."* — Gordon Bell

## The Mental Model
Don't pack scuba gear and a sewing machine for a 2-day hotel trip. Pack what you need **this weekend**.

## Core Rules
- **Build for today's ticket**, not next year's imaginary roadmap.
- **Delete dead code:** If a flag, adapter, or helper isn't called anywhere, kill it.
- **Wait for the second (or third) use case** before building a generic framework.
- **Clean code ≠ speculative code:** Still write tests, types, and good boundaries for what you *do* build.

## Classic Trap
> **⚠️ Gotcha:** "Just in case" code almost never matches the real requirements when the future finally arrives—so you pay to maintain it *and* pay to rewrite it.

## The 3-Second Test
Before adding an abstraction or option, ask:
1. Who asked for this *right now*?
2. Is there a real caller for this today?
3. If I delete this, does anything actually break?

If the answer is "nobody / no / nothing"—**you aren't gonna need it.**
