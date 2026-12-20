# Decoupled Event Orchestration (`CustomEvent` & Global Event Buses)

## 1. The Mental Model: The Office Intercom vs. Whispering in Someone's Ear

Imagine you're in a massive open-plan office. If you need to tell Dave in Accounting that the printer is on fire, you *could* walk across three floors, tap him on the shoulder, and hand him a sticky note (tightly coupled direct function calls or prop drilling).

Or, you could walk up to the **office intercom**, press the button, and yell: *"Hey, Printer-3 is on fire!"*

You don't know—or care—who's listening. Maybe Dave grabs a fire extinguisher. Maybe Sarah from Facilities logs a ticket. Maybe the intern just grabs marshmallows. **That's decoupled event orchestration.** The sender broadcasts a signal; the listeners react independently.

---

## 2. How It Works Under the Hood

### `CustomEvent` (The Browser's Built-In Megaphone)
The DOM already has a battle-tested pub/sub system. `CustomEvent` lets you invent your own event names and attach arbitrary data to `event.detail`.

```js
// 1. Dispatching an event from anywhere (e.g., a Web Component or micro-frontend)
const cartEvent = new CustomEvent('cart:item-added', {
  detail: { sku: 'MECH-KB-01', qty: 1 },
  bubbles: true,    // Travels up the DOM tree
  composed: true    // Pierces Shadow DOM boundaries!
});

document.dispatchEvent(cartEvent);

// 2. Listening somewhere completely unrelated
window.addEventListener('cart:item-added', (e) => {
  console.log('Added:', e.detail.sku); // Output: Added: MECH-KB-01
});
```

> **💡 Aha! #1: `bubbles: true` isn't enough for Web Components**
> If you dispatch a `CustomEvent` inside a Shadow DOM with `bubbles: true` but forget `composed: true`, the event hits the Shadow Root wall and dies silently. Set `composed: true` if you want it to escape into the light DOM.

### Global Event Buses (RxJS `Subject`, `EventTarget`, or `mitt`)
When you don't want to pollute `window` or deal with DOM bubbling, you create a dedicated in-memory bus. In Angular/TypeScript land, an RxJS `Subject` or a lightweight `EventTarget` wrapper is classic:

```ts
// Lightweight, zero-dependency Event Bus using native EventTarget
class AppEventBus extends EventTarget {
  emit<T>(type: string, detail?: T) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  on<T>(type: string, handler: (detail: T) => void): () => void {
    const listener = (e: Event) => handler((e as CustomEvent<T>).detail);
    this.addEventListener(type, listener);
    return () => this.removeEventListener(type, listener); // Returns cleanup fn!
  }
}

export const bus = new AppEventBus();

// Usage:
const unsubscribe = bus.on<{ userId: string }>('auth:logout', (data) => {
  console.log(`Bye ${data.userId}!`);
});

bus.emit('auth:logout', { userId: 'payam_42' }); // Output: Bye payam_42!
unsubscribe(); // Clean up when component unmounts
```

---

## 3. Edge Cases, Security & Performance

- **Memory Leaks (The Silent Killer):** If a component subscribes to a global bus and unmounts without unsubscribing, the bus holds a reference to that component's closure forever. Always return an unsubscribe function (or use `takeUntilDestroyed` in Angular).
- **Synchronous Execution Trap:** `dispatchEvent` is **synchronous**. If 15 listeners are attached and one of them runs a heavy loop, the `dispatchEvent` call blocks until all 15 finish.
- **No Replay by Default:** Unlike a `BehaviorSubject` or a state store, a `CustomEvent` or `Subject` is fire-and-forget. If a component mounts *after* the event fired, it missed the memo.
- **Security (XSS & Spoofing):** Anyone—including third-party scripts or browser extensions—can call `window.dispatchEvent(new CustomEvent('auth:login', { detail: { admin: true } }))`. Never trust `window` events for security-critical state without verification.

> **⚠️ Gotcha: The "Who Fired This?!" Debugging Nightmare**
> Overusing a global event bus turns your app into a murder mystery. You see a modal open, grep the codebase for `open-modal`, and find 6 places emitting it and 3 places listening. Use event buses for **cross-cutting notifications** (toasts, analytics, micro-frontend bridges), not for core business logic.

---

## 4. When to Use vs. Avoid

- **Use it when:**
  - Bridging isolated frameworks/micro-frontends (e.g., an Angular shell talking to a React widget).
  - Broadcasting fire-and-forget notifications (`toast:show`, `analytics:track`, `session:expired`).
  - Decoupling plugins or third-party integrations.
- **Avoid it when:**
  - You need **state** (current user, cart items)—use a state store instead.
  - Parent-child communication is simple—just use props/inputs and callbacks/outputs.
  - You need strict request/response flows or guaranteed execution order.

---

## 5. Quick Comparison

| Approach | Scope | Replay / History | Shadow DOM | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **`CustomEvent` on `window`** | Global (DOM) | No | Needs `composed: true` | Micro-frontends, Web Components |
| **Native `EventTarget` Bus** | In-memory JS | No | N/A | Zero-dep lightweight pub/sub |
| **RxJS `Subject` Bus** | In-memory JS | No (unless `ReplaySubject`) | N/A | Angular apps needing operators (`debounce`, `filter`) |
| **Direct Callbacks / Props** | Parent-Child | N/A | N/A | Predictable, traceable UI trees |
