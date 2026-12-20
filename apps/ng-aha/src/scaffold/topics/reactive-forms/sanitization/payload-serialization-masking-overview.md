# Payload Serialization & Masking — Quick Overview

Think of your `FormGroup` as a messy tourist's suitcase and your `toDto()` mapper as **TSA airport security**: it strips out the UI-only junk (`confirmPassword`), cleanses masks (`"(555) 123"` → `"555123"`), and hands the backend a clean, immutable DTO.

## The 3-Step Checklist
1. **Strip transient fields:** Destructure out UI-only controls (`const { confirmEmail, ...rest } = raw`).
2. **Cleanse & normalize:** Strip dashes/spaces, `.trim()` strings, and turn `""` into `null` (or `undefined` for `PATCH`).
3. **Freeze the DTO:** Return `Readonly<Dto>` (and `Object.freeze()` if you're paranoid) so nothing mutates it mid-flight.

## Golden Snippet
```typescript
function toDto(raw: FormValue): Readonly<ApiDto> {
  const { confirmPassword, ...rest } = raw;
  return Object.freeze({
    phone: rest.phone.replace(/\D/g, ''),
    promoCode: rest.promoCode.trim() || null,
  });
}
```

> **💡 Aha!:** Your `FormGroup` should model the **UX**, not the **API**. Let `toDto()` bridge the gap!
> **⚠️ Gotcha:** Never assume a masked input stores unmasked digits in `form.value`—check your CVA!
