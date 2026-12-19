# Global Error Interception (UI Notifications, Maintenance Shields & Telemetry)

## 1. The Mental Model: The Airport Customs Desk

Without a global error interceptor, every single Angular service has to wrap its `http.get()` in `catchError()`—like making every passenger on a plane personally negotiate with air traffic control.

A **Global Error Interceptor** is the airport customs desk: *every* incoming HTTP response passes through it.
- **Routine baggage issue (`400`/`422`):** Let the local component handle it (form validation).
- **VIP / Security issue (`401`/`403`):** Redirect or show a permission toast.
- **Airport is on fire (`503`):** Drop the **Maintenance Shield** across the whole app.
- **Weird crash (`500`):** Quietly radio **Telemetry** (Sentry/Datadog) while showing a polite *"Something went wrong"* toast.

---

## 2. The Architecture: Mapping Status Codes to Actions

```ts
import { HttpInterceptorFn, HttpErrorResponse, HttpContextToken } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

export const SILENT_ERROR = new HttpContextToken<boolean>(() => false);

export const globalErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const maintenance = inject(MaintenanceService);
  const telemetry = inject(TelemetryService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      // Allow specific calls to opt out of global UI noise
      if (req.context.get(SILENT_ERROR)) {
        return throwError(() => error);
      }

      switch (error.status) {
        case 0:
          toast.error('No internet connection. Check your network.');
          break;
        case 403:
          toast.warning('You do not have permission to perform this action.');
          break;
        case 429:
          toast.warning('Slow down! Too many requests.');
          break;
        case 503:
          maintenance.activate(); // Shows full-screen maintenance shield
          break;
        case 500:
        case 502:
        case 504:
          telemetry.captureException(error, { url: req.url, method: req.method });
          toast.error('Server hiccup. Our team has been notified.');
          break;
        // 400, 404, 422: Let the calling component handle inline!
      }

      // ALWAYS re-throw so local subscribers know the request failed!
      return throwError(() => error);
    })
  );
};
```

> **💡 Aha! #1: Always re-throw (`throwError(() => error)`)!**
> If you return `EMPTY` or `of(null)` in a global interceptor, your component's `subscribe({ next })` will think the request **succeeded** with `null`! Always re-throw so loading spinners stop and `error` callbacks fire.

> **⚠️ Gotcha: Interceptor Order Matters!**
> Register `retryInterceptor` **before** `globalErrorInterceptor` in `provideHttpClient(withInterceptors([retryInterceptor, globalErrorInterceptor]))`. Why?
> - Request goes: `retry` -> `globalError` -> `backend`.
> - Error comes back: `backend` -> `globalError` -> `retry`!
> Wait—**flip that!** In Angular, responses flow in **reverse** order of registration. If `globalError` is *after* `retry`, `globalError` will fire **4 times** (once per failed retry)!
> **Correct order:** `[globalErrorInterceptor, retryInterceptor]`. That way `retry` handles the 3 attempts first, and `globalError` only sees the *final* failure!

---

## 3. Edge Cases & Pro Tips

- **Deduplicating Toasts:** If a dashboard fires 6 parallel `GET` requests and the user's Wi-Fi drops, you don't want 6 identical *"No internet"* toasts stacked on screen. Debounce or deduplicate messages in your `ToastService`.
- **Telemetry Filtering:** Don't send `401`, `403`, or `404` to Sentry—those are normal user/client states, not server bugs, and they'll burn through your error quota.
- **Opt-Out Escape Hatch:** Background polling or health-checks shouldn't pop error toasts. Pass `context: new HttpContext().set(SILENT_ERROR, true)`.

---

## 4. Comparison: Global vs. Local Error Handling

| Concern | Global Interceptor | Local `catchError` |
| :--- | :--- | :--- |
| **Maintenance (`503`)** | Best place | Awful (duplicated everywhere) |
| **Telemetry (`500`)** | Best place | Easy to forget |
| **Form Validation (`422`)** | Too generic | **Best place** (map to form fields) |
| **Auth Refresh (`401`)** | Dedicated Auth Interceptor | Never |
