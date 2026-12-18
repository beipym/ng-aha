# DOM Node Recycling & Scroll Jitter — Quick-Look Cheatsheet

> **The Vibe:** **Musical Chairs for HTML Elements**. CDK reuses off-screen `<div>`s for new rows—which means **ghost state** can haunt your list if you store state inside row components.

## Key Rules
- **`ngOnInit()` does NOT re-run** when a row is recycled. Use `ngOnChanges` / Signal `input()`s.
- **Never store UI state (like `isExpanded`) on the row component**—store it in the **data item** or a parent `Map<id, boolean>`.
- **Fix scroll jitter:** Ensure CSS `height` === `itemSize` and give images explicit dimensions.
- **Jump to item:** `viewport.scrollToIndex(index, 'smooth')`.

## Classic Trap
- **Row #21 is mysteriously expanded** even though you only clicked Row #1? That's DOM recycling! Move `expanded` out of the row component.
