# DOM Node Recycling & Scroll Jitter: Musical Chairs for HTML Elements

## 1. Mental Model First: Musical Chairs for HTML Elements

Creating and destroying DOM nodes is expensive. So instead of throwing away Row #1's `<div>` when it scrolls off-screen, CDK Virtual Scroll plays **Musical Chairs**:
- It grabs Row #1's `<div>`, **recycles** it, swaps its data context to Row #16, and teleports it to the bottom of the viewport.
- **The catch?** If Row #1 had local component state (like an expanded accordion, an `<input>` with focus, or a half-played CSS transition), Row #16 **inherits** that ghost state unless you're careful!

---

## 2. Under the Hood: Recycling, `scrollToIndex`, and Scroll Jumps

1. **View Recycling (`templateCacheSize`):**
   - `*cdkVirtualFor` keeps a pool of detached `EmbeddedViewRef`s (default `templateCacheSize = 20`). When an item scrolls out, its view goes into the pool; when a new item scrolls in, it reuses a pooled view.
   - **Result:** `ngOnInit()` does **NOT** re-run on recycled components! Only `@Input()` setters / `ngOnChanges` run.
2. **Scroll Jitter & Jumps:**
   - Caused by: (a) `itemSize` not matching actual CSS height, (b) images loading without fixed `height`/`width` and pushing layout down, or (c) prepending items to the top of the list without adjusting `scrollTop`.
3. **`viewport.scrollToIndex(index, behavior)`:**
   - Programmatically jumps to an item. With `FixedSize`, it's instant and exact (`index * itemSize`). With `autosize`, it may land slightly off if earlier items haven't been measured yet.

> **💡 Aha! #1: Recycled components keep their local state!**
> If your row component has `isExpanded = false`, and the user expands Row #1, then scrolls down, Row #21 might magically appear **already expanded** because it's the exact same component instance! Always drive row state from the **item data** (e.g., `item.isExpanded`), not local component fields.

> **💡 Aha! #2: Focus disappears when you scroll away!**
> Because the focused `<input>` or `<button>` gets recycled when it leaves the buffer, keyboard focus is lost. For accessible lists, either manage `aria-activedescendant` on the container or restore focus when `scrollToIndex()` brings the item back.

---

## 3. Show, Don't Just Tell: Code & Surprises

```typescript
// ❌ TRAP: Local state in a recycled row component
@Component({
  selector: 'app-row',
  template: `<button (click)="expanded = !expanded">{{ item.title }}</button>`
})
export class RowComponent {
  @Input() item!: Item;
  expanded = false; // 👻 Ghost state! Leaks onto recycled rows!
}

// ✅ FIX: Store state in the data model (or a Map<id, boolean> in parent)
@Component({
  selector: 'app-row',
  template: `<button (click)="toggle.emit(item.id)">{{ item.title }}</button>`
})
export class RowComponent {
  @Input() item!: Item;
  @Input() expanded = false; // Driven by parent/data!
  @Output() toggle = new EventEmitter<string>();
}
```

```typescript
// Programmatic jump
this.viewport.scrollToIndex(42, 'smooth');
```

> **⚠️ Gotcha: `templateCacheSize: 0` disables recycling**
> If you *must* force `ngOnInit()` / `ngOnDestroy()` on every scroll (e.g., wrapping a third-party widget that can't handle `@Input()` reuse), set `templateCacheSize: 0` on `*cdkVirtualFor`, knowing it trades away some scroll performance.

---

## 4. Quick Comparison Table

| Issue | Root Cause | Fix |
| :--- | :--- | :--- |
| **Ghost UI state on scroll** | Local component state survives recycling | Store state in data model / `Map<id, state>` |
| **Scroll jumps / blank gaps** | `itemSize` ≠ CSS height, or un-sized images | Match `itemSize` to CSS; set fixed image `height` |
| **Lost keyboard focus** | Focused DOM node recycled off-screen | Use `aria-activedescendant` or `scrollToIndex()` |
| **Stale `ngOnInit()`** | Recycled views don't re-run `ngOnInit()` | React to `@Input()` changes (`ngOnChanges` / `input()`) |
