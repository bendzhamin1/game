const TAU=Math.PI*2;
export const duels={
  3:{kind:'owl',name:'Хранитель каталога',minor:true,hp:44,ink:'#86dfff',motion:'anchor',pattern:['pages','stamps']},
  7:{kind:'director',name:'Директор',hp:138,ink:'#ffc765',motion:'anchor',pattern:['hands','bell','exam']},
  9:{kind:'coach',name:'Секундомер',minor:true,hp:64,ink:'#ffa35f',motion:'pace',pattern:['sprint','relay']},
  11:{kind:'warden',name:'Сторож ворот',hp:172,ink:'#ffb34e',motion:'chase',pattern:['barrier','charge','whistle']},
  13:{kind:'locker',name:'Шкаф забытых вещей',minor:true,hp:78,ink:'#f68dba',motion:'pace',pattern:['aisles','spill']},
  15:{kind:'broker',name:'Букмекер',hp:210,ink:'#d996ff',motion:'pace',pattern:['ledger','seal','auction']}
};
const titles={pages:'Бумажный веер',stamps:'Штампы просрочки',hands:'Стрелки часов',bell:'Последний звонок',exam:'Контрольная',
  sprint:'Спринт',relay:'Эстафета',barrier:'Шлагбаум',charge:'Прорыв ворот',whistle:'Тревога',aisles:'Закрыть проходы',spill:'Потерянные вещи',
  ledger:'Строки ведомости',seal:'Красная печать',auction:'Последняя ставка'};
