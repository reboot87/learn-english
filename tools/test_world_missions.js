#!/usr/bin/env node
// Regression tests for world mission retry and completion state.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const html = fs.readFileSync('index.html', 'utf8');
const product = fs.readFileSync('assets/js/product-completion.js', 'utf8');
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
function extractProduct(name) {
  const marker = `function ${name}(`;
  const start = product.indexOf(marker);
  assert(start >= 0, `missing product helper ${name}`);
  const signatureEnd = product.indexOf('){', start);
  assert(signatureEnd >= 0, 'missing product helper body: ' + name);
  const brace = signatureEnd + 1;
  let depth = 0;
  for (let i = brace; i < product.length; i++) {
    if (product[i] === '{') depth++;
    if (product[i] === '}' && --depth === 0) return product.slice(start, i + 1);
  }
  throw new Error(`unterminated product helper ${name}`);
}
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(extract('worldAnswerTransition')+'\n'+extract('worldRetryTransition')+'\n'+extract('worldRecordCompletion')+'\n'+extract('worldCompletionCount')+
  '\nglobalThis.worldAnswerTransition=worldAnswerTransition;globalThis.worldRetryTransition=worldRetryTransition;globalThis.worldRecordCompletion=worldRecordCompletion;globalThis.worldCompletionCount=worldCompletionCount;',sandbox);
const worldStart=html.indexOf('const WORLD_MISSIONS={');
const worldEnd=html.indexOf('function leBuildWorldScreen',worldStart);
assert(worldStart>=0&&worldEnd>worldStart,'missing world mission catalog');
const worldSandbox={};vm.createContext(worldSandbox);
vm.runInContext(html.slice(worldStart,worldEnd).replace('const WORLD_MISSIONS=','globalThis.WORLD_MISSIONS='),worldSandbox);
const worlds=worldSandbox.WORLD_MISSIONS;
for(const key of ['animal','story','yummy','ocean']){
  assert(worlds[key],`missing world: ${key}`);
  assert(worlds[key].items.length>=3,`${key} needs at least three missions`);
  for(const item of worlds[key].items){
    assert(item.title&&item.en&&item.cn&&item.question&&item.answer,`${key} mission text incomplete`);
    assert(item.options.length>=3,`${key} mission needs at least three choices`);
    assert(item.options.some(option=>option[1]===item.answer),`${key} answer must exist in its options`);
    assert.strictEqual(new Set(item.options.map(option=>option[1])).size,item.options.length,
      `${key} mission choices must be unique`);
  }
}
assert(html.includes("['yummyWorld','yummy']")&&html.includes("['oceanWorld','ocean']"),
  'Yummy Town and Ocean World must have dedicated routes');
assert(worlds.yummy.items.length>=8,'Yummy Town must contain at least eight real learning scenes');
for(const item of worlds.yummy.items){
 assert(item.word===item.answer,'Yummy mission target and answer must match: '+item.title);
 assert(item.en.length>=5&&item.cn.length>=4,'Yummy mission needs bilingual content: '+item.title);
 assert(item.hint&&item.question,'Yummy mission needs hint and question: '+item.title);
}
assert(html.includes('function leSpeakWorldText(text)'),'world lessons need sentence-level speech');
assert(html.includes('leSpeakWorldText(it.en)')&&html.includes('leSpeakWorldText(it.hint)'),'sentence and hint buttons must speak full phrases');

const progress={};
assert.strictEqual(sandbox.worldRecordCompletion(progress,'animal',0,100),true,'first completion is persisted');
assert.strictEqual(sandbox.worldRecordCompletion(progress,'animal',0,200),false,'replay must not award duplicate completion');
assert.strictEqual(sandbox.worldRecordCompletion(progress,'animal',1,300),true);
assert.strictEqual(sandbox.worldCompletionCount(progress,'animal'),2);
assert.strictEqual(sandbox.worldCompletionCount(progress,'story'),0);
assert.strictEqual(progress.animal['0'].completedAt,100);
assert.strictEqual(sandbox.worldRecordCompletion(progress,'animal',-1,400),false,'invalid mission indexes are rejected');

