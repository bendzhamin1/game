import {duels} from './duels.js?v=665c952db7b7';
import {chapters,cases} from './campaign.js?v=3b3f42904e56';
import {inventory,roomPrize} from './items.js?v=423ea9d0b842';
export const characters=[
  {key:'hero', name:'Новенький', hp:6, speed:155, attack:1, skill:'Импульс', icon:'electric', description:'Отталкивает врагов и на миг защищает героя.'},
  {key:'athlete', name:'Спортсменка', hp:7, speed:171, attack:.9, skill:'Рывок', icon:'sneaker', description:'Быстро проскальзывает вперёд с короткой неуязвимостью. Укрытия останавливают рывок.'},
  {key:'scholar', name:'Отличница', hp:5, speed:155, attack:1.1, skill:'Всё по плану', icon:'ribbon', description:'На 3 секунды замедляет врагов и их снаряды вдвое.'},
  {key:'quiet', name:'Тихоня', hp:5, speed:163, attack:1, skill:'Меня здесь нет', icon:'whisper', description:'На 3 секунды оставляет двойника, который отвлекает обычных врагов.'}
];
export function currentCharacter(key){return characters.find(c=>c.key===key)||characters[0]}
export function renderLoadout(save,character,cost){
  const el=id=>document.getElementById(id);
  el('hero-name').textContent=character.name;

  const unlocked=characters.filter(c=>save.heroes.includes(c.key));
  const next=characters.find(c=>!save.heroes.includes(c.key));
  el('hero-index').textContent=next?'Открыто '+unlocked.length+' / '+characters.length+' · '+next.name+' — '+({athlete:'Спортзал',scholar:'Лаборатория',quiet:'Актовый зал'}[next.key]):'Открыты все 4 героя';
  for(const id of ['prev-hero','next-hero'])el(id).disabled=unlocked.length<2;
  el('map-hero').textContent='Ур. '+save.hero.level+' · '+save.hero.xp+'/'+cost+' XP';
  const stats=[
    ['Здоровье','heart',(character.hp+save.training+save.hero.vitality+(save.armor==='badge'?2:0))+' HP'],
    ['Скорость','sneaker',Math.round(100*character.speed/155)+'%'],
    ['Урон оружия','geometry',Math.round(100*character.attack)+'%'],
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
  for(const canvas of [preview,courtyard]){
    canvas.dataset.character=character.key;
    canvas.dataset.weapon=inventory[save.weapon].icon;
  }
  courtyard.setAttribute('aria-label',character.name+' у ворот');

}
export function renderRoute(chapter,save,character){
  const names=chapter.rooms,level=Math.max(0,Math.min(names.length,save.level-chapter.start)),columns=names.length/2;
  const list=document.getElementById('rooms'),trail=document.querySelector('.trail'),detail=document.getElementById('route-prize');
  document.querySelector('.plan-floor').src='art/'+chapter.plan+'.webp';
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
    btn.onclick=select;btn.append(marker,caption,icons);node.append(btn);list.append(node);
    if(i===Math.min(level,names.length-1))select();

  });
  document.getElementById('route-count').textContent=level+' / '+names.length;
}