export function startDuel(g,spec){
  const f=g.floor;
  const hp=Math.ceil(spec.hp*g.bossScale);
  return {x:(f.left+f.right)/2,y:f.top+48,hp,max:hp,kind:spec.kind,boss:true,encounter:spec,damage:spec.minor?2:3,
    phase:'recover',timer:1.35,turn:0,shapes:[],aim:0,attacks:0,wind:0,dash:0,mark:0,appeared:0};
}
function attack(g,e){
  const spec=e.encounter,key=spec.pattern[e.turn%spec.pattern.length],hard=e.hp<=e.max/2,f=g.floor;
  const shapes=[],a=Math.atan2(g.y-e.y,g.x-e.x);
  const ray=(angle,length,width,kind='beam')=>shapes.push({kind,x:e.x,y:e.y,a:angle,length,width});
  const pellet=(angle,speed)=>shapes.push({kind:'shot',x:e.x,y:e.y,a:angle,length:72,width:3,speed});
  function fan(count,gap,speed,base=a){for(let i=0;i<count;i++)pellet(base+(i-(count-1)/2)*gap,speed)}
  function ring(count,gap){
    // Leave a two-shot opening on the side closest to the hero.
    for(let i=gap;i<count-gap+1;i++)pellet(a+i*TAU/count,133+(hard?18:0));
  }
  function disk(x,y,r){shapes.push({kind:'disk',x,y,r})}
  function lanes(horizontal){
    const n=hard?6:5,gap=e.turn%n;
    for(let i=0;i<n;i++)if(i!==gap){
      if(horizontal)shapes.push({kind:'beam',x:f.left,y:f.top+(i+.5)*(f.bottom-f.top)/n,a:0,length:f.right-f.left,width:11});
      else shapes.push({kind:'beam',x:f.left+(i+.5)*(f.right-f.left)/n,y:f.top,a:Math.PI/2,length:f.bottom-f.top,width:16});
    }
  }
  function rush(){
    const dx=Math.cos(a),dy=Math.sin(a);
    const tx=dx>0?(f.right-24-e.x)/dx:dx<0?(f.left+24-e.x)/dx:Infinity;
    const ty=dy>0?(f.bottom-24-e.y)/dy:dy<0?(f.top+24-e.y)/dy:Infinity;
    ray(a,Math.max(0,Math.min(tx,ty,hard?405:315)),17,'rush');
  }
  switch(key){
    case 'pages':fan(hard?9:5,.18,190);break;
    case 'stamps':disk(g.x,g.y,38);disk(g.x+75,g.y-24,30);if(hard)disk(g.x-75,g.y+24,30);break;
    case 'hands':ray(a,880,14);ray(a+.52,880,13);if(hard)ray(a-.52,880,13);break;
    case 'bell':ring(hard?22:16,2);break;
    case 'exam':lanes(false);disk(g.x,g.y,hard?43:32);break;
    case 'sprint':rush();break;
    case 'relay':fan(hard?7:5,.28,176);if(hard)disk(g.x,g.y,28);break;
    case 'barrier':lanes(true);break;
    case 'charge':rush();break;
    case 'whistle':ring(hard?20:14,2);fan(3,.23,220,a+Math.PI);break;
    case 'aisles':lanes(false);break;
    case 'spill':disk(g.x,g.y,36);fan(hard?8:6,.32,147);break;
    case 'ledger':lanes(e.turn%2===0);fan(hard?5:3,.21,160);break;
    case 'seal':disk(g.x,g.y,46);for(let i=0;i<(hard?6:4);i++){const angle=i*TAU/(hard?6:4)+e.turn;disk(g.x+Math.cos(angle)*92,g.y+Math.sin(angle)*92,25)}break;
    case 'auction':ring(hard?24:18,2);ray(a,900,15);break;
  }
  if(hard&&!spec.minor){
    if(key==='hands')fan(3,.23,185,a+.83);
    if(key==='charge')fan(3,.22,175,a-.75);
    if(key==='seal')fan(3,.23,190);
  }
  e.title=titles[key];e.shapes=shapes;e.aim=a;e.phase='warn';e.timer=hard?(spec.minor?.84:.74):1.08;e.wind=e.timer;
}
function within(g,s){
  if(s.kind==='disk')return Math.hypot(g.x-s.x,g.y-s.y)<=s.r+7;
  const dx=g.x-s.x,dy=g.y-s.y,along=dx*Math.cos(s.a)+dy*Math.sin(s.a);
  return along>=-6 && along<=s.length+6 && Math.abs(-dx*Math.sin(s.a)+dy*Math.cos(s.a))<=s.width+7;
}
function release(g,e,hit){
  let rush=null;
  for(const s of e.shapes){
    if(s.kind==='shot')g.hostileShots.push({x:s.x,y:s.y,vx:Math.cos(s.a)*s.speed,vy:Math.sin(s.a)*s.speed,damage:e.damage,r:5,color:e.encounter.ink,life:5});
    else if(s.kind==='rush')rush=s;
    else if(within(g,s))hit(e.damage);
  }
  e.phase=rush?'rush':'strike';e.timer=rush?.52:.22;e.dash=rush?e.timer:0;e.attacks++;e.turn++;e.wind=0;
}
export function tickDuel(g,e,dt,hit){
  e.timer-=dt;
  if(e.phase==='recover'){
    const f=g.floor,spec=e.encounter;
    if(spec.motion!=='anchor'){
      const chase=spec.motion==='chase',x=chase?g.x:(e.turn%2?f.left+(f.right-f.left)*.22:f.left+(f.right-f.left)*.78);
      const y=chase?g.y:f.top+48+(e.turn%2)*54;
      const a=Math.atan2(y-e.y,x-e.x),step=Math.min(Math.hypot(x-e.x,y-e.y),dt*(chase?91:84));
      e.x=Math.max(f.left+22,Math.min(f.right-22,e.x+Math.cos(a)*step));e.y=Math.max(f.top+22,Math.min(f.bottom-22,e.y+Math.sin(a)*step));
    }
    if(e.timer<=0)attack(g,e);
  }else if(e.phase==='warn'){
    e.wind=e.timer;if(e.timer<=0)release(g,e,hit);
  }else{
    if(e.phase==='rush'){
      const s=e.shapes.find(s=>s.kind==='rush'),p=Math.min(1,1-e.timer/.52);
      e.x=s.x+Math.cos(s.a)*s.length*p;e.y=s.y+Math.sin(s.a)*s.length*p;e.dash=Math.max(0,e.timer);
    }
    if(e.timer<=0){e.phase='recover';e.timer=e.hp<=e.max/2?1.18:1.55;e.shapes=[];e.dash=0}
  }
  if(Math.hypot(g.x-e.x,g.y-e.y)<24)hit(e.damage);
}
export function drawDuel(c,e,f){
  c.save();c.beginPath();c.rect(f.left,f.top,f.right-f.left,f.bottom-f.top);c.clip();
  const warning=e.phase==='warn',color=e.encounter.ink;
  c.strokeStyle=warning?color:'#fff4da';c.fillStyle=color;
  for(const s of e.shapes){
    c.save();c.translate(s.x,s.y);c.lineWidth=2;
    if(warning&&s.kind==='shot')c.setLineDash([8,5]);
    if(s.kind==='disk'){
      c.beginPath();c.arc(0,0,s.r,0,TAU);c.globalAlpha=warning?.22:.60;c.fill();c.globalAlpha=1;c.stroke();
    }else{
      c.rotate(s.a);
      if(s.kind==='shot'){
        if(warning){c.beginPath();c.moveTo(12,0);c.lineTo(s.length,0);c.stroke()}
      }else{
        c.globalAlpha=warning?.22:.65;c.fillRect(0,-s.width,s.length,s.width*2);c.globalAlpha=1;
        if(s.kind==='rush'){
          c.beginPath();c.moveTo(0,0);c.lineTo(s.length,0);c.lineTo(s.length-10,-6);
          c.moveTo(s.length,0);c.lineTo(s.length-10,6);c.stroke();
        }else{
          // Area damage is a filled zone with patterned edges, not a directional arrow.
          for(let x=0;x<s.length;x+=22)c.fillRect(x,-s.width,3,s.width*2);
        }
      }
    }
    c.restore();
  }
  c.restore();
}
export function duelHud(g){
  const e=g.enemies[0],spec=g.duel;
  const hp=document.getElementById('duel-hp');hp.max=e?.max||hp.max;hp.value=Math.max(0,e?.hp||0);
  document.getElementById('wave-current').textContent=(spec.minor?'Мини-босс · ':'Босс · ')+spec.name+(e && e.hp<=e.max/2?' · II фаза':'');
  document.getElementById('wave-next').textContent=!e?'Победа':e.phase==='recover'?'Восстановление':e.title;
}
