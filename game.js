import {duels,startDuel,tickDuel,drawDuel,duelHud} from './duels.js?v=665c952db7b7';
import {connectPortal,hasRewardedVideo,watchReward} from './platform.js?v=602748db58c0';
import {chapters,rooms,campaignLength,chapterAt,isFinalRoom} from './campaign.js?v=3b3f42904e56';
import {showWorkshop,openCase,craft} from './workshop.js?v=960f5e383793';
import {roomWaves,prepareWaveLine,updateWaveLine} from './waves.js?v=709dade22c42';
import {actorFrame,drawFigure,drawProjectile,imageFor,hues} from './sprites.js?v=416b5690e8d8';
import {burst,drawEffect} from './effects.js?v=8cfa98a68690';
import {inventory,selectArsenal,restoreInventory,buyItem,showItems,grantPrize,roomPrizeText} from './items.js?v=423ea9d0b842';
import {createArena,canStand} from './arena.js?v=a6eca537803a';
import {characters,currentCharacter,renderLoadout,renderRoute} from './characters.js?v=24447df515a1';
import {newHero, heroAtCheckpoint, xpNeeded, skillLevel, regenerate} from './progression.js?v=466b550ad298';
import {roomDifficulty, createEnemy, updateEnemy, updateShots, breakShots, drawShots, drawWarning, pulseRadius, pulseCooldown} from './enemies.js?v=ab45271c846f';
import {builds, reload, offer, blocked, visible} from './rules.js?v=8b6427221055';
const $=id=>document.getElementById(id), canvas=document.querySelector('.stage canvas'), ctx=canvas.getContext('2d');
const stage=canvas.closest('.stage');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const saveKey='last-bell-school-v1', fresh=()=>({level:0,ranks:builds.map(()=>0),revived:false,patches:0,training:0,spent:0});
let save=fresh();
try{const stored=JSON.parse(localStorage.getItem(saveKey));if(stored && Number.isInteger(stored.level)&&stored.level>=0&&stored.level<=campaignLength&&Array.isArray(stored.ranks))save={...save,...stored};}catch{}
save.ranks=builds.map((_,i)=>Math.max(0,Number(save.ranks[i])||0));
save.hero=heroAtCheckpoint(save);restoreInventory(save);
let endlessDepth=0,routeChapter=null;
let g, mode='map', keys=new Set(), stick=[0,0], sound=false,audio, warning='';
function persist(){try{localStorage.setItem(saveKey,JSON.stringify(save));}catch{warning='Сохранение в этом браузере недоступно.'}}
function tone(f,length=.09){if(!sound||!audio)return;const o=audio.createOscillator(),v=audio.createGain();o.frequency.value=f;v.gain.setValueAtTime(.045,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+length);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+length)}
$('sound').onclick=()=>{sound=!sound;if(sound){audio??=new AudioContext();audio.resume();tone(620)}$('sound').title=sound?'Выключить звук':'Включить звук';$('sound').setAttribute('aria-label',$('sound').title);$('sound').setAttribute('aria-pressed',sound)};
const schoolIcons=['geometry','electric','chemistry','orbit','whisper','chime','frost'];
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
  renderLoadout(save,character,xpNeeded(save.hero.level));renderRoute(route,save,character);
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
    save={...save,level:0,ranks:builds.map(()=>0),spent:0,training:0,revived:false,hero:newHero()};endlessDepth=0;routeChapter=null;persist();map()
  }]]);
  let train=$('train');if(train)train.remove();if(save.level>save.spent && save.level<campaignLength){train=document.createElement('button');train.id='train';train.textContent='Тренировка · +1 здоровье';train.onclick=()=>{save.spent++;save.training++;persist();map()};$('progress').after(train)}
}
function cycleCharacter(step){
  const index=characters.indexOf(currentCharacter(save.character));
  let next=index;
  do{next=(next+step+characters.length)%characters.length}while(!save.heroes.includes(characters[next].key));
  save.character=characters[next].key;
  selectArsenal(save,save.character);persist();map();
}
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
  if(openCase(save,id)){persist();map();tone(860,.22);$('case-drop').scrollIntoView({block:'nearest'})}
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
  const threat=Math.min(13,endless?9+Math.floor(endlessDepth/2):level);
  const {floor,boxes}=createArena(level,Math.random,endless),duel=duels[level];
  if(duel)boxes.length=0;
  const character=currentCharacter(save.character);imageFor('motion/'+character.key);imageFor(inventory[save.weapon].icon);
  const hp=character.hp+save.training+save.hero.vitality+(save.armor==='badge'?2:0), weapon=inventory[save.weapon];
  $('hud-ammo').style.backgroundImage='url("'+art(weapon.icon)+'")';
  const difficulty=roomDifficulty(threat);
  if(endless)difficulty.healthScale+=endlessDepth*.12;
  loadTexture(roomArt[level].floor);
  for(const key of ['shade','compass','runner','scribe','ringer',...(duel?[duel.kind]:[])])imageFor('motion/'+key);
  $('power').querySelector('img').src=art(character.icon);
  $('power').title=character.skill+' · '+(save.armor==='watch'?11:save.armor==='ribbon'?12:15)+' с. '+character.description+' Разбивает снаряды рядом.';
  g={character,level,threat,chapter,boss,endless,bossScale:endless?1+endlessDepth*.12:1,floor,lastShot:-2,stride:0,castUntil:0,dash:null,guard:save.armor==='vest',dirX:1,dirY:0,slow:0,decoy:null,hero:{...save.hero},healing:0,difficulty,hostileShots:[],bagTime:rand(21,32),x:400,y:(floor.top+floor.bottom)/2,boxes,hp,max:hp,ranks:[...save.ranks],weapon,ammo:weapon.capacity,capacity:weapon.capacity,charge:0,time:0,hurt:0,shot:0,cd:0,shield:1.5,bagIndex:0,bags:[],enemies:[],bullets:[],effects:[],pools:[],next:1,spawned:0,kills:0,reroll:true,missed:0,arc:0,chem:0,orbit:0,goal:difficulty.goal};
  g.duel=duel;g.finish=endless?'Следующий этаж':save.cleared<=level?roomPrizeText(level):boss?chapter.ending:'Переход дальше';
  $('duel-hp').hidden=!duel;$('wave-track').hidden=!!duel;$('hud-enemies').hidden=!!duel;
  $('wave-next').removeAttribute('data-label');
  if(duel){
    g.goal=1;g.spawned=1;g.x=(floor.left+floor.right)/2;g.y=floor.bottom-42;
    g.enemies=[startDuel(g,duel)];duelHud(g);
  }else{
    g.waves=roomWaves(threat,difficulty);prepareWaveLine(g.waves);updateWaveLine(g.waves,g.finish);
  }

}
function resume(){close();mode='fight'}
function pause(){if(mode!=='fight')return;mode='pause';modal('Пауза',rooms[g.level],'После выхода на карту текущий уровень начнётся заново.',[['Продолжить',resume],['На карту',map]])}
$('pause').onclick=pause;$('dialog').oncancel=e=>{e.preventDefault();if(mode==='pause')resume()};
function cardChoice(label,previous=[]){mode='cards';const ids=offer(g.ranks,previous,g.missed),leader=g.ranks.indexOf(Math.max(...g.ranks));const choices=ids.map(i=>{
  let n=g.ranks[i],b=builds[i],name=n<3?b[2+n]:b[4]+' +'+(n-2);
  return [name,()=>{g.missed=ids.includes(leader)?0:g.missed+1;g.ranks[i]++;tone(800);finishReward()},b[0]+' · '+(n<3?b[5+n]:'Сила направления +10% базы'),b[1],schoolIcons[i]]});
  if(g.reroll)choices.push(['Прокрутить · 1',()=>{g.reroll=false;cardChoice(label,ids)}]);
  modal(label,'Выбери умение','Одну карточку можно взять с собой.',choices)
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
    modal('После звонка','Этаж '+endlessDepth+' пройден','Рекорд: '+save.endlessBest+'.',[['Передохнуть',map],['Дальше',begin]]);return;
  }
  const level=save.level,first=grantPrize(save,level);
  save.hero={...g.hero};save.level++;save.ranks=[...g.ranks];routeChapter=null;
  if(g.boss){save.revived=false;if(save.level<campaignLength)save.ranks=builds.map(()=>0)}
  persist();tone(920,.35);
  const desc=g.boss?(save.level===campaignLength?'Выход найден. Кампания пройдена.':'Открыта глава «'+chapterAt(save.level).name+'».'):'Комната пройдена.';
  const choices=[['На карту',map],['Открыть награды',()=>{map();$('shop-tab').click()}]];
  if(first && hasRewardedVideo())choices.push(['Видео · ещё один кейс',()=>optionalVideo(()=>{
    save.cases.school++;persist();map();$('shop-tab').click()
  },map)]);
  modal('Уровень пройден',g.boss?g.chapter.ending:rooms[level],desc+(first?' Получено: '+roomPrizeText(level)+'.':''),choices);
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
function hit(damage){if(mode!=='fight'||g.shield>0)return;if(g.guard){g.guard=false;g.shield=1.3;g.effects.push({x:g.x,y:g.y,r:32,color:'#ffe28c',life:.4});return}g.hp=Math.max(0,g.hp-damage);g.hurt=.32;g.shield=1.3;tone(110);if(g.hp<=0){draw();defeat()}}
function impulse(){if(mode!=='fight'||g.cd>0)return;g.cd=pulseCooldown-(save.armor==='watch'?4:save.armor==='ribbon'?3:0);const incoming=g.hostileShots.length;breakShots(g);
  if(save.armor==='coil' && incoming>g.hostileShots.length){
    g.ammo=Math.min(g.capacity,g.ammo+incoming-g.hostileShots.length);g.charge=0;
  }
  g.shield=.8;
  g.castUntil=g.time+.48;
  if(g.character.key==='athlete'){
    g.dash={dx:g.dirX,dy:g.dirY,remaining:80,nextEcho:0};
    g.facing=g.dirX<0?-1:1;
    burst(g,'dust',g.x,g.y,20,'#ffc980',.32);
  }else if(g.character.key==='scholar'){
    g.slow=3;burst(g,'plan',g.x,g.y-12,76,'#86e7ff',.85);
  }else if(g.character.key==='quiet'){
    g.decoy={x:g.x,y:g.y,until:g.time+3,facing:g.facing||1};
    burst(g,'paper',g.x,g.y,44,'#c19aff',.7);
  }else burst(g,'pulse',g.x,g.y,pulseRadius,'#57ffe0',.65);
  for(const e of g.enemies)if(g.character.key==='hero' && dist(e,g)<=pulseRadius){e.hp-=2;e.dash=0;let d=dist(e,g)||1;const x=constrain(e.x+42*(e.x-g.x)/d,20,880),y=constrain(e.y+42*(e.y-g.y)/d,38,460);if(!e.encounter && canStand(x,y,g,e.boss?20:11)&&visible(e,{x,y},g.boxes)){e.x=x;e.y=y;e.corner=null}}tone(330,.2)}
