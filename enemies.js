import {canStand,spawnPoint} from './arena.js?v=0455254a9eb0';
import {blocked, visible} from './rules.js?v=03e30579f443';

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const pulseRadius = 132;
export const pulseCooldown = 15;

// Speed in arena pixels per second. Distance is where a ranged enemy stops advancing.
const types = {
  shade:   {name:'Тень',hp:2,speed:48,range:0},
  compass: {name:'Циркуль',hp:3,speed:39,range:265,windup:.8,interval:3.3,color:'#7ceeff'},
  runner:  {name:'Бегун',hp:4,speed:56,range:135,windup:.78,interval:3.6,color:'#ffab50'},
  scribe:  {name:'Писец',hp:5,speed:38,range:218,windup:.85,interval:4.2,color:'#ff91d7'},
  ringer:  {name:'Звонарь',hp:6,speed:33,range:165,windup:1.05,interval:5.2,color:'#83f8b9'},
  gardener:{name:'Садовое пугало',hp:3,speed:48,range:220,windup:.8,interval:3.5,color:'#6efbb1'},
  ballhead:{name:'Мяч-голем',hp:5,speed:30,range:260,windup:.9,interval:4.6,color:'#ffce68'},
  sprinter:{name:'Спринтер двора',hp:4,speed:56,range:178,windup:.72,interval:3.8,color:'#70e8ff'},
  archivist:{name:'Архивариус',hp:4,speed:38,range:235,windup:.85,interval:3.9,color:'#bcabff'},
  radiator:{name:'Кочегар',hp:6,speed:32,range:205,windup:1,interval:4.8,color:'#ffa560'},
  paperRat:{name:'Бумажная крыса',hp:2,speed:64,range:96,windup:.63,interval:3.4,color:'#a2f5df'}
};
export const enemyName=kind=>types[kind].name;
const rosters={
  0:['shade','compass','runner','shade','scribe','compass','ringer','runner'],
  8:['gardener','ballhead','sprinter','gardener','sprinter','ballhead'],
  12:['paperRat','archivist','radiator','paperRat','radiator','archivist']
};
export function chapterEnemies(start){return [...new Set(rosters[start])]}
// Returns true only on entry into the chilled state, so a volley makes one ice burst.
export function applyFrost(enemy, rank){
  if(!rank || enemy.frostWard>0)return false;
  const enters=!(enemy.chill>0);
  if(enemy.encounter){
    enemy.chill=.32;
    enemy.frostWard=1.6;
  }else enemy.chill=rank>=2 ? 2 : 1;
  return enters;
}
export function roomDifficulty(level) {
  return {goal:18+4*level, cap:5+level, waveSize:3+Math.floor(level/3),
    waveDelay:4.2-.18*level, healthScale:1+.27*level, damage:1+Math.floor(level/3)};
}
export function enemyKind(level,ordinal,chapterStart=0){
  const roster=rosters[chapterStart],kind=roster[ordinal%roster.length];
  return chapterStart===0 && level<2 && kind==='ringer'?'shade':kind;
}
export function createEnemy(g,level) {
  const kind=enemyKind(level,g.spawned,g.chapter.start),spec=types[kind],p=spawnPoint(g,false);
  if(!p)return null;
  const hp=Math.ceil(spec.hp*g.difficulty.healthScale);
  return {...p,kind,hp,max:hp,damage:g.difficulty.damage,mark:0,
    speed:spec.speed+1.4*level,delay:1.1+Math.random()*1.4,wind:0,dash:0,aim:0,attacks:0};
}
function move(e,angle,step,g,slide){
  for(const offset of slide?[0,.6,-.6,1.22,-1.22,1.57,-1.57]:[0]){
    const x=e.x+Math.cos(angle+offset)*step,y=e.y+Math.sin(angle+offset)*step;
    if(canStand(x,y,g,e.boss?20:11)){e.x=x;e.y=y;return true}
  }
  return false;
}
// A moving target can lead a pursuer behind several desks. Use the shortest
// clear route through their corners and reuse its next step until reached.
function chaseAngle(e,g) {
  const radius=e.boss?20:11;
  g.paths??=new Map();
  if(!g.paths.has(radius)){
    const boxes=g.boxes.map(b=>({x:b.x-radius,y:b.y-radius,w:b.w+2*radius,h:b.h+2*radius}));
    const corners=boxes.flatMap(b=>[b.x-3,b.x+b.w+3].flatMap(x=>
      [b.y-3,b.y+b.h+3].map(y=>({x,y})))).filter(p=>canStand(p.x,p.y,g,radius));
    g.paths.set(radius,{boxes,corners});
  }
  const {boxes,corners}=g.paths.get(radius);
  if(visible(e,g,boxes))e.corner=null;
  else if(!e.corner || distance(e,e.corner)<2){
    const nodes=[e,...corners,g],last=nodes.length-1;
    const costs=nodes.map(()=>Infinity),seen=new Set(),first=[];
    costs[0]=0;
    while(true){
      let i=-1;
      for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&costs[j]<Infinity&&(i<0||costs[j]<costs[i]))i=j;
      if(i<0||i===last)break;
      seen.add(i);
      for(let j=1;j<nodes.length;j++){
        if(seen.has(j))continue;
        const cost=costs[i]+distance(nodes[i],nodes[j]);
        if(cost<costs[j] && visible(nodes[i],nodes[j],boxes)){
          costs[j]=cost;first[j]=i===0?j:first[i];
        }
      }
    }
    e.corner=nodes[first[last]];
  }
  const target=e.corner||g;
  return Math.atan2(target.y-e.y,target.x-e.x);
}
function angles(e) {
  switch(e.kind){
    case 'scribe': return [-.4,-.2,0,.2,.4];
    case 'ringer': return Array.from({length:10},(_,i)=>i*2*Math.PI/10);
    case 'gardener': return [-.21,.21];
    case 'sprinter': return [-.42,.42];
    case 'paperRat': return [-.58,-.34,.34,.58];
    default: return [0];
  }
}
function isRush(enemy){return enemy.kind==='runner'||enemy.kind==='sprinter'}
function rushSpeed(level,e){return (e.kind==='sprinter'?370:285)+level*6}
function fire(g,e,level){
  const spec=types[e.kind],speed=(e.kind==='compass'?242:e.kind==='ringer'?95:144)+4*level;
  for(const offset of angles(e)){
    const a=e.aim+offset;
    g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,damage:e.damage,
      r:e.kind==='ballhead'?9:e.kind==='compass'?4:5,color:spec.color,life:6,
      curve:e.kind==='gardener'?-Math.sign(offset)*.93:0,
      bounce:e.kind==='ballhead'?1:0,split:e.kind==='archivist'?.56:0});
  }
}
function heatSpots(g,target){
  const left=g.floor.left+18,right=g.floor.right-18,top=g.floor.top+18,bottom=g.floor.bottom-18;
  return [0,-65,65].map((dx,i)=>({x:Math.max(left,Math.min(right,target.x+dx)),
    y:Math.max(top,Math.min(bottom,target.y+(i%2?34:-25))),r:i===0?36:28}));
}
export function updateEnemy(g,e,level,dt,hit) {
  const spec=types[e.kind], towards=Math.atan2(g.y-e.y,g.x-e.x);
  if(e.dash>0){
    e.dash-=dt;
    if(!move(e,e.aim,dt*rushSpeed(level,e),g,false))e.dash=0;
  }else if(e.wind>0){
    e.wind=Math.max(0,e.wind-dt);
    if(!e.wind){
      if(isRush(e)){
        e.dash=.52;
        if(e.kind==='sprinter')fire(g,e,level);
      }else if(e.kind==='radiator'){
        for(const disk of e.heat){
          g.effects.push({...disk,color:spec.color,life:.4});
          if(distance(disk,g)<disk.r+8)hit(e.damage);
        }
        e.heat=[];
      }else fire(g,e,level);
      e.attacks++;e.delay=spec.interval+Math.random()*.5-.065*level;
    }
  }else{
    const len=distance(e,g);
    const clear=spec.range>0 && len<=spec.range+54 && visible(e,g,g.boxes);
    if(!clear||len>spec.range)move(e,chaseAngle(e,g),e.speed*dt,g,true);
    e.delay-=dt;
    if(clear && e.delay<=0){
      // Commit to the direction when the warning appears so a sidestep works.
      e.aim=towards;e.wind=spec.windup;
      if(e.kind==='radiator')e.heat=heatSpots(g,g);
    }
  }
  if(distance(e,g)<(e.boss?32:19))hit(e.damage+(e.dash>0?1:0));
}
export function updateShots(g,dt,hit){
  const spawned=[];
  g.hostileShots=g.hostileShots.filter(p=>{
    if(p.delay>0){p.delay-=dt;return true}
    if(p.curve){
      const angle=Math.atan2(p.vy,p.vx)+p.curve*dt,speed=Math.hypot(p.vx,p.vy);
      p.vx=Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed;
    }
    const x=p.x+p.vx*dt,y=p.y+p.vy*dt;
    if(p.bounce && (x<g.floor.left || x>g.floor.right || y<g.floor.top || y>g.floor.bottom)){
      if(x<g.floor.left||x>g.floor.right)p.vx*=-1;
      if(y<g.floor.top||y>g.floor.bottom)p.vy*=-1;
      p.x=Math.max(g.floor.left,Math.min(g.floor.right,x));p.y=Math.max(g.floor.top,Math.min(g.floor.bottom,y));p.bounce--;
    }else{p.x=x;p.y=y}
    p.life-=dt;
    if(p.life<=0||p.x<5||p.x>895||p.y<30||p.y>475||blocked(p.x,p.y,g.boxes,p.r))return false;
    if(distance(p,g)<10+p.r){hit(p.damage);return false}
    if(p.split>0){
      p.split-=dt;
      if(p.split<=0){
        const angle=Math.atan2(p.vy,p.vx);
        for(const offset of [-.42,0,.42])spawned.push({...p,split:0,r:4,vx:Math.cos(angle+offset)*170,vy:Math.sin(angle+offset)*170});
        return false;
      }
    }
    return true;
  });
  g.hostileShots.push(...spawned);
}
export function breakShots(g){
  g.hostileShots=g.hostileShots.filter(p=>{
    if(distance(p,g)>pulseRadius)return true;
    g.effects.push({x:p.x,y:p.y,r:9,color:p.color,life:.19});return false;
  });
}
export function drawWarning(ctx,e,g){
  if(e.wind<=0)return;
  const spec=types[e.kind],rush=isRush(e);
  ctx.save();ctx.strokeStyle=spec.color;
  ctx.lineWidth=2;ctx.globalAlpha=.55+.4*(1-e.wind/spec.windup);
  if(e.kind==='radiator'){
    ctx.fillStyle='#ff98504c';
    for(const disk of e.heat){ctx.beginPath();ctx.arc(disk.x,disk.y,disk.r,0,Math.PI*2);ctx.fill();ctx.stroke()}
    ctx.restore();return;
  }
  ctx.translate(e.x,e.y);ctx.rotate(e.aim);
  if(rush){
    const limit=rushSpeed(g.threat,e)*.52,dx=Math.cos(e.aim),dy=Math.sin(e.aim);
    const radius=e.boss?20:11;
    let reach=0;
    for(let d=4;d<=limit && canStand(e.x+d*dx,e.y+d*dy,g,radius);d+=4)reach=d;
    ctx.setLineDash([]);
    if(reach>8){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(reach,0);
      ctx.lineTo(reach-9,-5);ctx.moveTo(reach,0);ctx.lineTo(reach-9,5);ctx.stroke();
    }
  }
  if(!rush || e.kind==='sprinter'){
    ctx.setLineDash([7,6]);
    const reach=e.kind==='compass'?420:62;
    for(const angle of angles(e)){
      ctx.beginPath();ctx.moveTo(0,0);
      if(e.kind==='gardener')ctx.quadraticCurveTo(reach*.56,Math.sin(angle)*reach*.74,reach,0);
      else ctx.lineTo(Math.cos(angle)*reach,Math.sin(angle)*reach);
      ctx.stroke();
    }
  }
  ctx.restore();
}
export function drawShots(ctx,shots){
  ctx.lineWidth=3;
  for(const p of shots){
    if(p.delay>0)continue;
    ctx.strokeStyle=p.color;ctx.beginPath();ctx.moveTo(p.x-.055*p.vx,p.y-.055*p.vy);ctx.lineTo(p.x,p.y);ctx.stroke();
    ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff6df';ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill();
  }
}
