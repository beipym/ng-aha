# Supply Chain Vectors: Quick-Look Cheatsheet

> **TL;DR for devs who skim. You've been warned.** 🏃

---

## Supply Chain Attacks: The 5 Horsemen

| # | Vector | One-Liner |
|---|---|---|
| 1 | **Typosquatting** | `lodash` vs `1odash` — one keystroke from disaster |
| 2 | **Dependency Confusion** | Your `@internal/auth` on public npm = someone else's gift |
| 3 | **Postinstall Scripts** | `npm install` = executing arbitrary code on your machine |
| 4 | **Lockfile Tampering** | Swapped `resolved` URL or fake integrity hash in CI |
| 5 | **Maintainer Takeover** | They own your dep; you don't own them |

---

## Prototype Pollution: The 3 Payload Vectors

```js
// All three do the same thing once merged into a shared object:
'{"__proto__": {"admin": true}}'
'{"constructor": {"prototype": {"admin": true}}}'
// Direct Object.prototype mutation if you're careless
```

---

## Defence Quick Hits

### npm Hardening
```bash
npm ci                                    # strict lockfile install (never npm install in prod)
npm config set ignore-scripts true        # kill lifecycle scripts
npm audit signatures                      # verify integrity (npm 10+)
echo '@internal:registry=https://npm.corp.io' >> .npmrc
```

### Code Defences
```js
// 1. Safe object creation
const clean = Object.create(null);

// 2. Safe merge with dangerous-key blocklist
const BAD_KEYS = ["__proto__", "constructor", "prototype"];
function safeMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (BAD_KEYS.includes(key)) continue;   // skip the poison
    target[key] = source[key];
  }
  return target;
}

// 3. Never trust user input in recursive operations
app.post("/webhook", (req, res) => {
  // structuredClone() in Node 17+ drops prototype chain tricks
  handleWebhook(structuredClone(req.body));
});
```

### Detection One-Liners
```bash
# Find packages with lifecycle scripts
npm pack --dry-run 2>&1 | grep -E "postinstall|preinstall|install"

# Check if a package has suspicious metadata
npm view <package> --json | jq '.dist-tags, .maintainers[0].email'

# Scan your codebase for dangerous patterns
grep -rn "for.*in.*\.\|Object\.assign.*req\." src/ --include="*.js"
```

---

## When to Panic vs. When to Chill

| Situation | Action |
|---|---|
| New dependency with 0 weekly downloads | 🚨 Investigate before installing |
| Package published <7 days ago by unknown maintainer | ⚠️ Wait 48h for community vetting |
| `postinstall` script in a utility lib | 🚨 Why does a date formatter need shell access? |
| Recursive merge on user input | ✅ Add `__proto__` filter or use `Object.create(null)` |
| Internal package name matches public one | 🚨 Scope your registries NOW |

---

## Incident Response Checklist

- [ ] Isolate affected environment (stop accepting new requests)
- [ ] Check which npm packages were installed in the last 72h
- [ ] Rotate all secrets the compromised package could access
- [ ] Audit for `__proto__` pollution in running processes
- [ ] File a report with npm (abuse@npmjs.com) if malicious package confirmed

---

*You're welcome. Now go lock down your dependencies. 🔒*
