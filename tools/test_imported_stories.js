#!/usr/bin/env node
// Regression tests for imported story navigation and completion.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const marker='function leStoryProgress(';
const start=html.indexOf(marker);
assert(start>=0,'missing leStoryProgress');
const brace=html.indexOf('{',start);
let depth=0,end=-1;
for(let i=brace;i<html.length;i++){if(html[i]==='{')depth++;if(html[i]==='}'&&--depth===0){end=i+1;break}}
assert(end>start,'unterminated leStoryProgress');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(html.slice(start,end)+'\nglobalThis.leStoryProgress=leStoryProgress;',sandbox);
const state={page:0,completed:false};
assert.strictEqual(sandbox.leStoryProgress(state,3,'prev'),true);
assert.strictEqual(state.page,0,'previous page must clamp at first page');
assert.strictEqual(sandbox.leStoryProgress(state,3,'complete'),false,
  'story cannot complete before the final page');
assert.strictEqual(sandbox.leStoryProgress(state,3,'next'),true);
assert.strictEqual(state.page,1);
assert.strictEqual(sandbox.leStoryProgress(state,3,'next'),true);
assert.strictEqual(state.page,2);
assert.strictEqual(sandbox.leStoryProgress(state,3,'next'),true);
assert.strictEqual(state.page,2,'next page must clamp at last page');
assert.strictEqual(sandbox.leStoryProgress(state,3,'complete'),true);
assert.strictEqual(state.completed,true);
assert.strictEqual(sandbox.leStoryProgress(state,3,'complete'),false,
  'completion must be idempotent');
console.log('PASS: imported story page navigation and completion state');