$('power').onclick=impulse;
window.addEventListener('keydown',e=>{if(mode!=='fight')return;if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Space')impulse();if(e.code==='Escape')pause()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const pad=$('stick');function drag(e){const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.max(28,Math.hypot(dx,dy));stick=[dx/d,dy/d];pad.firstChild.style.transform='translate('+stick[0]*22+'px,'+stick[1]*22+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag(e)};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))drag(e)};pad.onlostpointercapture=()=>{stick=[0,0];pad.firstChild.style.transform='none'};
function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function orbitPoint(i){let a=g.time*(g.ranks[3]>=3?3.5:2.5)+i*2*Math.PI/Math.min(g.ranks[3],3);return {x:g.x+Math.cos(a)*54,y:g.y+Math.sin(a)*54}}
function nearest(){return g.enemies.filter(e=>e.hp>0&&visible(g,e,g.boxes)).sort((a,b)=>dist(a,g)-dist(b,g))[0]}
function tick(dt){g.hurt=Math.max(0,g.hurt-dt);regenerate(g,dt);g.time+=dt;g.cd-=dt;g.shield-=dt;g.shot-=dt;
  let dx=stick[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let dy=stick[1]+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  let d=Math.max(1,Math.hypot(dx,dy)),x=constrain(g.x+dx/d*g.character.speed*dt,17,883),y=constrain(g.y+dy/d*g.character.speed*dt,41,460);
  if(Math.hypot(dx,dy)>.05){g.dirX=dx/Math.hypot(dx,dy);g.dirY=dy/Math.hypot(dx,dy)}
  if(Math.abs(dx)>.08)g.facing=dx<0?-1:1;g.walking=Math.hypot(dx,dy)>.08;
  const lastX=g.x,lastY=g.y;
  if(g.dash){
    const dash=g.dash;
    let distance=Math.min(dash.remaining,dt*405);
    while(distance>.001){
      const step=Math.min(4,distance),nx=g.x+dash.dx*step,ny=g.y+dash.dy*step;
      if(!canStand(nx,ny,g)){dash.remaining=0;break}
      g.x=nx;g.y=ny;dash.remaining-=step;distance-=step;
      dash.nextEcho-=step;
      if(dash.nextEcho<=0){
        g.effects.push({kind:'trail',x:g.x,y:g.y,facing:dash.dx<0?-1:1,weapon:g.weapon.icon,duration:.26,life:.26});
        dash.nextEcho+=16;
      }
    }
    if(dash.remaining<.01){g.dash=null;g.castUntil=g.time+.09;burst(g,'dust',g.x,g.y,16,'#ffe3aa',.23)}
  }else{
    if(canStand(x,g.y,g))g.x=x;if(canStand(g.x,y,g))g.y=y;
  }
  g.stride+=Math.hypot(g.x-lastX,g.y-lastY)/13;
  const empty=!g.ammo;
  reload(g,!!g.dash||Math.hypot(dx,dy)>.05,dt);
  if(empty && g.ammo && g.ranks[5]){
    const rank=g.ranks[5],radius=rank===1?90:145;
    for(const enemy of g.enemies)if(dist(enemy,g)<=radius)enemy.hp-=(rank>=3?4:2)*(1+.1*Math.max(0,rank-3));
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
  if(target && !g.dash && g.shot<=0 && g.ammo){let angle=Math.atan2(target.y-g.y,target.x-g.x);g.lastShot=g.time;g.aim=angle;for(const spread of g.weapon.spread)for(const offset of (r[0]>=3?[-.17,0,.17]:r[0]>=2?[-.065,.065]:[0]))g.bullets.push({x:g.x,y:g.y,startX:g.x,startY:g.y,dx:Math.cos(angle+offset+spread),dy:Math.sin(angle+offset+spread),pierce:(r[0]>0?2:1)+(g.weapon.pierce||0)+(g.ammo===g.capacity?(g.weapon.firstPierce||0):0),damage:g.ammo===1?(g.weapon.lastDamage||1):1,hit:new Set()});g.ammo--;g.shot=g.weapon.interval;tone(430,.035)}
  for(const b of g.bullets){b.x+=b.dx*g.weapon.speed*dt;b.y+=b.dy*g.weapon.speed*dt;if(blocked(b.x,b.y,g.boxes))b.pierce=0;for(const e of g.enemies)if(b.pierce>0&&!b.hit.has(e)&&dist(e,b)<(e.boss?26:15)){b.hit.add(e);b.pierce--;burst(g,'impact',e.x,e.y-8,10,hues[g.weapon.icon],.16);e.hp-=strength(0)*g.weapon.damage*g.character.attack*b.damage*(g.weapon.distanceBoost && Math.hypot(b.x-b.startX,b.y-b.startY)>=180?2:1);if(r[6]){if(!e.chill)burst(g,'shatter',e.x,e.y-16,16,'#a8eeff',.26);e.chill=r[6]>=2?2:1;}if(r[4])e.mark=2;}}
  g.bullets=g.bullets.filter(b=>b.pierce>0&&b.x>0&&b.y>0&&b.x<900&&b.y<480);
  if(r[1]&&target&&(g.arc-=dt)<=0){g.arc=3;let p=g;for(const e of [...g.enemies].sort((a,b)=>dist(a,target)-dist(b,target)).slice(0,[0,1,2,4][Math.min(r[1],3)])){e.hp-=1.4*strength(1);g.effects.push({x:p.x,y:p.y,ex:e.x,ey:e.y,color:builds[1][1],life:.28});p=e}}
  if(r[2]&&target&&(g.chem-=dt)<=0){g.chem=3;g.pools.push({x:target.x,y:target.y,r:r[2]>=3?58:34,life:3})}
  for(const p of g.pools){p.life-=dt;for(const e of g.enemies)if(dist(p,e)<p.r)e.hp-=dt*(r[2]>=2?2:1)*strength(2)}g.pools=g.pools.filter(p=>p.life>0);
  for(let i=0;i<Math.min(r[3],3);i++){let p=orbitPoint(i);for(const e of g.enemies)if(dist(e,p)<24)e.hp-=dt*6*strength(3)}
  const enemyDt=g.slow>0?dt*.5:dt;g.slow=Math.max(0,g.slow-dt);
  if(g.decoy && g.time>=g.decoy.until)g.decoy=null;
  const lure=g.decoy?Object.assign(Object.create(g),g.decoy):g;
  for(const e of g.enemies){if(e.hp<=0)continue;if(e.mark>0){e.mark-=dt;e.hp-=dt*Math.min(3,r[4])*.7*strength(4)}
    if(e.hp>0){
      const distracted=g.decoy&&!e.boss;
      const chilled=e.chill>0;e.chill=Math.max(0,(e.chill||0)-dt);
      const ex=e.x,ey=e.y,attacks=e.attacks;
      const step=enemyDt*(chilled?(r[6]>=2?.5:.7):1);
      if(e.encounter)tickDuel(g,e,step,hit);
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
      for(const other of g.enemies)if(other.hp>0 && dist(enemy,other)<=60)other.hp-=2*strength(6);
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
loadTexture(roomArt[Math.min(save.level,campaignLength-1)].floor);
function sprite(name,x,y,width,height){
  const img=textures[name];if(!img.naturalWidth)return false;
  ctx.drawImage(img,x,y,width,height);return true;
}
function shadow(x,y,rx,ry){ctx.fillStyle='#12172b77';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function actor(e,hero=false){
  const key=hero?g.character.key:e.kind,h=hero?54:e.boss?80:43;
  shadow(e.x,e.y+4,h*.3,5);
  const frame=hero?actorFrame(g):e.dash>0||g.time-(e.released??-2)<.23?3:e.wind>0?2:Math.floor((e.stride||0)+g.time*1.35)%2;
  const firing=hero && frame===9;
  const facing=firing?(Math.cos(g.aim)<0?-1:1):e.facing||1;
  const tilt=firing?Math.max(-1,Math.min(1,Math.atan2(Math.sin(g.aim),Math.abs(Math.cos(g.aim))))):0;
  drawFigure(ctx,key,frame,e.x,e.y+7,h,facing,hero?g.weapon.icon:'',tilt,hero?g.hurt/.32:0,hero?0:e.chill);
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
  for(const p of g.hostileShots)glow(p.x,p.y,11,p.color);
  for(const f of g.effects)if(f.kind==='pulse'){
    const p=1-f.life/f.duration;ctx.globalAlpha=(1-p)*(reducedMotion.matches?.4:1);
    glow(f.x,f.y,26+p*pulseRadius,'#54f8cb');
  }
  ctx.restore();
}
function draw(){const t=g.time;
  stage.style.setProperty('--hurt',g.hurt/.32*(reducedMotion.matches?.42:.85));
  ctx.imageSmoothingEnabled=false;ctx.setTransform(canvas.width/900,0,0,canvas.height/480,0,0);
  const room=roomArt[g.level];
  if(!sprite(room.floor,0,0,900,480) && !sprite('arena',0,0,900,480))rect(0,0,900,480,'#284e68');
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
  for(const e of g.enemies){if(e.encounter)drawDuel(ctx,e,g.floor);else drawWarning(ctx,e)}
  const scene=[
    ...g.boxes.map(b=>({y:b.y+b.h,prop:b})),
    ...g.bags.map(b=>({y:b.y,bag:b})),
    ...g.enemies.map(e=>({y:e.y,enemy:e})),
    {y:g.y,hero:true}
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
      if(e.boss){rect(e.x-22,e.y-80,44,4,'#273333');rect(e.x-22,e.y-80,44*e.hp/e.max,4,'#e5a77e')}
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
      if(g.shield>0){ctx.strokeStyle='#b9e8d1';ctx.beginPath();ctx.arc(g.x,g.y-8,23,0,7);ctx.stroke()}
      rect(g.x-16,g.y+15,32,4,'#17292d');rect(g.x-16,g.y+15,32*(g.ammo?g.ammo/g.capacity:g.charge),4,g.ammo?'#f3c972':'#9be9d6');
    }
  }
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
