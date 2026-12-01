import {inventory} from './items.js?v=2c30b1d5d178';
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

  el('hero-index').textContent=(characters.indexOf(character)+1)+' / '+characters.length;
  el('map-hero').textContent='Ур. '+save.hero.level+' · '+save.hero.xp+'/'+cost+' XP';
  const stats=[
    ['Здоровье','heart',(character.hp+save.training+save.hero.vitality)+' HP'],
    ['Скорость','sneaker',Math.round(100*character.speed/155)+'%'],
    ['Урон оружия','geometry',Math.round(100*character.attack)+'%'],
    ['Регенерация','regen',save.hero.regen+' / 20 с']
  ];
  el('hero-stats').replaceChildren(...stats.map(([name,icon,value])=>{
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd'),img=document.createElement('img');
    img.src='art/'+icon+'.webp';img.alt=name;dt.append(img);dd.textContent=value;row.title=name;row.append(dt,dd);return row;
  }));
  el('skill-name').textContent=character.skill+' · '+(save.armor==='ribbon'?12:15)+' с';
  el('skill-desc').textContent=character.description+' Разбивает снаряды рядом.';
  el('skill-icon').src='art/'+character.icon+'.webp';
  const preview=el('hero-portrait'),courtyard=document.querySelector('.courtyard-hero');
  for(const canvas of [preview,courtyard]){
    canvas.dataset.character=character.key;
    canvas.dataset.weapon=inventory[save.weapon].icon;
  }
  courtyard.setAttribute('aria-label',character.name+' у ворот');

}
export function renderRoute(names,level,character){
  const list=document.getElementById('rooms'),trail=document.querySelector('.trail');
  list.replaceChildren();trail.replaceChildren();
  const at=i=>({x:12.5+25*(i<4?i:7-i),y:i<4?24:74});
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
    node.append(marker,caption);list.append(node);
  });
  document.getElementById('route-count').textContent=level+' / '+names.length;
}
