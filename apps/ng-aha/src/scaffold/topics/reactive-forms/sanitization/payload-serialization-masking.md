# Payload Serialization & Masking in Angular

## 1. The Mental Model: The Airport Security Checkpoint

Imagine your Angular `FormGroup` is a messy tourist packing for an international flight. Inside the suitcase, they've crammed:
- A credit card formatted as `"4111 - 1111 - 1111 - 1111"` (spaces and dashes included).
- A `"confirmPassword"` field that the backend has zero interest in.
- A `"uiOnlyToggle"` checkbox that only existed to show/hide a section.
- Empty strings `""` where the backend expects `null` or `undefined`.

If you ship that raw `form.value` straight to your REST API, it's like letting the tourist walk onto the plane with a shampoo bottle, three pocket knives, and a live raccoon. **Payload serialization & masking** is the TSA checkpoint: it strips out the junk, normalizes the formatting, and hands the backend a clean, immutable DTO (Data Transfer Object) that won't blow up your database.

---

## 2. How It Works Under the Hood

Angular's Reactive Forms are **UI-state containers**, not **API-contract containers**. By default, `form.value` (or `form.getRawValue()`) returns a plain JavaScript object mirroring your `FormGroup` tree.

When you bind an `<input>` with a mask (e.g., `ngx-mask`, a custom `ControlValueAccessor`, or a directive), the DOM value and the `FormControl` value might diverge—or worse, the `FormControl` holds the *masked* string (`"(555) 123-4567"`) instead of the raw digits (`"5551234567"`).

To bridge the gap between UI state and API DTOs, you need a **Mapper / Serializer layer** right before your HTTP call:
1. **Cleanse formatting:** Strip dashes, spaces, currency symbols, or locale-specific decimals.
2. **Strip transient fields:** Remove UI-only controls (`confirmPassword`, `agreeToTerms`, `searchFilter`).
3. **Normalize empty values:** Convert `""` to `null` (or omit keys) so backend validators don't choke on `"email": ""`.
4. **Freeze / Immutability:** Return a fresh, `Readonly<Dto>` object so nothing downstream accidentally mutates the payload mid-flight.

> **💡 Aha! #1: Your `FormGroup` shape does NOT have to match your API DTO!**
> Trying to force your form controls to match your backend JSON 1:1 is a classic trap. Let the form model the *UX*, and let a pure `toDto(formValue)` function model the *API*.

---

## 3. Show, Don't Just Tell: Cleansing & Stripping in Action

Here is a realistic checkout form where the UI needs masks and confirmation fields, while the backend wants a lean, immutable DTO:

```typescript
interface CheckoutFormValue {
  cardNumber: string;      // e.g. "4111 1111 1111 1111"
  phone: string;           // e.g. "(555) 123-4567"
  promoCode: string;       // e.g. "  " or ""
  confirmEmail: string;    // UI-only! Backend doesn't want this
  saveCardUiToggle: boolean;
}

interface CheckoutDto {
  readonly cardNumber: string;
  readonly phone: string;
  readonly promoCode: string | null;
}

function toCheckoutDto(raw: CheckoutFormValue): Readonly<CheckoutDto> {
  // 1. Destructure out transient UI-only fields
  const { confirmEmail, saveCardUiToggle, ...rest } = raw;

  // 2. Cleanse formatting & normalize empty strings
  const dto: CheckoutDto = {
    cardNumber: rest.cardNumber.replace(/\s+/g, ''),
    phone: rest.phone.replace(/\D/g, ''),
    promoCode: rest.promoCode.trim() || null, // "" -> null
  };

  // 3. Freeze in dev/strict mode so nobody mutates it later
  return Object.freeze(dto);
}

// Example output:
// Input:  { cardNumber: "4111 1111", phone: "(555) 123-4567", promoCode: "  ", confirmEmail: "a@b.com", saveCardUiToggle: true }
// Output: { cardNumber: "41111111", phone: "5551234567", promoCode: null }
```

> **⚠️ Gotcha: `ControlValueAccessor` (CVA) Masking Traps**
> If you use a masking library or custom CVA, check whether it writes the *masked* value or *unmasked* value into `FormControl.value`. Many devs assume `form.value.phone` is `"5551234567"`, only to find `"(555) 123-4567"` in production logs. Always verify what `control.value` actually holds!

---

## 4. Edge Cases, Security & Performance

- **Mutation Bugs:** Passing `form.value` directly into a service that does `payload.date = new Date(...)` can mutate shared references if nested objects aren't cloned. Using `Object.freeze()` (or `structuredClone()` for deep structures) catches accidental mutations immediately in strict mode.
- **Mass Assignment / Over-posting:** Never spread `...form.value` directly into an HTTP `POST`/`PUT` if your backend is lax about extra fields. An attacker (or a future dev adding a UI control like `isAdminPreview`) could accidentally send unintended fields. Whitelist or explicitly map DTO properties.
- **Empty Strings vs. `null` vs. `undefined`:**
  - `JSON.stringify({ a: undefined })` **drops** the key (`{}`).
  - `JSON.stringify({ a: null })` **keeps** the key (`{"a":null}`).
  - Choose intentionally: `PATCH` requests often prefer `undefined` (don't touch) vs `null` (clear this field).
- **Performance:** Pure mapper functions are practically free (microseconds). Don't over-engineer with heavy deep-cloning libraries unless you have massive nested arrays.

> **💡 Aha! #2: `trim()` is your cheapest bug-preventer**
> Users love copy-pasting emails and promo codes with trailing spaces. Trimming strings in your serializer (or via a custom `TrimControlValueAccessor`) saves countless "Why did login fail?" support tickets.

---

## 5. When to Use (and When to Skip)

- **Use a dedicated `toDto()` mapper when:**
  - Your form has UI-only fields (`confirmPassword`, `termsAccepted`, `filterText`).
  - Inputs use visual masks (phone, credit card, currency, dates).
  - You need `null` instead of `""` for optional backend fields.
- **Skip heavy serialization when:**
  - It's a tiny 2-field search form (`{ query, page }`) where the UI and API shapes are genuinely identical.

---

## 6. Quick Comparison: Serialization Strategies

| Strategy | Pros | Cons | Best For |
| :--- | :--- | :--- | :--- |
| **Raw `form.value`** | Zero boilerplate | Leaks UI fields, keeps masks & `""` | Tiny, 1:1 search/filter forms |
| **Destructure + Map (`toDto`)** | Type-safe, explicit, strips junk | Small amount of mapper code | 90% of real-world CRUD & checkout forms |
| **Custom CVA (Unmasked)** | `form.value` stays clean automatically | Harder to debug; couples UI & data | Reusable masked inputs (phone, currency) |
| **`Object.freeze(dto)`** | Guarantees immutability at runtime | Shallow freeze only (unless recursive) | Preventing sneaky state-mutation bugs |
