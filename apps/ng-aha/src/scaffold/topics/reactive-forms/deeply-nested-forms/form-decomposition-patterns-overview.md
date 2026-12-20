# Form Decomposition Patterns — Quick Overview

> **The Analogy:** `[formGroup]` input is handing a child component a specific wrench. `ControlContainer` is letting the child reach into the parent's open toolbox.

## The Cheat Sheet
- **`[formGroup]` Input:** Explicit, 100% type-safe, reusable anywhere. Best for shared sub-forms (e.g., `<app-address-form [group]="..." />`).
- **`ControlContainer` (`viewProviders`):** Zero `@Input()` boilerplate; child just uses `formControlName` directly. Best for splitting one giant form into sections.
- **Rule of Thumb:** Default to `[formGroup]` inputs for type safety; use `ControlContainer` only when prop-drilling gets annoying.
