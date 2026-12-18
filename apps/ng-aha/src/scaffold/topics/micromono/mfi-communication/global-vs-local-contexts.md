# Global vs. Local Contexts (Routing, Auth Sessions, Theme Tokens)

## 1. The Mental Model: The City Power Grid vs. A Camping Generator

- **Global Context** is the **city power grid**. Every house (component) plugs into the same voltage, frequency, and billing account. You don't wire a separate power plant for your toaster.
- **Local Context** is a **camping generator** (or a dimmer switch in one room). You override the defaults *just* for this tent—maybe this specific widget needs a dark-mode card inside a light-mode page, or a sub-router handles its own nested tabs.

---

## 2. How It Works Under the Hood

Context (React `createContext`, Angular Dependency Injection `InjectionToken` / `providedIn`, Vue `provide/inject`) lets you pass data down a subtree without threading it through every intermediate component.

### 1. Auth Sessions (Almost Always Global)
Your auth token and current user belong at the root. Why? Because API interceptors, route guards, and the navbar all need to agree on *who* is logged in.

```ts
// Angular DI: Root-level singleton
export const AUTH_CONTEXT = new InjectionToken<AuthSession>('AUTH_CONTEXT', {
  providedIn: 'root',
  factory: () => new AuthSessionService()
});
```

### 2. Theme Tokens (Global Default + Local Override!)
Themes are the classic **hybrid** case. You set light/dark mode globally, but a marketing banner or code-editor widget might override it locally.

```tsx
// React: Global Theme + Local Override
const ThemeContext = createContext<'light' | 'dark'>('light');

function App() {
  return (
    <ThemeContext.Provider value="light">
      <Header /> {/* Sees 'light' */}
      <ThemeContext.Provider value="dark">
        <CodeEditorWidget /> {/* Sees 'dark'! */}
      </ThemeContext.Provider>
    </ThemeContext.Provider>
  );
}
```

### 3. Routing (Global Shell + Local Sub-Contexts)
The top-level router owns the browser URL, but **nested routes** act as local contexts. A `/dashboard/users/:id` component shouldn't parse `window.location.pathname` manually—it reads `:id` from its local route context.

> **💡 Aha! #1: Context Is Dependency Injection, Not State Management**
> Context just *transports* a value down a tree. If you put a giant object `{ user, theme, notifications }` into one global Context and update `notifications`, **every single consumer** of that Context re-renders—even the ones that only cared about `theme`. Split your contexts!

---

## 3. Edge Cases, Security & Performance

- **Re-render Storms (React):** Passing a new object literal `<Ctx.Provider value={{ user, login }}>` on every render forces all consumers to re-render. Memoize the value or split state and dispatch into separate contexts.
- **Shadowing Confusion (Angular DI / React):** If a child component provides its own `AUTH_CONTEXT` or `ThemeContext`, everything below it gets the local one. Great for theming; *catastrophic* if you accidentally re-provide a singleton service in a lazy-loaded module and end up with two different `AuthService` instances!
- **SSR & Hydration:** Global contexts (especially Theme and Auth) must match between server and client on first paint, or you'll get the dreaded "flash of wrong theme" (FOWT) or hydration mismatch errors.

> **⚠️ Gotcha: The Accidental Duplicate Singleton**
> In Angular, putting a root service in a feature module's `providers: [AuthService]` array creates a **second, isolated instance** for that feature. Suddenly, logging in on the main page doesn't log you in inside that feature. Keep singletons in `providedIn: 'root'`.

---

## 4. When to Use vs. Avoid

- **Use Global Context for:** Auth sessions, i18n/locale, top-level router, global theme tokens.
- **Use Local Context for:** Sub-theme overrides (e.g., dark sidebar in light app), compound components (`<Tabs>` + `<TabPanel>`), nested route params.
- **Avoid Context for:** High-frequency updates (mouse coordinates, 60fps animations, fast-typing form inputs).

---

## 5. Quick Comparison

| Domain | Typical Scope | Why? | Watch Out For |
| :--- | :--- | :--- | :--- |
| **Auth Session** | Global (Root) | Route guards, interceptors & UI must agree | Accidental duplicate instances in lazy modules |
| **Theme Tokens** | Global + Local Override | App-wide default, but widgets can invert | Flash of wrong theme on SSR |
| **Routing** | Global Shell + Local Params | URL is global; `:id` params are route-local | Parsing `window.location` manually |
