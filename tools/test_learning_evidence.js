#!/usr/bin/env node
// Regression tests for consistent evidence + spaced repetition updates.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const product=fs.readFileSync('assets/js/product-completion.js','utf8');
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
function extractProduct(name){
  const marker=`function ${name}(`;
  const start=product.indexOf(marker);
  assert(start>=0,`missing product helper ${name}`);
  const signatureEnd=product.indexOf('){',start);assert(signatureEnd>=0,'missing function body for '+name);const brace=signatureEnd+1;
  let depth=0;
  for(let i=brace;i<product.length;i++){
    if(product[i]==='{')depth++;
    if(product[i]==='}'&&--depth===0)return product.slice(start,i+1);
  }
  throw new Error(`unterminated product helper ${name}`);
}

const wordSandbox={};vm.createContext(wordSandbox);
vm.runInContext(extractProduct('wordLevel')+'\nglobalThis.wordLevel=wordLevel;',wordSandbox);
assert.strictEqual(wordSandbox.wordLevel({box:3}),'掌握','three consecutive correct answers mark a word mastered');
assert.strictEqual(wordSandbox.wordLevel({box:2,exposure:{attempts:1},listening:{attempts:1,accuracy:100}}),'熟悉');
assert.strictEqual(wordSandbox.wordLevel({box:0,exposure:{attempts:1},listening:{attempts:2,accuracy:100},comprehension:{attempts:1,accuracy:100},pronunciation:{attempts:1,average:80}}),'掌握',
  'multi-dimensional evidence can also satisfy the mastery threshold');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(
  extract('applyLearningAssessment')+'\n'+
  extract('leCountDueMastery')+'\n'+
  extract('leRecordQuizAttempt')+'\n'+
  extract('leSyncMasteredList')+'\n'+extract('leNextMasteryBox')+'\n'+extract('leMergeProgressStats')+'\n'+extract('leRecordFirstLearn')+'\n'+extract('a0RecordTargetCompletion')+'\n'+extract('a0UnitCompletionCount')+'\n'+
  'globalThis.applyLearningAssessment=applyLearningAssessment;globalThis.leCountDueMastery=leCountDueMastery;globalThis.leRecordQuizAttempt=leRecordQuizAttempt;globalThis.leSyncMasteredList=leSyncMasteredList;globalThis.leNextMasteryBox=leNextMasteryBox;globalThis.leMergeProgressStats=leMergeProgressStats;globalThis.leRecordFirstLearn=leRecordFirstLearn;globalThis.a0RecordTargetCompletion=a0RecordTargetCompletion;globalThis.a0UnitCompletionCount=a0UnitCompletionCount;',
  sandbox
);
assert.strictEqual(sandbox.leNextMasteryBox(0,true),1);
assert.strictEqual(sandbox.leNextMasteryBox(1,true),2);
assert.strictEqual(sandbox.leNextMasteryBox(2,true),3);
assert.strictEqual(sandbox.leNextMasteryBox(3,false),0,'a wrong answer resets the consecutive-correct box');
assert.strictEqual(sandbox.leNextMasteryBox(5,true),5,'mastery box is capped at five');
const learnState={stars:0,learned:[]},learnLegacy={learned:[]};
assert.strictEqual(sandbox.leRecordFirstLearn(learnState,learnLegacy,'rabbit'),true,'first exposure grants one learning star');
assert.strictEqual(sandbox.leRecordFirstLearn(learnState,learnLegacy,'rabbit'),false,'repeated course learning does not grant another star');
assert.strictEqual(learnState.stars,1);
const migratedLearn={stars:0,learned:[]},legacyLearned={learned:['duck']};
assert.strictEqual(sandbox.leRecordFirstLearn(migratedLearn,legacyLearned,'duck'),false,'legacy learned words do not receive a duplicate V2 reward');
assert.deepStrictEqual(Array.from(migratedLearn.learned),['duck']);
const courseLearnHandler=html.slice(html.indexOf("panel.querySelectorAll('[data-learn]')"),html.indexOf("panel.scrollIntoView",html.indexOf("panel.querySelectorAll('[data-learn]')")));
assert(courseLearnHandler.includes('leRecordFirstLearn(v2,data,id)'), 'course learn button must use idempotent first-learn reward');
assert(!courseLearnHandler.includes('v2.stars++'), 'course replay must not directly add repeat stars');
const v2Stats={stars:4,learned:['rabbit','duck','rabbit']};
const legacyStats={stars:6,learned:['cat','rabbit']};
assert.strictEqual(sandbox.leMergeProgressStats(v2Stats,legacyStats),true);
assert.strictEqual(v2Stats.stars,6,'migration must preserve the higher legacy star balance');
assert.strictEqual(legacyStats.stars,6,'legacy home/reward counters mirror the unified balance');
assert.deepStrictEqual(Array.from(v2Stats.learned).sort(),['cat','duck','rabbit']);
assert.deepStrictEqual(Array.from(legacyStats.learned).sort(),['cat','duck','rabbit']);
const newerStats={stars:9,learned:['bird']},olderStats={stars:2,learned:['legacy']};
sandbox.leMergeProgressStats(newerStats,olderStats);
assert.strictEqual(olderStats.stars,9,'newer V2 star balance must migrate to legacy UI');
assert.deepStrictEqual(Array.from(olderStats.learned).sort(),['bird','legacy']);
assert(html.includes('leMergeProgressStats(v2,data);window.LELegacyRecordDay();localStorage.setItem(V2_KEY,JSON.stringify(v2))'), 'every V2 save must synchronize legacy home/reward stats through the exported bridge');
const v2SaveSource=html.slice(html.indexOf('const v2Save='),html.indexOf('function packEscape'));
assert(v2SaveSource.includes('window.LELegacyRecordDay()'), 'V2 learning actions must update the shared learning-day count through the exported bridge');
assert(!html.includes("data.stars+=3"), 'daily completion must not double-increment the unified star balance');

