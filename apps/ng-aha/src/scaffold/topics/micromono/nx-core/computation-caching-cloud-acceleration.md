# Computation Caching & Cloud Acceleration (`.nx/cache`, Nx Cloud, Hash Inputs)

## 1. Mental Model: The Photographic-Memory Sous-Chef

Imagine a sous-chef who has **photographic memory** and keeps a giant recipe-result freezer (`.nx/cache`).
- Before chopping onions, they check: *"Same onions? Same knife? Same recipe? Same kitchen temperature?"*
- If **yes**, they don't chop a single thing—they pull the exact pre-chopped bowl out of the freezer in **0.2 seconds** and hand it to you, complete with the exact terminal logs of when they chopped it last time.
- **Nx Cloud** is that same freezer, except **shared across your entire restaurant chain** (your teammates and CI runners). If your teammate in Berlin already ran `nx test ui-kit` on that exact commit, your laptop in Tehran just downloads the result instead of burning CPU.

---

## 2. Under the Hood: How Hashing Works

Nx never guesses whether a task needs to re-run. Before executing any target (like `build` or `test`), Nx computes a **SHA-256 hash** from:

1. **Source files** of the project *and* all its dependencies (from the Project Graph).
2. **Runtime & Env inputs** (Node version, OS, specific env vars).
3. **Task configuration** (`project.json`, `nx.json`, CLI flags like `--configuration=production`).
4. **External dependencies** (`package-lock.json` / `pnpm-lock.yaml` versions).

```
Hash = sha256(sourceFiles + depSourceFiles + taskArgs + envVars + lockfile)
```

If `.nx/cache/<hash>` exists:
- **Cache Hit!** Nx replays the exact stdout/stderr and restores the `outputs` (e.g., `dist/apps/web`) into your workspace.
- **Cache Miss!** Nx runs the command, captures stdout/stderr + `outputs`, and saves them under `.nx/cache/<hash>`.

> **💡 Aha! #1: Nx caches BOTH terminal output AND build artifacts**
> A cache hit doesn't just print `"✔ Cached!"`—it literally **restores the compiled `dist/` folder** onto your disk. That's why `nx build` followed by `nx serve` works seamlessly even when `build` was a cache hit.

---

## 3. Controlling Hash Inputs (`namedInputs` & `inputs`)

By default, Nx hashes **all** files in a project. Change a `README.md`? Boom—cache busted, `build` and `test` re-run!
You fix this with `namedInputs` in `nx.json`:

```json
// nx.json
{
  "namedInputs": {
    "default": ["{projectRoot}/**/*", "sharedGlobals"],
    "production": [
      "default",
      "!{projectRoot}/**/*.spec.ts",     // Ignore unit tests!
      "!{projectRoot}/**/*.md",          // Ignore docs!
      "!{projectRoot}/tsconfig.spec.json"
    ]
  },
  "targetDefaults": {
    "build": {
      "cache": true,
      "inputs": ["production", "^production"] // ^ = my dependencies' production files
    }
  }
}
```

> **⚠️ Gotcha: Missing `outputs` or Hidden Env Vars**
> 1. If your custom target writes files to `coverage/` but you forgot `"outputs": ["{workspaceRoot}/coverage/{projectRoot}"]`, Nx will replay the terminal logs on a cache hit, **but the `coverage/` folder will be empty**.
> 2. If your build reads `process.env.API_URL` and you don't list `{ "env": "API_URL" }` in `inputs`, Nx won't know it changed—serving stale cached builds with the wrong API URL!

---

## 4. Nx Cloud & Distributed Task Execution (DTE)

Local `.nx/cache` only helps **you**. **Nx Cloud** unlocks two superpowers:
1. **Remote Caching:** CI builds populate the cloud cache; developers pull cache hits locally (and vice versa).
2. **Distributed Task Execution (DTE):** Instead of one beefy CI machine running 400 tasks sequentially, Nx Cloud spins up N lightweight agents and **dynamically schedules** tasks across them based on the Task Graph.

**Security Note:** Nx Cloud stores hashes, build logs, and `outputs`. Never put raw secrets in `stdout` or `dist/` if using remote caching—and use Nx Cloud's **end-to-end encryption** if compliance requires it.

---

## 5. Comparison: Local Cache vs. Nx Cloud vs. No Cache

| Feature | No Cache | Local `.nx/cache` | Nx Cloud (Remote + DTE) |
| :--- | :--- | :--- | :--- |
| **Speed on repeat runs** | 🐢 Full rebuild every time | ⚡ Milliseconds | ⚡ Milliseconds |
| **Shared across team & CI** | ❌ No | ❌ No (stuck on your disk) | ✅ Yes |
| **Multi-machine CI scaling** | ❌ Single runner | ❌ Single runner | ✅ Distributed agents |
| **Setup effort** | Zero | Built-in (`"cache": true`) | Connect token + CI config |
