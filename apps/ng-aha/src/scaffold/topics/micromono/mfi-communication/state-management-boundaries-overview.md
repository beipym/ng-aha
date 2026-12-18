# State Management Boundaries — Quick Overview

> **Mental Model:** The living room fridge (Global Store) vs. your desk drawer (Isolated Domain State). Don't put your socks in the fridge.

## The Cheat Sheet

### 1. Shared Global Store
- **What goes here:** Auth session, user permissions, theme, cart count, feature flags.
- **Lifespan:** Entire app session (must be manually reset on logout/change).

### 2. Isolated Domain State
- **What goes here:** Checkout wizard, complex table filters, feature-specific caches.
- **Lifespan:** Scoped to a route or feature module—**auto-cleans up** when you navigate away.

## Rules of Thumb
- **💡 Aha!** Global state is a **lifespan** decision as much as a **sharing** decision.
- **⚠️ Gotcha:** Putting `INPUT_CHANGED` or `MODAL_OPEN` in a global store causes unnecessary selector checks and stale state bugs.
- **Rule:** Start local -> lift to domain/route -> promote to global *only* when truly needed app-wide.
