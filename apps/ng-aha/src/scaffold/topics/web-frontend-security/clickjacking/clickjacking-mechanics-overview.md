# Clickjacking Mechanics — Quick Cheatsheet

> **Mental Model:** Someone tapes a crystal-clear sheet of glass over a "Free Donut" button, with a "Transfer $500" button glued underneath. You think you're getting pastry; Bob is getting your rent.

---

## 1. The 3-Piece Attack Recipe
1. **Decoy:** Attacker's button (`z-index: 1`).
2. **Victim:** Real site in an `<iframe>` (`z-index: 9999`).
3. **Invisibility Cloak:** `opacity: 0.0001` (keeps the `<iframe>` clickable, unlike `display: none` or `visibility: hidden`).

> **💡 Aha!:** `opacity: 0` is the only CSS hiding trick that still receives mouse clicks.

---

## 2. Target Manipulation Tricks
- **Cropping:** Wrap the `<iframe>` in a tiny `overflow: hidden` box so only one button is exposed.
- **Double-Click:** Shift the `<iframe>` position between Click #1 and Click #2 to bypass "Are you sure?" dialogs.
- **Strokejacking:** Disguise dragging sensitive text out of an `<iframe>` as a harmless drag-and-drop game.

> **⚠️ Gotcha:** `sandbox="allow-forms"` on an `<iframe>` **kills** old-school JS frame-busting (`if (top !== self)`). Never rely on JS to stop framing.

---

## 3. The Fix (HTTP Headers Only)

```http
# Modern Standard (Use this)
Content-Security-Policy: frame-ancestors 'none';

# Legacy Fallback
X-Frame-Options: DENY
```

| Header | Multi-Domain? | Status |
| :--- | :--- | :--- |
| `CSP: frame-ancestors` | ✅ Yes | **Standard** |
| `X-Frame-Options` | ❌ No | Legacy |
| JS `top !== self` | ⚠️ Hacky | **Broken** |
