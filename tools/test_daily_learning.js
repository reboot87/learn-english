#!/usr/bin/env node
// Regression tests for daily learning answer state transitions.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const html = fs.readFileSync('index.html', 'utf8');
const product = fs.readFileSync('assets/js/product-completion.js', 'utf8');
const pronunciation = fs.readFileSync('assets/js/pronunciation-coach.js', 'utf8');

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
  assert(signatureEnd >= 0, 'missing helper body for ' + name);
  const brace = signatureEnd + 1;
  let depth = 0;
  for (let i = brace; i < product.length; i++) {
    if (product[i] === '{') depth++;
    if (product[i] === '}' && --depth === 0) return product.slice(start, i + 1);
  }
  throw new Error(`unterminated product helper ${name}`);
}

const source = [extractProduct('dailyHistoryWindow'), extract('dailyMergeHomeProgress'), extract('dailyRecordSpeakingResult'), extract('dailyApplyListeningAnswer'), extract('dailyApplyStoryAnswer'), extract('dailyShouldPauseSession'), extract('dailyShouldResumeSession'), extract('dailyRecordCourseTime'), extract('dailyCourseTimeSeconds'), extract('dailyResetTimeForDate'), extract('dailyTakeUnreportedCourseTime'), extract('dailyClearStaleTimer'), extract('dailyUnreportedTotalSeconds'), extract('dailyRolloverPlan'), extract('dailyEnsureCompletionRecord')].join('\n') +
  '\nglobalThis.dailyHistoryWindow=dailyHistoryWindow;globalThis.dailyMergeHomeProgress=dailyMergeHomeProgress;globalThis.dailyRecordSpeakingResult=dailyRecordSpeakingResult;globalThis.dailyApplyListeningAnswer=dailyApplyListeningAnswer;globalThis.dailyApplyStoryAnswer=dailyApplyStoryAnswer;globalThis.dailyShouldPauseSession=dailyShouldPauseSession;'
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

assert.deepStrictEqual(Array.from(sandbox.dailyMergeHomeProgress(['rabbit'],[{id:'rabbit'},{id:'duck'},'bird','duck'])),['rabbit','duck','bird'],
  'daily completion must merge target words into home progress without duplicates');
assert.deepStrictEqual(Array.from(sandbox.dailyMergeHomeProgress(null,['apple'])),['apple'],
  'home progress migration must handle an empty legacy list');

const weekRows = [
  {date:'2026-12-14',completed:true},
  {date:'2026-12-15',completed:true},
  {date:'2026-12-18',completed:true},
  {date:'2026-12-18',completed:true},
  {date:'2026-12-21',completed:false},
  {date:'2026-12-21',completed:true},
  {date:'2026-12-22',completed:true}
];
assert.deepStrictEqual(Array.from(sandbox.dailyHistoryWindow(weekRows,'2026-12-21',7)).sort(),
  ['2026-12-15','2026-12-18','2026-12-21'],
  'seven-day report includes today and previous six calendar dates, deduplicated');
assert.deepStrictEqual(Array.from(sandbox.dailyHistoryWindow([
  {date:'2026-12-25',completed:true},{date:'2026-12-26',completed:true},
  {date:'2027-01-01',completed:true}
],'2027-01-01',7)).sort(),['2026-12-26','2027-01-01'],
  'calendar window crosses month and year boundaries');

assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'home'), true);
assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'parent'), true);
assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'daily'), false);
assert.strictEqual(sandbox.dailyShouldPauseSession('home', 'daily'), false);
assert.strictEqual(sandbox.dailyShouldResumeSession(true, false, false), true);
assert.strictEqual(sandbox.dailyShouldResumeSession(false, false, false), false,
  'must not resume when the daily screen is no longer active');
assert.strictEqual(sandbox.dailyShouldResumeSession(true, true, false), false,
  'must not resume while the document is hidden');
assert.strictEqual(sandbox.dailyShouldResumeSession(true, false, true), false,
  'must not resume a completed daily session');

const completionHistory=[];
sandbox.dailyEnsureCompletionRecord(completionHistory,'2026-12-21','animals');
assert.strictEqual(completionHistory.length,1);
assert.strictEqual(completionHistory[0].completed,true);
assert.strictEqual(completionHistory[0].minutes,0,
  'a completed daily session must count even when elapsed time rounds to zero');
const existingCompletion=[{date:'2026-12-21',course:'fruit',minutes:2,completed:false,steps:0}];
sandbox.dailyEnsureCompletionRecord(existingCompletion,'2026-12-21','fruit');
assert.strictEqual(existingCompletion.length,1);
assert.strictEqual(existingCompletion[0].completed,true);
assert.strictEqual(existingCompletion[0].steps,5);

const partial = { courseTimeSpent: { animals: 125, fruit: 75 },
  historyRecordedCourseTime: { animals: 60 } };
assert.strictEqual(sandbox.dailyUnreportedTotalSeconds(partial), 140,
  'parent report must include unfinished session time but exclude already recorded time');

