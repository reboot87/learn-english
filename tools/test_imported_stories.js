#!/usr/bin/env node
// Regression tests for imported story reading and completion.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
function extract(name){
  const marker=`function ${name}(`;
  const start=html.indexOf(marker);
  assert(start>=0,`missing ${name}`);
  const brace=html.indexOf('{',start);
  let depth=0;
  for(let i=brace;i<html.length;i++){
    if(html[i]==='{')depth++;
    if(html[i]==='}'&&--depth===0)return html.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const stored={};
const sandbox={LE_STORY_PROGRESS_KEY:'story-progress-test',localStorage:{getItem:key=>stored[key]??null,setItem:(key,value)=>{stored[key]=value}}};
vm.createContext(sandbox);
vm.runInContext(
  extract('leStoryProgress')+'\n'+
  extract('leNormalizeStoryProgress')+'\n'+
  extract('leStoryRecordId')+'\n'+extract('leLoadStoryProgress')+'\n'+extract('leCollectStoryShelf')+'\n'+extract('leBuildBuiltinStories')+'\n'+
  'globalThis.leStoryProgress=leStoryProgress;globalThis.leNormalizeStoryProgress=leNormalizeStoryProgress;globalThis.leStoryRecordId=leStoryRecordId;globalThis.leLoadStoryProgress=leLoadStoryProgress;globalThis.leCollectStoryShelf=leCollectStoryShelf;globalThis.leBuildBuiltinStories=leBuildBuiltinStories;',
  sandbox
);
let normalized=sandbox.leNormalizeStoryProgress({page:99,completed:false},3);
assert.strictEqual(normalized.page,2);
assert.strictEqual(normalized.completed,false);
normalized=sandbox.leNormalizeStoryProgress({page:0,completed:true},3);
assert.strictEqual(normalized.page,2,'completed stories resume on final page');
assert.strictEqual(normalized.completed,true);
normalized=sandbox.leNormalizeStoryProgress({page:-4,completed:false},3);
assert.strictEqual(normalized.page,0);
assert.strictEqual(normalized.completed,false);
const builtin=sandbox.leBuildBuiltinStories([{en:'Rabbit',cn:'兔子'},{en:'Duck',cn:'鸭子'},{en:'Bird',cn:'小鸟'},{en:'Hello',cn:'你好'}]);
assert.strictEqual(builtin.length,4,'the built-in story shelf must cover the four learning worlds');
assert(builtin.every(story=>story.pages.length>=3),'every built-in story needs multiple pages');
assert.strictEqual(builtin[1].id,'builtin-yummy');
assert.strictEqual(builtin[2].id,'builtin-ocean');
assert.strictEqual(builtin[3].id,'builtin-forest');
const shelf=sandbox.leCollectStoryShelf(
  [{id:'builtin-rabbit',title:'Benny and the Little Rabbit',pages:[{en:'Hi',cn:'你好'}]}],
  [{id:'pack-one',stories:[{id:'ocean',title:'Ocean Story',pages:[{en:'Sea',cn:'海'}]}]}]
);
assert.strictEqual(shelf.length,2);
assert.strictEqual(shelf[0]._recordId,'builtin-rabbit');
assert.strictEqual(shelf[1]._recordId,'["pack-one","ocean"]');
assert.strictEqual(shelf[1]._legacyRecordId,'pack-one_ocean');
assert.notStrictEqual(sandbox.leStoryRecordId('abc_def','gh'),sandbox.leStoryRecordId('abc','def_gh'),'pack/story ID pairs must not collide when either ID contains underscores');
stored['story-progress-test']=JSON.stringify({'pack-one_ocean':{page:1,completed:false}});
const migrated=sandbox.leLoadStoryProgress(shelf[1]._recordId,3,shelf[1]._legacyRecordId);
assert.strictEqual(migrated.page,1,'legacy story reading progress must migrate to the collision-safe ID');
assert(JSON.parse(stored['story-progress-test'])[shelf[1]._recordId],'migrated story progress must be persisted under the new ID');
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
assert(html.includes("(x.kind==='imported-story'||x.kind==='world-story')"), 'story shelf must recognize rewards already claimed through the world reader');
assert.strictEqual(sandbox.leStoryProgress(state,3,'complete'),false,
  'completion must be idempotent');
assert.strictEqual(sandbox.leStoryProgress(state,3,'prev'),true,
  'completed stories must remain readable');
assert.strictEqual(state.page,1);
console.log('PASS: built-in/imported story shelf, page navigation, progress and completion');
