import {duels} from './duels.js?v=2231863506ff';
import {chapters,cases} from './campaign.js?v=5fdb7ac3dea2';
import {heroHealth,trainingLimit,trainingPoints} from './progression.js?v=4195f7104e25';
import {inventory,roomPrize} from './items.js?v=ba4aebf13137';
export const characters=[
  {key:'hero', name:'Новенький', hp:6, speed:155, attack:1, skill:'Импульс', icon:'electric', description:'Отталкивает врагов и на миг защищает героя.'},
  {key:'athlete', name:'Спортсменка', hp:7, speed:171, attack:.9, skill:'Рывок', icon:'sneaker', description:'Быстро проскальзывает вперёд с короткой неуязвимостью. Укрытия останавливают рывок.'},
  {key:'scholar', name:'Отличница', hp:5, speed:155, attack:1.1, skill:'Всё по плану', icon:'ribbon', description:'На 3 секунды замедляет врагов и их снаряды вдвое.'},
  {key:'quiet', name:'Тихоня', hp:5, speed:163, attack:1, skill:'Меня здесь нет', icon:'whisper', description:'На 3 секунды оставляет двойника, который отвлекает обычных врагов.'},
  {key:'bully',name:'Хулиган',hp:8,speed:149,attack:1,skill:'Топот',icon:'top',description:'Бьёт по полу и оглушает обычных врагов рядом на две секунды.'}
];
export function currentCharacter(key){return characters.find(c=>c.key===key)||characters[0]}
export function renderLoadout(save,character,cost,previewKey=character.key){
  const el=id=>document.getElementById(id);
  const equipped=character;
  character=currentCharacter(previewKey);
  const locked=!save.heroes.includes(character.key);
  const unlockRoom={athlete:'Спортзал',scholar:'Лаборатория',quiet:'Актовый зал',bully:'Крыло директора'};
  el('hero-name').textContent=character.name;
  el('hero-portrait').classList.toggle('silhouette',locked);el('hero-lock').hidden=!locked;
  const panel=el('equipment-panel');
  panel.querySelector('.kit').hidden=locked;panel.querySelector('.gear-info').hidden=locked;
  panel.querySelector('.character-sheet').classList.toggle('locked-preview',locked);
  el('hero-roster').replaceChildren(...characters.map(c=>{
    const button=document.createElement('button'),img=document.createElement('img');
    const closed=!save.heroes.includes(c.key);
    button.dataset.hero=c.key;button.setAttribute('aria-pressed',String(c.key===previewKey));
    button.setAttribute('aria-label',c.name+(closed?' · закрыт':''));img.src='art/'+c.key+'.webp';img.alt='';
    button.append(img);
    if(closed){img.className='silhouette';const lock=document.createElement('img');lock.src='art/lock.webp';lock.alt='';lock.className='roster-lock';button.append(lock)}
    return button;
  }));

  const unlocked=characters.filter(c=>save.heroes.includes(c.key));
  el('hero-index').textContent=locked?(character.key==='bully'?'Директор оставил его на продлёнке. Победи директора в главе I.':'Откроется после уровня «'+unlockRoom[character.key]+'».'):'Открыто героев · '+unlocked.length+' / '+characters.length;
  el('map-hero').textContent='Ур. '+save.hero.level+' · '+save.hero.xp+'/'+cost+' XP';
  const stats=[
    ['Здоровье','heart',heroHealth(save,character)+' HP'],
    ['Скорость','sneaker',Math.round(100*character.speed/155)+'%'],
    ['Темп стрельбы','geometry',Math.round(100*character.attack)+'%'],
    ['Регенерация','regen',save.hero.regen+' / 20 с']
  ];
  el('hero-stats').replaceChildren(...stats.map(([name,icon,value])=>{
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd'),img=document.createElement('img');
    img.src='art/'+icon+'.webp';img.alt=name;dt.append(img);dd.textContent=value;row.title=name;row.append(dt,dd);return row;
  }));
  el('skill-name').textContent=character.skill+' · '+(save.armor==='watch'?11:save.armor==='ribbon'?12:15)+' с';
  el('skill-desc').textContent=character.description+' Разбивает снаряды рядом.';
  el('skill-icon').src='art/'+character.icon+'.webp';
  const preview=el('hero-portrait'),courtyard=document.querySelector('.courtyard-hero');
  preview.dataset.character=character.key;preview.dataset.weapon=locked?'':inventory[save.weapon].icon;
  courtyard.dataset.character=equipped.key;courtyard.dataset.weapon=inventory[save.weapon].icon;
  courtyard.setAttribute('aria-label',equipped.name+' у ворот');
  const rank=save.trainingByHero[character.key],points=trainingPoints(save),hp=heroHealth(save,character);
  el('train-name').textContent=character.name+' · Выносливость';
  el('train-rank').textContent='Тренировки '+rank+' / '+trainingLimit+' · осталось '+(trainingLimit-rank);
  el('train-meter').max=trainingLimit;el('train-meter').value=rank;
  el('train-info').textContent=locked?'Тренировка станет доступна с героем.':'Очки команды: '+points+' · +1 за первое прохождение уровня.';
  el('train').disabled=locked||!points||rank>=trainingLimit;
  el('train').textContent=rank===trainingLimit?'Выносливость на максимуме':'Тренировать · ♥ '+hp+' → '+(hp+1)+' · 1 очко';

}
export function renderRoute(chapter,save,character){
  const names=chapter.rooms,level=Math.max(0,Math.min(names.length,save.level-chapter.start)),columns=names.length/2;
  const list=document.getElementById('rooms'),trail=document.querySelector('.trail'),detail=document.getElementById('route-prize');
  const floor=document.querySelector('.plan-floor'),plan=chapter.plan.replace('-plan','');
  if(floor.dataset.plan!==plan){
    floor.dataset.plan=plan;floor.style.gridTemplateColumns='repeat('+columns+',1fr)';
    floor.replaceChildren(...names.map((_,i)=>{
      const tile=document.createElement('img');tile.src='art/layers/route/'+plan+'/'+(i+1)+'.webp';tile.alt='';
      tile.style.gridColumn=String(1+(i<columns?i:names.length-1-i));tile.style.gridRow=String(1+Math.floor(i/columns));
      return tile;
    }));
  }
  Array.from(floor.children).forEach((tile,i)=>tile.classList.toggle('undiscovered',i>level));
  document.getElementById('route-title').textContent=chapter.name;
  const nav=document.getElementById('route-chapters');
  nav.replaceChildren(...chapters.map((c,i)=>{
    const b=document.createElement('button');b.value=i;b.textContent='Глава '+c.roman;
    b.setAttribute('aria-pressed',String(c===chapter));return b;
  }));
  list.replaceChildren();trail.replaceChildren();
  const at=i=>({x:100*(.5+(i<columns?i:names.length-1-i))/columns,y:i<columns?23:71});
  function icon(key){const img=document.createElement('img');img.src='art/'+key+'.webp';img.alt='';return img}
  names.forEach((name,i)=>{
    const {x,y}=at(i),state=i<level?'done':i===level?'current':'locked';
    if(i){
      const prev=at(i-1),segment=document.createElement('i');
      segment.className=(prev.x===x?'vertical ':'')+(i<=level?'reached':'');
      Object.assign(segment.style,{left:Math.min(x,prev.x)+'%',top:Math.min(y,prev.y)+'%',width:Math.abs(x-prev.x)+'%',height:Math.abs(y-prev.y)+'%'});
      trail.append(segment);
    }
    const node=document.createElement('li'),marker=document.createElement('b'),caption=document.createElement('span');
    node.className=state;node.style.left=x+'%';node.style.top=y+'%';caption.textContent=(i+1)+'. '+name;
    if(state==='done')marker.textContent='✓';
    else {const img=document.createElement('img');img.src='art/'+(state==='locked'?'lock':character.key)+'.webp';img.alt='';marker.append(img)}
    if(state==='current')node.setAttribute('aria-current','step');
    node.setAttribute('aria-label',caption.textContent+' — '+({done:'пройдено',current:'вы здесь',locked:'закрыто'})[state]);
    const index=chapter.start+i,prize=roomPrize(index),box=cases[prize.box];
    const duel=duels[index];
    const rewards=[{name:box.name,icon:box.icon}];
    if(prize.item)rewards.push(inventory[prize.item]);
    if(prize.hero)rewards.push({name:prize.hero.name,icon:prize.hero.id});
    const btn=document.createElement('button'),icons=document.createElement('span');icons.className='prize-icons';
    for(const reward of rewards)icons.append(icon(reward.icon));
    if(duel){const face=icon(duel.kind);face.className='duel-icon';icons.prepend(face)}
    const status=save.cleared>index?'Получено':'За победу';
    btn.setAttribute('aria-label',caption.textContent+'. '+status+': '+rewards.map(r=>r.name).join(', '));
    function select(){
      for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn));
      const title=document.createElement('strong');title.textContent=name+(duel?' · '+(duel.minor?'Мини-босс ':'Босс ')+duel.name:'')+' · '+status;
      detail.replaceChildren(title);
      for(const r of [...rewards,{icon:'patch',name:'Нашивки ×'+prize.patches}]){
        const tag=document.createElement('span');tag.append(icon(r.icon),r.name);detail.append(tag);
      }
    }
    btn.onclick=select;btn.append(marker,caption,icons);
    if(prize.hero?.id==='bully'){
      const tag=document.createElement('small');tag.className='hero-unlock';tag.textContent='+ Хулиган';btn.append(tag);
    }node.append(btn);list.append(node);
    if(i===Math.min(level,names.length-1))select();

  });
  document.getElementById('route-count').textContent=level+' / '+names.length;
}
