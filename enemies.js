import {canStand,spawnPoint} from './arena.js?v=a3fd9dfcd62e';
import {blocked, visible} from './rules.js?v=56809b45a4a4';

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const pulseRadius = 132;
export const pulseCooldown = 15;

// Speed in arena pixels per second. Distance is where a ranged enemy stops advancing.
const types = {
  shade:   {hp:2, speed:48, range:0},
  compass: {hp:3, speed:39, range:265, windup:.8, interval:3.3, color:'#7ceeff'},
  runner:  {hp:4, speed:56, range:135, windup:.78, interval:3.6, color:'#ffab50'},
  scribe:  {hp:5, speed:38, range:218, windup:.85, interval:4.2, color:'#ff91d7'},
  ringer:  {hp:6, speed:33, range:165, windup:1.05, interval:5.2, color:'#83f8b9'},
  warden:{hp:91,speed:39,range:155,windup:.86,interval:3.1,color:'#fbc465'},
  broker:{hp:118,speed:33,range:224,windup:.95,interval:3.4,color:'#d18bff'},
  director:{hp:76,speed:28, range:190, windup:1.1, interval:3.8, color:'#ffc577'}
};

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
const roster=['shade','compass','runner','shade','scribe','compass','shade','runner'];
export function enemyKind(level,ordinal){
  const slot=ordinal%roster.length;
  return level>=2 && slot===6?'ringer':roster[slot];
}
export function createEnemy(g,level,boss=false) {
  const kind=boss?(g.chapter?.boss||'director'):enemyKind(level,g.spawned),spec=types[kind];
  const p=spawnPoint(g,boss);
  if(!p)return null;
  const hp=boss?Math.ceil(spec.hp*(g.bossScale||1)):Math.ceil(spec.hp*g.difficulty.healthScale);
  return {...p,kind,boss,hp,max:hp,damage:g.difficulty.damage+(boss?1:0),mark:0,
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
    case 'warden':return [-.6,-.3,0,.3,.6];
    case 'broker':return Array.from({length:11},(_,i)=>(i+e.attacks*.38)*2*Math.PI/11);
    case 'director': return e.attacks%2===0?[-.44,-.22,0,.22,.44]:Array.from({length:12},(_,i)=>i*Math.PI/6);
    default: return [0];
  }
}
function isRush(enemy){return enemy.kind==='runner'||(enemy.kind==='warden'&&enemy.attacks%2===1)}
function rushSpeed(level){return 285+level*6}
function fire(g,e,level){
  const speed=(e.kind==='compass'?242:e.kind==='ringer'?95:144)+4*level;
  for(const offset of angles(e)){
    const a=e.aim+offset;
    g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
      damage:e.damage,r:e.kind==='compass'?4:5,color:types[e.kind].color,life:6});
  }
}
export function updateEnemy(g,e,level,dt,hit) {
  const spec=types[e.kind], towards=Math.atan2(g.y-e.y,g.x-e.x);
  if(e.dash>0){
    e.dash-=dt;
    if(!move(e,e.aim,dt*rushSpeed(level),g,false))e.dash=0;
  }else if(e.wind>0){
    e.wind=Math.max(0,e.wind-dt);
    if(!e.wind){
      if(isRush(e))e.dash=.52;
      else if(e.kind==='director' && e.attacks%3===2){
        const offset=towards-e.aim;
        if(Math.abs(Math.atan2(Math.sin(offset),Math.cos(offset)))<.26 && visible(e,g,g.boxes))hit(e.damage);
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
    }
  }
  if(distance(e,g)<(e.boss?32:19))hit(e.damage+(e.dash>0?1:0));
}
export function updateShots(g,dt,hit){
  g.hostileShots=g.hostileShots.filter(p=>{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
    if(p.life<=0||p.x<5||p.x>895||p.y<30||p.y>475||blocked(p.x,p.y,g.boxes,p.r))return false;
    if(distance(p,g)<10+p.r){hit(p.damage);return false}
    return true;
  });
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
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.strokeStyle=spec.color;
  ctx.lineWidth=2;ctx.globalAlpha=.55+.4*(1-e.wind/spec.windup);
  if(e.kind==='director' && e.attacks%3===2){
    ctx.fillStyle='#ffbd5d55';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,990,-.26,.26);ctx.fill();
    ctx.restore();return;
  }
  if(rush){
    const limit=rushSpeed(g.threat)*.52,dx=Math.cos(e.aim),dy=Math.sin(e.aim);
    const radius=e.boss?20:11;
    let reach=0;
    for(let d=4;d<=limit && canStand(e.x+d*dx,e.y+d*dy,g,radius);d+=4)reach=d;
    ctx.setLineDash([]);
    if(reach>8){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(reach,0);
      ctx.lineTo(reach-9,-5);ctx.moveTo(reach,0);ctx.lineTo(reach-9,5);ctx.stroke();
    }
  }else{
    ctx.setLineDash([7,6]);
    const reach=e.kind==='compass'?420:62;
    for(const angle of angles(e)){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(angle)*reach,Math.sin(angle)*reach);ctx.stroke();
    }
  }
  ctx.restore();
}
export function drawShots(ctx,shots){
  ctx.lineWidth=3;
  for(const p of shots){
    ctx.strokeStyle=p.color;ctx.beginPath();ctx.moveTo(p.x-.055*p.vx,p.y-.055*p.vy);ctx.lineTo(p.x,p.y);ctx.stroke();
    ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff6df';ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill();
  }
}
