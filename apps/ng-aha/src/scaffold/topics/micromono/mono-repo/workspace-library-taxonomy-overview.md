# Workspace Library Taxonomy — Quick Overview

> **The 10-Second Mental Model:** Your monorepo is a **restaurant kitchen**. `shell` is the maître d', `feature` is the line cook, `ui` is the plating, `data-access` is the pantry, and `utility` is the knives.

## The 5 Types
- **`shell`:** App entry/routing wrapper.
- **`feature`:** Smart components connecting `data-access` + `ui`.
- **`ui`:** Pure presentational components (`@Input`/`@Output` only).
- **`data-access`:** HTTP services, NgRx/SignalStore, models.
- **`utility`:** Pure helper functions, zero framework/business state.

## Classic Traps
- **⚠️ `ui` importing `data-access`:** Kills reusability and makes Storybook/testing painful.
- **⚠️ One giant `libs/shared`:** Split `shared` into granular libs (`shared/ui-button`, `shared/util-dates`) so `nx affected` stays fast.