const staleTimer = { startedAt: 123456, timeSpent: 90 };
sandbox.dailyClearStaleTimer(staleTimer);
assert.strictEqual(staleTimer.startedAt, null,
  'a page reload must not count time while the app was closed');

const reportState = { courseTimeSpent: { animals: 125 }, historyRecordedCourseTime: {} };
assert.strictEqual(sandbox.dailyTakeUnreportedCourseTime(reportState, 'animals'), 125);
assert.strictEqual(sandbox.dailyTakeUnreportedCourseTime(reportState, 'animals'), 0,
  'opening an already completed daily session must not record the same time twice');
sandbox.dailyRecordCourseTime(reportState, 'animals', 35);
assert.strictEqual(sandbox.dailyTakeUnreportedCourseTime(reportState, 'animals'), 35,
  'only newly accumulated time may be added to the history');

const startBeforeMidnight = new Date(2026, 11, 20, 23, 59, 0).getTime();
const afterMidnight = new Date(2026, 11, 21, 0, 2, 0).getTime();
const rollover = sandbox.dailyRolloverPlan({timeDate:'2026-12-20',sessionDate:'2026-12-20',startedAt:startBeforeMidnight},'2026-12-21',afterMidnight,true);
assert.strictEqual(rollover.elapsedSeconds,60,'only the previous-day segment is flushed to the old date');
assert.strictEqual(rollover.resumeAt,new Date(2026,11,21,0,0,0).getTime(),'an active visible session resumes at midnight');
const pausedRollover = sandbox.dailyRolloverPlan({timeDate:'2026-12-20',startedAt:null},'2026-12-21',afterMidnight,false);
assert.strictEqual(pausedRollover.resumeAt,null,'a hidden session must not accrue time while away');

const legacySameDay = { sessionDate: '2026-12-21', timeSpent: 75, course: 'fruit' };
sandbox.dailyResetTimeForDate(legacySameDay, '2026-12-21');
assert.strictEqual(legacySameDay.timeSpent, 75,
  'migration must preserve existing same-day legacy elapsed time');
assert.strictEqual(legacySameDay.courseTimeSpent.fruit, 75,
  'legacy elapsed time must be attributed to the selected course');

const dateState = { timeDate: '2026-12-20', timeSpent: 300,
  courseTimeSpent: { animals: 180, fruit: 120 }, startedAt: 12345 };
sandbox.dailyResetTimeForDate(dateState, '2026-12-21');
assert.strictEqual(dateState.timeSpent, 0, 'new local date must reset previous day duration');
assert.deepStrictEqual(Object.keys(dateState.courseTimeSpent), [],
  'new local date must clear per-course durations');
assert.strictEqual(dateState.startedAt, null, 'old active timestamp must not leak into a new day');
sandbox.dailyRecordCourseTime(dateState, 'animals', 45);
sandbox.dailyResetTimeForDate(dateState, '2026-12-21');
assert.strictEqual(dateState.timeSpent, 45, 'same local date must preserve current-day duration');

const timed = { timeSpent: 0, courseTimeSpent: {} };
sandbox.dailyRecordCourseTime(timed, 'animals', 61);
sandbox.dailyRecordCourseTime(timed, 'fruit', 29);
sandbox.dailyRecordCourseTime(timed, 'animals', 30);
assert.strictEqual(sandbox.dailyCourseTimeSeconds(timed, 'animals'), 91,
  'switching courses must preserve each course time instead of resetting it');
assert.strictEqual(sandbox.dailyCourseTimeSeconds(timed, 'fruit'), 29);
assert.strictEqual(timed.timeSpent, 120,
  'total session time must equal the sum of all course times');
sandbox.dailyRecordCourseTime(timed, 'animals', -10);
assert.strictEqual(sandbox.dailyCourseTimeSeconds(timed, 'animals'), 91,
  'negative elapsed time must never reduce recorded time');

