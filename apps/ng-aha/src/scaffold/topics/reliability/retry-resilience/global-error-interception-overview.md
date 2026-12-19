# Global Error Interception — Overview

> **Mental Model:** The airport customs desk. Every HTTP error passes through it: `503` drops the maintenance shield, `500` radios telemetry, and `422` gets handed back to the component's form.

## The Cheat Sheet

- **Interceptor Order:** Register `[globalErrorInterceptor, retryInterceptor]` so `globalError` only fires **after** all retries fail.
- **Always re-throw:** End with `return throwError(() => error)` so components know the request failed and can stop loading spinners.
- **Opt-out escape hatch:** Use `SILENT_ERROR` (`HttpContextToken`) for background polling so it doesn't spam toasts.
- **Don't log `4xx` to Sentry:** Only send `5xx` to telemetry; `400/404/422` belong to the component.

```ts
// Correct order in app.config.ts:
provideHttpClient(
  withInterceptors([globalErrorInterceptor, retryInterceptor])
)
```
