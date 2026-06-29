# api-sdk-error-handling-doctor

A tiny zero-dependency CLI that grades API SDK documentation for error handling quality. It helps teams document typed exceptions, HTTP status mapping, machine-readable codes, request IDs, retry behavior, rate limits, network failures, validation details, logging, tests, and compatibility.

## Why people use it

SDK error docs should answer:

- What base error class should users catch?
- How do HTTP status codes map to SDK exceptions?
- Which properties are stable and machine-readable?
- How do users debug with request IDs?
- Which errors are retryable and how should backoff work?
- How do users safely log errors without leaking secrets?
- How can applications test and mock SDK failures?

`api-sdk-error-handling-doctor` turns those questions into a repeatable score.

## Run

```bash
npx api-sdk-error-handling-doctor docs/errors.md
npx api-sdk-error-handling-doctor README.md --min-score 90
npx api-sdk-error-handling-doctor docs/errors.md --json
```

No dependencies. Node.js 18+.

## What it checks

- SDK error class hierarchy
- HTTP status code to error type mapping
- Stable machine-readable error codes
- Request ID / correlation ID support
- Retryable errors, backoff, and idempotency
- Rate limit handling and `Retry-After`
- Network, DNS, TLS, socket, abort, and timeout errors
- Validation field details
- Language-specific try/catch examples
- Typed error properties
- Safe logging and redaction
- Testing/mocking examples
- Compatibility/versioning for error codes and properties

## CLI

```text
api-sdk-error-handling-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
