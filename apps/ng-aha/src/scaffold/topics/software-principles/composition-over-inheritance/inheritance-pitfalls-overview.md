# Inheritance Pitfalls — Quick-Look Cheatsheet

> **Mental Model:** Inheritance is like inheriting a Victorian mansion where the kitchen sink is welded to the radiator—and your great-uncle still lives in the basement rearranging walls while you sleep.

---

## The Big 3 Pitfalls

1. **Fragile Base Class**
   - A "safe" internal change in `Parent` silently breaks `Child`.
   - **Why:** `super.method()` still keeps `this` pointing to `Child`, so `Parent` calling `this.helper()` can accidentally bounce into `Child`'s override.

2. **Tight Coupling (The Gorilla-Banana Problem)**
   - You wanted `fly()`, you got `layEggs()`, `moltFeathers()`, and 4 constructor dependencies you don't even use.
   - `Child` is coupled to *how* `Parent` works, not *what* it does.

3. **The Diamond Problem**
   - `Duck` extends `Flyer` and `Swimmer`, both extending `Animal`. Which `move()` wins?
   - Banned in TS/Java/C# for classes, but **mixins** can sneak it right back in (last mixin wins silently).

---

## Quick Callouts

> **💡 Aha!** `implements A, B` (interfaces) has **no** diamond problem—only shared *implementations* and *state* cause it.

> **⚠️ Gotcha:** Never call overridable methods inside a `Parent` constructor—`Child` fields aren't initialized yet!

---

## Inheritance vs. Composition

| | Inheritance (`extends`) | Composition (`has-a`) |
| :--- | :--- | :--- |
| **Coupling** | Tight (internals exposed) | Loose (interface only) |
| **Flexibility** | Rigid tree | Mix & match freely |
| **Testing** | Tests whole chain | Mock dependencies easily |
| **Verdict** | Keep shallow (1–2 levels) | **Default choice** |
