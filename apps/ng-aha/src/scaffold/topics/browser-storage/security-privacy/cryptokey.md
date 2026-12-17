# `CryptoKey` in `IndexedDB`

_(Subject: Security & Privacy)_

## 1. The Mental Model: The Sealed Hardware Safe

Normally, if you store an encryption key or secret string in `localStorage` or `IndexedDB`, any XSS script can read the raw bytes and mail them to an attacker.

With the **Web Crypto API (`crypto.subtle`)** + **`IndexedDB`**, you can generate a **`CryptoKey`** with `extractable: false` and store that `CryptoKey` object directly in `IndexedDB`:

- **You can use the key** inside your origin to `sign()`, `verify()`, `encrypt()`, or `decrypt()`.
- **Nobody—not even your own JavaScript or an XSS payload—can export or read the raw key bytes.**

> **💡 Aha! #1: `IndexedDB` can store non-extractable `CryptoKey` objects natively via Structured Clone.**
> `localStorage` only stores strings, so it forces you to export keys as JWK/hex (exposing the raw secret). `IndexedDB` stores the **opaque `CryptoKey` handle** itself, keeping the raw key material locked inside the browser's crypto subsystem.

---

## 2. How It Works Under the Hood

### Step 1: Generate a Non-Extractable Key Pair

```js
const keyPair = await crypto.subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' },
  false, // 👈 extractable = false! Raw private key can NEVER be exported
  ['sign', 'verify'],
);
```

If anyone tries `await crypto.subtle.exportKey('jwk', keyPair.privateKey)`, the browser throws `InvalidAccessError: key is not extractable`.

### Step 2: Store `keyPair.privateKey` in `IndexedDB`

Because `CryptoKey` is **Structured-Cloneable**, you can `put()` it straight into an `IndexedDB` object store—no `JSON.stringify` needed:

```js
// Inside an IDB readwrite transaction
await store.put(keyPair.privateKey, 'device-signing-key');
```

### Step 3: Sign Requests Later (Without Ever Seeing the Key)

```js
const privateKey = await store.get('device-signing-key');
const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, new TextEncoder().encode(payload));
```

---

## 3. Security Reality Check: What It Protects & What It Doesn't

| Threat                                | Protected? | Why                                                                                                                                                                 |
| :------------------------------------ | :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Key Exfiltration (XSS / DevTools)** | **Yes**    | `extractable: false` means the raw private key bytes cannot be read or exported.                                                                                    |
| **Offline Token Replay**              | **Yes**    | Combined with **DPoP** (Demonstrating Proof of Possession), a stolen access token is useless without the `CryptoKey` bound to that browser.                         |
| **Live XSS Abuse on Page**            | **No**     | While XSS is running on your origin, it can still _call_ `crypto.subtle.sign()` using the key handle—it just can't steal the key to use later from another machine. |

> **💡 Aha! #2: This is the foundation of DPoP (Sender-Constrained Tokens) in SPAs.**
> Even if an attacker steals an access token, the backend rejects it unless the request is also signed with the browser's non-extractable `CryptoKey` stored in `IndexedDB`.

---

## 4. Summary

- **`extractable: false` + `IndexedDB`** lets SPAs hold cryptographic keys **without exposing raw key bytes to JavaScript**.
- **`localStorage` cannot do this** (strings only).
- It prevents **key theft/exfiltration**, though live XSS on the same origin can still invoke `.sign()`/`.decrypt()` while active.
