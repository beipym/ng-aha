# Decoupled Event Orchestration — Quick Overview

> **Mental Model:** The office intercom. You yell *"Printer's on fire!"* and walk away. Whoever cares reacts; you don't know who's listening.

## The Cheat Sheet

### 1. `CustomEvent` (DOM Megaphone)
```js
// Emit (escapes Shadow DOM with composed: true)
window.dispatchEvent(new CustomEvent('toast:show', {
  detail: { msg: 'Saved!' },
  bubbles: true,
  composed: true
}));

// Listen
window.addEventListener('toast:show', (e) => console.log(e.detail.msg));
```

### 2. In-Memory Bus (`EventTarget` / RxJS `Subject`)
- Cleaner than `window`—doesn't leak to third-party scripts.
- **Always** return an `unsubscribe()` function to prevent memory leaks.

## Rules of Thumb
- **💡 Aha!** `dispatchEvent()` is **synchronous**. Heavy listeners block the caller.
- **⚠️ Gotcha:** Fire-and-forget means late-mounting components miss the event.
- **Use for:** Micro-frontend bridges, toasts, analytics, `session:expired`.
- **Avoid for:** Core app state (use a store) or simple parent-child comms (use props/outputs).
