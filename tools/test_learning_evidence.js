#!/usr/bin/env node
// Regression tests for consistent evidence + spaced repetition updates.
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
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(
  extract('applyLearningAssessment')+'\n'+
  extract('leCountDueMastery')+'\n'+
  extract('leRecordQuizAttempt')+'\n'+
  extract('leSyncMasteredList')+'\n'+
  'globalThis.applyLearningAssessment=applyLearningAssessment;globalThis.leCountDueMastery=leCountDueMastery;globalThis.leRecordQuizAttempt=leRecordQuizAttempt;globalThis.leSyncMasteredList=leSyncMasteredList;',
  sandbox
);
const mastered=sandbox.leSyncMasteredList(['legacy','rabbit'],{rabbit:{box:2},duck:{box:3},cat:{box:0}});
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
