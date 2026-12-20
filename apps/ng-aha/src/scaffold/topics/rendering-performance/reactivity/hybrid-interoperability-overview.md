# Hybrid Interoperability — Quick-Look Cheatsheet

> **The Vibe:** **Bilingual Translators** (`@angular/core/rxjs-interop`) bridging RxJS streams and Signals without memory leaks.

## The Two Translators
- **`toSignal(obs$, { initialValue })`:** Observable → Signal. Auto-unsubscribes on destroy!
- **`toObservable(sig)`:** Signal → Observable. Great for `debounceTime()` + `switchMap()`.

## Classic Traps
- **Calling `toSignal()` in `ngOnInit()`:** Throws `NG0203`! Put it on a **class field** or pass `{ injector }`.
- **`toObservable()` coalesces:** Calling `sig.set(1); sig.set(2);` synchronously only emits `2` because it's backed by `effect()`.
