#!/usr/bin/env node
// Regression tests for world mission retry and completion state.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const html = fs.readFileSync('index.html', 'utf8');
function extract(name) {
  const marker = `function ${name}(`;
  const start = html.indexOf(marker);
  assert(start >= 0, `missing ${name}`);
  const brace = html.indexOf('{', start);
  let depth = 0;
  for (let i = brace; i < html.length; i++) {
    if (html[i] === '{') depth++;
    if (html[i] === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(extract('worldAnswerTransition')+'\n'+extract('worldRetryTransition')+
  '\nglobalThis.worldAnswerTransition=worldAnswerTransition;globalThis.worldRetryTransition=worldRetryTransition;',sandbox);
const attempt={answered:false,completed:false};
let result=sandbox.worldAnswerTransition(attempt,false);
assert.strictEqual(result.accepted,true);
assert.strictEqual(result.retry,true);
assert.strictEqual(attempt.answered,true);
assert.strictEqual(sandbox.worldAnswerTransition(attempt,true).accepted,false,
  'must wait for explicit retry before accepting another answer');
assert.strictEqual(sandbox.worldRetryTransition(attempt),true);
result=sandbox.worldAnswerTransition(attempt,true);
assert.strictEqual(result.correct,true);
assert.strictEqual(attempt.completed,true);
assert.strictEqual(sandbox.worldRetryTransition(attempt),false,
  'completed mission cannot be reopened as a retry');
assert.strictEqual(sandbox.worldAnswerTransition(attempt,true).accepted,false,
  'completed mission must reject duplicate answers');
console.log('PASS: world mission wrong-answer retry and completion lock');
