# CSS & Style Encapsulation — Quick Overview

> **Mental Model:** Global CSS = warehouse with no walls. CSS Modules = drywall. Shadow DOM = concrete bunker. Design Tokens = shared water/power pipes.

## The Cheat Sheet
- **CSS Modules / Angular `Emulated`:** Scopes classes at build time (`.card[_ngcontent-123]`). Great default.
- **Shadow DOM:** Browser-enforced wall. Global Tailwind/Bootstrap classes **cannot** get in.
- **Design Tokens (`--color-primary`):** Inherit right through Shadow DOM!

## Rules of Thumb
- **💡 Aha!** CSS classes don't pierce Shadow DOM, but **CSS Custom Properties (`--var`) do**. Use tokens as your Host-to-Remote styling contract.
- **⚠️ Gotcha:** Inside Shadow DOM, `:root` doesn't match—use `:host` instead. And watch out for tooltips/modals appended to `document.body` escaping your scoped styles!
