# Server-Side Verification Use-Cases — Quick Overview

> **The Analogy:** Airport security. Check the boarding pass (sync regex + math checksum) before turning on the MRI scanner (async API call).

## The 3-Step Funnel
1. **IBAN / Sheba:** Sync regex (`^IR\d{24}$`) + **Mod-97** using `BigInt` (regular `Number` overflows at 16 digits!). Async: Bank lookup to confirm active status & show owner name.
2. **National ID:** Sync 10-digit + check-digit math. Async: DB uniqueness. **Watch out:** Public uniqueness checks can leak whether a citizen uses your app (enumeration).
3. **Balance Checks:** Sync `min()` / numeric check. Async: Real-time balance API. **Never trust it alone**—always re-check atomically in the backend DB transaction.
