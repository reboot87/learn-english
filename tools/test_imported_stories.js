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
const normStart=html.indexOf('function leNormalizeStoryProgress(');
assert(normStart>=0,'missing leNormalizeStoryProgress');
const normBrace=html.indexOf('{',normStart);let normDepth=0,normEnd=-1;
for(let i=normBrace;i<html.length;i++){if(html[i]==='{')normDepth++;if(html[i]==='}'&&--normDepth===0){normEnd=i+1;break}}
assert(normEnd>normStart,'unterminated leNormalizeStoryProgress');
const sandbox={};
vm.createContext(sandbox);
const shelfStart=html.indexOf('function leCollectStoryShelf(');assert(shelfStart>=0,'missing leCollectStoryShelf');const shelfBrace=html.indexOf('{',shelfStart);let shelfDepth=0,shelfEnd=-1;for(let i=shelfBrace;i<html.length;i++){if(html[i]==='{')shelfDepth++;if(html[i]==='}'&&--shelfDepth===0){shelfEnd=i+1;break}}assert(shelfEnd>shelfStart,'unterminated leCollectStoryShelf');\nvm.runInContext(html.slice(start,end)+'\n'+html.slice(normStart,normEnd)+'\nglobalThis.leStoryProgress=leStoryProgress;globalThis.leNormalizeStoryProgress=leNormalizeStoryProgress;globalThis.leCollectStoryShelf=leCollectStoryShelf;',sandbox);
let normalized=sandbox.leNormalizeStoryProgress({page:99,completed:false},3);
assert.strictEqual(normalized.page,2);assert.strictEqual(normalized.completed,false);
normalized=sandbox.leNormalizeStoryProgress({page:0,completed:true},3);
assert.strictEqual(normalized.page,2,'completed stories resume on final page');assert.strictEqual(normalized.completed,true);
normalized=sandbox.leNormalizeStoryProgress({page:-4,completed:false},3);
assert.strictEqual(normalized.page,0);assert.strictEqual(normalized.completed,false);
const shelf=sandbox.leCollectStoryShelf([{id:'builtin-rabbit',title:'Benny and the Little Rabbit',pages:[{en:'Hi',cn:'你好'}]}],[{id:'pack-one',stories:[{id:'ocean',title:'Ocean Story',pages:[{en:'Sea',cn:'海'}]}]}]);\nassert.strictEqual(shelf.length,2);assert.strictEqual(shelf[0]._recordId,'builtin-rabbit');assert.strictEqual(shelf[1]._recordId,'pack-one_ocean');\nconst state={page:0,completed:false};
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
assert.strictEqual(sandbox.leStoryProgress(state,3,'prev'),true,
  'completed stories must remain readable');
assert.strictEqual(state.page,1);
console.log('PASS: imported story page navigation and completion state');
