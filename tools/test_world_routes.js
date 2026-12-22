#!/usr/bin/env node
// Regression tests for world screen creation and mission-to-vocabulary links.
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const product=fs.readFileSync('assets/js/product-completion.js','utf8');
const html=fs.readFileSync('index.html','utf8');
function extract(name){
 const marker='function '+name+'(';
 const start=product.indexOf(marker);
 assert(start>=0,'missing '+name);
 const brace=product.indexOf('{',start);
 let depth=0;
 for(let i=brace;i<product.length;i++){
  if(product[i]==='{')depth++;
  if(product[i]==='}'&&--depth===0)return product.slice(start,i+1);
 }
 throw Error('unterminated '+name);
}
const existing={story:{id:'story',className:'screen'}};
const appended=[];
const main={appendChild(node){appended.push(node);existing[node.id]=node}};
const sandbox={document:{
 getElementById(id){return existing[id]||null},
 querySelector(selector){return selector==='main'?main:null},
 createElement(tag){return {tagName:tag,className:'',id:''}}
}};
vm.createContext(sandbox);
vm.runInContext(extract('ensureWorldScreen')+';globalThis.ensureWorldScreen=ensureWorldScreen;',sandbox);
for(const id of ['story','yummyWorld','oceanWorld','forestWorld']){
 const node=sandbox.ensureWorldScreen(id);
 assert(node, id+' screen must exist');
 assert.strictEqual(node.id,id);
 assert.strictEqual(node.className,'screen');
}
assert.strictEqual(appended.length,3,'only the three missing world screens should be created');
sandbox.ensureWorldScreen('yummyWorld');
assert.strictEqual(appended.length,3,'repeated initialization must not duplicate a screen');
assert(product.indexOf("['story','story'],['yummyWorld','yummy'],['oceanWorld','ocean'],['forestWorld','forest']")>=0,
 'all four world containers must be ensured before rendering');
for(const id of ['milk','rabbit','cake','apple','bread','ice cream','fish','dolphin','turtle','duck','bird']){
 assert(html.includes("['"+id+"'"),'world mission vocabulary must exist in built-in courses: '+id);
}
assert(!product.includes("['生日惊喜','Happy birthday!','生日快乐！','🎂','happy']"),
 'birthday mission must not point to a missing happy vocabulary entry');
for(const route of ['yummyWorld','oceanWorld','forestWorld']){
 assert(product.includes("b.dataset.go='"+route+"'"),route+' home card must navigate to its world screen');
}
console.log('PASS: four world screens are created once and every built-in mission references an existing word');
