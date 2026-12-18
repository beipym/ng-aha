# Server-Side Verification Use-Cases (IBAN/Sheba, National ID, Balance Checks)

## 1. The Mental Model: The Airport Security Funnel

You don't put a passenger through a full-body MRI scanner before checking if they even have a boarding pass.
Good validation is a **funnel**:
1. **Cheap & Local (Sync):** Format, length, and mathematical checksums (e.g., IBAN mod-97, Iranian National ID / *Code Melli* checksum).
2. **Expensive & Remote (Async):** Database uniqueness, bank account holder lookup, or real-time balance checks.

If the math checksum fails, **never** hit the server.

---

## 2. Case Study 1: IBAN / Sheba (Checksum + Bank Lookup)

An Iranian Sheba (`IR` + 24 digits) or standard IBAN has a built-in **ISO 7064 Mod-97** checksum.
- **Step 1 (Sync):** Check `^IR\d{24}$` and run Mod-97.
- **Step 2 (Async):** Only if Mod-97 passes, call the bank API to verify the account is active and fetch the account holder's name (great UX!).

```ts
// Sync validator: Mod-97 checksum
export function shebaChecksumValidator(control: AbstractControl): ValidationErrors | null {
  const val = (control.value || '').replace(/\s+/g, '').toUpperCase();
  if (!val) return null;
  if (!/^IR\d{24}$/.test(val)) return { invalidShebaFormat: true };

  // Move first 4 chars to end, replace letters (I=18, R=27), mod 97 === 1
  const rearranged = val.slice(4) + '1827' + val.slice(2, 4);
  const remainder = BigInt(rearranged) % 97n; // BigInt avoids JS precision loss!
  return remainder === 1n ? null : { invalidShebaChecksum: true };
}
```

> **💡 Aha! #1: Use `BigInt` for IBAN/Sheba Math**
> A 26-character Sheba converted to digits is ~28 digits long. JavaScript's `Number.MAX_SAFE_INTEGER` is only 16 digits. If you use `parseInt()`, JS silently rounds the number and your checksum will lie to you. Use `BigInt`!

---

## 3. Case Study 2: National ID Uniqueness

National IDs (like *Code Melli*) also have a 10-digit weighted checksum.
- **Sync:** Validate 10 digits, reject all-same digits (`1111111111`), verify the check digit.
- **Async:** Check if the National ID is already registered.

> **⚠️ Gotcha: Privacy & Enumeration Attacks**
> Returning *"This National ID is already registered"* on a public signup form lets attackers scrape which citizens have accounts on your platform. For sensitive IDs, either rate-limit the endpoint, require a CAPTCHA/OTP first, or only run the uniqueness check on authenticated/admin flows.

---

## 4. Case Study 3: Real-Time Balance Checks

Suppose a user types a transfer amount: `50,000,000`.
- **Sync:** `Validators.min(1000)`, `Validators.pattern(/^\d+$/)`.
- **Async:** `balanceService.canAfford(amount)`.
- **Edge Case:** What if their balance changes *after* they typed the amount, right before they hit Submit?
  - **Rule:** Async balance validation is a **courtesy**, not a lock. The backend **must** still do an atomic balance check + deduction inside a database transaction.

---

## 5. Verification Strategy Comparison

| Use Case | Sync Layer | Async Layer | Key Security / UX Note |
| :--- | :--- | :--- | :--- |
| **IBAN / Sheba** | Regex + Mod-97 (`BigInt`) | Bank API lookup (account status + owner name) | Display owner name to prevent typos |
| **National ID** | 10-digit + weighted checksum | Uniqueness check in DB | Watch out for user enumeration on public forms |
| **Balance Check** | `min(1)`, numeric pattern | Real-time balance API | Always re-check atomically on the backend |
