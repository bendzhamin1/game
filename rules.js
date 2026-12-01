export {rooms} from './campaign.js?v=5fdb7ac3dea2';
export const builds = [
  ['Геометрия','#e5bf69','Секущая','Биссектриса','Теорема','Карандаш пробивает цель','Два расходящихся выстрела','Залп из трёх карандашей'],
  ['Электротехника','#81dceb','Искра','Цепь','Гроза','Попадание вызывает разряд раз в три секунды','Разряд бьёт вторую цель','Гроза бьёт до четырёх целей'],
  ['Химия','#b7d571','Едкая лужа','Концентрат','Запретный реактив','Лужа на месте попадания раз в 3,6 с','Лужи сильнее обжигают','Лужи шире и опаснее'],
  ['Орбиты','#f1a67d','Спутник','Второй комплект','Большая перемена','Мелок кружит вокруг героя','Второй мелок на орбите','Три быстрых мелка'],
  ['Шёпот','#d69ee2','Записка','Эхо','Перекличка','Выстрел оставляет метку с уроном','Метка наносит больше урона','Сильное эхо каждой метки'],
  ['Акустика','#ffd464','Камертон','Резонатор','Громкая перемена','Полная перезарядка бьёт волной на 90 шагов','Радиус волны увеличен до 145','Двойной урон волны'],
  ['Криофизика','#75ebff','Иней','Вечная мерзлота','Хрупкий лёд','30% за залп замедлить врага на секунду · КД 2,4 с','40% за залп · 2 секунды усиленного холода','50% за залп · замороженный враг при гибели ранит соседей']
];
export function reload(g, moving, dt) {
  if (g.ammo || moving) return;
  g.charge += dt;
  if (g.charge >= 1 - 1e-9) {g.ammo = g.capacity; g.charge = 0;}
}
export function offer(ranks, previous=[], missed=0) {
  const ids = [], remaining = builds.map((_,i)=>i);
  const leader = ranks.indexOf(Math.max(...ranks));
  if (missed >= 2 && ranks[leader]>0 && ranks.filter(v=>v===ranks[leader]).length===1) {
    ids.push(leader); remaining.splice(leader,1);
  }
  while(ids.length<3) {
    const weights = remaining.map(i=>(1+Math.min(1.5,.3*ranks[i]))*(previous.includes(i)?.12:1));
    let roll = Math.random()*weights.reduce((a,b)=>a+b,0);
    const k=weights.findIndex(w=>(roll-=w)<0);
    ids.push(remaining.splice(k,1)[0]);
  }
  return ids;
}
export function blocked(x,y,boxes,r=0) {
  return boxes.some(b=>x>b.x-r && x<b.x+b.w+r && y>b.y-r && y<b.y+b.h+r);
}
export function visible(a,b,boxes){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8);
  for(let i=1;i<n;i++) if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,boxes))return false;
  return true;
}

export function orbitUpgrades(value){
  const rank=n=>Math.max(0,Math.min(3,Number.isInteger(n)?n:0));
  return {radius:rank(value?.radius),guard:rank(value?.guard)};
}
export const orbitRadius=upgrades=>54+18*upgrades.radius;
export const orbitBlockChance=upgrades=>.12*upgrades.guard;