const productSandbox={};vm.createContext(productSandbox);
vm.runInContext(['productWorldMissionKey','productWorldMissionCompleted','productRecordWorldMissionCompletion','productWorldStoryCompleted','productRecordWorldStoryReward','productWorldCompletionCount'].map(extractProduct).join('\n')+'\nglobalThis.productWorldMissionKey=productWorldMissionKey;globalThis.productWorldMissionCompleted=productWorldMissionCompleted;globalThis.productRecordWorldMissionCompletion=productRecordWorldMissionCompletion;globalThis.productWorldCompletionCount=productWorldCompletionCount;globalThis.productWorldStoryCompleted=productWorldStoryCompleted;globalThis.productRecordWorldStoryReward=productRecordWorldStoryReward;',productSandbox);
const builtInMission=['Rabbit','Look','兔子','🐰','rabbit'];
const importedMission=['Story','Hi','你好','📖','story','pack_one_story'];
const savedWorld={};
assert.strictEqual(productSandbox.productRecordWorldMissionCompletion(savedWorld,'forest',builtInMission,500),true);
assert.strictEqual(productSandbox.productRecordWorldMissionCompletion(savedWorld,'forest',builtInMission,600),false,'built-in replay must not grant a second reward');
assert.strictEqual(productSandbox.productRecordWorldMissionCompletion(savedWorld,'story',importedMission,700),true);
assert.strictEqual(productSandbox.productWorldMissionCompleted(savedWorld,'story',importedMission),true);
assert.strictEqual(productSandbox.productWorldCompletionCount(savedWorld,'forest',[builtInMission]),1,'completed built-in missions appear in world progress');
assert.strictEqual(savedWorld['forest:rabbit'].completedAt,500);
assert.strictEqual(savedWorld['story:pack_one_story'].completedAt,700,'imported story progress must use a pack-qualified stable ID');
assert(product.includes('v2.stars+=3'), 'world missions should grant a one-time three-star completion reward');
const storyHistory=[],storyProgress={};
assert.strictEqual(productSandbox.productRecordWorldStoryReward(storyProgress,storyHistory,'pack_one_story',800),true,'first imported-story completion grants one reward');
assert.strictEqual(productSandbox.productRecordWorldStoryReward(storyProgress,storyHistory,'pack_one_story',900),false,'re-reading an imported story must not grant duplicate stars');
assert.strictEqual(productSandbox.productWorldStoryCompleted(storyProgress,'pack_one_story',storyHistory),true);
const shelfHistory=[{id:'pack_one_story',kind:'imported-story',at:750}];
assert.strictEqual(productSandbox.productWorldStoryCompleted({},'pack_one_story',shelfHistory),true,'story shelf completion must be visible to the world route');
assert.strictEqual(productSandbox.productWorldStoryCompleted({},'new_story_id',[{id:'old_story_id',kind:'imported-story'}],0,'old_story_id'),true,'legacy story rewards must remain idempotent after record ID migration');
assert.strictEqual(productSandbox.productRecordWorldStoryReward({},shelfHistory,'pack_one_story',950),false,'the world route must not re-award a story already completed in the shelf');
storyHistory.length=0;
assert.strictEqual(productSandbox.productWorldStoryCompleted(storyProgress,'pack_one_story'),true,'reward protection must survive bounded recent-history trimming');
assert.strictEqual(productSandbox.productWorldCompletionCount(storyProgress,'story',[importedMission],storyHistory),1,'completed imported stories appear in world progress');

const activeWorldMission=product.slice(product.indexOf('function worldMission'),product.indexOf('// Preserve world routes'));
assert(activeWorldMission.includes("window.LERecordAssessmentResult?.(target.id,'listening',ok)"), 'Story Castle missions must record listening evidence');
assert(activeWorldMission.includes('leRecordQuizAttempt(v2,ok)'), 'Story Castle attempts must update parent-report accuracy');
assert(product.includes('leLoadStoryProgress(recordId,st.pages.length,legacyRecordId)'), 'Story Castle reader must resume saved page and migrate legacy IDs');
assert(product.includes('leSaveStoryProgress(recordId,state)'), 'Story Castle reader must save page navigation and completion');
assert(!product.includes("buildWorld('yummyWorld'")&&!product.includes("buildWorld('oceanWorld'")&&!product.includes("buildWorld('forestWorld'"), 'legacy renderer must not overwrite canonical Yummy, Ocean or Animal pages');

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
console.log('PASS: four world catalogs, mission choices, retry and completion lock');
