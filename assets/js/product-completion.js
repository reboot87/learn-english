/* Little English product completion layer (non-animation work). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>[...a].sort(()=>Math.random()-.5);
const pickWords=(n=4)=>{const all=typeof v2All==='function'?v2All():[];return shuffle(all).slice(0,Math.min(n,all.length))};
const addStyle=()=>{const s=document.createElement('style');s.textContent=`
.v2-game-tabs{display:flex;flex-wrap:wrap;gap:8px}.v2-game-tabs button.active{outline:3px solid #f4c34f;transform:translateY(-2px)}
.v2-option{min-height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}.v2-option span{font-size:42px}.v2-option.correct{outline:4px solid #6fc98b;background:#effff3}.v2-option.wrong{outline:4px solid #f08c8c;background:#fff1f1}.v2-game-help{font-size:14px;color:#66889a;text-align:center}.v2-game-summary{padding:16px;border-radius:18px;background:#fff5d9;text-align:center;font-weight:900}
.daily-review-box{padding:14px;border-radius:18px;background:#fff8e8;margin:10px 0}.daily-review-box button{margin:4px}.world-quiz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0}.world-quiz button{min-height:110px;border:3px solid white;border-radius:18px;background:#f5fbff;font-weight:900;box-shadow:0 5px 14px #467b8b18}.world-quiz button span{display:block;font-size:40px}.world-quiz button.correct{outline:4px solid #71c98b}.world-quiz button.wrong{outline:4px solid #ee8888}.world-progress{height:9px;background:#e8eff1;border-radius:9px;overflow:hidden}.world-progress i{display:block;height:100%;background:#76c98d}
.daily-pronunciation-progress{margin:18px 0;padding:14px;border-radius:18px;background:#f2faff;border:1px solid #dceef8}.daily-pronunciation-targets{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.daily-pronunciation-chip{border:2px solid #d7e9f2;border-radius:999px;background:#fff;padding:10px 14px;font-weight:900;color:#345d76}.daily-pronunciation-chip.scored{border-color:#78c995;background:#effff3;color:#267c4b}
@media(max-width:700px){.world-quiz{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;document.head.appendChild(s)};
addStyle();

// Stage 2: a real multi-round game engine. Every mode has a win condition and recorded answers.
const gameNames={listen:'听音找图',match:'单词配对',memory:'记忆翻牌',spell:'字母拼词',odd:'找出不同类',sentence:'句子排序'};
let game={mode:'listen',round:0,total:5,score:0,target:null,options:[],memoryOpen:[],memoryDone:[],locked:false,completed:false,spellAnswer:[]};
const baseGameButtons=[...document.querySelectorAll('[data-game-mode]')];
const tabs=baseGameButtons[0]?.parentElement;
if(tabs){[['spell','🔤 字母拼词'],['odd','🧺 找出不同类'],['sentence','🧩 句子排序']].forEach(([mode,label])=>{if(!tabs.querySelector(`[data-game-mode="${mode}"]`)){const b=document.createElement('button');b.className='btn purple';b.dataset.gameMode=mode;b.textContent=label;tabs.appendChild(b)}})}
function gameSetFeedback(t){if($('v2Feedback'))$('v2Feedback').textContent=t}
window.LERecordAssessmentResult=(id,dimension,correct)=>applyLearningAssessment(id,dimension,correct,trackEvidence,leMaster);
function trackEvidence(id,dimension,ok){
 const m=LE_MASTERY[id]||(LE_MASTERY[id]={box:0,due:0,seen:0,correct:0,wrong:0});
 const e=m[dimension]||(m[dimension]={attempts:0,correct:0,accuracy:0,lastAt:0});
 e.attempts=(e.attempts||0)+1;if(ok)e.correct=(e.correct||0)+1;e.accuracy=Math.round(e.correct/e.attempts*100);e.lastAt=Date.now();
 m.lastEvidenceAt=Date.now();leSaveMastery();window.dispatchEvent(new CustomEvent('le:learning-evidence',{detail:{word:id,dimension,correct:!!ok,accuracy:e.accuracy}}));
}
function wordLevel(m={}){const l=m.listening||{},p=m.pronunciation||{};const exposure=m.exposure?.attempts||0;const assessed=(l.attempts||0)+(m.comprehension?.attempts||0)+(m.spelling?.attempts||0)+(p.attempts||0);const attempts=exposure+assessed;if(assessed>=3&&attempts>=5&&(l.attempts===0||l.accuracy>=80)&&(m.comprehension?.attempts===0||m.comprehension.accuracy>=75)&&(p.attempts===0||p.average>=75))return '掌握';if(attempts>=2)return '熟悉';return '认识中'}
function recommendedWords(limit=5){const all=typeof v2All==='function'?v2All():[];return all.filter(w=>v2.learned.includes(w.id)||LE_MASTERY[w.id]).map(w=>{const m=LE_MASTERY[w.id]||{},l=m.listening||{},p=m.pronunciation||{};let priority=0;if(m.due&&m.due<=Date.now())priority+=100;if(l.attempts)priority+=(100-l.accuracy)*.45;if(m.comprehension?.attempts)priority+=(100-m.comprehension.accuracy)*.3;if(p.attempts)priority+=(100-(p.average||0))*.35;if(!l.attempts)priority+=12;if(!p.attempts)priority+=3;return {w,m,priority}}).sort((a,b)=>b.priority-a.priority).slice(0,limit)}
window.LETrackEvidence=trackEvidence;window.LEWordLevel=id=>wordLevel(LE_MASTERY[id]||{});
function gameRecord(id,ok){if(game.mode==='listen')trackEvidence(id,'listening',ok);if(game.mode==='spell')trackEvidence(id,'spelling',ok);if(typeof leMaster==='function')leMaster(id,ok);if(typeof v2!=='undefined'){v2.quizTotal=(v2.quizTotal||0)+1;if(ok){v2.quizCorrect=(v2.quizCorrect||0)+1;v2.correctByWord[id]=(v2.correctByWord[id]||0)+1;if(!v2.learned.includes(id))v2.learned.push(id);v2.stars=(v2.stars||0)+1;}v2.history.unshift({id,at:Date.now(),kind:'game',correct:ok});v2.history=v2.history.slice(0,200);v2Save()}}
function gameEnd(){game.completed=true;if($('v2Options'))$('v2Options').innerHTML=`<div class="v2-game-summary"><div style="font-size:54px">🏆</div><h2>闯关完成！</h2><p>答对 ${game.score} / ${game.total} 题</p><p>获得 ${game.score} 颗星星</p><button class="btn orange" id="gameAgain">再玩一次</button></div>`;$('gameAgain')?.addEventListener('click',()=>startGame(game.mode));gameSetFeedback('今天的练习已经记录到学习报告。');}
function startGame(mode='listen'){
 const pool=pickWords(6);if(pool.length<3){gameSetFeedback('课程内容不足，至少需要三个词汇。');return}
 game={mode,round:0,total:mode==='memory'?3:5,score:0,target:null,options:[],memoryOpen:[],memoryDone:[],locked:false,completed:false,spellAnswer:[]};
 document.querySelectorAll('[data-game-mode]').forEach(b=>b.classList.toggle('active',b.dataset.gameMode===mode));if($('v2GameMode'))$('v2GameMode').textContent=(gameNames[mode]||mode).toUpperCase();
 nextGameRound(pool);
}
function nextGameRound(pool){
 if(game.round>=game.total){gameEnd();return}
 game.locked=false;game.memoryOpen=[];game.memoryDone=[];const source=pool&&pool.length?pool:pickWords(6);const words=shuffle(source).slice(0,Math.min(4,source.length));game.options=words;game.target=words[Math.floor(Math.random()*words.length)];
 if($('v2Score'))$('v2Score').textContent=`⭐ ${game.score} · ${game.round+1}/${game.total}`;
 const opts=$('v2Options');if(!opts)return;
 if(game.mode==='listen'){$('v2Prompt').textContent='听 Benny 说出正确的图片';opts.innerHTML=words.map(w=>`<button class="v2-option" data-pick="${safe(w.id)}"><span>${safe(w.emoji)}</span>${safe(w.cn)}</button>`).join('');if(typeof v2Speak==='function')v2Speak(game.target.id)}
 else if(game.mode==='match'){$('v2Prompt').textContent=`找到 “${safe(game.target.id)}” 对应的图片`;opts.innerHTML=words.map(w=>`<button class="v2-option" data-pick="${safe(w.id)}"><span>${safe(w.emoji)}</span>${safe(w.cn)}</button>`).join('')}
 else if(game.mode==='memory'){const cards=shuffle([...words,...words]);$('v2Prompt').textContent='翻开卡片，找出三组相同的单词';opts.innerHTML=cards.map((w,i)=>`<button class="v2-option" data-card="${i}" data-word="${safe(w.id)}"><span>❔</span>翻开</button>`).join('');game.cards=cards}
 else if(game.mode==='spell'){const letters=shuffle(game.target.id.replace(/\s/g,'').split(''));$('v2Prompt').textContent=`把字母排好，拼出：${game.target.cn}`;opts.innerHTML=`<div class="v2-game-help">已选择：<b id="spellChosen"></b></div><div class="v2-game-options">${letters.map((l,i)=>`<button class="v2-option" data-letter="${i}" data-value="${safe(l)}"><span>${safe(l.toUpperCase())}</span></button>`).join('')}</div><button class="btn blue" id="spellCheck">检查答案</button>`;game.letters=letters}
 else if(game.mode==='odd'){const courses=[...new Set((typeof V2_COURSES!=='undefined'?V2_COURSES:[]).filter(c=>c.words.length>=3).map(c=>c.id))];const course=courses[Math.floor(Math.random()*courses.length)];const sameCourse=V2_COURSES.find(c=>c.id===course);const same=sameCourse.words.slice(0,2).map(w=>({id:w[0],cn:w[1],emoji:w[2],course:sameCourse.title}));const other=V2_COURSES.filter(c=>c.id!==course).flatMap(c=>c.words.map(w=>({id:w[0],cn:w[1],emoji:w[2],course:c.title})));const odd=shuffle(other)[0]||game.target;game.target=odd;$('v2Prompt').textContent=`找出不属于「${sameCourse.title}」的单词` ;opts.innerHTML=shuffle([...same,odd]).map(w=>`<button class="v2-option" data-pick="${safe(w.id)}"><span>${safe(w.emoji)}</span>${safe(w.id)}</button>`).join('')}
 else {const phrase=['I','like',game.target.id+'!'];const scrambled=shuffle(phrase);$('v2Prompt').textContent=`把句子排正确：${game.target.cn}`;opts.innerHTML=`<div class="v2-game-help" id="sentenceChosen">点击下面的词语组成句子</div><div>${scrambled.map((w,i)=>`<button class="btn purple" data-sentence="${i}" data-value="${safe(w)}">${safe(w)}</button>`).join(' ')}</div><button class="btn blue" id="sentenceCheck">检查句子</button>`;game.sentence=scrambled;game.sentenceAnswer=[]}
 gameSetFeedback(`第 ${game.round+1} 题 · 慢慢想，不着急。`);
 opts.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{if(game.locked)return;const ok=b.dataset.pick===game.target.id;gameAnswer(ok,b,game.target.id)});
 opts.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>flipCard(b));
 opts.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>{if(b.disabled)return;b.disabled=true;game.spellAnswer.push(b.dataset.value);$('spellChosen').textContent=game.spellAnswer.join('')});
 $('spellCheck')?.addEventListener('click',()=>{const ok=game.spellAnswer.join('').toLowerCase()===game.target.id.replace(/\s/g,'').toLowerCase();gameAnswer(ok,$('spellCheck'),game.target.id)});
 opts.querySelectorAll('[data-sentence]').forEach(b=>b.onclick=()=>{if(b.disabled)return;b.disabled=true;game.sentenceAnswer.push(b.dataset.value);$('sentenceChosen').textContent=game.sentenceAnswer.join(' ')});
 $('sentenceCheck')?.addEventListener('click',()=>{const ok=game.sentenceAnswer.join(' ').replace(' !','!')===`I like ${game.target.id}!`;gameAnswer(ok,$('sentenceCheck'),game.target.id)});
}
function gameAnswer(ok,b,id){game.locked=true;if(ok){game.score++;b?.classList.add('correct');gameSetFeedback('🌟 做得好！答对了！')}else{b?.classList.add('wrong');gameSetFeedback(`再试一次也没关系。正确答案是 ${id}。`)}gameRecord(id,ok);game.round++;if($('v2Score'))$('v2Score').textContent=`⭐ ${game.score} · ${game.round}/${game.total}`;const old=$('v2Options')?.querySelector('#gameNextRound');if(old)old.remove();const n=document.createElement('button');n.id='gameNextRound';n.className='btn orange';n.textContent=game.round>=game.total?'查看结果':'下一题 →';$('v2Options')?.appendChild(n);n.onclick=()=>{if(game.round>=game.total)gameEnd();else{game.locked=false;game.spellAnswer=[];nextGameRound(game.options)}}}
function flipCard(b){if(game.locked||b.disabled)return;const i=Number(b.dataset.card),w=game.cards[i];b.innerHTML=`<span>${safe(w.emoji)}</span>${safe(w.id)}`;b.disabled=true;game.memoryOpen.push({b,w});if(game.memoryOpen.length===2){const [a,c]=game.memoryOpen;game.locked=true;if(a.w.id===c.w.id){a.b.classList.add('correct');c.b.classList.add('correct');game.memoryDone.push(a.w.id);game.score++;gameRecord(a.w.id,true);gameSetFeedback('配对成功！')}else{gameRecord(a.w.id,false);gameSetFeedback('这两张不一样，再记住位置试试。');setTimeout(()=>{a.b.innerHTML='<span>❔</span>翻开';c.b.innerHTML='<span>❔</span>翻开';a.b.disabled=false;c.b.disabled=false},700)}game.memoryOpen=[];game.round=game.memoryDone.length;if(game.memoryDone.length>=3){gameEnd()}else{setTimeout(()=>{game.locked=false;if($('v2Score'))$('v2Score').textContent=`⭐ ${game.score} · ${game.memoryDone.length}/3`},750)}}}
// Replace legacy game handlers only after all original app initialization is complete.
document.querySelectorAll('[data-game-mode]').forEach(b=>b.onclick=()=>startGame(b.dataset.gameMode));if($('v2Next'))$('v2Next').onclick=()=>startGame(game.mode);window.v2StartGame=startGame;

// Stage 1: harden daily mission gates and make mistakes retryable instead of consuming a round.
const dailyBase=window.dailyRender;
if(typeof dailyBase==='function'){
 window.dailyRender=function(){dailyBase();const stage=$('dailyStage');if(!stage)return;
 stage.querySelectorAll('[data-daily-answer]').forEach(b=>b.onclick=()=>{if(dailyState.gameAnswered)return;const ok=b.dataset.dailyAnswer===dailyState.currentTarget;trackEvidence(dailyState.currentTarget,'listening',ok);if(!ok){b.classList.add('wrong');$('dailyQuizFeedback').textContent='再听一遍 Benny 的发音，然后重新选择。';dailySay(dailyState.currentTarget);return}dailyState.gameAnswered=true;b.classList.add('correct');stage.querySelectorAll('[data-daily-answer]').forEach(x=>x.disabled=true);if(typeof leMaster==='function')leMaster(dailyState.currentTarget,true);if(!v2.learned.includes(dailyState.currentTarget))v2.learned.push(dailyState.currentTarget);v2Save();dailyState.gameRound=(dailyState.gameRound||0)+1;const done=dailyState.gameRound>=3;dailyState.quizDone=done;$('dailyQuizFeedback').textContent=done?'🏆 三关全部完成！':'🌟 找到了！准备下一关。';dailySave();if(!done){const n=document.createElement('button');n.className='btn orange';n.textContent='下一关 →';n.onclick=()=>{dailyState.gameAnswered=false;dailyRender()};stage.appendChild(n)}});
 stage.querySelectorAll('[data-story-answer]').forEach(b=>b.onclick=()=>{const ok=b.dataset.storyAnswer===dailyState.storyTarget;trackEvidence(dailyState.storyTarget,'comprehension',ok);if(!ok){b.classList.add('wrong');$('dailyStoryFeedback').textContent='再听一遍故事，想想刚才出现了什么。';return}b.classList.add('correct');stage.querySelectorAll('[data-story-answer]').forEach(x=>x.disabled=true);dailyState.storyQuizRound=(dailyState.storyQuizRound||0)+1;if(typeof leMaster==='function')leMaster(dailyState.storyTarget,true);dailyState.storyDone=dailyState.storyQuizRound>=2;$('dailyStoryFeedback').textContent=dailyState.storyDone?'🎉 故事任务完成！':'答对啦！再来一道。';dailyState.storyTarget=dailyWords()[dailyState.storyQuizRound%dailyWords().length].id;dailySave();if(!dailyState.storyDone){const n=document.createElement('button');n.className='btn orange';n.textContent='下一题 →';n.onclick=()=>dailyRender();stage.appendChild(n)}});
 };
}

// Stage 5: consistent spaced-repetition records and a useful review queue.
if(typeof leMaster==='function'){
 const oldMaster=leMaster;
 window.leMaster=function(id,correct){const before=LE_MASTERY[id]||{};oldMaster(id,correct);const x=LE_MASTERY[id];x.streak=correct?(before.streak||0)+1:0;x.lastReviewed=Date.now();x.lastResult=!!correct;x.totalAttempts=(before.totalAttempts||0)+1;x.retention=x.totalAttempts?Math.round((x.correct||0)/x.totalAttempts*100):0;if(correct&&x.streak>=3&&!v2.mastered.includes(id))v2.mastered.push(id);if(!correct)v2.mastered=v2.mastered.filter(x=>x!==id);v2Save();leSaveMastery()};
}
const oldReview=window.v2RenderReview;
window.v2RenderReview=function(){if(!$('reviewList')||typeof v2All!=='function')return oldReview?.();const all=v2All();const due=all.filter(w=>LE_MASTERY[w.id]&&LE_MASTERY[w.id].due<=Date.now());const ranked=recommendedWords(30).map(x=>x.w);const items=[...due,...ranked.filter(w=>!due.includes(w)),...all.filter(w=>v2.learned.includes(w)&&!due.includes(w)&&!ranked.includes(w))].filter((w,i,a)=>a.findIndex(x=>x.id===w.id)===i).slice(0,30);$('reviewHeadline').textContent=due.length?`今天有 ${due.length} 个词需要复习`:'今天没有到期词汇，可以巩固已学内容';$('reviewCount').textContent=`${due.length} 个到期 · ${items.length} 个可练习`;$('reviewList').innerHTML=items.length?items.map(w=>{const m=LE_MASTERY[w.id]||{},pr=m.pronunciation||{};return `<div class="v2-review-item"><span class="emoji">${safe(w.emoji)}</span><b>${safe(w.id)}</b><span>${safe(w.cn)}</span><small>${wordLevel(m)} · 听力 ${m.listening?.attempts?m.listening.accuracy+'%':'待练习'} · 发音 ${Number.isFinite(pr.average)?pr.average+'分':'待练习'} · 掌握箱 ${m.box||0}/5</small>${pr.weakPhonemes?.length?`<small>重点练习：${safe(pr.weakPhonemes.join('、'))}</small>`:''}<button class="btn blue small" data-review-say="${safe(w.id)}">🔊 听一听</button><button class="btn green small" data-review-good="${safe(w.id)}">记住了</button><button class="btn light small" data-review-again="${safe(w.id)}">再练习</button></div>`}).join(''):'<div class="v2-empty">🌱 先到课程中心认识新单词吧。</div>';
 $('reviewList').querySelectorAll('[data-review-say]').forEach(b=>b.onclick=()=>v2Speak(b.dataset.reviewSay));$('reviewList').querySelectorAll('[data-review-good]').forEach(b=>b.onclick=()=>{leMaster(b.dataset.reviewGood,true);v2.reviewed[b.dataset.reviewGood]=Date.now();v2Save();v2RenderReview()});$('reviewList').querySelectorAll('[data-review-again]').forEach(b=>b.onclick=()=>{leMaster(b.dataset.reviewAgain,false);v2Speak(b.dataset.reviewAgain);v2RenderReview()});};

// Stage 4: every world activity ends with a real three-choice check and records learning.
const worldContent={
 story:{name:'故事城堡',intro:'读故事、听句子、理解角色和情节。',missions:[['Benny 早餐时间','I like milk.','我喜欢牛奶。','🥛','milk'],['兔子的午餐','The rabbit eats a carrot.','兔子吃胡萝卜。','🐰','rabbit'],['生日惊喜','Happy birthday!','生日快乐！','🎂','happy']]},
 yummy:{name:'美味小镇',intro:'在市场、厨房和冰淇淋店练习食物表达。',missions:[['水果市场','I want an apple, please.','我想要一个苹果。','🍎','apple'],['早餐厨房','I like bread and milk.','我喜欢面包和牛奶。','🍞','bread'],['冰淇淋店','Two scoops, please!','请给我两球冰淇淋！','🍦','ice cream']]},
 ocean:{name:'海洋乐园',intro:'认识海洋动物，练习颜色、动作和简单描述。',missions:[['珊瑚礁','I see a fish.','我看见一条鱼。','🐠','fish'],['海豚湾','The dolphin can swim.','海豚会游泳。','🐬','dolphin'],['海龟岛','A turtle is slow.','海龟很慢。','🐢','turtle']]},
 forest:{name:'动物森林',intro:'认识动物朋友、声音、身体特征和栖息地。',missions:[['兔子草地','The rabbit can hop.','兔子会跳。','🐰','rabbit'],['鸭子池塘','The duck can swim.','鸭子会游泳。','🦆','duck'],['小鸟树屋','The bird can fly.','小鸟会飞。','🐦','bird']]}
};
function buildWorld(id,key){const sec=$(id);if(!sec)return;const cfg=worldContent[key];if(!cfg)return;const custom=key==='story'?LE_REGISTRY.flatMap(p=>p.stories||[]):[];const missions=[...cfg.missions,...custom.map(s=>[s.title,s.pages?.[0]?.en||'A little story',s.pages?.[0]?.cn||'故事','📖',s.id])];sec.innerHTML=`<div class="activity-head"><div><h1 class="section-title">${key==='story'?'🏰':'🌍'} ${cfg.name}</h1><div class="sub">${cfg.intro}</div></div><button class="btn light" data-go="home">⌂ 回岛屿</button></div><div class="v2-category-grid">${missions.map((m,i)=>`<button class="v2-category" data-world-mission="${i}"><span class="big">${safe(m[3])}</span><b>${safe(m[0])}</b><small>任务 ${i+1} · 开始挑战</small></button>`).join('')}</div><div class="card" id="${key}WorldStage"><h2>选择一项冒险</h2><p class="sub">每个任务包含听力、表达和理解挑战。</p></div>`;sec.querySelector('[data-go="home"]').onclick=()=>window.LEScreen('home');sec.querySelectorAll('[data-world-mission]').forEach(b=>b.onclick=()=>worldMission(key,missions[Number(b.dataset.worldMission)],$(''+key+'WorldStage')))}
function worldMission(key,m,stage){
 const all=typeof v2All==='function'?v2All():[];let first=(typeof v2Word==='function'?v2Word(m[4]):null)||all.find(w=>w.id===m[4])||all[0];
 if(!first){stage.textContent='请先安装词汇内容。';return}
 const sameCourse=all.filter(w=>w.course===first.course&&w.id!==first.id);const sequence=[first,...shuffle(sameCourse).slice(0,2)];
 while(sequence.length<3){const extra=shuffle(all.filter(w=>!sequence.some(x=>x.id===w.id)))[0];if(!extra)break;sequence.push(extra)}
 let round=0,score=0,target=sequence[0];
 const render=()=>{
  const choices=shuffle([target,...shuffle(all.filter(w=>w.id!==target.id)).slice(0,2)]);
  const sentence=key==='yummy'?`I like ${target.id}.`:`I see a ${target.id}.`;
  const translation=key==='yummy'?`我喜欢${target.cn}。`:`我看见${target.cn}。`;
  stage.innerHTML=`<div class="eyebrow">${safe(worldContent[key].name.toUpperCase())} · MISSION ${round+1}/3</div><h2>${safe(m[0])}</h2><div style="font-size:72px;text-align:center">${safe(target.emoji)}</div><div class="daily-sentence">${safe(sentence)}<br><small>${safe(translation)}</small></div><div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn blue" id="worldListen">🔊 听英文</button></div><p class="sub">听完后选出对应的单词或图片</p><div class="world-quiz">${choices.map(w=>`<button data-world-answer="${safe(w.id)}"><span>${safe(w.emoji)}</span>${safe(w.cn)}</button>`).join('')}</div><div class="world-progress"><i style="width:${round/3*100}%"></i></div><p id="worldMissionFeedback" class="sub" style="text-align:center">完成三轮挑战，收集星星。</p>`;
  $('worldListen').onclick=()=>v2Speak(target.id);
  stage.querySelectorAll('[data-world-answer]').forEach(x=>x.onclick=()=>{
   const ok=x.dataset.worldAnswer===target.id;
   if(!ok){x.classList.add('wrong');$('worldMissionFeedback').textContent='再听一遍，试试看！';return}
   x.classList.add('correct');stage.querySelectorAll('[data-world-answer]').forEach(y=>y.disabled=true);score++;
   if(typeof leMaster==='function')leMaster(target.id,true);
   if(typeof v2!=='undefined'){v2.stars++;if(!v2.learned.includes(target.id))v2.learned.push(target.id);v2Save()}
   round++;
   if(round===3){stage.innerHTML=`<div class="v2-game-summary"><div style="font-size:54px">🏆</div><h2>任务完成！</h2><p>${safe(m[0])} · ${score}/3</p><button class="btn orange" id="worldBackMission">返回世界</button></div>`;$('worldBackMission').onclick=()=>buildWorld(key==='yummy'?'yummyWorld':key==='ocean'?'oceanWorld':key==='forest'?'forestWorld':'story',key)}
   else{target=sequence[round];setTimeout(render,450)}
  });
 };
 render();
}
// Preserve world routes, but upgrade all four destinations with complete missions.
buildWorld('story','story');buildWorld('yummyWorld','yummy');buildWorld('oceanWorld','ocean');
if(!$('forestWorld')){const s=document.createElement('section');s.className='screen';s.id='forestWorld';document.querySelector('main')?.appendChild(s)}buildWorld('forestWorld','forest');
document.querySelectorAll('.world-card').forEach(b=>{const t=b.textContent||'';if(t.includes('动物森林'))b.dataset.go='forestWorld';if(t.includes('美味小镇'))b.dataset.go='yummyWorld';if(t.includes('海洋乐园'))b.dataset.go='oceanWorld';if(t.includes('故事城堡'))b.dataset.go='story'});

// Stage 3: validate and surface pack/curriculum limits before content reaches the child UI.
if(typeof leValidatePack==='function'){
 const oldValidate=leValidatePack;
 window.leValidatePack=function(p){const result=oldValidate(p);const ids=new Set();for(const c of p.courses||[]){if(ids.has(c.id))throw Error('课程ID重复：'+c.id);ids.add(c.id);if((c.words||[]).length<3)throw Error(`课程“${c.title}”至少需要三个词汇，才能加入每日15分钟学习。`);const seen=new Set();for(const w of c.words){const en=Array.isArray(w)?w[0]:(typeof w==='string'?w:w.en);if(!en)throw Error('词汇缺少英文名称');const key=en.toLowerCase();if(seen.has(key))throw Error(`课程“${c.title}”存在重复词汇：${en}`);seen.add(key)}}return result};
}
// Daily course selector follows installed courses and keeps the chosen course valid.
if(typeof leRefreshAll==='function'){const priorRefresh=leRefreshAll;window.leRefreshAll=function(){priorRefresh();const sel=$('dailyCourse');if(sel&&typeof V2_COURSES!=='undefined'){const current=dailyState.course;sel.innerHTML=V2_COURSES.map(c=>`<option value="${safe(c.id)}">${safe(c.emoji)} ${safe(c.title)}</option>`).join('');if(V2_COURSES.some(c=>c.id===current))sel.value=current;else{dailyState.course=V2_COURSES[0]?.id||'animals';dailySave()}}}}

// Built-in vocabulary makes all four worlds playable without requiring an imported pack.
const builtInWorldCourses=[
 {id:'forest-friends',title:'森林动物',en:'FOREST FRIENDS',emoji:'🌳',color:'#e8f5df',words:[['rabbit','兔子','🐰'],['duck','鸭子','🦆'],['bird','小鸟','🐦'],['bear','熊','🐻'],['fox','狐狸','🦊'],['frog','青蛙','🐸']]},
 {id:'ocean-friends',title:'海洋朋友',en:'OCEAN FRIENDS',emoji:'🌊',color:'#e3f5ff',words:[['fish','鱼','🐟'],['whale','鲸鱼','🐳'],['dolphin','海豚','🐬'],['turtle','海龟','🐢'],['shark','鲨鱼','🦈'],['octopus','章鱼','🐙']]},
 {id:'yummy-foods',title:'美味食物',en:'YUMMY FOODS',emoji:'🍽️',color:'#fff0df',words:[['apple','苹果','🍎'],['banana','香蕉','🍌'],['bread','面包','🍞'],['milk','牛奶','🥛'],['cheese','奶酪','🧀'],['ice cream','冰淇淋','🍦']]},
 {id:'feelings',title:'心情表达',en:'FEELINGS',emoji:'😊',color:'#fff0f2',words:[['happy','开心','😊'],['sad','难过','😢'],['hungry','饿了','😋'],['sleepy','困了','😴'],['thirsty','渴了','🥤'],['tired','累了','😮‍💨']]}
];
for(const c of builtInWorldCourses)if(!V2_COURSES.some(x=>x.id===c.id))V2_COURSES.push(c);
if(typeof v2RenderLibrary==='function')v2RenderLibrary();
if($('dailyCourse'))for(const c of [...builtInWorldCourses,{id:'feelings',title:'心情表达',emoji:'😊'}])if(!$('dailyCourse').querySelector(`option[value="${c.id}"]`)){const o=document.createElement('option');o.value=c.id;o.textContent=c.emoji+' '+c.title;$('dailyCourse').appendChild(o)}
// Story Castle opens complete imported stories page by page rather than treating a story as one vocabulary card.
const originalBuildWorld=buildWorld;
function buildWorld(id,key){const sec=$(id);if(!sec)return;const cfg=worldContent[key];if(!cfg)return;const custom=key==='story'?LE_REGISTRY.flatMap(p=>(p.stories||[])):[];const missions=[...cfg.missions,...custom.map(s=>[s.title,s.pages?.[0]?.en||'A little story',s.pages?.[0]?.cn||'故事','📖',s.id])];sec.innerHTML=`<div class="activity-head"><div><h1 class="section-title">${key==='story'?'🏰':'🌍'} ${cfg.name}</h1><div class="sub">${cfg.intro}</div></div><button class="btn light" data-go="home">⌂ 回岛屿</button></div><div class="v2-category-grid">${missions.map((m,i)=>`<button class="v2-category" data-world-mission="${i}"><span class="big">${safe(m[3])}</span><b>${safe(m[0])}</b><small>任务 ${i+1} · 开始挑战</small></button>`).join('')}</div><div class="card" id="${key}WorldStage"><h2>选择一项冒险</h2><p class="sub">每个任务包含听力、表达和理解挑战。</p></div>`;sec.querySelector('[data-go="home"]').onclick=()=>window.LEScreen('home');sec.querySelectorAll('[data-world-mission]').forEach(b=>b.onclick=()=>{const index=Number(b.dataset.worldMission);if(key==='story'&&index>=cfg.missions.length){const st=custom[index-cfg.missions.length],stage=$(key+'WorldStage');let page=0;const draw=()=>{const pg=st.pages[page];stage.innerHTML=`<div class="eyebrow">STORY ${page+1} / ${st.pages.length}</div><div style="font-size:76px;text-align:center">${safe(pg.art||'📖')}</div><h2 style="text-align:center">${safe(st.title)}</h2><div class="daily-sentence">${safe(pg.en)}<br><small>${safe(pg.cn)}</small></div><div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn blue" id="storyListenPage">🔊 听英文</button><button class="btn light" id="storyPrevPage">← 上一页</button><button class="btn orange" id="storyNextPage">${page===st.pages.length-1?'完成故事':'下一页 →'}</button></div>`;$('storyListenPage').onclick=()=>v2Speak(pg.en);$('storyPrevPage').onclick=()=>{page=Math.max(0,page-1);draw()};$('storyNextPage').onclick=()=>{if(page===st.pages.length-1){v2.stars++;v2Save();toast('故事完成，获得一颗星！');page=0}else page++;draw()}};draw()}else worldMission(key,missions[index],$(key+'WorldStage'))})}
buildWorld('story','story');buildWorld('yummyWorld','yummy');buildWorld('oceanWorld','ocean');buildWorld('forestWorld','forest');

// Daily session time is measured and reported; the child is never blocked by a countdown.
let dailyTimerCourse=dailyState.course;dailyState.courseTimeSpent=dailyState.courseTimeSpent||{};if(!Object.keys(dailyState.courseTimeSpent).length&&(dailyState.timeSpent||0)>0)dailyState.courseTimeSpent[dailyTimerCourse]=dailyState.timeSpent;const dailyElapsed=()=>{if(!dailyState.startedAt)return;const now=Date.now();dailyRecordCourseTime(dailyState,dailyTimerCourse,(now-dailyState.startedAt)/1000);dailyState.startedAt=now;dailySave()};
const dailyLocalDate=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
dailyResetTimeForDate(dailyState,dailyLocalDate());dailyClearStaleTimer(dailyState);dailySave();
const dailyPronKey='le_daily_pronunciation_v1';
const dailyPronPanel=$('pronunciationPanel'),dailyPronPanelHome=$('pronunciationPanelHome');
const dailyPronDate=()=>dailyLocalDate();
const dailyPronRecords=()=>{try{return JSON.parse(localStorage.getItem(dailyPronKey)||'{}')}catch{return {}}};
const dailyPronSlot=()=>`${dailyPronDate()}::${dailyState.course}`;
const dailyPronDone=()=>{const row=dailyPronRecords()[dailyPronSlot()]||{};return dailyWords().filter(w=>row[w.id]).length};
window.addEventListener('le:pronunciation-scored',e=>{
 const d=e.detail||{};if(!d.word||!Number.isFinite(Number(d.accuracy)))return;
 // Merge pronunciation evidence into the existing per-word mastery record. Keep a short rolling window so one noisy child recording cannot dominate the schedule.
 const m=LE_MASTERY[d.word]||(LE_MASTERY[d.word]={box:0,due:0,seen:0,correct:0,wrong:0});const pr=m.pronunciation||(m.pronunciation={attempts:0,recent:[],average:null,weakPhonemes:[]});pr.attempts=(pr.attempts||0)+1;pr.recent=[...(pr.recent||[]),Math.max(0,Math.min(100,Math.round(Number(d.accuracy))))].slice(-5);pr.average=Math.round(pr.recent.reduce((a,b)=>a+b,0)/pr.recent.length);pr.lastAt=Number(d.at)||Date.now();pr.weakPhonemes=Array.isArray(d.weakPhonemes)?d.weakPhonemes.slice(0,3):pr.weakPhonemes||[];
 const baseDays=[0,1,2,4,7,14][Math.max(0,Math.min(5,m.box||0))];const adjustedDays=pr.average<60?0:pr.average<75?Math.min(baseDays,1):pr.average<85?Math.min(baseDays,2):baseDays;m.pronunciationDue=Date.now()+adjustedDays*86400000;m.due=Math.min(Number(m.due)||m.pronunciationDue,m.pronunciationDue);leSaveMastery();
 const summary=$('pronunciationMasterySummary');if(summary){const entries=Object.entries(LE_MASTERY).filter(([,x])=>x.pronunciation?.attempts);const avg=entries.length?Math.round(entries.reduce((n,[,x])=>n+x.pronunciation.average,0)/entries.length):0;summary.textContent=`已建立 ${entries.length} 个单词的发音记录 · 最近5次滚动平均 ${avg}/100 · 发音薄弱词会提前复习。`}
 if(dailyState.step!==3)return;
 const words=dailyWords();if(!words.some(w=>w.id===d.word))return;
 const all=dailyPronRecords(),slot=dailyPronSlot();all[slot]=all[slot]||{};all[slot][d.word]={accuracy:d.accuracy,at:d.at};localStorage.setItem(dailyPronKey,JSON.stringify(all));
 const done=dailyPronDone(),total=words.length;
 const progress=$('dailyPronProgress');if(progress)progress.textContent=`已完成 ${done}/${total} 个单词的发音评分`;
 const chip=$('dailyStage')?.querySelector(`[data-pronunciation-word="${CSS.escape(d.word)}"]`);if(chip){chip.classList.add('scored');chip.textContent=`✓ ${d.word} · ${d.accuracy}分`}
 if(done===total&&!dailyState.spoken.includes(dailyState.course)){dailyState.spoken.push(dailyState.course);dailySave();const hint=$('dailyPronGateHint');if(hint)hint.textContent='🎉 三个单词都完成评分啦！可以继续今天的学习。'}
});
const dailyBaseRender=window.dailyRender;if(typeof dailyBaseRender==='function'){window.dailyRender=function(){if(!dailyState.startedAt)dailyState.startedAt=Date.now();dailyBaseRender();const stage=$('dailyStage');if(!stage)return;
 if(dailyState.step===3){const words=dailyWords(),home=dailyPronPanelHome,panel=dailyPronPanel;if(home&&panel){const progress=document.createElement('div');progress.className='daily-pronunciation-progress';progress.innerHTML=`<div class="daily-pronunciation-targets">${words.map(w=>`<button type="button" class="daily-pronunciation-chip" data-pronunciation-word="${safe(w.id)}">${safe(w.emoji)} ${safe(w.id)}</button>`).join('')}</div><p id="dailyPronProgress" class="sub">已完成 ${dailyPronDone()}/${words.length} 个单词的发音评分</p><p id="dailyPronGateHint" class="sub">完成三个单词的评分后，即可继续今天的学习。</p>`;stage.appendChild(progress);stage.appendChild(panel);const row=dailyPronRecords()[dailyPronSlot()]||{};for(const w of words){const chip=stage.querySelector(`[data-pronunciation-word="${CSS.escape(w.id)}"]`);if(row[w.id]&&chip){chip.classList.add('scored');chip.textContent=`✓ ${w.id} · ${row[w.id].accuracy}分`}}if(window.LEPronunciation){window.LEPronunciation.setTarget(words[0]?.id||'Rabbit',words[0]?.emoji||'🔤')}stage.querySelectorAll('[data-pronunciation-word]').forEach(b=>b.onclick=()=>window.LEPronunciation?.setTarget(b.dataset.pronunciationWord,words.find(w=>w.id===b.dataset.pronunciationWord)?.emoji||'🔤'));}}
 else{const home=dailyPronPanelHome,panel=dailyPronPanel;if(home&&panel&&panel.parentElement!==home)home.appendChild(panel);window.LEPronunciation?.clearTarget()}
 if(!stage.querySelector('.daily-review-box')&&dailyState.step===0){const picks=recommendedWords(3);if(picks.length){const box=document.createElement('div');box.className='daily-review-box';box.innerHTML=`<b>🌱 Benny 的今日复习建议</b><div class="sub">优先练习到期词和目前还不熟悉的词</div>${picks.map(({w,m})=>`<button class="btn light small" data-daily-due="${safe(w.id)}">${safe(w.emoji)} ${safe(w.id)} · ${wordLevel(m)}</button>`).join('')}`;stage.prepend(box);box.querySelectorAll('[data-daily-due]').forEach(b=>b.onclick=()=>v2Speak(b.dataset.dailyDue))}}}}
$('dailyCourse')?.addEventListener('change',()=>{dailyElapsed();dailyTimerCourse=dailyState.course;dailyState.startedAt=Date.now();dailySave()});
const oldDailyNext=$('dailyNext')?.onclick;if($('dailyNext')&&oldDailyNext)$('dailyNext').onclick=()=>{if(dailyState.step===3&&dailyPronDone()<dailyWords().length){toast(`还差 ${dailyWords().length-dailyPronDone()} 个单词的发音评分，再练一练吧！`);return}dailyElapsed();oldDailyNext();if(dailyState.completedDate!==dailyLocalDate())dailyState.startedAt=Date.now();dailySave()};
const oldDailyBack=$('dailyBack')?.onclick;if($('dailyBack')&&oldDailyBack)$('dailyBack').onclick=()=>{dailyElapsed();oldDailyBack();dailyState.startedAt=Date.now();dailySave()};
const oldDailyFinish=window.dailyFinish;if(typeof oldDailyFinish==='function')window.dailyFinish=function(){dailyElapsed();const today=dailyLocalDate(),key='le_daily_history_v1',isNewCompletion=dailyState.completedDate!==today;let h=[];try{h=JSON.parse(localStorage.getItem(key)||'[]')}catch{}for(const course of Object.keys(dailyState.courseTimeSpent||{})){const seconds=dailyTakeUnreportedCourseTime(dailyState,course);if(!(seconds>0))continue;const mins=Math.round(seconds/60),row=h.find(x=>x.date===today&&x.course===course);if(row){row.seconds=(Number(row.seconds)||Number(row.minutes)*60||0)+seconds;row.minutes=Math.round(row.seconds/60);row.completed=row.completed||(isNewCompletion&&course===dailyState.course);row.steps=row.completed?5:(row.steps||0)}else h.push({date:today,course,minutes:mins,seconds,completed:isNewCompletion&&course===dailyState.course,steps:isNewCompletion&&course===dailyState.course?5:0})}localStorage.setItem(key,JSON.stringify(h.slice(-90)));oldDailyFinish();dailyState.startedAt=null;dailySave()};

window.addEventListener('le:learning-evidence',()=>{if($('parent')?.classList.contains('active'))fillParentReport()});

// Parent-facing learning report, updated from the same learning records.
const reportRefresh=()=>{if(typeof v2==='undefined'||typeof v2All!=='function')return;const all=typeof v2All==='function'?v2All():[];const knownIds=new Set(all.map(w=>w.id));const due=leCountDueMastery(LE_MASTERY,Date.now(),[...knownIds]);const total=v2.quizTotal||0;const report={date:dailyLocalDate(),learned:v2.learned.length,mastered:v2.mastered.length,stars:v2.stars,accuracy:total?Math.round((v2.quizCorrect||0)/total*100):0,due,attempts:total};localStorage.setItem('le_parent_report_v1',JSON.stringify(report))};
const parentCard=document.createElement('div');parentCard.className='card';parentCard.style.marginTop='14px';parentCard.innerHTML='<h3 style="margin-top:0;color:#287fae">📈 学习报告</h3><div class="stats-grid"><div class="stat"><strong id="leReportDays">0</strong>📅 完成天数</div><div class="stat"><strong id="leReportMinutes">0</strong>⏱ 累计分钟</div><div class="stat"><strong id="leReportDue">0</strong>🔁 到期复习</div></div><p class="sub" id="leReportSummary">学习记录会保存在本设备。</p><div id="leSkillSummary" class="sub" style="border-top:1px solid #e8eef2;padding-top:10px;margin-top:10px"></div><div id="leReviewAdvice" class="sub" style="margin-top:8px"></div>';
if($('parent'))$('parent').insertBefore(parentCard,$('parent').querySelector('.content-pack-box'));
const fillParentReport=()=>{let h=[];try{h=JSON.parse(localStorage.getItem('le_daily_history_v1')||'[]')}catch{};const recordedSeconds=h.reduce((n,x)=>n+(Number.isFinite(Number(x.seconds))?Number(x.seconds):(x.minutes||0)*60),0);const mins=Math.round((recordedSeconds+dailyUnreportedTotalSeconds(dailyState))/60);const completedDays=new Set(h.filter(x=>x.completed).map(x=>x.date)).size;const all=typeof v2All==='function'?v2All():[];const knownIds=new Set(all.map(w=>w.id));const due=leCountDueMastery(LE_MASTERY,Date.now(),[...knownIds]);if($('leReportDays'))$('leReportDays').textContent=completedDays;if($('leReportMinutes'))$('leReportMinutes').textContent=mins;if($('leReportDue'))$('leReportDue').textContent=due;if($('leReportSummary'))$('leReportSummary').textContent=`最近完成 ${completedDays} 天每日学习；累计学习 ${mins} 分钟。闯关正确率 ${v2.quizTotal?Math.round(v2.quizCorrect/v2.quizTotal*100):0}%。`;
 const counts={认识中:0,熟悉:0,掌握:0};for(const w of all){const level=wordLevel(LE_MASTERY[w.id]||{});counts[level]++;}
 const listening=Object.entries(LE_MASTERY).filter(([id,x])=>knownIds.has(id)&&x.listening?.attempts).map(([,x])=>x);const listenAvg=listening.length?Math.round(listening.reduce((n,x)=>n+x.listening.accuracy,0)/listening.length):0;
 const pronunciation=Object.entries(LE_MASTERY).filter(([id,x])=>knownIds.has(id)&&x.pronunciation?.attempts).map(([,x])=>x);const pronAvg=pronunciation.length?Math.round(pronunciation.reduce((n,x)=>n+x.pronunciation.average,0)/pronunciation.length):0;
 const weekAgo=Date.now()-7*86400000;const week=new Set(h.filter(x=>x.completed&&Date.parse(x.date+'T00:00:00')>=weekAgo).map(x=>x.date));if($('leSkillSummary'))$('leSkillSummary').textContent=`词汇阶段：认识中 ${counts['认识中']} · 熟悉 ${counts['熟悉']} · 掌握 ${counts['掌握']}。听力记录 ${listening.length} 词（平均 ${listening.length?listenAvg+'%':'暂无'}）；发音记录 ${pronunciation.length} 词（平均 ${pronunciation.length?pronAvg+'分':'暂无'}）。最近7天完成 ${week.size} 天学习。`;
 const advice=recommendedWords(3);if($('leReviewAdvice'))$('leReviewAdvice').textContent=advice.length?'建议优先复习：'+advice.map(x=>x.w.id+(x.m.due&&x.m.due<=Date.now()?'（已到期）':'' )).join('、')+'。':'开始课程后，这里会给出个性化复习建议。'
};
let dailyScreenActive=false;
const pauseDailyForLifecycle=()=>{if(!dailyScreenActive||!dailyState.startedAt)return;dailyElapsed();dailyState.startedAt=null;dailySave()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseDailyForLifecycle();return}if(dailyShouldResumeSession(dailyScreenActive,document.hidden,dailyState.completedDate===dailyLocalDate())&&!dailyState.startedAt){dailyState.startedAt=Date.now();dailySave()}});
window.addEventListener('pagehide',pauseDailyForLifecycle);
const parentScreenBase=window.LEScreen;if(typeof parentScreenBase==='function')window.LEScreen=function(id){if(dailyScreenActive&&dailyShouldPauseSession('daily',id)){dailyElapsed();dailyState.startedAt=null;dailySave();dailyScreenActive=false}parentScreenBase(id);if(id==='daily'){dailyScreenActive=true;dailyTimerCourse=dailyState.course;if(dailyState.completedDate!==dailyLocalDate()&&!dailyState.startedAt){dailyState.startedAt=Date.now();dailySave()}}if(id==='parent')fillParentReport()};
reportRefresh();fillParentReport();
})();
