# Context Leaks — Quick Overview

> **Mental Model:** Checking out of a hotel while leaving the TV on and the shower running. The component is gone, but its ghost keeps burning memory.

## The Cheat Sheet
- **Timers:** Always `clearInterval` / `clearTimeout` on destroy.
- **Listeners:** Use `AbortController` (`{ signal: controller.signal }`) and call `controller.abort()` on unmount.
- **RxJS:** Use `takeUntilDestroyed()` or the `async` pipe.
- **Globals:** Never dump state on `window.*`—Remotes will overwrite each other.

## Rules of Thumb
- **💡 Aha!** `removeEventListener('resize', () => ...)` **fails silently** because it's a new function reference. Use a stored reference or `AbortController`.
- **⚠️ Gotcha:** A single leaked `window` listener can trap an entire detached DOM tree in memory forever.
