# SDK error handling

All SDK errors extend `AcmeSDKError`. API responses that reach the server throw `AcmeAPIError`; network, DNS, TLS, socket, abort, and timeout failures throw `AcmeConnectionError`.

## Error class hierarchy

| Error class | Parent | When it is thrown |
|---|---|---|
| `AcmeSDKError` | `Error` | Base error for every SDK failure |
| `AcmeAPIError` | `AcmeSDKError` | Server returned a non-2xx HTTP status code |
| `AcmeAuthenticationError` | `AcmeAPIError` | `401` invalid API key or expired token |
| `AcmePermissionError` | `AcmeAPIError` | `403` permission denied |
| `AcmeNotFoundError` | `AcmeAPIError` | `404` resource not found |
| `AcmeConflictError` | `AcmeAPIError` | `409` version conflict or duplicate request |
| `AcmeValidationError` | `AcmeAPIError` | `400` or `422` invalid request/field validation |
| `AcmeRateLimitError` | `AcmeAPIError` | `429` rate limit exceeded |
| `AcmeInternalServerError` | `AcmeAPIError` | `500` and other `5xx` responses |
| `AcmeConnectionError` | `AcmeSDKError` | DNS, TLS, socket, timeout, abort, ECONNRESET |

## Typed properties

Every `AcmeAPIError` exposes stable properties: `status`, `code`, `message`, `details`, `headers`, `requestId`, `retryAfter`, `response`, and `cause`. `requestId` comes from `x-request-id` and should be included in support tickets.

```json
{
  "error": {
    "code": "invalid_request",
    "message": "Email is invalid",
    "details": [
      { "field": "email", "reason": "must be a valid email address" }
    ],
    "request_id": "req_123"
  }
}
```

## JavaScript example

```js
try {
  await client.customers.create({ email: "bad" });
} catch (error) {
  if (error instanceof AcmeValidationError) {
    console.log(error.status, error.code, error.requestId);
    for (const detail of error.details) console.log(detail.field, detail.reason);
  } else if (error instanceof AcmeRateLimitError) {
    await sleep(error.retryAfter * 1000);
  } else if (error instanceof AcmeConnectionError) {
    // Safe to retry only when the operation is idempotent.
  } else {
    throw error;
  }
}
```

## Retries, rate limits, and network failures

`429`, `500`, `502`, `503`, `504`, connection reset, DNS, TLS, socket, timeout, and abort errors are retryable when the operation is idempotent or an idempotency key was supplied. Use exponential backoff with jitter. Honor the `Retry-After` header or `retry_after` property when present.

## Safe logging

It is safe to log `status`, `code`, `message`, `requestId`, and field names. Redact bearer tokens, API keys, passwords, secrets, PII, authorization headers, request bodies, and sensitive response data before logging. Do not dump the full `response` object in production logs.

## Testing and mocking

Unit tests can construct SDK errors directly:

```js
const error = new AcmeRateLimitError({
  status: 429,
  code: "rate_limited",
  requestId: "req_test",
  retryAfter: 30
});
```

Mock `AcmeConnectionError` to simulate timeouts and mock `AcmeValidationError` fixtures to test form-level field handling.

## Compatibility

Adding a new error code is backward compatible when clients treat unknown error codes as generic `AcmeAPIError`. Removing an error code, changing class mapping, renaming properties, or changing retryability is a breaking version change requiring migration notes and a deprecation window.
