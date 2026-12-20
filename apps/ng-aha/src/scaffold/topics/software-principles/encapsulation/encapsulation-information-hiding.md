# Encapsulation & Information Hiding [Core]

> **The TL;DR:** **Encapsulation** is putting data and its behavior in the same capsule; **Information Hiding** is locking the capsule so outsiders can't mess with the wiring inside.

---

## 1. The Mental Model: The Car Dashboard vs. The Engine

When you drive a car, you get a **steering wheel, two pedals, and a gearstick**. You do *not* get a bundle of raw fuel-injection wires hanging out of the dashboard so you can manually spark cylinder #3.

- **Encapsulation** is grouping the engine parts (pistons, spark plugs, fuel lines) together under the hood with the controls that operate them.
- **Information Hiding** is **closing the hood**. You *could* expose every internal bolt to the driver, but hiding them means:
  1. The driver can't accidentally blow up the engine by pulling the wrong wire.
  2. The car manufacturer can swap a gas engine for an electric motor, and **the steering wheel and pedals still work the exact same way**.

---

## 2. Under the Hood: They Are NOT the Same Thing

People use these two terms interchangeably at parties (and in interviews), but they're distinct:

- **Encapsulation (Bundling):** Packaging data (state) and the methods that operate on that data into a single unit (a class, module, or closure).
- **Information Hiding (Access Control):** Restricting direct access to the internal state/implementation details so callers *must* go through your public API (`private`, `#private`, closures, TypeScript `readonly`, Angular `asReadonly()`).

> **💡 Aha! #1: You Can Have Encapsulation *Without* Information Hiding**
> If you put `balance` and `withdraw()` in a `BankAccount` class, that's **encapsulation**. If you leave `balance` as `public`, any random component can do `account.balance = -999999`. You bundled it, sure—but you forgot to lock the hood!

---

## 3. Show, Don't Just Tell: The Code

### ❌ The Trap: Public State & TypeScript's `private` Illusion

```typescript
class BankAccount {
  // ❌ Public state: anyone can corrupt the invariant!
  public balance = 100;

  // ⚠️ TypeScript `private` is compile-time ONLY!
  private secretPin = '1234';
}

const acc = new BankAccount();
acc.balance = -500; // Allowed! No validation ran.

// Surprise: At runtime in JS, `private` doesn't exist!
console.log((acc as any).secretPin); // Output: '1234' 😱
```

### ✅ The Fix: Real Information Hiding + Controlled API

```typescript
class BankAccount {
  // ✅ `#balance` is a REAL JS runtime private field (ES2022)
  #balance = 100;

  get balance(): number {
    return this.#balance;
  }

  withdraw(amount: number): void {
    if (amount <= 0) throw new Error('Nice try.');
    if (amount > this.#balance) throw new Error('Insufficient funds.');
    this.#balance -= amount;
  }
}

const acc = new BankAccount();
acc.withdraw(40);
console.log(acc.balance); // Output: 60
// console.log(acc.#balance); // SyntaxError at compile AND runtime!
```

And in **Angular Signals**, information hiding looks like this:

```typescript
@Injectable({ providedIn: 'root' })
export class CartStore {
  // Internal writable signal (hidden!)
  readonly #items = signal<string[]>([]);

  // Public read-only view (safe!)
  readonly items = this.#items.asReadonly();

  addItem(item: string) {
    this.#items.update(list => [...list, item]);
  }
}
```

---

## 4. Edge Cases & Classic Dev Traps

> **⚠️ Gotcha: The "Getter/Setter Everything" Illusion**
> Writing `private _name` and then immediately generating `get name()` and `set name(v) { this._name = v; }` with zero validation is **just `public name` with extra typing**. If you expose raw getters and setters for every field, you haven't hidden anything—you've just made it verbose.

> **💡 Aha! #2: Returning Mutable Objects Leaks Your Internals**
> Even if `#items` is private, if your getter does `return this.#items;` on a plain array or object, the caller can do `store.items.push('hacked')` and mutate your private state behind your back! Always return a copy (`[...this.#items]`), `Object.freeze()`, or `signal.asReadonly()`.

---

## 5. Security, Performance & When to Use It

- **Security:** `private` in TypeScript is erased at compile time; use `#field` or closures if you actually need runtime privacy (e.g., library internals). Never store real secrets (API keys) in frontend code—no amount of `#` hides them from DevTools.
- **Performance:** `#private` fields in V8 are fast, and `asReadonly()` in Angular has zero runtime overhead (it just returns the signal's getter function).
- **When to relax it:** Simple DTOs / data-transfer interfaces (`interface User { id: string; name: string; }`) don't need getters/setters—they're just shapes of data, not stateful objects with invariants.

---

## 6. Quick Comparison Table

| Concept | What It Does | In TypeScript / Angular | Main Benefit |
| :--- | :--- | :--- | :--- |
| **Encapsulation** | Bundles data + behavior together | `class`, `module`, closure | Keeps related logic in one place |
| **Information Hiding** | Blocks direct access to internals | `#field`, `private`, `asReadonly()` | Protects invariants & lets you refactor safely |
| **Leaked Internals** | Exposes mutable refs or raw setters | `get items() { return this.#items; }` | None—gives false sense of safety |
