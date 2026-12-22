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
vm.runInContext(extract('leRemoveContentPack')+'\n'+extract('leBuildCourseCatalog')+'\n'+extract('leMergePackItems')+'\n'+extract('leNormalizeExportCourse')+'\n'+extract('leDailyEligibleCourses')+'\n'+extract('leLegacyPackToRegistry')+'\n'+extract('leMergeLegacyRegistry')+'\n'+extract('lePackSummary')+
  '\nglobalThis.leRemoveContentPack=leRemoveContentPack;globalThis.leBuildCourseCatalog=leBuildCourseCatalog;globalThis.leMergePackItems=leMergePackItems;globalThis.leNormalizeExportCourse=leNormalizeExportCourse;globalThis.leDailyEligibleCourses=leDailyEligibleCourses;globalThis.leLegacyPackToRegistry=leLegacyPackToRegistry;globalThis.leMergeLegacyRegistry=leMergeLegacyRegistry;globalThis.lePackSummary=lePackSummary;',sandbox);
const currentPack={id:'new-pack',name:'New',courses:[{id:'animals',title:'New Animals',words:[]}]};
const mergedRegistry=sandbox.leMergeLegacyRegistry([currentPack],[{id:'old-pack',name:'Old',courses:[],stories:[]},{id:'new-pack',name:'Duplicate',courses:[],stories:[]}]);
assert.strictEqual(mergedRegistry[0].id,'old-pack','legacy packs must be placed before current packs');
assert.strictEqual(mergedRegistry[1].id,'new-pack','existing current pack must be preserved');
assert.strictEqual(mergedRegistry.length,2,'same pack IDs must not be migrated twice');
const legacy=sandbox.leLegacyPackToRegistry({id:'legacy-pack',name:'Legacy Pack',courses:[{id:'pack_legacy-pack_animals',sourceId:'animals',title:'Animals',world:'animal',words:[['cat','猫','🐱'],['dog','狗','🐶'],['bird','鸟','🐦']]}],stories:[{id:'pack_legacy-pack_story',sourceId:'story',title:'Story',pages:[{en:'Hi',cn:'你好'},{en:'Bye',cn:'再见'}]}]});
assert.strictEqual(legacy.version,1);
assert.strictEqual(legacy.courses[0].id,'animals');
assert.strictEqual(legacy.courses[0].world,'animal','legacy migration must preserve world association');
assert.strictEqual(legacy.stories[0].id,'story');
const summary=sandbox.lePackSummary([legacy]);
assert.strictEqual(summary.packs,1);assert.strictEqual(summary.courses,1);assert.strictEqual(summary.stories,1);
const eligible=sandbox.leDailyEligibleCourses([{id:'short',words:[1,2]},{id:'ready',words:[1,2,3]}]);
assert.strictEqual(eligible.length,1,'legacy short courses must not appear in the daily selector');
assert.strictEqual(eligible[0].id,'ready');

const builtinPack={schema:'little-english-content-pack',version:1,pack:{id:'bundled-pack',name:'Bundled'},courses:[{id:'daily',title:'Daily',words:[['run','跑','🏃'],['jump','跳','🤸'],['walk','走','🚶']]}],stories:[{id:'story',title:'Story',pages:[{en:'Hi',cn:'你好'},{en:'Bye',cn:'再见'}]}]};
const builtinRegistry=[];
let builtinSaves=0;
const builtinSandbox={window:{LE_BUILTIN_CONTENT_PACKS:[builtinPack]},LE_REGISTRY:builtinRegistry,
  leValidatePack:p=>{assert.strictEqual(p.schema,'little-english-content-pack');return p},
  leSaveRegistry:()=>{builtinSaves++},console,Date};
vm.createContext(builtinSandbox);
vm.runInContext(extract('leInstallBuiltinPacks')+'\nglobalThis.leInstallBuiltinPacks=leInstallBuiltinPacks;',builtinSandbox);
assert.strictEqual(builtinSandbox.leInstallBuiltinPacks(),true,'first launch must install bundled packs');
assert.strictEqual(builtinRegistry.length,1);
assert.strictEqual(builtinRegistry[0].builtIn,true);
assert.strictEqual(builtinSaves,1);
assert.strictEqual(builtinSandbox.leInstallBuiltinPacks(),false,'bundled packs must not be duplicated on later launches');
assert.strictEqual(builtinRegistry.length,1);

// Upgrade regression: an older release may already contain this exact pack ID
// as a user-imported record without the builtIn flag or current world metadata.
const stalePack={...builtinPack,courses:[{...builtinPack.courses[0],title:'Old title'}]};
const staleRegistry=[{id:'bundled-pack',name:'Old import',version:1,courses:stalePack.courses,stories:stalePack.stories,assets:{},builtIn:false,installedAt:123}];
const upgradeSandbox={window:{LE_BUILTIN_CONTENT_PACKS:[builtinPack]},LE_REGISTRY:staleRegistry,
  leValidatePack:p=>p,leSaveRegistry:()=>{},console,Date};
