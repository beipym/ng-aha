# CSP Reporting & Rollout: Testing Without Breaking Production

## 1. The Mental Model: The Bouncer in Training

Dropping a strict `Content-Security-Policy` straight into production is like hiring a brand-new bouncer and telling him to tackle anyone who looks slightly suspicious. Sure, he'll stop attackers—right after he tackles your analytics script, your payment widget, and your CEO's favorite font.

**`Content-Security-Policy-Report-Only`** is the **bouncer in training**:
- He stands at the door, checks every single script, image, and frame against the clipboard, and **radios the manager** (`report-to` / `report-uri`) whenever someone breaks a rule.
- **Crucially:** He **doesn't block anything**. Your app keeps working 100% normally while you collect real-world violation data.

> **💡 Aha! #1: You can run `Content-Security-Policy` AND `Content-Security-Policy-Report-Only` at the same time!**
> Enforce a safe baseline in `Content-Security-Policy` (e.g., `object-src 'none'; frame-ancestors 'none'`) while testing a **stricter** policy in `Content-Security-Policy-Report-Only` (e.g., nonces + tight `connect-src`).

---

## 2. `report-uri` vs `report-to`: The Two Reporting Mechanisms

### `report-uri` (Legacy, Universally Supported)
You give it a URL, and the browser `POST`s a JSON report (`Content-Type: application/csp-report`) whenever a violation happens.
- **Status:** Officially deprecated in CSP Level 3, **but** still supported by every major browser.

### `report-to` (Modern Reporting API)
You define a named endpoint in a separate `Reporting-Endpoints` HTTP header, then reference that name in `report-to`.
- **Status:** The modern standard (`Content-Type: application/reports+json`), batches reports, and works with other browser APIs.

```http
# Modern + Legacy together (recommended for maximum browser coverage)
Reporting-Endpoints: csp-endpoint="https://csp-reports.myapp.com/collect"
Content-Security-Policy-Report-Only:
  default-src 'self';
  script-src 'nonce-8fK2pQ9x' 'strict-dynamic';
  report-uri https://csp-reports.myapp.com/collect;
  report-to csp-endpoint;
```

> **⚠️ Gotcha: Modern browsers ignore `report-uri` if `report-to` is present!**
> That's actually a **good** thing—it prevents double-reporting. Browsers that support `report-to` use `report-to`; older browsers fall back to `report-uri`. Just make sure your collector endpoint accepts both `application/csp-report` and `application/reports+json`.

---

## 3. What a Violation Report Looks Like

When a violation happens, the browser sends a JSON payload like this:

```json
{
  "csp-report": {
    "document-uri": "https://app.myapp.com/dashboard",
    "violated-directive": "script-src-elem",
    "effective-directive": "script-src-elem",
    "blocked-uri": "https://evil-or-forgotten-cdn.com/widget.js",
    "original-policy": "default-src 'self'; script-src 'nonce-8fK2pQ9x' ...",
    "disposition": "report"
  }
}
```
Notice `"disposition": "report"` (for `Report-Only`) vs `"disposition": "enforce"` (when actually blocked).

> **💡 Aha! #2: Expect noise from browser extensions and antivirus tools!**
> Users' Chrome extensions (Grammarly, ad blockers, password managers) love injecting `<script>` tags into pages. Your `report-uri` **will** get flooded with `blocked-uri: "chrome-extension://..."` or `"moz-extension://..."`. Filter those out in your collector before panicking!

---

## 4. The 3-Phase Production Rollout Playbook

1. **Phase 1: Observe (`Report-Only`)**
   - Deploy `Content-Security-Policy-Report-Only` with your target strict policy + `report-uri` / `report-to`.
   - Collect reports for 1–2 weeks. Fix missing domains, add `CSP_NONCE` to Angular/UI libs, and filter out browser extension noise.
2. **Phase 2: Enforce Baseline + Report Strict**
   - Move safe, high-impact rules (`object-src 'none'`, `frame-ancestors 'none'`) into `Content-Security-Policy`.
   - Keep tightening `script-src` and `connect-src` in `Report-Only` until violation volume drops to near zero.
3. **Phase 3: Full Enforcement**
   - Promote the full policy to `Content-Security-Policy` (keep `report-to` / `report-uri` active so you get alerted if a new deploy or XSS attempt triggers a violation!).

> **⚠️ Gotcha: `Report-Only` is ignored in `<meta>` tags!**
> Just like `frame-ancestors`, `Content-Security-Policy-Report-Only` **only works as an HTTP response header**. Putting it in `<meta http-equiv="...">` does nothing.

---

## 5. Quick Comparison Table

| Feature | `report-uri` | `report-to` |
| :--- | :--- | :--- |
| **Spec Status** | Deprecated (CSP2), still widely supported | Modern standard (Reporting API) |
| **Header Setup** | Inline URL inside CSP header | Requires `Reporting-Endpoints` header + name in CSP |
| **Content-Type** | `application/csp-report` | `application/reports+json` (batched) |
| **Works in `<meta>`?** | ❌ No | ❌ No |
| **Best Practice** | Include both `report-uri` and `report-to` | Include both `report-uri` and `report-to` |
