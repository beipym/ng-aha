# Multi-Layer Defensive Barriers — Quick Overview

> **Mental Model:** **Swiss Cheese Model**—every layer has holes, so stack three slices (UI + RxJS + Server) so the holes never line up.

## The 3-Layer Stack
1. **UI (`[disabled]="isSubmitting()"`):** Good UX, stops 95% of clicks, but can be bypassed by same-frame clicks or DevTools.
2. **Stream (`exhaustMap`):** Drops rapid clicks in JS before Angular even updates the DOM.
3. **Server (`Idempotency-Key` + DB Constraint):** The only layer that survives F5 reloads, multiple tabs, and network retries.

> **Quick Tip:** Never use `debounceTime` on a submit button—it just makes the button feel laggy and doesn't lock while the API is in flight.
