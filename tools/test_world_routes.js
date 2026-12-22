#!/usr/bin/env node
// World routing regression: verify static routes, layout, and renderer initialization.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const product=fs.readFileSync('assets/js/product-completion.js','utf8');
const html=fs.readFileSync('index.html','utf8');
function extractLast(name){
 const marker='function '+name+'(';
 const start=product.lastIndexOf(marker);
 assert(start>=0,'missing '+name);
 const brace=product.indexOf('{',start);
 let depth=0;
 for(let i=brace;i<product.length;i++){
  if(product[i]==='{')depth++;
  else if(product[i]==='}'){depth--;if(depth===0)return product.slice(start,i+1)}
 }
 throw Error('unterminated '+name);
}
const existing={story:{id:'story',className:'screen world-screen'},yummyWorld:{id:'yummyWorld',className:'screen world-screen'},oceanWorld:{id:'oceanWorld',className:'screen world-screen'},forestWorld:{id:'forestWorld',className:'screen world-screen'}};
const appended=[];
const main={appendChild(node){appended.push(node);existing[node.id]=node}};
const sandbox={document:{getElementById(id){return existing[id]||null},querySelector(selector){return selector==='main'?main:null},createElement(tag){return {tagName:tag,className:'',id:''}}},$:id=>existing[id]||null};
vm.createContext(sandbox);
vm.runInContext(extractLast('ensureWorldScreen')+';globalThis.ensureWorldScreen=ensureWorldScreen;',sandbox);
for(const id of ['story','yummyWorld','oceanWorld','forestWorld']){const node=sandbox.ensureWorldScreen(id);assert(node,id+' screen must exist');assert.strictEqual(node.id,id)}
assert.strictEqual(appended.length,0,'static world sections should be reused');
for(const [label,id] of [['动物森林','forestWorld'],['美味小镇','yummyWorld'],['海洋乐园','oceanWorld'],['故事城堡','story']])assert(html.includes('data-go="'+id+'"')&&html.includes('id="'+id+'"'),'home route and section must match: '+id);
assert(html.includes('.world-screen{flex-direction:column'),'world layout must stack title, mission grid and stage vertically');
for(const key of ['yummy','ocean','forest'])assert(product.includes("buildWorld('"+(key==='yummy'?'yummyWorld':key==='ocean'?'oceanWorld':'forestWorld')+"','"+key+"')"),key+' must render at startup');
assert((product.match(/function buildWorld\(/g)||[]).length===1,'only one active world renderer should remain');
for(const id of ['milk','rabbit','cake','apple','bread','ice cream','fish','dolphin','turtle','duck','bird'])assert(html.includes("['"+id+"'")||product.includes("['"+id+"'"),'mission vocabulary must exist: '+id);
assert(!product.includes("['生日惊喜','Happy birthday!','生日快乐！','🎂','happy']"),'birthday mission must not reference missing vocabulary');
console.log('PASS: static world routes, vertical layout, startup renderers and built-in mission vocabulary');
