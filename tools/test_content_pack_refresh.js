#!/usr/bin/env node
// Regression tests for refreshing imported courses after pack replacement.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const removeMarker='function leRemoveContentPack(';\nconst removeStart=html.indexOf(removeMarker);\nassert(removeStart>=0,'missing leRemoveContentPack');\nconst removeBrace=html.indexOf('{',removeStart);\nlet removeDepth=0,removeEnd=-1;\nfor(let i=removeBrace;i<html.length;i++){if(html[i]==='{')removeDepth++;if(html[i]==='}'&&--removeDepth===0){removeEnd=i+1;break}}\nassert(removeEnd>removeStart,'unterminated leRemoveContentPack');\nconst removeSandbox={};vm.createContext(removeSandbox);vm.runInContext(html.slice(removeStart,removeEnd)+'\\nglobalThis.leRemoveContentPack=leRemoveContentPack;',removeSandbox);\nconst packs=[{id:'one'},{id:'two'}];\nassert.strictEqual(removeSandbox.leRemoveContentPack(packs,'one'),true);\nassert.deepStrictEqual(packs.map(p=>p.id),['two']);\nassert.strictEqual(removeSandbox.leRemoveContentPack(packs,'missing'),false);\n\nconst marker='function leBuildCourseCatalog(';
const start=html.indexOf(marker);
assert(start>=0,'missing leBuildCourseCatalog');
const brace=html.indexOf('{',start);
let depth=0,end=-1;
for(let i=brace;i<html.length;i++){if(html[i]==='{')depth++;if(html[i]==='}'&&--depth===0){end=i+1;break}}
assert(end>start,'unterminated leBuildCourseCatalog');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(html.slice(start,end)+'\nglobalThis.leBuildCourseCatalog=leBuildCourseCatalog;',sandbox);
const builtins=[{id:'animals',title:'Animals',words:[]},{id:'ext_old',title:'Stale',__contentPackId:'old-pack',words:[]}];
const original=[{id:'old-pack',courses:[{id:'old',title:'Old Course',words:[['cat','猫','🐱']]}]}];
const first=sandbox.leBuildCourseCatalog(builtins,original);
assert(first.some(c=>c.id==='ext_old'&&c.title==='Old Course'));
const replaced=[{id:'new-pack',courses:[{id:'old',title:'Updated Course',words:[['dog','狗','🐶']]},{id:'new',title:'New Course',words:[]}]}];
const second=sandbox.leBuildCourseCatalog(first,replaced);
assert.strictEqual(second.filter(c=>c.id==='ext_old').length,1,'replacement must not duplicate the same course');
assert.strictEqual(second.find(c=>c.id==='ext_old').title,'Updated Course','replacement must refresh course content');
assert(!second.some(c=>c.id==='ext_new'&&c.title==='Stale'),'removed pack courses must disappear');
assert(second.some(c=>c.id==='ext_new'),'new pack courses must be added');
assert(second.some(c=>c.id==='animals'),'built-in courses must remain');
assert(!second.some(c=>c.id==='ext_old'&&c.__contentPackId==='old-pack'),'old package owner must be replaced');
console.log('PASS: imported course catalog refreshes after pack replacement without stale courses');
