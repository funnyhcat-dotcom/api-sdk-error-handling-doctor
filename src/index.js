const CHECKS = [
  { id: 'error-hierarchy', points: 10, message: 'Documents SDK error class hierarchy.', test: t => /(error class|exception|hierarchy|base error|ApiError|SDKError|extends)/i.test(t) },
  { id: 'status-code-mapping', points: 8, message: 'Maps HTTP status codes to SDK errors.', test: t => /(400|401|403|404|409|422|429|500|5xx|status code|HTTP status)/i.test(t) && /(map|mapping|throws|exception|error)/i.test(t) },
  { id: 'machine-codes', points: 8, message: 'Documents machine-readable error codes.', test: t => /(code|error_code|machine-readable|machine readable|invalid_request|rate_limited|not_found)/i.test(t) },
  { id: 'request-id', points: 7, message: 'Documents request/correlation IDs.', test: t => /(request id|request_id|correlation|trace id|x-request-id|support)/i.test(t) },
  { id: 'retryable', points: 9, message: 'Explains retryable errors.', test: t => /(retryable|retry|backoff|429|rate limit|timeout|idempotent|safe to retry)/i.test(t) },
  { id: 'rate-limit', points: 7, message: 'Documents rate limit handling.', test: t => /(rate limit|429|Retry-After|retry_after|quota|throttle)/i.test(t) },
  { id: 'network-timeout', points: 7, message: 'Covers network and timeout errors.', test: t => /(network|timeout|connection|DNS|TLS|socket|ECONNRESET|abort)/i.test(t) },
  { id: 'validation-details', points: 8, message: 'Shows validation field details.', test: t => /(validation|field|details|invalid|422|parameter|path)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes language-specific examples.', test: t => /(try|catch|except|catch \(|```js|```ts|```python|```java|```ruby)/i.test(t) && /(error|exception)/i.test(t) },
  { id: 'typed-properties', points: 8, message: 'Documents typed error properties.', test: t => /(status|headers|code|message|details|requestId|cause|response|retryAfter)/i.test(t) && /(property|properties|field|fields|attribute)/i.test(t) },
  { id: 'logging-redaction', points: 5, message: 'Mentions safe logging/redaction.', test: t => /(log|logging|redact|secret|token|password|PII|sensitive)/i.test(t) },
  { id: 'testing-mocking', points: 5, message: 'Explains testing/mocking errors.', test: t => /(test|testing|mock|fixture|simulate|fake|unit test)/i.test(t) },
  { id: 'compatibility', points: 8, message: 'Mentions compatibility/versioning.', test: t => /(version|backward compatible|breaking|migration|deprecat|new error|error code)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditSdkErrorHandlingDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(error|exception)/i.test(text) && !/(class|type|hierarchy|extends)/i.test(text)) warnings.push('SDK docs should expose typed error classes, not only generic messages.');
  if (/(retry|429|timeout)/i.test(text) && !/(idempotent|backoff|Retry-After|retry_after)/i.test(text)) warnings.push('Retry docs should explain idempotency, backoff, and Retry-After behavior.');
  if (/(log|logging|debug)/i.test(text) && !/(redact|secret|token|PII|sensitive)/i.test(text)) warnings.push('Error logging docs should mention redaction of sensitive data.');
  if (/(code|error code)/i.test(text) && !/(backward compatible|breaking|version|unknown)/i.test(text)) warnings.push('Error code docs should state compatibility rules and unknown-code handling.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'error-hierarchy': 'Document SDK error class hierarchy and base error type.',
    'status-code-mapping': 'Map common HTTP status codes to SDK exception/error types.',
    'machine-codes': 'Document stable machine-readable error codes.',
    'request-id': 'Expose request/correlation IDs for debugging and support.',
    retryable: 'Explain retryable errors, backoff, and idempotent retry safety.',
    'rate-limit': 'Document 429 handling and Retry-After/retry_after fields.',
    'network-timeout': 'Cover network, DNS, TLS, socket, abort, and timeout errors.',
    'validation-details': 'Show validation errors with field-level details.',
    examples: 'Add language-specific try/catch examples.',
    'typed-properties': 'List typed error properties such as status, code, requestId, headers, details, and retryAfter.',
    'logging-redaction': 'Add safe logging guidance and redaction of tokens, secrets, PII, and sensitive response data.',
    'testing-mocking': 'Show how to test or mock SDK errors in application code.',
    compatibility: 'Explain compatibility for adding/removing error codes or properties.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-sdk-error-handling-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
