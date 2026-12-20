# Global vs. Local Contexts — Quick Overview

> **Mental Model:** The city power grid (Global Context) vs. a camping generator (Local Context override).

## The Cheat Sheet

### 1. Auth Sessions -> **Global**
- Root singleton. Guards, API interceptors, and UI must all agree on who's logged in.

### 2. Theme Tokens -> **Global + Local Override**
- Global default at root, but nested providers can invert a specific widget (e.g., a dark code editor inside a light page).

### 3. Routing -> **Global Shell + Local Params**
- Top-level router owns the URL; nested routes provide local `:id` params to their subtree.

## Rules of Thumb
- **💡 Aha!** Context is **transport (DI)**, not state management. Split contexts so updating `notifications` doesn't re-render `theme` consumers.
- **⚠️ Gotcha:** Never re-provide a root singleton (like `AuthService`) in a lazy-loaded module—you'll create two separate instances!
