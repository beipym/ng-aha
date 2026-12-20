# State Management Boundaries (Shared Global Stores vs. Isolated Domain State)

## 1. The Mental Model: The Living Room Fridge vs. Your Desk Drawer

Think of your app's state like stuff in a shared house:
- **Shared Global Store** is the **living room fridge**. Everyone needs milk, butter, and the Wi-Fi password. It makes total sense to keep them in one central place.
- **Isolated Domain / Local State** is **your desk drawer**. Nobody else in the house needs to know how many paperclips you have, or whether your sock drawer is currently open.

If you put your socks in the living room fridge, your roommates will hate you. If you put *every* form input, modal toggle, and feature-specific cache into your global Redux/NgRx/Pinia store, your codebase becomes that fridge.

---

## 2. How It Works Under the Hood

### Shared Global Store (Single Source of Truth)
Global stores (NgRx, Redux, Zustand, Pinia) hold data that multiple unrelated parts of the app read and mutate. They usually rely on immutable updates and selectors so components only re-render when their slice changes.

```ts
// Global Store: Auth & User Preferences (needed everywhere)
interface GlobalState {
  currentUser: User | null;
  theme: 'light' | 'dark';
  featureFlags: Record<string, boolean>;
}
```

### Isolated Domain State (Feature-Scoped)
Domain state lives inside a feature module, route, or component tree (e.g., an Angular `ComponentStore` / SignalStore provided at the route level, or a React Context scoped to `/checkout`). When the user leaves `/checkout`, the state is **garbage collected automatically**.

```ts
// Isolated Domain State: Checkout Wizard (dies when you leave /checkout)
@Injectable() // Provided in CheckoutRoute, NOT root!
export class CheckoutStore {
  private readonly step = signal<1 | 2 | 3>(1);
  private readonly couponCode = signal<string>('');

  readonly canProceed = computed(() => this.step() < 3);

  nextStep() {
    this.step.update((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
  }
}
```

> **💡 Aha! #1: Global State Isn't Just About Sharing—It's About Lifespan**
> Even if two components don't share data, people sometimes put state in a global store just so it *survives navigation*. Be explicit: if you want persistence across routes, that's a **caching/lifespan** decision, not a sharing decision.

---

## 3. Edge Cases, Security & Performance

- **The "God Store" Bottleneck:** Every global action runs through global middleware/reducers. If you dispatch `MOUSE_MOVED` or `INPUT_CHANGED` to a global store, you're paying serialization, DevTools logging, and selector-checking taxes on every keystroke.
- **Stale State Leaks:** If you put a "Selected Invoice ID" in a global store, navigate away, and come back 10 minutes later, the old invoice might still be selected unless you remember to manually dispatch `RESET_INVOICE_STATE`. Isolated domain state resets *for free* on unmount.
- **Circular Dependencies:** When Feature A's global slice imports Feature B's global slice, your bundle splits break and tree-shaking cries.

> **⚠️ Gotcha: Prop Drilling Paranoia**
> Devs often panic the moment they pass a prop 2 levels down and scream *"WE NEED A GLOBAL STORE!"* Relax. Passing props 2–3 levels down is normal, explicit, and easy to refactor. Don't reach for a sledgehammer to hang a picture frame.

---

## 4. When to Use vs. Avoid

- **Put it in Shared Global State when:**
  - It's needed across unrelated routes (Auth user, permissions, shopping cart badge, notifications).
  - It must survive route transitions.
- **Keep it in Isolated Domain / Local State when:**
  - It's tied to a single feature or route (multi-step forms, table filters, pagination, modal open/close).
  - You want automatic cleanup when the user navigates away.

---

## 5. Quick Comparison

| Aspect | Shared Global Store | Isolated Domain State | Local Component State |
| :--- | :--- | :--- | :--- |
| **Lifespan** | Entire app session | Feature / Route lifetime | Single component |
| **Cleanup** | Manual (`reset()` actions) | Automatic on route exit | Automatic on unmount |
| **Coupling** | High (many consumers) | Medium (feature-scoped) | Zero (encapsulated) |
| **Examples** | Auth, Theme, Cart count | Checkout wizard, Data table | Dropdown open, Input text |
