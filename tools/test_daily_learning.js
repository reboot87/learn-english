#!/usr/bin/env node
// Regression tests for daily learning answer state transitions.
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
const source = [extract('dailyApplyListeningAnswer'), extract('dailyApplyStoryAnswer'), extract('dailyShouldPauseSession')].join('\n') +
  '\nglobalThis.dailyApplyListeningAnswer=dailyApplyListeningAnswer;globalThis.dailyApplyStoryAnswer=dailyApplyStoryAnswer;globalThis.dailyShouldPauseSession=dailyShouldPauseSession;'
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'home'), true);
assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'parent'), true);
assert.strictEqual(sandbox.dailyShouldPauseSession('daily', 'daily'), false);
assert.strictEqual(sandbox.dailyShouldPauseSession('home', 'daily'), false);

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
console.log('PASS: daily listening requires three correct answers; story requires two distinct correct answers; session pauses on navigation');
