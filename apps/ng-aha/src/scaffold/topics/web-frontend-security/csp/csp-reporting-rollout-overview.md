# CSP Reporting & Rollout — Quick-Look Cheatsheet

> **Mental Model:** `Content-Security-Policy-Report-Only` is the **bouncer in training**—he logs every violation to your server without blocking a single user.

## Key Rules
1. **Always start with `Content-Security-Policy-Report-Only`** in production before enforcing.
2. **Include both `report-uri` and `report-to`** for maximum browser coverage (modern browsers use `report-to` and ignore `report-uri`, so no double-reporting).
3. **You can send both headers at once:** enforce safe rules (`object-src 'none'`, `frame-ancestors 'none'`) in `Content-Security-Policy`, and test stricter rules in `Report-Only`.
4. **Filter out `chrome-extension://` noise**—user browser extensions will spam your collector.
5. **Never use `<meta>` tags** for `Report-Only` (it's silently ignored—must be an HTTP header).

## Copy-Paste Rollout Header

```http
Reporting-Endpoints: csp-endpoint="https://csp-reports.myapp.com/collect"
Content-Security-Policy-Report-Only:
  default-src 'self';
  script-src 'nonce-RANDOM_NONCE' 'strict-dynamic';
  object-src 'none';
  frame-ancestors 'none';
  report-uri https://csp-reports.myapp.com/collect;
  report-to csp-endpoint;
```
