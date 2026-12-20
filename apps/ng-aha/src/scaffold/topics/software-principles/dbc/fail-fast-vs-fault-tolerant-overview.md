# Fail-Fast vs. Fault-Tolerant Design — Quick Overview

Think of **Fail-Fast** as a **smoke detector** (scream immediately when something's wrong) and **Fault-Tolerant** as an **airplane** (lose an engine, keep flying).

## The 30-Second Cheatsheet

| | Fail-Fast | Fault-Tolerant |
| :--- | :--- | :--- |
| **Motto** | "Crash loud, crash early." | "The show must go on." |
| **Use For** | **Bugs** & bad config | **Network/3rd-party failures** |
| **Example** | Missing `JWT_SECRET` on boot | ML recommendations API times out → show popular items |

## Golden Rules
- **Fail-fast for programmer errors, fault-tolerant for operational failures.**
- **Fail-fast at startup, fault-tolerant per request.**
- **Never "gracefully degrade" security.** If auth fails, reject immediately.
- **Don't swallow bugs in `try/catch`:** Catch specific operational errors; let unexpected bugs surface.
