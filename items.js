export const inventory = {
  pencil:{slot:'weapon',name:'Карандаш',icon:'pencil',detail:'6 выстрелов · точная одиночная атака',capacity:6,interval:.4,speed:460,damage:1,spread:[0]},
  chalk:{slot:'weapon',name:'Мел',icon:'chalk',detail:'3 залпа · веер из трёх осколков',capacity:3,interval:.7,speed:350,damage:.85,spread:[-.11,0,.11]},
  nib:{slot:'weapon',name:'Перо старосты',icon:'nib',detail:'4 выстрела · первый выстрел пробивает ещё две цели',capacity:4,interval:.45,speed:500,damage:1.35,spread:[0],firstPierce:2},
  shards:{slot:'weapon',name:'Звёздный мел',icon:'shards',detail:'2 залпа · широкая дуга из пяти осколков',capacity:2,interval:.65,speed:370,damage:1,spread:[-.28,-.14,0,.14,.28],price:5},
  red:{slot:'weapon',name:'Перо директора',icon:'red',detail:'5 выстрелов · последняя черта наносит тройной урон',capacity:5,interval:.37,speed:500,damage:1.3,spread:[0],lastDamage:3},
  compassPen:{slot:'weapon',name:'Циркуль Кеплера',icon:'geometry',detail:'4 выстрела · за 180 шагов игла набирает двойной урон',capacity:4,interval:.58,speed:530,damage:1.55,spread:[0],distanceBoost:true,price:9},
  coil:{slot:'armor',name:'Катушка Теслы',icon:'electric',detail:'Каждый разбитый активным умением снаряд возвращает один заряд оружия',price:7},
  vest:{slot:'armor',name:'Жилет дежурного',icon:'vest',detail:'Один раз за бой полностью поглощает попадание',price:3},
  ribbon:{slot:'armor',name:'Закладка времени',icon:'ribbon',detail:'Возвращает уникальное умение на 3 секунды раньше'}
};
const trophies={0:'nib',3:'ribbon',7:'red'};
const priceText=n=>n+(n===3?' нашивки':' нашивок');
export function roomPrize(level){
  return {patches:level===7?5:3,item:trophies[level]};
}
export function roomPrizeText(level){
  const prize=roomPrize(level);
  return [priceText(prize.patches),inventory[prize.item]?.name].filter(Boolean).join(' + ');
}
export function grantPrize(save,level){
  if(save.cleared>level)return false;
  const {patches,item}=roomPrize(level);
  save.patches+=patches;
  if(item && !save.owned.includes(item))save.owned.push(item);
  save.cleared=level+1;
  return true;
}
export function restoreInventory(save){
  save.owned=[...new Set(['pencil','chalk',...(Array.isArray(save.owned)?save.owned:[])])].filter(id=>Object.hasOwn(inventory,id));
  save.cleared=Math.max(0,Math.min(8,Number.isInteger(save.cleared)?save.cleared:0));
  for(let i=save.cleared;i<save.level;i++)grantPrize(save,i);
  if(!save.owned.includes(save.weapon)||inventory[save.weapon].slot!=='weapon')save.weapon='pencil';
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
    const ids=save.owned.filter(id=>inventory[id].slot===slot);
    if(slot==='armor')ids.unshift('');
    list.replaceChildren(...ids.map(id=>{
      const item=inventory[id]||{name:'Без аксессуара',icon:'bag'};
      const option=document.createElement('label'),radio=document.createElement('input'),name=document.createElement('span');
      radio.type='radio';radio.name=slot;radio.value=id;radio.checked=save[slot]===id;
      name.id='item-name-'+(id||'none');radio.setAttribute('aria-labelledby',name.id);
      name.textContent=item.name;option.append(radio,makeIcon(item),name);return option;
    }));
    document.getElementById(slot+'-detail').textContent=inventory[save[slot]]?.detail||'';
  }
  const shop=document.getElementById('shop-list');
  shop.replaceChildren(...Object.entries(inventory).filter(([,item])=>item.price).map(([id,item])=>{
    const row=document.createElement('article'),copy=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('p'),buy=document.createElement('button');
    name.textContent=item.name;detail.textContent=item.detail;copy.append(name,detail);
    buy.dataset.item=id;buy.disabled=save.owned.includes(id)||save.patches<item.price;
    buy.textContent=save.owned.includes(id)?'Куплено':priceText(item.price);
    buy.setAttribute('aria-label',item.name+' · '+buy.textContent);row.append(makeIcon(item),copy,buy);return row;
  }));
}