const speaking={step:3,speakingRound:0,speakingDone:[],spoken:[]};
let speakingResult=sandbox.dailyRecordSpeakingResult(speaking,'animals','rabbit',['rabbit','duck','bird']);
assert.strictEqual(speakingResult.accepted,true);
assert.strictEqual(speakingResult.done,false);
assert.strictEqual(sandbox.dailyRecordSpeakingResult(speaking,'animals','rabbit',['rabbit','duck','bird']).accepted,false,'a scored word cannot be counted twice');
assert.strictEqual(sandbox.dailyRecordSpeakingResult(speaking,'animals','bird',['rabbit','duck','bird']).accepted,false,'speaking words must be completed in sequence');
sandbox.dailyRecordSpeakingResult(speaking,'animals','duck',['rabbit','duck','bird']);
speakingResult=sandbox.dailyRecordSpeakingResult(speaking,'animals','bird',['rabbit','duck','bird']);
assert.strictEqual(speakingResult.done,true,'three assessed words complete the speaking step');
assert.deepStrictEqual(Array.from(speaking.spoken),['animals']);
assert(product.includes("window.LEPronunciation?.setTarget"), 'daily speaking must set the pronunciation coach target');
assert(pronunciation.includes('record:startRecording')&&pronunciation.includes('stop:stopAndAssess')&&pronunciation.includes('cancel:cancelRecording'), 'pronunciation coach must expose record, stop, and cancel controls to daily session');
assert(pronunciation.includes('state.requestId++')&&pronunciation.includes('state.recorder.onstop=null'), 'leaving the daily step must cancel pending microphone capture without scoring against a different word');
assert(pronunciation.includes('state.pending=false')&&pronunciation.includes('if(wasActive)status'), 'switching between scored daily words must not overwrite the result with a false cancellation message');
assert(pronunciation.includes('if(state.stream){state.stream.getTracks().forEach(t=>t.stop());state.stream=null}state.recorder=null'), 'microphone setup failures must release media tracks');
const stopHandler=pronunciation.slice(pronunciation.indexOf('async function stopAndAssess'),pronunciation.indexOf('async function assess'));
assert(!stopHandler.includes('setBusy(false)'), 'recording controls must remain locked while assessment is processing');
assert(html.includes("window.addEventListener('le:pronunciation-scored'"), 'daily session must advance only after a real pronunciation score event');
assert(html.includes('id="dailyPronunciationMount"')&&html.includes('id="pronunciationPanelHome"'), 'daily speaking must mount and restore the existing pronunciation panel');
assert(html.includes('id="dailySpeakingNext" hidden'), 'next speaking word must stay locked until the current word is scored');
assert(html.includes("if($('dailyStorySpeak'))$('dailyStorySpeak').onclick=()=>dailySay('I like '+words[0].id"), 'the daily story listen button must play the complete three-word story');
assert(html.includes('id="dailySpeakingManual" hidden'), 'manual speaking fallback must remain hidden until the scoring service fails');
assert(html.includes("window.addEventListener('le:pronunciation-assessment-error'"), 'daily speaking must expose a transparent manual fallback when scoring is unavailable');
assert(pronunciation.includes("new CustomEvent('le:pronunciation-assessment-error'"), 'microphone and assessment errors must be surfaced to the daily flow');
const manualState={step:3,speakingRound:0,speakingDone:[],spoken:[]};
const manualResult=sandbox.dailyRecordSpeakingResult(manualState,'animals','rabbit',['rabbit','duck','bird'],'manual');
assert.strictEqual(manualResult.method,'manual');
assert.strictEqual(manualState.speakingEvidence.rabbit,'manual','manual practice must not be represented as a pronunciation score');

assert(html.includes('!mount.contains(panel)'), 'pronunciation results from the home screen must not complete a daily speaking step');
assert(product.includes("home.appendChild(panel);window.LEPronunciation?.clearTarget?.()"), 'leaving daily speaking must restore the home pronunciation panel');
const game = { currentTarget: 'rabbit', gameRound: 0, gameAnswered: false, quizDone: false };
let result = sandbox.dailyApplyListeningAnswer(game, 'duck');
assert.strictEqual(result.correct, false);
assert.strictEqual(game.gameRound, 0, 'wrong answers must not count as completed rounds');
assert.strictEqual(game.gameAnswered, false, 'wrong answers must remain retryable');
for (const answer of ['rabbit', 'duck', 'rabbit']) {
  game.currentTarget = answer === 'duck' ? 'duck' : 'rabbit';
  result = sandbox.dailyApplyListeningAnswer(game, answer);
  assert.strictEqual(result.correct, true);
  if (!result.done) game.gameAnswered = false;
}
assert.strictEqual(game.gameRound, 3);
assert.strictEqual(game.quizDone, true);
assert.strictEqual(sandbox.dailyApplyListeningAnswer(game, 'rabbit').accepted, false,
  'completed listening game must reject additional answers');

const story = { storyTarget: 'rabbit', storyQuizRound: 0, storyAnswered: false, storyDone: false };
result = sandbox.dailyApplyStoryAnswer(story, 'duck');
assert.strictEqual(result.correct, false);
assert.strictEqual(story.storyQuizRound, 0);
result = sandbox.dailyApplyStoryAnswer(story, 'rabbit');
assert.strictEqual(result.correct, true);
assert.strictEqual(story.storyQuizRound, 1);
assert.strictEqual(sandbox.dailyApplyStoryAnswer(story, 'rabbit').accepted, false,
  'one story question must only count once');
story.storyAnswered = false;
story.storyTarget = 'duck';
result = sandbox.dailyApplyStoryAnswer(story, 'duck');
assert.strictEqual(result.done, true);
assert.strictEqual(story.storyQuizRound, 2);
assert.strictEqual(story.storyDone, true);
assert.strictEqual(sandbox.dailyApplyStoryAnswer(story, 'duck').accepted, false,
  'completed story task must reject additional answers');
assert(product.includes("window.addEventListener('pagehide',pauseDailyForLifecycle)"), 'daily timer must pause on pagehide');
assert(product.includes("window.addEventListener('pageshow'"), 'daily timer must resume after bfcache/pageshow restoration');
console.log('PASS: daily answers, lifecycle timing, per-course accounting, and local-date rollover');
