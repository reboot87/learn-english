#!/usr/bin/env node
// Behavior tests for the active v2 content-pack validator.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync('index.html', 'utf8');
const start = html.indexOf('function leAssetValidate(asset){');
const end = html.indexOf('function leImportPack(p)', start);
assert(start >= 0 && end > start, 'content-pack validation functions not found');
const source = html.slice(start, end) + '\nglobalThis.validatePack = leValidatePack;';
const sandbox = { console, Error, Object, Array, Set, RegExp, String };
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

function extractFunction(name) {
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
const legacySandbox = {};
vm.createContext(legacySandbox);
vm.runInContext(extractFunction('packEscape') + '\n' + extractFunction('packValidate') +
  '\nglobalThis.packValidate=packValidate;', legacySandbox);
const v1 = JSON.parse(fs.readFileSync('data/content-packs/first-phrases.json', 'utf8'));
const v2 = JSON.parse(fs.readFileSync('data/content-packs/starter-worlds.lepack.json', 'utf8'));
const bundled = JSON.parse(fs.readFileSync('data/content-packs/a0-everyday-worlds-01.json', 'utf8'));
sandbox.validatePack(v1);
legacySandbox.packValidate(v1);
assert.throws(() => legacySandbox.packValidate({...v1,courses:[{...v1.courses[0],words:v1.courses[0].words.slice(0,2)}]}), undefined, 'legacy v1 importer must reject courses with fewer than three words');
sandbox.validatePack(v2);
sandbox.validatePack(bundled);
assert.strictEqual(bundled.courses.length,4);
assert.strictEqual(bundled.courses.reduce((n,c)=>n+c.words.length,0),24);
assert.strictEqual(bundled.stories.length,4);
assert.strictEqual(bundled.stories.reduce((n,s)=>n+s.pages.length,0),16);
assert(html.includes('authorWords.length<3'), 'course authoring must require three words for the daily flow');
console.log('PASS: valid v1 and v2 content packs');
const shortV1 = JSON.parse(JSON.stringify(v1));
shortV1.courses[0].words = shortV1.courses[0].words.slice(0, 2);
assert.throws(() => sandbox.validatePack(shortV1), undefined,
  'reject v1 courses with fewer than three words for the daily flow');
const shortV2 = JSON.parse(JSON.stringify(v2));
shortV2.courses[0].words = shortV2.courses[0].words.slice(0, 2);
assert.throws(() => sandbox.validatePack(shortV2), undefined,
  'reject v2 courses with fewer than three words for the daily flow');

const unsafeV1 = JSON.parse(JSON.stringify(v1));
unsafeV1.courses[0].words[0][1] = '<img src=x>';
assert.throws(() => sandbox.validatePack(unsafeV1), undefined, 'reject markup in v1 content');
const duplicateV1 = JSON.parse(JSON.stringify(v1));
duplicateV1.courses[0].words.push([...duplicateV1.courses[0].words[0]]);
assert.throws(() => sandbox.validatePack(duplicateV1), undefined, 'reject duplicate v1 words');
console.log('PASS: v1 content text and vocabulary validation');

function rejects(mutator, label) {
  const value = JSON.parse(JSON.stringify(v2));
  mutator(value);
  assert.throws(() => sandbox.validatePack(value), undefined, label);
}
rejects(p => { p.pack.id = 'bad"><script>'; }, 'reject unsafe pack ID');
rejects(p => { p.courses.push({ ...p.courses[0] }); }, 'reject duplicate course ID');
rejects(p => { p.stories.push({ ...p.stories[0] }); }, 'reject duplicate story ID');
rejects(p => { p.courses[0].words[0].cn = '<img src=x>'; }, 'reject markup in displayed text');
rejects(p => { p.courses[0].words[0].image = 'missing-image'; }, 'reject missing image asset');
rejects(p => { p.stories[0].pages = Array(61).fill({ en: 'Hello', cn: '你好' }); }, 'reject oversized story');
rejects(p => { p.courses[0].words[0].en = p.courses[0].words[1].en; }, 'reject duplicate word');
console.log('PASS: unsafe IDs, duplicate IDs/words, markup, missing assets and oversized stories rejected');
