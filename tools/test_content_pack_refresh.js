#!/usr/bin/env node
// Regression tests for content-pack replacement and removal.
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
vm.runInContext(extract('leRemoveContentPack')+'\n'+extract('leBuildCourseCatalog')+
  '\nglobalThis.leRemoveContentPack=leRemoveContentPack;globalThis.leBuildCourseCatalog=leBuildCourseCatalog;',sandbox);
const packs=[{id:'one'},{id:'two'}];
assert.strictEqual(sandbox.leRemoveContentPack(packs,'one'),true);
assert.deepStrictEqual(packs.map(p=>p.id),['two']);
assert.strictEqual(sandbox.leRemoveContentPack(packs,'missing'),false);
const builtins=[{id:'animals',title:'Animals',words:[]},{id:'ext_old',title:'Stale',__contentPackId:'old-pack',words:[]}];
const original=[{id:'old-pack',courses:[{id:'old',title:'Old Course',words:[['cat','猫','🐱']]}]}];
const first=sandbox.leBuildCourseCatalog(builtins,original);
assert(first.some(c=>c.id==='ext_old'&&c.title==='Old Course'));
const replaced=[{id:'new-pack',courses:[{id:'old',title:'Updated Course',words:[['dog','狗','🐶']]},{id:'new',title:'New Course',words:[]}]}];
const second=sandbox.leBuildCourseCatalog(first,replaced);
assert.strictEqual(second.filter(c=>c.id==='ext_old').length,1,'replacement must not duplicate the same course');
assert.strictEqual(second.find(c=>c.id==='ext_old').title,'Updated Course','replacement must refresh course content');
assert(!second.some(c=>c.id==='ext_old'&&c.title==='Stale'),'stale course must disappear');
assert(second.some(c=>c.id==='ext_new'),'new pack courses must be added');
assert(second.some(c=>c.id==='animals'),'built-in courses must remain');
assert(!second.some(c=>c.id==='ext_old'&&c.__contentPackId==='old-pack'),'old package owner must be replaced');
console.log('PASS: content pack removal and course catalog replacement');
