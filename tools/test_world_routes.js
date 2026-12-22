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
console.log('PASS: canonical routes, Story Castle integration, no Yummy/Ocean/Animal override and phrase audio');
