# CDK Virtual Scroll Architecture — Quick-Look Cheatsheet

> **The Vibe:** A **Conveyor Belt Stage Show**. You have 100,000 actors, but only 15 are on stage at a time. A giant invisible spacer fakes the scrollbar.

## The 3-Piece Engine
- **`cdk-virtual-scroll-viewport`**: The stage window. **Must have a CSS `height`!**
- **`*cdkVirtualFor`**: The stage manager. Only renders the visible `[start, end]` slice.
- **`itemSize="50"`**: $O(1)$ math. Your CSS row height **must** match `itemSize`!

## Fixed vs. Autosize
- **`itemSize` (Fixed):** Blazingly fast, zero DOM measurement. Use whenever rows are uniform.
- **`autosize` (`@angular/cdk-experimental/scrolling`):** Measures DOM heights dynamically. Slower, can jitter scrollbar, use only for truly variable-height items.

## Classic Trap
- **Blank screen?** You forgot `height: 400px` (or `flex: 1`) on `<cdk-virtual-scroll-viewport>`.
