# Multi-App Router Coordination (Host-to-Remote Path Delegation)

## 1. The Mental Model: The Airport Customs Desk vs. Domestic Gates

Think of your **Host (Shell) App** as the **international airport customs desk**, and each **Remote (Micro-Frontend)** as a **domestic terminal**.

When a passenger (the URL `/billing/invoices/42`) arrives, Customs (the Host Router) only looks at the prefix `/billing/*`. It doesn't care what gate `invoices/42` is—it stamps the passport and waves the passenger into Terminal B (the Billing Remote). From there, Terminal B's own signage (the Remote Router) takes over and guides them to `invoices/42`.

If Customs tries to micromanage every gate inside Terminal B, or Terminal B tries to rewrite the airport's main highway signs, chaos ensues.

---

## 2. How It Works Under the Hood

In a micro-frontend architecture, you have **one browser URL bar** (`window.location.pathname`), but potentially **multiple independent routers** (e.g., an Angular Shell + a React Remote, or two Angular apps).

### Prefix Delegation (The Cleanest Pattern)
The Host reserves a path prefix using a wildcard or child route, and delegates everything underneath it to the Remote:

```ts
// Host (Shell) Routes
export const HOST_ROUTES: Routes = [
  { path: '', component: HomeComponent },
  // Host owns '/billing' prefix, Remote owns everything after it
  {
    path: 'billing',
    loadChildren: () =>
      loadRemoteModule('billing-mfe', './Routes').then((m) => m.BILLING_ROUTES),
  },
  // Fallback for unknown Host routes
  { path: '**', component: NotFoundComponent }
];
```

### Cross-Framework Delegation (Angular Host -> React/Vue Remote)
When the Remote isn't Angular, the Host mounts a wrapper component at `billing/**` and passes the sub-path (or lets the Remote's router read `basename="/billing"`):

```tsx
// Inside a React Remote mounted at /billing/*
<BrowserRouter basename="/billing">
  <Routes>
    <Route path="/" element={<BillingDashboard />} />
    <Route path="/invoices/:id" element={<InvoiceDetail />} />
  </Routes>
</BrowserRouter>
```

> **💡 Aha! #1: There Can Only Be One Captain of `window.history`**
> If both the Host router and a Remote router listen to `popstate` and call `history.pushState` without a shared `basename` or coordination, clicking the Back button triggers **both** routers simultaneously—leading to double-navigations or infinite redirect loops.

---

## 3. Edge Cases, Security & Performance

- **The `**` Wildcard Trap:** If the Host's `path: '**'` (404) route is evaluated before the Remote's routes finish loading, or if a Remote has its own `**` route, the user might see a Host 404 inside a Remote—or worse, a Remote 404 swallowing a Host route.
- **Base HREF (`<base href="/">`) Collisions:** Angular's router relies heavily on `<base href>`. If a Remote sets its own `<base href="/billing/">` in its `index.html`, it won't hurt when federated (since only `remoteEntry.js` is loaded), *unless* it's loaded via an iframe.
- **Auth Guard Timing:** Always run authentication/authorization guards at the **Host** level before lazy-loading the Remote's bundle. Don't download 400KB of `/admin` JS just to redirect an unauthenticated user to `/login`.

> **⚠️ Gotcha: Hardcoded Absolute Links in Remotes**
> If a Remote does `router.navigate(['/invoices/42'])` instead of `router.navigate(['invoices/42'], { relativeTo: this.route })` (or respecting `basename="/billing"`), it will yank the user out of `/billing/invoices/42` to `/invoices/42`—which hits the Host's 404 page!

---

## 4. When to Use vs. Avoid

- **Use Host-to-Remote Delegation when:**
  - Teams own distinct vertical domains (`/billing`, `/analytics`, `/settings`) deployed independently.
  - You're migrating a legacy app (e.g., AngularJS/React) piece-by-piece into a new Shell.
- **Avoid it when:**
  - Two Remotes need to be visible on the *same* screen simultaneously and both try to control the URL. (In that case, use URL query params or in-memory state for the secondary widget.)

---

## 5. Quick Comparison

| Strategy | URL Control | Coupling | Best For |
| :--- | :--- | :--- | :--- |
| **Same-Framework `loadChildren`** | Single shared Router | Low-Medium | Angular Host + Angular Remotes |
| **`basename` Prefix Delegation** | Host owns prefix; Remote owns suffix | Low | Angular Host + React/Vue Remotes |
| **Event-Driven URL Sync** | Host owns `history`; Remotes emit nav events | Very Low | Strict isolation / mixed-stack MFEs |
