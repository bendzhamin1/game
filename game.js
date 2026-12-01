import {createSkillHud,skillIcons,skillCooldown,frostChance} from './skill-hud.js?v=bb5ad2e6abe8';
import {celebrate} from './celebration.js?v=14175e09d847';
import {duels,startDuel,tickDuel,drawDuel,duelHud,duelPose} from './duels.js?v=bd2a2f724c01';
import {connectPortal,hasRewardedVideo,watchReward} from './platform.js?v=602748db58c0';
import {chapters,rooms,campaignLength,chapterAt,isFinalRoom,cases} from './campaign.js?v=5fdb7ac3dea2';
import {showWorkshop,openCase,craft} from './workshop.js?v=1bdcd11b260c';
import {roomWaves,prepareWaveLine,updateWaveLine} from './waves.js?v=1b8d012fb8d0';
import {actorFrame,drawFigure,drawProjectile,imageFor,hues} from './sprites.js?v=f999c69c3ec8';
import {burst,drawEffect} from './effects.js?v=06cdb19db7f4';
import {inventory,selectArsenal,restoreInventory,buyItem,showItems,grantPrize,roomPrizeText,roomPrize,gearRarity} from './items.js?v=ba4aebf13137';
import {createArena,canStand,jumpLanding} from './arena.js?v=0455254a9eb0';
import {characters,currentCharacter,renderLoadout,renderRoute} from './characters.js?v=0d35166692dd';
import {newHero, heroAtCheckpoint, xpNeeded, skillLevel, regenerate, restoreTraining, trainEndurance, heroHealth} from './progression.js?v=4195f7104e25';
import {roomDifficulty, chapterEnemies, applyFrost, createEnemy, updateEnemy, updateShots, breakShots, drawShots, drawWarning, pulseRadius, pulseCooldown} from './enemies.js?v=32e441de696f';
import {builds, reload, offer, blocked, visible, orbitUpgrades, orbitRadius, orbitBlockChance} from './rules.js?v=03e30579f443';
const $=id=>document.getElementById(id), canvas=document.querySelector('.stage canvas'), ctx=canvas.getContext('2d');
const stage=canvas.closest('.stage');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const saveKey='last-bell-school-v1', fresh=()=>({level:0,ranks:builds.map(()=>0),revived:false,patches:0,training:0,spent:0});
let save=fresh();
try{const stored=JSON.parse(localStorage.getItem(saveKey));if(stored && Number.isInteger(stored.level)&&stored.level>=0&&stored.level<=campaignLength&&Array.isArray(stored.ranks))save={...save,...stored};}catch{}
save.ranks=builds.map((_,i)=>Math.max(0,Number(save.ranks[i])||0));
save.orbits=orbitUpgrades(save.orbits);
save.hero=heroAtCheckpoint(save);restoreInventory(save);restoreTraining(save,characters.map(c=>c.key));
let endlessDepth=0,routeChapter=null,previewKey=save.character;
let g, mode='map', keys=new Set(), stick=[0,0], sound=false,audio, warning='';
function persist(){try{localStorage.setItem(saveKey,JSON.stringify(save));}catch{warning='Сохранение в этом браузере недоступно.'}}
function tone(f,length=.09){if(!sound||!audio)return;const o=audio.createOscillator(),v=audio.createGain();o.frequency.value=f;v.gain.setValueAtTime(.045,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+length);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+length)}
$('sound').onclick=()=>{sound=!sound;if(sound){audio??=new AudioContext();audio.resume();tone(620)}$('sound').title=sound?'Выключить звук':'Включить звук';$('sound').setAttribute('aria-label',$('sound').title);$('sound').setAttribute('aria-pressed',sound)};
const renderSkillHud=createSkillHud($('skill-strip'));
const hurtDuration=.95;
function art(name){return 'art/'+name+'.webp'}
function modal(label,title,desc,buttons){keys.clear();stick=[0,0];$('eyebrow').textContent=label;$('title').textContent=title;$('message').textContent=desc;$('actions').replaceChildren();
  $('dialog-icon').src=art(label==='Поражение'?'shade':label==='Забытая сменка'?'bag':label==='Пауза'?'bell':'journal');
  for(const [name,fn,detail,color,icon] of buttons){const b=document.createElement('button');b.textContent=name;if(detail){b.className='card';b.style.setProperty('--color',color);const well=document.createElement('span'),img=document.createElement('img'),heading=document.createElement('strong'),school=document.createElement('i'),s=document.createElement('small');well.className='art-well';img.src=art(icon);img.alt='';well.append(img);heading.textContent=name;const [family,description]=detail.split(' · ');school.textContent=family;s.textContent=description;b.replaceChildren(well,school,heading,s)}b.onclick=()=>{b.blur();fn()};$('actions').append(b)}
  if(!$('dialog').open)$('dialog').showModal();
}
function close(){if($('dialog').open)$('dialog').close()}
function map(){close();mode='map';$('map').hidden=false;$('play').hidden=true;const character=currentCharacter(save.character);
  const chapter=chapterAt(save.level),atEnd=save.level===campaignLength;
  const route=chapters[routeChapter??chapters.indexOf(chapter)];
  renderLoadout(save,character,xpNeeded(save.hero.level),previewKey);renderRoute(route,save,character);
  showItems(save);showWorkshop(save);
  $('tokens').textContent=save.tokens;
  $('prize-preview').textContent=!atEnd && save.level>=save.cleared?'Награда · '+roomPrizeText(save.level):'';
  const collected=Math.min(chapter.rooms.length-1,save.level-chapter.start);
  const objective=['Страницы журнала','Части пропуска','Листы ведомости'][chapters.indexOf(chapter)];
  const wallet=$('pages').parentElement;wallet.title=objective;wallet.querySelector('img').alt=objective;
  $('pages').textContent=collected+'/'+(chapter.rooms.length-1);
  $('patches').textContent=save.patches;$('progress').textContent=(atEnd?'Настоящий журнал у тебя. Выход найден! Рекорд после финала: '+save.endlessBest+'. ':'')+warning;
  $('chapter-title').textContent=chapter.name;
  document.querySelector('.scene-caption p').textContent=chapter.story;
  document.querySelector('.scene-chapter').lastChild.textContent='Глава '+chapter.roman;
  const facade=document.querySelector('.facade'),source=art(chapter.cover);
  if(facade.getAttribute('src')!==source){facade.src=source;facade.alt=chapter.name}
  $('start').textContent=atEnd?'После звонка':'В бой';
  const roomName=document.createElement('small');roomName.textContent=atEnd?'Бесконечный режим · '+(endlessDepth+1):rooms[save.level];$('start').append(roomName);
  $('start').onclick=begin;$('replay').hidden=!atEnd;
  $('replay').onclick=()=>modal('Новый забег','Вернуться в класс?','Снаряжение и валюты сохранятся. Сборка главы начнётся заново.',[['Остаться',map],['Начать заново',()=>{
    save={...save,level:0,ranks:builds.map(()=>0),orbits:orbitUpgrades(),revived:false,hero:newHero()};endlessDepth=0;routeChapter=null;persist();map()
  }]]);
}
function previewHero(key){
  previewKey=key;
  if(save.heroes.includes(key)){
    save.character=key;selectArsenal(save,key);persist();
  }
  map();
}
function goHome(){map();$('chapter-tab').click();$('start').focus()}
$('home-bell').onclick=()=>{
  if(mode==='fight'){
    mode='pause';modal('Пауза','Вернуться на главную?','При выходе текущий бой начнётся заново.',[['Продолжить бой',resume],['На главную',goHome]]);
  }else if(mode==='map')goHome();
};
function cycleCharacter(step){
  const index=characters.indexOf(currentCharacter(previewKey));
  previewHero(characters[(index+step+characters.length)%characters.length].key);
}
$('hero-roster').onclick=e=>{
  const key=e.target.closest('button')?.dataset.hero;
  if(key){previewHero(key);$('hero-roster').querySelector('[data-hero="'+key+'"]').focus()}
};
$('train').onclick=()=>{if(trainEndurance(save,previewKey)){persist();map();tone(660)}};
$('prev-hero').onclick=()=>cycleCharacter(-1);
$('next-hero').onclick=()=>cycleCharacter(1);
const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), constrain=(v,a,b)=>Math.max(a,Math.min(b,v));
for(const slot of ['weapon','armor']){
  $(slot+'-list').onchange=e=>{
    save[slot]=e.target.value;if(slot==='weapon')save.loadouts[save.character||'hero']=save.weapon;persist();
    $(slot+'-detail').textContent=inventory[save[slot]]?.detail||'';
    renderLoadout(save,currentCharacter(save.character),xpNeeded(save.hero.level));
  };
}
$('shop-list').onclick=e=>{
  const id=e.target.closest('button')?.dataset.item;
  if(!buyItem(save,id))return;
  persist();map();$('shop-message').textContent=inventory[id].name+' теперь в снаряжении.';
};
$('case-shelf').onclick=e=>{
  const id=e.target.closest('button')?.dataset.open;
  if(mode!=='map')return;
  const drop=openCase(save,id);
  if(!drop)return;
  persist();map();mode='case';tone(440,.18);
  celebrate({chest:cases[id].icon,kicker:drop.box,title:'Твои находки',rewards:drop.rewards,
    done:()=>{mode='map';const shelf=$('case-shelf');(shelf.querySelector('button:not(:disabled)')||$('shop-tab')).focus()},
    reveal:()=>tone(860,.25)});
};
$('craft-list').onclick=e=>{
  const id=e.target.closest('button')?.dataset.craft;
  if(craft(save,id)){persist();map();$('shop-message').textContent=inventory[id].name+' теперь в снаряжении.'}
};
$('route-chapters').onclick=e=>{
  const button=e.target.closest('button');if(button){routeChapter=Number(button.value);map()}
};
function begin(){close();mode='fight';$('map').hidden=true;$('play').hidden=false;keys.clear();stick=[0,0];
  const endless=save.level===campaignLength;
  const level=endless?(endlessDepth*5+Math.floor(endlessDepth/campaignLength)*3)%campaignLength:save.level;
  const chapter=chapterAt(level),boss=isFinalRoom(level)?chapter.boss:'';
  const threat=endless?Math.min(13,9+Math.floor(endlessDepth/2)):level;
  const {floor,boxes}=createArena(level,Math.random,endless),duel=duels[level];
  if(duel)boxes.length=0;
  const character=currentCharacter(save.character);imageFor('motion/'+character.key);imageFor(inventory[save.weapon].icon);
  const hp=heroHealth(save,character), weapon=inventory[save.weapon];
  $('hud-ammo').style.backgroundImage='url("'+art(weapon.icon)+'")';
  const difficulty=roomDifficulty(threat);
  if(endless)difficulty.healthScale+=endlessDepth*.12;
  loadRoom(roomArt[level].floor);
  for(const key of (duel?[duel.kind,...(duel.minor?[]:[duel.kind+'-phase2'])]:chapterEnemies(chapter.start)))imageFor('motion/'+key);
  $('power').querySelector('img').src=art(character.icon);
  $('power').title=character.skill+' · '+(save.armor==='watch'?11:save.armor==='ribbon'?12:15)+' с. '+character.description+' Разбивает снаряды рядом.';
  g={character,level,threat,chapter,boss,endless,bossScale:endless?1+endlessDepth*.12:1,floor,lastShot:-2,stride:0,castUntil:0,dash:null,guard:save.armor==='vest',dirX:1,dirY:0,slow:0,decoy:null,hero:{...save.hero},healing:0,difficulty,hostileShots:[],bagTime:rand(21,32),x:400,y:(floor.top+floor.bottom)/2,boxes,hp,max:hp,ranks:[...save.ranks],orbits:{...save.orbits},weapon,ammo:weapon.capacity,capacity:weapon.capacity,charge:0,time:0,hurt:0,shot:0,cd:0,shield:1.5,bagIndex:0,bags:[],enemies:[],bullets:[],effects:[],pools:[],next:1,spawned:0,kills:0,reroll:true,missed:0,skillReady:{arc:0,chem:0,frost:0},goal:difficulty.goal};
  g.duel=duel;g.finish=endless?'Следующий этаж':save.cleared<=level?roomPrizeText(level):boss?chapter.ending:'Переход дальше';
  $('duel-hp').hidden=!duel;$('wave-track').hidden=!!duel;$('hud-enemies').hidden=!!duel;
  $('wave-next').removeAttribute('data-label');
  if(duel){
    g.goal=1;g.spawned=1;g.x=(floor.left+floor.right)/2;g.y=floor.bottom-42;
    g.enemies=[startDuel(g,duel)];duelHud(g);
  }else{
    g.waves=roomWaves(threat,difficulty,chapter.start);prepareWaveLine(g.waves);updateWaveLine(g.waves,g.finish);
  }

}
function resume(){close();mode='fight'}
function pause(){if(mode!=='fight')return;mode='pause';modal('Пауза',rooms[g.level],'После выхода на карту текущий уровень начнётся заново.',[['Продолжить',resume],['На карту',map]])}
$('pause').onclick=pause;$('dialog').oncancel=e=>{e.preventDefault();if(mode==='pause')resume()};
function cardChoice(label,previous=[]){
  mode='cards';
  const ids=offer(g.ranks,previous,g.missed),leader=g.ranks.indexOf(Math.max(...g.ranks));
  const choices=ids.map(i=>{
    const rank=g.ranks[i],build=builds[i],name=rank<3?build[2+rank]:build[4]+' +'+(rank-2);
    const branch=i===3 && rank>0 && (g.orbits.radius<3||g.orbits.guard<3);
    const detail=branch?'Спутники, радиус или защита на выбор':rank<3?build[5+rank]:'Сила направления +10% базы';
    return [branch?'Улучшить орбиты':name,()=>{
      g.missed=ids.includes(leader)?0:g.missed+1;
      if(branch){pickOrbit(rank,name,build);return}
      g.ranks[i]++;tone(800);finishReward();
    },build[0]+' · '+detail,build[1],skillIcons[i]];
  });
  if(g.reroll)choices.push(['Прокрутить · 1',()=>{g.reroll=false;cardChoice(label,ids)}]);
  modal(label,'Выбери умение','Одну карточку можно взять с собой.',choices)
}
function pickOrbit(rank,nextName,build){
  const upgrades=g.orbits,choices=[];
  const baseRank=rank<3?build[5+rank]:'Урон спутников +10% базы';
  choices.push([nextName,()=>{g.ranks[3]++;finishReward()},'Спутники · '+baseRank,build[1],'orbit']);
  if(upgrades.radius<3)choices.push(['Широкая орбита',()=>{upgrades.radius++;finishReward()},
    'Радиус · '+orbitRadius(upgrades)+' → '+(orbitRadius(upgrades)+18)+' шагов',build[1],'geometry']);
  if(upgrades.guard<3)choices.push(['Перехват',()=>{upgrades.guard++;finishReward()},
    'Защита · Шанс отбить попадание '+Math.round(orbitBlockChance(upgrades)*100)+'% → '+12*(upgrades.guard+1)+'%','#8cebd9','badge']);
  modal('Орбиты','Улучшить спутники','Выбери одно улучшение.',choices);
}
function finishReward(){
  resume();
  settleExperience();
}
function settleExperience(){
  const hero=g.hero, cost=xpNeeded(hero.level);
  if(hero.xp>=cost){
    hero.xp-=cost;hero.level++;
    draw();
    const label='Герой · уровень '+hero.level;
    if(skillLevel(hero.level)){cardChoice(label);return}
    mode='stats';
    modal(label,'Укрепи героя','Следующий навык — на уровне '+(hero.level+3-hero.level%3)+'.',[
      ['Макс. здоровье',()=>{hero.vitality++;g.max++;g.hp++;finishReward()},'Стойкость · +1 к текущему и максимальному здоровью','#ff758a','heart'],
      ['Регенерация',()=>{hero.regen++;finishReward()},'Восстановление · +1 HP за каждые 20 секунд боя. Эффект складывается.','#85ffd1','regen']
    ]);
    return;
  }
  if(!g.enemies.length && g.spawned===g.goal)victory();
}
function victory(){
  mode='result';
  if(g.endless){
    endlessDepth++;save.endlessBest=Math.max(save.endlessBest,endlessDepth);persist();
    celebrate({kicker:'После звонка',title:'Этаж '+endlessDepth+' пройден!',desc:'Личный рекорд · '+save.endlessBest,done:map,options:[['На следующий этаж',begin]]});return;
  }
  const level=save.level,first=grantPrize(save,level);
  save.hero={...g.hero};save.level++;save.ranks=[...g.ranks];save.orbits={...g.orbits};routeChapter=null;
  if(g.boss){save.revived=false;if(save.level<campaignLength){save.ranks=builds.map(()=>0);save.orbits=orbitUpgrades()}}
  persist();tone(920,.35);
  const desc=g.boss?(save.level===campaignLength?'Выход найден. Кампания пройдена.':'Открыта глава «'+chapterAt(save.level).name+'».'):'Комната пройдена.';
  const options=[],rewards=[];
  if(first){
    const prize=roomPrize(level),box=cases[prize.box];
    rewards.push({icon:'patch',text:'Нашивки ×'+prize.patches},{icon:box.icon,text:box.name});
    if(prize.item){const item=inventory[prize.item];rewards.push({icon:item.icon,text:item.name,rarity:gearRarity(prize.item)})}
    if(prize.hero)rewards.push({icon:prize.hero.id,text:'Новый герой · '+prize.hero.name});
    options.push(['В лавку',()=>{map();$('shop-tab').click()}]);
    if(hasRewardedVideo())options.push(['Видео · ещё один кейс',()=>optionalVideo(()=>{
      save.cases.school++;persist();map();$('shop-tab').click()
    },map)]);
  }
  celebrate({kicker:rooms[level]+' · Глава '+g.chapter.roman,title:g.boss?'Глава пройдена!':'С победой!',
    desc:g.boss?g.chapter.ending+'. '+desc:'Уровень пройден.'+(first?' +1 очко тренировки.':''),rewards,done:map,options});
}
async function optionalVideo(reward,back){
  if(mode==='video')return;
  mode='video';modal('Видео','Просмотр за награду','',[]);
  if(await watchReward()){reward();return}
  mode='result';modal('Видео','Награда не получена','Показ не завершён или сейчас недоступен.',[['Вернуться',back]]);
}
function defeat(){
  mode='result';
  if(g.endless){endlessDepth=0;modal('После звонка','Забег окончен','Лучший этаж: '+save.endlessBest+'.',[['На карту',map]]);return}
  const choices=[['На карту',map]];
  function revive(){
    save.revived=true;persist();g.hp=Math.ceil(g.max/2);g.ammo=g.capacity;g.charge=0;g.shield=2;resume();
  }
  if(!save.revived){
    if(save.tokens>0)choices.push(['Возродиться · 1 жетон',()=>{save.tokens--;revive()}]);
    if(hasRewardedVideo())choices.push(['Видео · возродиться',()=>optionalVideo(revive,defeat)]);
  }
  modal('Поражение','Свет погас','Можно повторить комнату. Возрождение доступно один раз за главу.',choices);
}
// Build effects are a separate damage channel from the one-pip direct weapon hit.
function effectDamage(enemy,amount){enemy.hp-=amount*(enemy.encounter ? .4 : 1)}
function hit(damage){if(mode!=='fight'||g.shield>0)return;if(g.ranks[3] && g.orbits.guard && Math.random()<orbitBlockChance(g.orbits)){
  const satellite=orbitPoint(0);g.shield=.52;g.effects.push({x:satellite.x,y:satellite.y,ex:g.x,ey:g.y,color:'#a0ffe7',life:.26});
  burst(g,'pulse',g.x,g.y,39,'#97ffea',.36);tone(730);return;
}if(g.guard){g.guard=false;g.shield=1.3;g.effects.push({x:g.x,y:g.y,r:32,color:'#ffe28c',life:.4});return}g.hp=Math.max(0,g.hp-damage);g.hurt=hurtDuration;g.shield=1.3;tone(110);if(g.hp<=0){draw();defeat()}}
function impulse(){if(mode!=='fight'||g.cd>0)return;g.cd=pulseCooldown-(save.armor==='watch'?4:save.armor==='ribbon'?3:0);const incoming=g.hostileShots.length;breakShots(g);
  if(save.armor==='coil' && incoming>g.hostileShots.length){
    g.ammo=Math.min(g.capacity,g.ammo+incoming-g.hostileShots.length);g.charge=0;
  }
  g.shield=.8;
  g.castUntil=g.time+.48;
  if(g.character.key==='athlete'){
    const [dx,dy]=movement(),length=Math.hypot(dx,dy);
    if(length>.05){g.dirX=dx/length;g.dirY=dy/length}
    const landing=jumpLanding(g,g.dirX,g.dirY),distance=dist(g,landing);
    if(distance>0)g.dash={from:{x:g.x,y:g.y},landing,duration:.23+distance/850,age:0,nextEcho:0};
    g.facing=g.dirX<0?-1:1;
    burst(g,'dust',g.x,g.y,20,'#ffc980',.32);
  }else if(g.character.key==='scholar'){
    g.slow=g.duel ? .6 : 3;burst(g,'plan',g.x,g.y-12,76,'#86e7ff',.85);
  }else if(g.character.key==='bully'){
    burst(g,'stomp',g.x,g.y,143,'#ffb759',.62);
    for(const enemy of g.enemies)if(dist(enemy,g)<=143){effectDamage(enemy,1);if(!enemy.encounter)enemy.stun=2}
  }else if(g.character.key==='quiet'){
    g.decoy={x:g.x,y:g.y,until:g.time+3,facing:g.facing||1};
    burst(g,'paper',g.x,g.y,44,'#c19aff',.7);
  }else burst(g,'pulse',g.x,g.y,pulseRadius,'#57ffe0',.65);
  for(const e of g.enemies)if(g.character.key==='hero' && dist(e,g)<=pulseRadius){effectDamage(e,2);e.dash=0;let d=dist(e,g)||1;const x=constrain(e.x+42*(e.x-g.x)/d,20,880),y=constrain(e.y+42*(e.y-g.y)/d,38,460);if(!e.encounter && canStand(x,y,g,e.boss?20:11)&&visible(e,{x,y},g.boxes)){e.x=x;e.y=y;e.corner=null}}tone(330,.2)}
