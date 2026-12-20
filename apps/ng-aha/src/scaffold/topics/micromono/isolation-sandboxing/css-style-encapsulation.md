# CSS & Style Encapsulation (CSS Modules, Shadow DOM, Design Tokens)

## 1. The Mental Model: Apartments with Soundproof Walls + Shared Utilities

Imagine an apartment building:
- **Global CSS (No Encapsulation)** is living in a warehouse with **no walls**. If your neighbor blasts death metal (`.btn { background: hotpink !important; }`), everyone suffers.
- **CSS Modules / Angular Emulated Encapsulation** is **drywall**. Each apartment gets its own scoped class names (`.btn_x8f2a`), so your styles don't accidentally leak into your neighbor's unit.
- **Shadow DOM** is **concrete soundproof bunkers**. Nothing gets out, and *almost* nothing gets in.
- **Design Tokens (CSS Custom Properties)** are the **building's shared water & electricity**. Even in a concrete bunker, you still want the same brand colors (`--color-primary`) and spacing (`--space-md`) flowing through the pipes.

---

## 2. How It Works Under the Hood

### 1. CSS Modules / Angular `ViewEncapsulation.Emulated`
At build time, the compiler rewrites your selectors so they only match elements in your component:
```css
/* You write: */
.card { border: 1px solid var(--border-color); }

/* Angular compiles to: */
.card[_ngcontent-ng-c123] { border: 1px solid var(--border-color); }
```

### 2. Shadow DOM (`ViewEncapsulation.ShadowDom`)
The browser creates a real `#shadow-root` boundary. Styles inside are **strictly** isolated—global Bootstrap or Tailwind classes *will not* pierce into a Shadow DOM!

```ts
@Component({
  selector: 'mfe-widget',
  encapsulation: ViewEncapsulation.ShadowDom,
  styles: [`
    /* Only affects this widget, immune to Host's global CSS */
    :host { display: block; color: var(--text-primary, #111); }
  `]
})
export class MfeWidgetComponent {}
```

### 3. Design Tokens (The Bridge)
CSS Custom Properties (`--var`) **do** pierce Shadow DOM boundaries! That's how a Host app themes isolated Remotes without leaking raw CSS classes.

> **💡 Aha! #1: CSS Variables Pierce Shadow DOM, Classes Don't**
> If you put a Tailwind class like `bg-blue-500` on an element inside a Shadow DOM, it won't work because the Tailwind stylesheet lives in the Light DOM. **Design Tokens (`--brand-primary`)** *do* inherit right through the Shadow Root wall.

---

## 3. Edge Cases, Security & Performance

- **The Modal / Portal Trap:** If a component inside a Shadow DOM opens a `<dialog>` or appends a tooltip to `document.body`, that tooltip just **escaped** the Shadow DOM! Its scoped styles won't apply anymore.
- **Duplicate Font/Reset Loading:** If 4 Remotes each use Shadow DOM and each imports `normalize.css` + `@font-face`, you're duplicating styles in memory 4 times. Keep `@font-face` in the Host's Light DOM (fonts inherit into Shadow DOM).
- **Specificity Wars:** Never use `!important` to "fix" a style leak—you're just escalating an arms race.

> **⚠️ Gotcha: `:root` Doesn't Match Inside Shadow DOM**
> If your Design Tokens are defined on `:root` in the Host, they inherit into Shadow DOM. *However*, if a Remote defines its own `:root { --color: red; }` inside a Shadow DOM, `:root` doesn't match anything there—use `:host` instead!

---

## 4. When to Use vs. Avoid

- **CSS Modules / Angular Emulated:** Default choice for 90% of apps—great isolation, zero Shadow DOM headaches.
- **Shadow DOM:** Best for **third-party embeddable widgets** or **multi-framework MFEs** where the Host might have aggressive global CSS resets.
- **Design Tokens:** Always! Use them as the contract between Host and Remotes.

---

## 5. Quick Comparison

| Mechanism | Isolation Level | Global CSS Leaks In? | CSS Vars (`--token`) Work? |
| :--- | :--- | :--- | :--- |
| **Global CSS** | None | Yes | Yes |
| **CSS Modules / Emulated** | Build-time (scoped classes) | Yes (element selectors like `h1`) | Yes |
| **Shadow DOM** | Browser-enforced boundary | **No** | **Yes** (inheritable) |
