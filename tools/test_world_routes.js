#!/usr/bin/env node
// World routing regression: canonical renderer owns Animal, Yummy and Ocean worlds.
const fs=require('fs');const assert=require('assert');
const product=fs.readFileSync('assets/js/product-completion.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const routes=[['animalWorld','animal'],['story','story'],['yummyWorld','yummy'],['oceanWorld','ocean']];
for(const [id,key] of routes){
 assert(html.includes('id="'+id+'"'),'static world section missing: '+id);
 assert(html.includes("['"+id+"','"+key+"']"),'canonical renderer route missing: '+id);
}
for(const [label,id] of [['动物森林','animalWorld'],['故事城堡','story'],['美味小镇','yummyWorld'],['海洋乐园','oceanWorld']]){
 assert(html.includes('data-go="'+id+'"')||html.includes("label.includes('"+label+"')"),'home route missing: '+label);
}
assert(html.includes('function leBuildWorldScreen(id,key){'),'canonical renderer missing');
assert(html.includes('.world-screen{flex-direction:column'),'world layout missing');
assert(product.includes("buildWorld('story','story')"),'Story Castle integration must remain active');
assert(!product.includes("buildWorld('yummyWorld'")&&!product.includes("buildWorld('oceanWorld'")&&!product.includes("buildWorld('forestWorld'"),'legacy script must not overwrite canonical content');
assert(html.includes('leSpeakWorldText(it.en)')&&html.includes('leSpeakWorldText(it.hint)'),'sentence audio handlers missing');

assert(html.includes('window.LELegacyData=data'), 'legacy progress data must be exported before the IIFE closes');
assert(html.includes('const data=window.LELegacyData;'), 'V2 layer must bind the shared legacy progress object');
assert(html.indexOf('const $=id=>document.getElementById(id);')<html.indexOf("const data=window.LELegacyData;"), 'V2 DOM helper must exist before any V2 startup DOM access');
assert(html.indexOf('const v2All=()=>')<html.indexOf('<script src="assets/js/product-completion.js"></script>'), 'v2All must initialize before product-completion calls v2RenderLibrary');
assert(html.includes("for(const [id,key] of [['animalWorld','animal'],['story','story'],['yummyWorld','yummy'],['oceanWorld','ocean']])"), 'all four world screens must be built after V2 initialization');
assert(html.includes('const WORLD_MISSIONS={'), 'world mission catalogs must be initialized before their screens are built');
assert(html.includes('window.LELegacyGetRenderParent=()=>renderParent;'), 'legacy renderParent getter must be exported before the IIFE closes');
assert(html.includes("window.LELegacySetRenderParent=fn=>{if(typeof fn==='function')renderParent=fn};"), 'V2 must update the original private renderParent through an explicit setter');
assert(html.includes('const v2OriginalRenderParent=window.LELegacyGetRenderParent();window.LELegacySetRenderParent(function(){'), 'V2 must not reference the IIFE-private renderParent directly');
assert(!html.includes('const v2OriginalRenderParent=renderParent;'), 'no private renderParent reference may remain outside the IIFE');
assert(html.includes("+'%'});const v2OriginalScreen=window.LEScreen;"), 'legacy renderParent setter wrapper must close before router wrapping');
assert(html.indexOf('let LE_REGISTRY=[]')<html.indexOf('<script src="assets/js/product-completion.js"></script>'), 'LE_REGISTRY must initialize before product-completion.js executes');

assert(html.includes('window.LELegacySave=save')&&html.includes('window.LELegacyUpdateUI=updateUI')&&html.includes('window.LELegacyRecordDay=recordDay'), 'legacy progress callbacks must be exported for V2');
assert(html.includes('leMergeProgressStats(v2,data);window.LELegacySave();window.LELegacyUpdateUI();'), 'V2 startup must use exported legacy persistence callbacks');
assert(!html.includes('leMergeProgressStats(v2,data);save();updateUI();'), 'V2 startup must not call IIFE-private functions');
assert(html.includes('window.STORY=STORY'), 'built-in stories must be exposed to later classic scripts');
assert(html.includes('window.STORY.push(...PACK_STORIES()'), 'content-pack story import must use the shared story registry');
assert(html.includes('window.STORY.length=4'), 'content-pack replacement must reset the shared story registry');
assert(product.includes("buildWorld('story','story')"), 'Story Castle must remain active');
assert(product.indexOf("buildWorld('story','story')")===product.lastIndexOf("buildWorld('story','story')"), 'Story Castle must be built only once');
assert(product.includes("const custom=key==='story'?LE_REGISTRY.flatMap"), 'Story Castle must retain imported-story registry integration');

console.log('PASS: canonical routes, shared story registry, single Story Castle render, no Yummy/Ocean/Animal override and phrase audio');
