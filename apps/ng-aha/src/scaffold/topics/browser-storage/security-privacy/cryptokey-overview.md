### ⚡ Quick-Look Overview: `CryptoKey` in `IndexedDB`

**The Mental Model (The Sealed Hardware Safe):**
Using the Web Crypto API (`crypto.subtle`) with `extractable: false`, you can generate a **`CryptoKey`** and store it directly in **`IndexedDB`** via Structured Clone:

- **Usable, Never Readable:** Your app can `sign()`, `verify()`, `encrypt()`, or `decrypt()` with it, but **no JS (not even XSS)** can export or read the raw key bytes.
- **Why `IndexedDB` (Not `localStorage`):** `localStorage` only stores strings (forcing you to export keys as JWK/hex). `IndexedDB` stores the opaque `CryptoKey` handle natively.

**What It Protects vs. Doesn't:**

- **✅ Blocks Key Exfiltration & Offline Replay:** Attackers can't steal the raw key. Paired with **DPoP (Sender-Constrained Tokens)**, a stolen access token is useless without the browser's bound `CryptoKey`.
- **❌ Doesn't Stop Live XSS Abuse:** Active XSS on your origin can still _call_ `crypto.subtle.sign()` using the handle while on the page—it just can't take the key home.
