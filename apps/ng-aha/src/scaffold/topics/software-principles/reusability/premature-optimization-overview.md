# Premature Optimization — Quick Overview

> **The TL;DR:** Don't tune the carburetor before you have a car. **Measure first, optimize second.**

## The Mental Model
Drilling holes in a bicycle frame to save 12 grams before you've even attached the pedals.

## The 3-Step Playbook
1. **Make it work** (solve the problem).
2. **Make it right** (clean, readable, maintainable).
3. **Make it fast** (only *after* a profiler proves it's actually slow).

## Golden Rules
- **💡 Aha!:** ~90% of your app's time is spent in ~10% of the code. Optimizing the other 90% just adds bugs for microseconds.
- **⚠️ Gotcha:** Never guess where the bottleneck is—open Chrome DevTools / your profiler first.
- **Exception:** Good architecture isn't premature (e.g., using a `Map` instead of $O(n^2)$ nested loops on large data, or indexing a DB column).
