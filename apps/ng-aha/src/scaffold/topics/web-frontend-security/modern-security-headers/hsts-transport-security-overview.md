# HSTS (`Strict-Transport-Security`) — Quick-Look Cheatsheet

**Mental Model:** A sticky note taped to the browser's forehead saying: *"Never talk to this site over HTTP again. Ever."*

## The Header
```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

- **`max-age=<seconds>`**: How long the browser remembers (`31536000` = 1 year; `0` = forget immediately).
- **`includeSubDomains`**: Applies the rule to *every* subdomain (`api.`, `staging.`, `legacy-printer.`).
- **`preload`**: Tells browser vendors to hardcode your domain into their source code. (Requires submitting to [hstspreload.org](https://hstspreload.org/)).

## 💡 Aha! & ⚠️ Gotchas
- **Zero-byte redirect:** When HSTS is active, `http://` requests are upgraded to `https://` *inside the browser* (`307 Internal Redirect`) before hitting the network.
- **No "Proceed Anyway" button:** If your cert expires on an HSTS domain, users are **hard-blocked**.
- **HTTP headers are ignored:** Browsers only accept HSTS over a valid HTTPS connection.
- **Preload is a tattoo:** Easy to get on, takes **months** to get off. Don't add `preload` lightly.

## Safe Rollout Playbook
1. Test with `max-age=300` (5 minutes).
2. Ramp up to `max-age=31536000` (1 year).
3. Add `includeSubDomains` *only* after auditing every single subdomain.
4. Add `preload` *only* if you're ready to commit for life.
