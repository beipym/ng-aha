# Robustness Principle (Postel's Law) — Quick Overview

> *"Be conservative in what you do, be liberal in what you accept from others."*

Think of it as a **polite translator**: speak textbook grammar (strict output), but forgive accents and typos when listening (flexible input).

## The 30-Second Cheatsheet

| | Liberal Input | Conservative Output |
| :--- | :--- | :--- |
| **What it means** | Accept messy/legacy formats at the edge | Emit clean, canonical, spec-compliant data |
| **Example** | Accept `"true"`, `true`, or `1` | Always return `true` (boolean) |

## Advanced Gotchas
- **Normalize at the edge, be strict inside:** Don't let "liberal" parsing leak into your core domain logic.
- **Parser differentials = security holes:** If your WAF and backend forgive different things, attackers get **HTTP Request Smuggling**.
- **Spec rot (RFC 9413):** If everyone accepts broken input, broken input becomes the new standard.
- **Rule of thumb:** Be liberal for **humans** (UI/search), strict for **machines & security** (APIs, auth, protocols).
