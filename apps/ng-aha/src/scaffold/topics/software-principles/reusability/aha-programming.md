# AHA Programming: Avoid Hasty Abstractions

## 1. The Mental Model: The "Swiss Army Knife" Trap

Imagine you need to butter a piece of toast.
- **WET (Write Everything Twice):** You keep 14 separate butter knives in 14 different rooms. Exhausting.
- **DRY (Don't Repeat Yourself) taken too far:** You invent a **47-function Swiss Army Knife** with a butter spreader, a chainsaw, a corkscrew, and a laser pointer—just because "spreading" and "cutting" both involve a handle. Now every time you want toast, you have to read a 12-page manual and pass `{ mode: 'toast', isSoftButter: true }`.
- **AHA (Avoid Hasty Abstractions):** Coined by Kent C. Dodds. You use a normal butter knife. When you *actually* need a steak knife later, you see if they belong in the same cutlery tray—**after** you've seen how you actually use both.

---

## 2. How It Actually Works Under the Hood

AHA isn't anti-abstraction; it's **anti-premature-abstraction**. It sits right between **WET** (mindless copy-paste) and **strict DRY** (obsessive deduplication).

The core insight: **You don't know the right abstraction until you've seen the code evolve in the wild.**

When you abstract too early:
1. You create a shared component/function with a rigid API.
2. A new requirement arrives that *almost* fits.
3. Instead of splitting it, you add a boolean flag (`isCompact`, `hideHeader`, `useLegacyMode`).
4. Six months later, your "clean" shared abstraction is a 400-line `if/else` monster that nobody dares to touch.

> **💡 Aha! #1: Optimize for *change*, not for *line count*.**
> Fewer lines of code does NOT automatically mean cleaner code. If 20 lines of duplicated, dead-simple code are easier to delete or modify than 10 lines of a tangled abstraction, the duplication wins.

---

## 3. Edge Cases, Traps & Performance/Security Implications

### When to Embrace AHA (Wait Before Abstracting)
- **UI Components:** Two cards look identical today (`UserCard` and `ProductCard`). Tomorrow `ProductCard` gets a "Add to Cart" button and a discount badge, while `UserCard` gets an "Online" dot. Keep them separate until their shared behavior is undeniable.
- **API / Data Fetching Hooks:** Don't build a mega-generic `useFetchEverything(endpoint, options)` on day one.

### When to Skip AHA (Abstract Immediately)
- **Security & Auth:** Never duplicate token validation, RBAC checks, or input sanitization. A hasty abstraction is better than an unpatched security hole in 3 places.
- **Business-Critical Calculations:** Billing, taxes, or permissions—keep a single source of truth.

> **⚠️ Gotcha: The Sunk Cost Fallacy of Abstractions**
> Once someone spends 2 hours building a "reusable" abstraction, nobody wants to delete it. So the team keeps bolting on props and flags forever. If an abstraction starts hurting, **inline it back into the callers** and start fresh!

### Performance & Maintenance
- **Bundle Size & Tree-Shaking:** A bloated "do-everything" component bundles dead code for every caller. Smaller, focused components tree-shake cleanly.
- **Cognitive Load:** Reading a hasty abstraction requires jumping across files and mentally evaluating 8 boolean flags.

---

## 4. Show, Don't Just Tell: The Hasty Abstraction Gone Wrong

```tsx
// ❌ Hasty Abstraction: "Hey, both modals have a title and a button!"
function UniversalModal({
  title,
  isDeleteModal,
  isFormModal,
  onConfirm,
  onSubmitForm,
  confirmText = 'OK',
  hideCancelButton = false,
}: ModalProps) {
  return (
    <div className="modal">
      <h2>{title}</h2>
      {isFormModal && <form onSubmit={onSubmitForm}>...</form>}
      {isDeleteModal && <p className="danger">Are you sure?</p>}
      {!hideCancelButton && <button>Cancel</button>}
      <button onClick={isFormModal ? undefined : onConfirm}>{confirmText}</button>
    </div>
  );
}
// Output: A fragile monster where changing DeleteModal risks breaking FormModal.
```

Now, the **AHA** way:

```tsx
// ✅ AHA: Share only the genuinely identical shell, keep the behavior separate!
function ModalShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="modal">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

// Each modal owns its own logic—zero boolean flags!
function DeleteModal({ onConfirm }: { onConfirm: () => void }) {
  return (
    <ModalShell title="Delete Item">
      <p className="danger">Are you sure?</p>
      <button onClick={onConfirm}>Delete</button>
    </ModalShell>
  );
}
```

> **💡 Aha! #2: Composition beats configuration.**
> Instead of passing 10 boolean props into one giant function/component, compose small, dumb building blocks (like `ModalShell`) and let each caller own its own logic.

---

## 5. Quick Comparison: WET vs. DRY vs. AHA

| Philosophy | Motto | Main Risk | Best For |
| :--- | :--- | :--- | :--- |
| **WET** (Write Everything Twice) | "Copy-paste is my cardio." | Bug fixes missed in 5 places | Quick prototypes / throwaway scripts |
| **DRY** (Don't Repeat Yourself) | "Zero duplication, ever!" | Hasty, coupled, flag-ridden monsters | Security, auth, core business math |
| **AHA** (Avoid Hasty Abstractions) | "Duplicate until the real pattern emerges." | Slight temporary duplication | **Most real-world app & UI code** |