const a0Progress={};
assert.strictEqual(sandbox.a0RecordTargetCompletion(a0Progress,'animals-1','rabbit',100),true,'first A0 target completion is saved');
assert.strictEqual(sandbox.a0RecordTargetCompletion(a0Progress,'animals-1','rabbit',200),false,'replaying an A0 target must not duplicate completion rewards');
assert.strictEqual(sandbox.a0RecordTargetCompletion(a0Progress,'animals-1','duck',300),true);
assert.strictEqual(sandbox.a0UnitCompletionCount(a0Progress,{id:'animals-1',lessons:['rabbit','duck','bird']}),2);
assert.strictEqual(a0Progress['animals-1'].rabbit.completedAt,100);
const a0AnswerStart=html.indexOf('data-a0-answer');
const a0AnswerSource=html.slice(a0AnswerStart,a0AnswerStart+1800);
assert(a0AnswerSource.includes('window.LERecordAssessmentResult(t.id'), 'A0 quiz must record listening evidence');
assert(a0AnswerSource.includes('window.LERefreshParentReport?.()'), 'A0 quiz must refresh parent report after every attempt');

const mastered=Array.from(sandbox.leSyncMasteredList(['legacy','rabbit'],{rabbit:{box:2},duck:{box:3},cat:{box:0}}));
assert.deepStrictEqual(mastered.sort(),['duck','legacy'],
  'only three-consecutive-correct words remain mastered; old entries without a mastery record are preserved');
const quizStats={quizTotal:0,quizCorrect:0};
sandbox.leRecordQuizAttempt(quizStats,false);
sandbox.leRecordQuizAttempt(quizStats,true);
assert.strictEqual(quizStats.quizTotal,2);
assert.strictEqual(quizStats.quizCorrect,1);
const calls=[];
const track=(id,dimension,correct)=>calls.push(['track',id,dimension,correct]);
const master=(id,correct)=>calls.push(['master',id,correct]);
assert.strictEqual(sandbox.applyLearningAssessment('rabbit','listening',true,track,master),true);
assert.deepStrictEqual(calls,[['master','rabbit',true],['track','rabbit','listening',true]]);
calls.length=0;
sandbox.applyLearningAssessment('duck','comprehension',false,track,master);
assert.deepStrictEqual(calls,[['master','duck',false],['track','duck','comprehension',false]]);
assert.strictEqual(sandbox.leCountDueMastery({a:{due:0},b:{due:10},c:{due:11},d:{}},10),1);
assert.strictEqual(sandbox.leCountDueMastery({a:{due:5},b:{due:10}},10,['b']),1,
  'removed words must not affect the current library due count');
console.log('PASS: mastery streak, assessment order, quiz counters and current-catalog due counts');