vm.createContext(upgradeSandbox);
vm.runInContext(extract('leInstallBuiltinPacks')+'\nglobalThis.leInstallBuiltinPacks=leInstallBuiltinPacks;',upgradeSandbox);
assert.strictEqual(upgradeSandbox.leInstallBuiltinPacks(),true,'existing same-ID user pack must be upgraded to bundled source');
assert.strictEqual(staleRegistry.length,1,'upgrade must not duplicate the pack');
assert.strictEqual(staleRegistry[0].builtIn,true,'upgraded bundled pack must be protected from removal');
assert.strictEqual(staleRegistry[0].courses[0].title,'Daily','upgrade must replace stale course content');
assert.strictEqual(staleRegistry[0].installedAt,123,'upgrade must preserve original installation time');
assert(html.includes("Array.isArray(stored)?stored.filter(x=>x&&typeof x==='object'&&typeof x.id==='string'):[]"),'local registry must recover from malformed/non-array saved values');
assert(html.includes('leImportPack(raw)'), 'manual import must call the active content registry importer');
assert(html.includes("$('exportPackBtn').onclick=leExportPack"), 'manual export must read from the active content registry');
assert(!html.includes("$('exportPackBtn').onclick=packExport"), 'manual export must not read the legacy pack registry');
assert(!html.includes('const raw=JSON.parse(await f.text());packImport(raw)'), 'manual import must not call the legacy importer');
assert(html.includes('if(!pack.builtIn)row.append(remove)'), 'bundled content packs must not be removable from the parent UI');

const packs=[{id:'one'},{id:'two'}];
assert.strictEqual(sandbox.leRemoveContentPack(packs,'one'),true);
assert.deepStrictEqual(packs.map(p=>p.id),['two']);
assert.strictEqual(sandbox.leRemoveContentPack(packs,'missing'),false);
const normalizedV1=sandbox.leNormalizeExportCourse({id:'legacy',title:'Legacy',words:[['cat','猫','🐱']]});
assert.strictEqual(normalizedV1.words[0].en,'cat');assert.strictEqual(normalizedV1.words[0].cn,'猫');assert.strictEqual(normalizedV1.words[0].emoji,'🐱');
const normalizedV2=sandbox.leNormalizeExportCourse({id:'modern',title:'Modern',words:[{en:'dog',cn:'狗',emoji:'🐶',audio:'dog-audio'}]});
assert.strictEqual(normalizedV2.words[0].audio,'dog-audio','v2 media references must be preserved');
const merged=sandbox.leMergePackItems([
 {courses:[{id:'same',title:'Old'},{id:'one',title:'One'}]},
 {courses:[{id:'same',title:'Updated'},{id:'two',title:'Two'}]}
],'courses');
assert.strictEqual(merged.length,3,'export must deduplicate repeated course IDs');
assert.strictEqual(merged.find(c=>c.id==='same').title,'Updated','latest pack content must win');
const mergedStories=sandbox.leMergePackItems([
 {stories:[{id:'story',title:'Old story'}]},
 {stories:[{id:'story',title:'New story'}]}
],'stories');
assert.strictEqual(mergedStories.length,1);
assert.strictEqual(mergedStories[0].title,'New story');

const builtins=[{id:'animals',title:'Animals',words:[]},{id:'pack_legacy_animals',title:'Legacy Duplicate',words:[]},{id:'ext_old',title:'Stale',__contentPackId:'old-pack',words:[]}];
const original=[{id:'old-pack',courses:[{id:'old',title:'Old Course',words:[['cat','猫','🐱']]}]}];
const first=sandbox.leBuildCourseCatalog(builtins,original);
assert(first.some(c=>c.id==='ext_old'&&c.title==='Old Course'));
const replaced=[{id:'new-pack',courses:[{id:'old',title:'Updated Course',world:'story',words:[['dog','狗','🐶']]},{id:'new',title:'New Course',words:[]}]}];
const second=sandbox.leBuildCourseCatalog(first,replaced);
assert.strictEqual(second.filter(c=>c.id==='ext_old').length,1,'replacement must not duplicate the same course');
assert.strictEqual(second.find(c=>c.id==='ext_old').title,'Updated Course','replacement must refresh course content');
assert.strictEqual(second.find(c=>c.id==='ext_old').world,'story','catalog must preserve course-to-world association');
assert(html.includes('data-world-course'), 'world directories must render related content-pack courses');
assert(html.includes("window.LEScreen('library');v2OpenCourse(courseId)"), 'world course cards must open the matching course');
assert(!second.some(c=>c.id==='ext_old'&&c.title==='Stale'),'stale course must disappear');
assert(second.some(c=>c.id==='ext_new'),'new pack courses must be added');
assert(second.some(c=>c.id==='animals'),'built-in courses must remain');
assert(!second.some(c=>c.id==='ext_old'&&c.__contentPackId==='old-pack'),'old package owner must be replaced');
console.log('PASS: content pack removal and course catalog replacement');
