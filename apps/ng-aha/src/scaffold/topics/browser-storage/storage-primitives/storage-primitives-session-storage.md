# `sessionStorage` [Core]

`sessionStorage` shares the exact same `Storage` interface as `localStorage` (synchronous, UTF-16 strings, ~5–10 MiB), but differs in **lifecycle and scope**.

### Lifecycle & Scope

- **Per-Tab / Top-Level Browsing Context**: Scoped to a single browser tab/window for the duration of the page session.
- **Survives**: Page reloads (`F5`), navigations within the same origin, and tab crashes/restores.
- **Destroyed**: When the tab or browser window is closed.
- **Tab Duplication & `window.open`**:
  - Duplicating a tab copies `sessionStorage` into the new tab, after which they diverge independently.
  - `window.open(url)` (without `noopener`) historically cloned `sessionStorage` in some engines, though modern specs isolate `noopener` contexts.
- **No Cross-Tab Events**: Because each tab has an isolated `sessionStorage`, the `storage` event does not fire across tabs.