$('power').onclick=impulse;
window.addEventListener('keydown',e=>{if(mode!=='fight')return;if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Space')impulse();if(e.code==='Escape')pause()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const pad=$('stick');function drag(e){const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.max(28,Math.hypot(dx,dy));stick=[dx/d,dy/d];pad.firstChild.style.transform='translate('+stick[0]*22+'px,'+stick[1]*22+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag(e)};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))drag(e)};pad.onlostpointercapture=()=>{stick=[0,0];pad.firstChild.style.transform='none'};
function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function orbitPoint(i){let a=g.time*(g.ranks[3]>=3?3.5:2.5)+i*2*Math.PI/Math.min(g.ranks[3],3);return {x:g.x+Math.cos(a)*orbitRadius(g.orbits),y:g.y+Math.sin(a)*orbitRadius(g.orbits)}}
function nearest(){return g.enemies.filter(e=>e.hp>0&&visible(g,e,g.boxes)).sort((a,b)=>dist(a,g)-dist(b,g))[0]}
function hitSkills(enemy,bullet,strength){
  const rank=g.ranks,ready=g.skillReady;
  if(rank[2] && g.time>=ready.chem){
    ready.chem=g.time+skillCooldown.chem;
    g.pools.push({x:enemy.x,y:enemy.y,r:rank[2]>=3?58:34,life:3});
  }
  if(rank[1] && g.time>=ready.arc){
    ready.arc=g.time+skillCooldown.arc;
    const count=[0,1,2,4][Math.min(3,rank[1])];
    const neighbors=g.enemies.filter(e=>e!==enemy&&e.hp>0).sort((a,b)=>dist(a,enemy)-dist(b,enemy));
    let source=g;
    for(const target of [enemy,...neighbors.slice(0,count-1)]){
      effectDamage(target,1.4*strength(1));
      g.effects.push({x:source.x,y:source.y,ex:target.x,ey:target.y,color:builds[1][1],life:.28});
      source=target;
    }
  }
  if(rank[6] && g.time>=ready.frost && !bullet.volley?.frostRolled && !enemy.frostWard){
    (bullet.volley??={}).frostRolled=true;
    if(Math.random()<frostChance(rank[6]) && applyFrost(enemy,rank[6])){
      ready.frost=g.time+skillCooldown.frost;
      burst(g,'shatter',enemy.x,enemy.y-16,16,'#a8eeff',.26);
    }
  }
}
function movement(){
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  return [stick[0]+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
    stick[1]+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')];
}
function tick(dt){g.hurt=Math.max(0,g.hurt-dt);regenerate(g,dt);g.time+=dt;g.cd-=dt;g.shield-=dt;g.shot-=dt;
  const [dx,dy]=movement();
  let d=Math.max(1,Math.hypot(dx,dy)),x=constrain(g.x+dx/d*g.character.speed*dt,17,883),y=constrain(g.y+dy/d*g.character.speed*dt,41,460);
  if(Math.hypot(dx,dy)>.05){g.dirX=dx/Math.hypot(dx,dy);g.dirY=dy/Math.hypot(dx,dy)}
  if(Math.abs(dx)>.08)g.facing=dx<0?-1:1;g.walking=Math.hypot(dx,dy)>.08;
  const lastX=g.x,lastY=g.y;
  if(g.dash){
    const dash=g.dash;
    dash.age+=dt;
    const phase=Math.min(1,dash.age/dash.duration);
    g.x=dash.from.x+(dash.landing.x-dash.from.x)*phase;
    g.y=dash.from.y+(dash.landing.y-dash.from.y)*phase;
    dash.height=Math.sin(phase*Math.PI)*42;
    if(dash.age>=dash.nextEcho && phase<1){
      g.effects.push({kind:'trail',x:g.x,y:g.y-dash.height,facing:g.facing,weapon:g.weapon.icon,duration:.26,life:.26});
      dash.nextEcho+=.035;
    }
    if(phase===1){
      g.dash=null;g.castUntil=g.time+.09;burst(g,'dust',g.x,g.y,20,'#ffe3aa',.26);
    }
  }else{
    if(canStand(x,g.y,g))g.x=x;if(canStand(g.x,y,g))g.y=y;
  }
  g.stride+=Math.hypot(g.x-lastX,g.y-lastY)/13;
  const empty=!g.ammo;
  reload(g,!!g.dash||Math.hypot(dx,dy)>.05,dt);
  if(empty && g.ammo && g.ranks[5]){
    const rank=g.ranks[5],radius=rank===1?90:145;
    for(const enemy of g.enemies)if(dist(enemy,g)<=radius)effectDamage(enemy,(rank>=3?4:2)*(1+.1*Math.max(0,rank-3)));
    g.effects.push({x:g.x,y:g.y,r:radius,color:builds[5][1],life:.35});
  }
  if(g.time>=g.next && g.spawned<g.goal && g.enemies.length<g.difficulty.cap){
    const index=Math.floor(g.spawned/g.difficulty.waveSize),wave=g.waves[index];
    const count=Math.min(wave.enemies.length-wave.spawned,g.difficulty.cap-g.enemies.length);
    for(let i=0;i<count;i++){
      const enemy=createEnemy(g,g.threat);
      if(!enemy)break;
      enemy.wave=index;enemy.appeared=g.time;g.enemies.push(enemy);g.spawned++;wave.spawned++;
    }
    g.next=g.time+(wave.spawned===wave.enemies.length?g.difficulty.waveDelay:.45);
    updateWaveLine(g.waves,g.finish);
  }
  const fighter=g.duel && g.enemies[0];
  const bagReady=fighter?fighter.hp<=fighter.max*(g.bagIndex===0?.68:.28) && g.time>=g.bagTime:
    g.bagIndex===0?(g.level===0?g.kills>=3:g.time>=g.bagTime):g.time>=g.bagTime && g.kills>=g.goal*.6;
  if(!g.bags.length && g.bagIndex<2 && bagReady){
    for(let i=0;i<32;i++){
      const a=rand(0,2*Math.PI),d=rand(55,g.level===0?105:240);
      const x=g.x+Math.cos(a)*d,y=g.y+Math.sin(a)*d;
      if(canStand(x,y,g,18)&&visible(g,{x,y},g.boxes)){
        g.bags.push({x,y,end:g.time+20});g.bagIndex++;g.bagTime=g.time+rand(25,34);tone(1050);break;
      }
    }
  }
  g.bags=g.bags.filter(p=>p.end>g.time);
  const bag=g.bags.find(p=>dist(p,g)<25);
  if(bag){g.bags=g.bags.filter(p=>p!==bag);g.hero.xp+=3;tone(780);cardChoice('Забытая сменка');return}
  const target=nearest(),r=g.ranks, strength=i=>1+.1*Math.max(0,r[i]-3);
  g.aiming=!!target;
  if(target && !g.dash && g.shot<=0 && g.ammo){
    const angle=Math.atan2(target.y-g.y,target.x-g.x);
    const volley={frostRolled:false};
    const offsets=r[0]>=3?[-.17,0,.17]:r[0]>=2?[-.065,.065]:[0];
    const pierce=(r[0]>0?2:1)+(g.weapon.pierce||0)+(g.ammo===1?(g.weapon.lastPierce||0):0)
      +(g.ammo===g.capacity?(g.weapon.firstPierce||0):0);
    g.lastShot=g.time;g.aim=angle;
    for(const spread of g.weapon.spread)for(const offset of offsets){
      const direction=angle+offset+spread;
      g.bullets.push({x:g.x,y:g.y,startX:g.x,startY:g.y,dx:Math.cos(direction),dy:Math.sin(direction),pierce,hit:new Set(),volley});
    }
    g.ammo--;g.shot=g.weapon.interval/(g.character.attack*strength(0));tone(430,.035);
  }
  for(const bullet of g.bullets){
    bullet.x+=bullet.dx*g.weapon.speed*dt;bullet.y+=bullet.dy*g.weapon.speed*dt;
    if(g.weapon.distanceBoost&&!bullet.boosted&&Math.hypot(bullet.x-bullet.startX,bullet.y-bullet.startY)>=180){
      bullet.pierce++;bullet.boosted=true;
    }
    if(blocked(bullet.x,bullet.y,g.boxes)){bullet.pierce=0;continue}
    for(const enemy of g.enemies){
      if(bullet.pierce<=0)break;
      if(bullet.hit.has(enemy)||dist(enemy,bullet)>=(enemy.boss?26:15))continue;
      bullet.hit.add(enemy);bullet.pierce--;enemy.hp-=1;
      burst(g,'impact',enemy.x,enemy.y-8,10,hues[g.weapon.icon],.16);
      hitSkills(enemy,bullet,strength);
      if(r[4])enemy.mark=enemy.encounter ? .6 : 2;
    }
  }
  g.bullets=g.bullets.filter(b=>b.pierce>0&&b.x>0&&b.y>0&&b.x<900&&b.y<480);
  for(const p of g.pools){p.life-=dt;for(const e of g.enemies)if(dist(p,e)<p.r)effectDamage(e,dt*(r[2]>=2?2:1)*strength(2))}g.pools=g.pools.filter(p=>p.life>0);
  for(let i=0;i<Math.min(r[3],3);i++){let p=orbitPoint(i);for(const e of g.enemies)if(dist(e,p)<24)effectDamage(e,dt*6*strength(3))}
  const enemyDt=g.slow>0?dt*(g.duel ? .87 : .5):dt;g.slow=Math.max(0,g.slow-dt);
  if(g.decoy && g.time>=g.decoy.until)g.decoy=null;
  const lure=g.decoy?Object.assign(Object.create(g),g.decoy):g;
  for(const e of g.enemies){if(e.hp<=0)continue;if(e.mark>0){e.mark-=dt;effectDamage(e,dt*Math.min(3,r[4])*.7*strength(4))}
    if(e.hp>0){
      const distracted=g.decoy&&!e.boss;
      e.frostWard=Math.max(0,(e.frostWard||0)-dt);
      const chilled=e.chill>0;e.chill=Math.max(0,(e.chill||0)-dt);
      const ex=e.x,ey=e.y,attacks=e.attacks;
      const step=enemyDt*(chilled?(e.encounter ? .85 : r[6]>=2 ? .5 : .7):1);
      if(e.encounter)tickDuel(g,e,step,hit);
      else if(e.stun>0)e.stun=Math.max(0,e.stun-dt);
      else updateEnemy(distracted?lure:g,e,g.threat,step,distracted?()=>{}:hit);
      e.stride=(e.stride||0)+Math.hypot(e.x-ex,e.y-ey)/13;
      if(attacks!==e.attacks)e.released=g.time;
      e.facing=(distracted?lure:g).x<e.x?-1:1;
      if(distracted && dist(e,g)<19)hit(e.damage);
    }
    if(mode!=='fight')return;
  }
  if(g.duel && g.enemies[0]?.hp<=0)g.hostileShots=[];
  updateShots(g,enemyDt,hit);
  if(mode!=='fight')return;
  if(r[6]>=3){
    for(const enemy of g.enemies)if(enemy.hp<=0 && enemy.chill>0){
      g.effects.push({x:enemy.x,y:enemy.y,r:60,color:builds[6][1],life:.3});
      for(const other of g.enemies)if(other.hp>0 && dist(enemy,other)<=60)effectDamage(other,2*strength(6));
    }
  }
  const defeated=g.enemies.filter(e=>e.hp<=0);
  g.kills+=defeated.length;
  for(const enemy of defeated){
    if(!g.duel)g.waves[enemy.wave].defeated++;
    g.hero.xp+=g.duel?(g.duel.minor?7:12):1;burst(g,'shatter',enemy.x,enemy.y-12,enemy.boss?42:23,'#d9b8ff',.32);
  }
  if(defeated.length && !g.duel)updateWaveLine(g.waves,g.finish);
  g.enemies=g.enemies.filter(e=>e.hp>0);
  for(const f of g.effects)f.life-=dt;g.effects=g.effects.filter(f=>f.life>0);
  settleExperience();
}
function drawMobHealth(enemy){
  const hp=Math.max(0,Math.ceil(enemy.hp)),columns=hp>32?12:8;
  const rows=Math.ceil(hp/columns),top=Math.max(8,Math.round(enemy.y)-41-rows*6);
  for(let i=0;i<hp;i++){
    const row=Math.floor(i/columns),width=Math.min(columns,hp-row*columns);
    const x=Math.round(enemy.x+((i%columns)-(width-1)/2)*7),y=top+row*6;
    dot(x,y,3.8,'#301323');dot(x,y,2.8,'#ff425e');rect(x-1,y-2,2,1,'#ffb7a4');
  }
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function label(s,x,y,color,size=14){ctx.font='bold '+size+'px system-ui';ctx.fillStyle=color;ctx.fillText(s,x,y)}
const roomArt=[
  {floor:'rooms/classroom',prop:'desk',light:'#ffcb71',lamps:[55,130]},
  {floor:'rooms/canteen',prop:'desk',light:'#ff8145',lamps:[240,415,655]},
  {floor:'rooms/gym',prop:'vault',light:'#f9bb67',lamps:[241,438,631]},
  {floor:'rooms/library',prop:'desk',light:'#bf8dff',lamps:[82,465,819]},
  {floor:'rooms/laboratory',prop:'lab',light:'#6df4b0',lamps:[105,496,810]},
  {floor:'rooms/computers',prop:'computer',light:'#69ccff',lamps:[234,398,588,706]},
  {floor:'rooms/auditorium',prop:'vault',light:'#ffaf68',lamps:[200,294,603,702]},
  {floor:'rooms/duel-director',prop:'desk',light:'#f7c384',lamps:[145,751]},
  ...['pitch','bars','greenhouse','gate','store','stairs','archive','exchange'].map((floor,i)=>({
    floor:'rooms/'+({gate:'duel-warden',exchange:'duel-broker'}[floor]||floor),prop:['vault','vault','lab','desk','vault','lab','desk','desk'][i],
    light:['#56c7c0','#ff9041','#65fba9','#ffb76a','#ffa253','#ff6378','#86d3da','#c175ff'][i],lamps:[156,458,742]
  }))
];
const textures={};
function loadTexture(key){
  if(textures[key])return;
  const img=new Image();textures[key]=img;img.src=art(key);
}
for(const key of ['arena','desk','computer','lab','vault','bag'])loadTexture(key);
const roomPlanes=['floor','walls','light','foreground'];
function roomLayer(floor,name){return 'layers/'+floor+'/'+name}
function loadRoom(floor){
  for(const key of roomPlanes)loadTexture(roomLayer(floor,key));
}
loadRoom(roomArt[Math.min(save.level,campaignLength-1)].floor);
function sprite(name,x,y,width,height){
  const img=textures[name];if(!img.naturalWidth)return false;
  ctx.drawImage(img,x,y,width,height);return true;
}
function shadow(x,y,rx,ry){ctx.fillStyle='#12172b77';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function actor(e,hero=false){
  const changed=e.encounter && duelPose(e);
  const key=hero?g.character.key:changed?e.kind+'-phase2':e.kind;
  const phaseScale=e.phase==='shift'&&!reducedMotion.matches?Math.sin((1-e.timer/1.12)*Math.PI)*12:0;
  const h=hero?54:e.boss?80+(changed?9:0)+phaseScale:43;
  shadow(e.x,e.y+4,h*.3,5);
  const frame=hero?actorFrame(g):e.dash>0||g.time-(e.released??-2)<.23?3:e.wind>0?2:Math.floor((e.stride||0)+g.time*1.35)%2;
  const firing=hero && frame===9;
  const facing=firing?(Math.cos(g.aim)<0?-1:1):e.facing||1;
  const tilt=firing?Math.max(-1,Math.min(1,Math.atan2(Math.sin(g.aim),Math.abs(Math.cos(g.aim))))):0;
  drawFigure(ctx,key,frame,e.x,e.y+7-(hero?(g.dash?.height||0):0),h,facing,hero?g.weapon.icon:'',tilt,hero?Math.min(1,g.hurt/.7):0,hero?0:e.chill);
  if(e.chill>0){ctx.save();ctx.globalAlpha=Math.min(1,e.chill*5);ctx.fillStyle='#d5ffff';for(let i=0;i<3;i++){const y=(g.time*16+i*13)%26;ctx.fillRect(e.x+Math.sin(i*3+g.time)*12,e.y-9-y,3,3)}ctx.restore()}
  if(e.mark>0)dot(e.x,e.y-h+6,3,builds[4][1]);
}
// Reuse small light maps; all lighting is composited at the arena's pixel resolution.
const glowMaps=new Map();
function glow(x,y,r,color){
  if(!glowMaps.has(color)){
    const tile=document.createElement('canvas');tile.width=tile.height=32;
    const c=tile.getContext('2d'), gradient=c.createRadialGradient(16,16,0,16,16,16);
    gradient.addColorStop(0,color+'85');gradient.addColorStop(.45,color+'36');gradient.addColorStop(1,color+'00');
    c.fillStyle=gradient;c.fillRect(0,0,32,32);glowMaps.set(color,tile);
  }
  ctx.drawImage(glowMaps.get(color),Math.round(x-r),Math.round(y-r),2*r,2*r);
}
function lightArena(){
  ctx.save();ctx.globalCompositeOperation='screen';
  glow(g.x,g.y-10,44,'#ffc65f');
  for(const p of g.pools)glow(p.x,p.y,p.r*1.15,'#4ed75b');
  for(const p of g.bags)glow(p.x,p.y,32+Math.sin(g.time*4)*3,'#ffbb45');
  for(const p of g.hostileShots)if(!(p.delay>0))glow(p.x,p.y,11,p.color);
  for(const f of g.effects)if(f.kind==='pulse'){
    const p=1-f.life/f.duration;ctx.globalAlpha=(1-p)*(reducedMotion.matches?.4:1);
    glow(f.x,f.y,26+p*pulseRadius,'#54f8cb');
  }
  ctx.restore();
}
function draw(){const t=g.time;
  stage.style.setProperty('--hurt',Math.min(1,g.hurt/.68)*(reducedMotion.matches?.74:1));
  renderSkillHud(g);
  ctx.imageSmoothingEnabled=false;ctx.setTransform(canvas.width/900,0,0,canvas.height/480,0,0);
  const room=roomArt[g.level];
  const layered=roomPlanes.every(name=>textures[roomLayer(room.floor,name)]?.naturalWidth);
  if(layered){
    rect(0,0,900,480,'#141327');
    sprite(roomLayer(room.floor,'floor'),0,0,900,480);sprite(roomLayer(room.floor,'walls'),0,0,900,480);
    ctx.globalAlpha=reducedMotion.matches?.9:.81+.19*Math.sin(t*1.5);
    sprite(roomLayer(room.floor,'light'),0,0,900,480);ctx.globalAlpha=1;
  }else{
    loadTexture(room.floor);if(!sprite(room.floor,0,0,900,480))sprite('arena',0,0,900,480);
  }
  if(g.endless){ctx.save();ctx.globalCompositeOperation='color';ctx.fillStyle='hsla('+((endlessDepth*77+160)%360)+',70%,53%,.27)';ctx.fillRect(0,0,900,480);ctx.restore()}
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const ambienceTime=reducedMotion.matches?0:t;
  for(const [i,x] of room.lamps.entries()){
    const wave=Math.sin(ambienceTime*1.3+i*2);
    ctx.globalAlpha=.42+wave*.11;
    glow(x,39,56+wave*4,room.light);
    // Ambient flecks stay close to the wall, away from attack warnings.
    for(let k=0;k<3;k++){
      const drift=(ambienceTime*(3+k)+17*k)%48;
      rect(x+Math.sin(drift*.08+i)*10+k*3,77-drift,2,2,room.light);
    }
  }
  ctx.restore();
  for(const p of g.pools){
    ctx.globalAlpha=Math.min(.48,p.life);dot(p.x,p.y,p.r,builds[2][1]);ctx.globalAlpha=1;
    for(let i=0;i<5;i++){
      const phase=(t*.9+i*.37)%1,a=i*2.4;
      ctx.strokeStyle='#c9f782';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.arc(p.x+Math.cos(a)*p.r*.63,p.y+Math.sin(a)*p.r*.58-phase*5,1+3*phase,0,Math.PI*2);ctx.stroke();
    }
  }
  for(const e of g.enemies){if(e.encounter)drawDuel(ctx,e,g.floor,reducedMotion.matches);else drawWarning(ctx,e,g)}
  const scene=[
    ...g.boxes.map(b=>({y:b.y+b.h,prop:b})),
    ...g.bags.map(b=>({y:b.y,bag:b})),
    ...g.enemies.map(e=>({y:e.y,enemy:e})),
    {y:g.dash?Infinity:g.y,hero:true}
  ];
  if(g.decoy)scene.push({y:g.decoy.y,decoy:g.decoy});
  for(const f of g.effects)if(f.kind==='trail')drawEffect(ctx,f,t,reducedMotion.matches);
  for(const entry of scene.sort((a,b)=>a.y-b.y)){
    if(entry.prop){
      const b=entry.prop;shadow(b.x+b.w*.52,b.y+b.h*.72,b.w*.55,b.h*.38);
      if(!sprite(room.prop,b.x-2,b.y-12,b.w+4,b.h+15))rect(b.x,b.y,b.w,b.h,'#a9774e');
    }else if(entry.bag){
      const b=entry.bag,bob=Math.sin(t*4)*2;shadow(b.x,b.y+5,15,5);
      if(!sprite('bag',b.x-17,b.y-27+bob,34,35))dot(b.x,b.y,10,'#ffc940');
      label(Math.ceil(b.end-t)+'с',b.x-10,b.y-30,'#fff1af',12);
    }else if(entry.enemy){
      const e=entry.enemy,arrival=g.time-e.appeared;
      if(arrival<.45){ctx.save();ctx.globalAlpha=(1-arrival/.45)*.7;ctx.strokeStyle='#caa6ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,e.y,8+arrival*37,3+arrival*9,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
      actor(e);

    }else if(entry.decoy){
      ctx.save();ctx.globalAlpha=Math.min(.65,(entry.decoy.until-t)*1.8)*(.85+.15*Math.sin(t*7));drawFigure(ctx,'quiet',Math.floor(t*3)%2,entry.decoy.x,entry.decoy.y+7,53,entry.decoy.facing,g.weapon.icon);ctx.restore();
    }else{
      if(g.slow>0){
        ctx.save();ctx.translate(g.x,g.y);ctx.scale(1,.48);ctx.rotate(-t);
        ctx.strokeStyle='#8fe9ff';ctx.globalAlpha=Math.min(.75,g.slow);
        for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(-1,-30,2,i%3?3:6)}
        ctx.restore();
      }
      actor(g,true);
      if(g.shield>0){ctx.strokeStyle='#b9e8d1';ctx.beginPath();ctx.arc(g.x,g.y-8-(g.dash?.height||0),23,0,7);ctx.stroke()}
      rect(g.x-16,g.y+15,32,4,'#17292d');rect(g.x-16,g.y+15,32*(g.ammo?g.ammo/g.capacity:g.charge),4,g.ammo?'#f3c972':'#9be9d6');
    }
  }
  if(layered)sprite(roomLayer(room.floor,'foreground'),0,0,900,480);
  for(const enemy of g.enemies)if(!enemy.encounter)drawMobHealth(enemy);
  for(let i=0;i<Math.min(g.ranks[3],3);i++){
    const p=orbitPoint(i),chalk=imageFor('chalk');ctx.save();ctx.translate(p.x,p.y);ctx.rotate(t*4+i);
    if(chalk.naturalWidth)ctx.drawImage(chalk,-8,-6,16,12);ctx.restore();
  }
  for(const b of g.bullets)drawProjectile(ctx,b,g.weapon,t);
  lightArena();drawShots(ctx,g.hostileShots);
  for(const f of g.effects)if(f.kind!=='trail')drawEffect(ctx,f,t,reducedMotion.matches);
  const cost=xpNeeded(g.hero.level);
  $('xp-fill').style.width=(100*g.hero.xp/cost)+'%';
  $('xp-readout').textContent='Ур. '+g.hero.level+' · '+g.hero.xp+'/'+cost+' XP';
  $('xp-next').textContent=g.bags.length?'Забери сменку!':g.level===0&&!g.bagIndex?'Сменка · '+Math.min(3,g.kills)+'/3':(skillLevel(g.hero.level+1)?'Далее: навык':'Далее: стат');
  $('hud-room').textContent=(g.endless?'Этаж '+(endlessDepth+1)+' · ':'')+rooms[g.level];$('hud-hp').textContent='♥ '+g.hp+'/'+g.max;$('hud-ammo').textContent=g.ammo?g.ammo+'/'+g.capacity:'Перезарядка '+Math.floor(g.charge*100)+'%';$('hud-enemies').textContent='Враги '+g.kills+'/'+(g.goal+(g.boss?1:0));
  if(g.duel)duelHud(g);
  $('power').disabled=g.cd>0;
  $('power').lastElementChild.textContent=g.cd>0?g.character.skill+' · '+Math.ceil(g.cd):g.character.skill;

}
let then=performance.now();function frame(now){if(mode==='fight'){tick(Math.max(0,Math.min(.04,(now-then)/1000)));if(mode==='fight')draw()}then=now;requestAnimationFrame(frame)}map();connectPortal();requestAnimationFrame(frame);
