#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditSdkErrorHandlingDocs, formatReport, parseArgs } from '../src/index.js';

function main(argv) {
  let options;
  try { options = parseArgs(argv); } catch (error) { console.error(error.message); return 2; }
  if (options.help) {
    console.log(`api-sdk-error-handling-doctor

Usage:
  api-sdk-error-handling-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]

Checks API SDK error handling docs:
  - error hierarchy, status mapping, machine codes, request IDs
  - retries, rate limits, network/timeout, validation details
  - examples, typed properties, safe logging, testing, compatibility

Examples:
  api-sdk-error-handling-doctor docs/errors.md
  api-sdk-error-handling-doctor README.md --min-score 90 --json`);
    return 0;
  }
  if (!options.file) { console.error('Missing file. Run: api-sdk-error-handling-doctor <README.md|docs.md>'); return 2; }
  let text;
  try { text = readFileSync(resolve(options.file), 'utf8'); } catch (error) { console.error(`Cannot read ${options.file}: ${error.message}`); return 2; }
  const report = auditSdkErrorHandlingDocs(text, options);
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
  const passed = report.score >= options.minScore;
  if (options.expectFail) return passed ? 1 : 0;
  return passed ? 0 : 1;
}
process.exitCode = main(process.argv.slice(2));
