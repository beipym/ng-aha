# Workspace Library Taxonomy (`feature`, `ui`, `data-access`, `utility`, `shell`)

## 1. Mental Model: The Restaurant Kitchen

If your monorepo is a restaurant kitchen, **Library Taxonomy** is why you don't store raw chicken, clean plates, and the cash register in the same drawer:
- **`shell`**: The **maître d'**—greets the customer, routes them to the right table, and wraps the whole experience.
- **`feature`**: The **line cook**—combines ingredients (`data-access`) and plates (`ui`) to deliver a complete dish (smart/container components).
- **`ui`**: The **plating & garnish**—dumb/presentational components. They don't know *where* the food came from; they just look pretty (`@Input()` / `@Output()`).
- **`data-access`**: The **pantry & supply chain**—API calls, NgRx/SignalStore state, models, and caching.
- **`utility`**: The **knives & timers**—pure helper functions (`formatCurrency`, `dateUtils`) with zero framework or business opinions.

---

## 2. Under the Hood: The Dependency Flow

In a healthy Nx workspace, dependencies flow **strictly downward**:

```
  shell  --->  feature  --->  ui
                  |            |
                  v            v
             data-access ---> utility
```

- **`shell`** can import `feature`, `ui`, `data-access`, `utility`.
- **`feature`** can import `ui`, `data-access`, `utility` (never `shell`, and rarely other `feature`s).
- **`ui`** can import `ui` and `utility` (never `data-access` or `feature`!).
- **`data-access`** can import `data-access` and `utility` (never `ui` or `feature`!).
- **`utility`** can only import other `utility` libs.

> **💡 Aha! #1: Why `ui` must NEVER import `data-access`**
> The moment a `ButtonComponent` or `UserCardComponent` injects `AuthService` or `UserStore`, it stops being reusable. You can't use it in another app, you can't easily preview it in Storybook, and your unit tests suddenly need `HttpClientTestingModule`. Keep `ui` pure!

---

## 3. Show, Don't Just Tell: Folder & Naming Convention

```text
libs/
├── checkout/                  # Domain / Scope: "checkout"
│   ├── feature-cart/          # Smart container, routes, orchestrates cart
│   ├── ui-cart-item/          # Pure presentational component
│   └── data-access/           # CartStore, CartApiService, CartItem interface
└── shared/                    # Domain / Scope: "shared"
    ├── ui-button/             # Reusable button across all domains
    └── util-currency/         # Pure pipe/function: formatRial(), formatUsd()
```

> **⚠️ Gotcha: The "God `shared` Library" Anti-Pattern**
> Putting *everything* into one giant `libs/shared` folder defeats the entire purpose of Nx. When someone tweaks `util-currency`, `nx affected` will think *every* app using `shared` needs to rebuild. **Rule:** Keep `shared` split into small, focused libraries (`shared/ui-button`, `shared/util-dates`).

---

## 4. When to Bend the Rules

- **Tiny prototypes:** Don't create 5 libraries for a 2-screen weekend hackathon.
- **Feature-to-Feature:** If `feature-checkout` needs a widget from `feature-user`, don't import `feature-user` directly. Either move the widget to `ui` or compose them in `shell`.

---

## 5. Quick Reference Table

| Library Type | Smart or Dumb? | Can Import | Never Imports |
| :--- | :--- | :--- | :--- |
| **`shell`** | Orchestrator | `feature`, `ui`, `data-access`, `util` | — |
| **`feature`** | Smart (Container) | `ui`, `data-access`, `util` | `shell`, other `feature`s |
| **`ui`** | Dumb (Presentational) | `ui`, `util` | `feature`, `data-access`, `shell` |
| **`data-access`** | State & HTTP | `data-access`, `util` | `ui`, `feature`, `shell` |
| **`utility`** | Pure Functions | `util` | Everything else |
