# Trace & Correlation Identifiers — Quick Overview

> **Mental Model:** `X-Correlation-ID` is your **baggage tag** (stays with you the whole trip). `X-Request-ID` is your **boarding pass** (new one for each flight leg). `traceparent` is the **international W3C barcode**.

## The Golden Rules
1. **Correlation vs. Request:** Keep `X-Correlation-ID` constant across retries and related calls; generate a fresh `X-Request-ID` per HTTP attempt.
2. **W3C `traceparent`:** Format is `00-<32-hex-traceId>-<16-hex-spanId>-01`—works out of the box with OpenTelemetry/Datadog/Jaeger.
3. **CORS Trap:** Adding custom headers triggers `OPTIONS` preflight. Whitelist them on your backend, and **never** send them to third-party APIs (like S3 or Stripe).
