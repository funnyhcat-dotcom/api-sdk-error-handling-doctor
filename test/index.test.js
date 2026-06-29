import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditSdkErrorHandlingDocs, formatReport, parseArgs } from '../src/index.js';

const good = readFileSync(new URL('../examples/good.md', import.meta.url), 'utf8');
const bad = readFileSync(new URL('../examples/bad.md', import.meta.url), 'utf8');

test('good SDK error handling docs score highly', () => {
  const report = auditSdkErrorHandlingDocs(good, { minScore: 90 });
  assert.equal(report.passed, true);
  assert.ok(report.score >= 95);
});

test('bad docs fail with recommendations', () => {
  const report = auditSdkErrorHandlingDocs(bad, { minScore: 80 });
  assert.equal(report.passed, false);
  assert.ok(report.score < 30);
  assert.ok(report.recommendations.some(r => r.includes('error class hierarchy')));
});

test('warnings catch SDK error rough edges', () => {
  const report = auditSdkErrorHandlingDocs('error exception retry 429 timeout log logging error code', { minScore: 1 });
  assert.ok(report.warnings.length >= 3);
});

test('formats readable report', () => {
  assert.match(formatReport(auditSdkErrorHandlingDocs(bad)), /api-sdk-error-handling-doctor score/);
});

test('parses args', () => {
  assert.deepEqual(parseArgs(['docs.md', '--min-score', '90', '--json']), { file: 'docs.md', minScore: 90, json: true, help: false, expectFail: false });
});
