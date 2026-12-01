import {companions,cases,caseKind,isFinalRoom,campaignLength} from './campaign.js?v=5fdb7ac3dea2';
export const inventory = {
  pencil:{slot:'weapon',name:'Карандаш',icon:'pencil',detail:'6 выстрелов · точная одиночная атака',capacity:6,interval:.4,speed:460,spread:[0]},
  chalk:{slot:'weapon',name:'Мел',icon:'chalk',detail:'3 залпа · веер из трёх осколков',capacity:3,interval:.7,speed:350,spread:[-.11,0,.11]},
  nib:{slot:'weapon',name:'Перо старосты',icon:'nib',detail:'4 выстрела · первый выстрел пробивает ещё две цели',capacity:4,interval:.45,speed:500,spread:[0],firstPierce:2},
  shards:{slot:'weapon',name:'Звёздный мел',icon:'shards',detail:'2 залпа · широкая дуга из пяти осколков',capacity:2,interval:.65,speed:370,spread:[-.28,-.14,0,.14,.28],price:5},
  red:{slot:'weapon',name:'Перо директора',icon:'red',detail:'5 выстрелов · последняя черта пробивает ещё две цели',capacity:5,interval:.37,speed:500,spread:[0],lastPierce:2},
  compassPen:{slot:'weapon',name:'Циркуль Кеплера',icon:'dividers',detail:'4 выстрела · после 180 шагов игла пробивает ещё одну цель',capacity:4,interval:.58,speed:530,spread:[0],distanceBoost:true,price:9},
  racket:{slot:'weapon',name:'Ракетка',icon:'racket',detail:'5 подач · двойной волан узким веером',capacity:5,interval:.51,speed:460,spread:[-.065,.065]},
  ball:{slot:'weapon',name:'Вышибала',icon:'ball',detail:'3 броска · тяжёлый мяч насквозь проходит первую цель',capacity:3,interval:.76,speed:325,spread:[0],pierce:1},
  whistle:{slot:'weapon',name:'Свисток',icon:'whistle',detail:'3 трели · три звуковые волны широким веером',capacity:3,interval:.64,speed:370,spread:[-.22,0,.22]},
  prism:{slot:'weapon',name:'Призма',icon:'prism',detail:'6 лучей · быстрая стрельба светом',capacity:6,interval:.32,speed:620,spread:[0]},
  plane:{slot:'weapon',name:'Самолётик',icon:'plane',detail:'4 запуска · после 180 шагов пробивает ещё одну цель',capacity:4,interval:.53,speed:355,spread:[0],distanceBoost:true},
  sling:{slot:'weapon',name:'Рогатка',icon:'sling',detail:'7 ластиков · быстрый выстрел, последний пробивает ещё одну цель',capacity:7,interval:.31,speed:490,spread:[0],lastPierce:1},
  wad:{slot:'weapon',name:'Бумажный ком',icon:'wad',detail:'8 бросков · короткий интервал между бросками',capacity:8,interval:.29,speed:390,spread:[0]},
  caps:{slot:'weapon',name:'Крышки',icon:'caps',detail:'4 залпа · пара крышек летит в разные стороны',capacity:4,interval:.48,speed:460,spread:[-.08,.08]},
  top:{slot:'weapon',name:'Волчок',icon:'top',detail:'3 запуска · пробивает две дополнительные цели',capacity:3,interval:.59,speed:360,spread:[0],pierce:2},
  badge:{slot:'armor',name:'Щит старосты',icon:'badge',detail:'+2 к максимальному здоровью в каждом бою'},
  watch:{slot:'armor',name:'Песочные часы',icon:'hourglass',detail:'В начале боя уникальное умение наготове. Его перезарядка короче на 4 секунды'},
  coil:{slot:'armor',name:'Катушка Теслы',icon:'electric',detail:'Каждый разбитый активным умением снаряд возвращает один заряд оружия',price:7},
  vest:{slot:'armor',name:'Жилет дежурного',icon:'vest',detail:'Один раз за бой полностью поглощает попадание',price:3},
  ribbon:{slot:'armor',name:'Закладка времени',icon:'ribbon',detail:'Возвращает уникальное умение на 3 секунды раньше'}
};
export const rarities={
  common:{name:'Обычная',color:'#a9e3cd'},
  rare:{name:'Редкая',color:'#72cfff'},
  epic:{name:'Эпическая',color:'#dc91ff'},
  legendary:{name:'Легендарная',color:'#ffcd67'}
};
const gearRarities={vest:'common',coil:'rare',badge:'epic',watch:'legendary',ribbon:'epic',shards:'rare',compassPen:'epic',red:'legendary',nib:'rare'};
export function gearRarity(id){return gearRarities[id]||'common'}
export const arsenals={
  hero:['pencil','chalk','nib'],athlete:['racket','ball','whistle'],
  scholar:['prism','shards','compassPen'],quiet:['plane','sling','red'],bully:['wad','caps','top']
};
const basicWeapons=['pencil','chalk','racket','ball','whistle','prism','plane','sling','wad','caps','top'];
export function selectArsenal(save,key){
  const arsenal=arsenals[key]||arsenals.hero;
  const preferred=save.loadouts[key];
  save.weapon=arsenal.includes(preferred)&&save.owned.includes(preferred)?preferred:arsenal[0];
  save.loadouts[key]=save.weapon;
}
const trophies={0:'nib',3:'ribbon',7:'red',11:'badge',15:'watch'};
const priceText=n=>n+(n===3?' нашивки':' нашивок');
export function roomPrize(level){
  return {patches:isFinalRoom(level)?5:3,item:trophies[level],hero:companions[level],box:caseKind(level)};
}
export function roomPrizeText(level){
  const prize=roomPrize(level);
  return [priceText(prize.patches),cases[prize.box].name,inventory[prize.item]?.name,prize.hero?.name].filter(Boolean).join(' + ');
}
function awardCollectibles(save,level){
  const {item,hero,box}=roomPrize(level);
  save.cases[box]++;
  if(item && !save.owned.includes(item))save.owned.push(item);
  if(hero && !save.heroes.includes(hero.id))save.heroes.push(hero.id);
}
export function grantPrize(save,level){
  if(save.cleared>level)return false;
  save.patches+=roomPrize(level).patches;awardCollectibles(save,level);
  save.cleared=level+1;
  return true;
}
export function restoreInventory(save){
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  save.owned=[...new Set([...basicWeapons,...(Array.isArray(save.owned)?save.owned:[])])].filter(id=>Object.hasOwn(inventory,id));
  save.cleared=Math.min(campaignLength,count(save.cleared));
  const legacy=!save.cases;
  save.cases={school:count(save.cases?.school),honors:count(save.cases?.honors)};
  save.tokens=count(save.tokens);save.parts=count(save.parts);save.endlessBest=count(save.endlessBest);
  save.heroes=[...new Set(['hero',...(save.heroes||[]),...(legacy?Object.keys(save.loadouts||{}):[]),save.character])].filter(id=>Object.hasOwn(arsenals,id));
  if(legacy)for(let i=0;i<save.cleared;i++)awardCollectibles(save,i);
  for(let i=save.cleared;i<save.level;i++)grantPrize(save,i);
  // Existing chapter-one graduates also get the new companion, without replaying the prize.
  if(save.cleared>=8 && !save.heroes.includes('bully'))save.heroes.push('bully');
  if(!save.character || !save.heroes.includes(save.character))save.character='hero';
  save.loadouts={...save.loadouts};
  if(save.weapon && save.owned.includes(save.weapon)){
    const owner=Object.keys(arsenals).find(key=>arsenals[key].includes(save.weapon));
    if(owner && !save.loadouts[owner])save.loadouts[owner]=save.weapon;
  }
  selectArsenal(save,save.character||'hero');
  if(!save.owned.includes(save.armor)||inventory[save.armor].slot!=='armor')save.armor='';
}
export function buyItem(save,id){
  const item=inventory[id];
  if(!item?.price || save.owned.includes(id) || save.patches<item.price)return false;
  save.patches-=item.price;save.owned.push(id);
  return true;
}
function makeIcon(item){
  const img=document.createElement('img');img.src='art/'+item.icon+'.webp';img.alt='';return img;
}
export function showItems(save){
  for(const slot of ['weapon','armor']){
    const list=document.getElementById(slot+'-list');
    const ids=slot==='weapon'?(arsenals[save.character]||arsenals.hero):save.owned.filter(id=>inventory[id].slot===slot);
    if(slot==='armor')ids.unshift('');
    list.replaceChildren(...ids.map(id=>{
      const item=inventory[id]||{name:'Без аксессуара',icon:'bag'};
      const option=document.createElement('label'),radio=document.createElement('input'),name=document.createElement('span');
      radio.type='radio';radio.name=slot;radio.value=id;radio.checked=save[slot]===id;
      name.id='item-name-'+(id||'none');radio.setAttribute('aria-labelledby',name.id);
      const locked=!!id&&!save.owned.includes(id);
      if(locked){
        radio.disabled=true;option.className='locked-item';
        const hint=document.createElement('small');hint.textContent=item.price?'Лавка · '+priceText(item.price):id==='red'?'Крыло директора':'Награда за класс';option.append(hint);
        option.title=hint.textContent;
      }
      if(id){
        const rarity=rarities[gearRarity(id)];
        option.style.setProperty('--item-tint',rarity.color);
        option.dataset.rarity=gearRarity(id);
        const grade=document.createElement('small');grade.className='item-grade';grade.textContent=rarity.name;name.append(item.name,grade);
      }else name.textContent=item.name;
      option.append(radio,makeIcon(item),name);return option;
    }));
    document.getElementById(slot+'-detail').textContent=inventory[save[slot]]?.detail||'';
  }
  const shop=document.getElementById('shop-list');
  shop.replaceChildren(...Object.entries(inventory).filter(([,item])=>item.price).map(([id,item])=>{
    const row=document.createElement('article'),copy=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('p'),buy=document.createElement('button');
    name.textContent=item.name;detail.textContent=(id==='compassPen'||id==='shards'?'Отличница · ':'')+item.detail;copy.append(name,detail);
    buy.dataset.item=id;buy.disabled=save.owned.includes(id)||save.patches<item.price;
    buy.textContent=save.owned.includes(id)?'Куплено':priceText(item.price);
    buy.setAttribute('aria-label',item.name+' · '+buy.textContent);row.append(makeIcon(item),copy,buy);return row;
  }));
}
