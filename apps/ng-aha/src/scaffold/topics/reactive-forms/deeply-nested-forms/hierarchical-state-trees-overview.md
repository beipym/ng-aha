# Hierarchical State Trees — Quick Overview

> **The Analogy:** Russian Nesting Dolls (Matryoshka). Status (`INVALID`, `dirty`, `PENDING`) bubbles **up** from the tiniest inner doll to the root; actions (`disable()`, `reset()`) trickle **down**.

## The Cheat Sheet
- **Shared DNA:** `FormControl`, `FormGroup`, and `FormArray` all extend `AbstractControl`.
- **Disabled Fields Vanish:** `form.value` **omits** disabled controls. Use `form.getRawValue()` to include them.
- **`setValue()` vs `patchValue()`:** `setValue()` requires the *exact* tree shape (throws on missing keys). `patchValue()` is forgiving—and silently ignores typos!
- **Deep Lookup:** `form.get(['items', 0, 'qty'])` or `form.controls.items.at(0).controls.qty`.
