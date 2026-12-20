#!/usr/bin/env node
// Regression tests for spaced-repetition due-date decisions.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const html = fs.readFileSync('index.html', 'utf8');
const marker = 'function leReviewDueAt(';
const start = html.indexOf(marker);
assert(start >= 0, 'missing leReviewDueAt');
const brace = html.indexOf('{', start);
let depth = 0, end = -1;
for (let i = brace; i < html.length; i++) {
  if (html[i] === '{') depth++;
  if (html[i] === '}' && --depth === 0) { end = i + 1; break; }
}
assert(end > start, 'unterminated leReviewDueAt');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(html.slice(start, end) + '\nglobalThis.leReviewDueAt=leReviewDueAt;', sandbox);
const now = 1000000;
assert.strictEqual(sandbox.leReviewDueAt(null, now), true, 'new words are due');
assert.strictEqual(sandbox.leReviewDueAt({due:0}, now), true, 'unscheduled words are due');
assert.strictEqual(sandbox.leReviewDueAt({due:now-1}, now), true, 'past due words are due');
assert.strictEqual(sandbox.leReviewDueAt({due:now}, now), true, 'words are due at the exact due time');
assert.strictEqual(sandbox.leReviewDueAt({due:now+1}, now), false, 'future words are not due');
console.log('PASS: spaced-repetition due-date boundaries');
