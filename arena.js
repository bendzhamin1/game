import {blocked} from './rules.js?v=03e30579f443';

// Floor edges follow the painted wall bases, curtains and foreground of each 900 × 480 room.
const edges = [
  [42,122,855,438], [45,120,846,426], [59,128,841,427], [60,155,837,425],
  [36,166,861,453], [48,155,852,462], [65,139,835,446], [49,145,851,442],
  [38,152,862,454],[38,147,862,454],[40,168,860,450],[45,146,855,451],
  [45,157,858,449],[46,157,850,451],[44,155,855,450],[45,161,852,452]
];
export function createArena(level, random=Math.random, remix=false) {
  const [left,top,right,bottom]=edges[level];
  const floor={left,top,right,bottom};
  const boxes=[
    {x:165+random()*50,y:top+34+random()*22,w:80,h:43},
    {x:585+random()*50,y:bottom-105-random()*26,w:92,h:45},
    {x:480+random()*60,y:top+32+random()*22,w:78,h:47}
  ];
  if(remix){
    const slots=[[.19,.28],[.70,.22],[.26,.68],[.73,.67],[.42,.15],[.53,.81]];
    for(let i=slots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
    for(const [i,b] of boxes.entries()){
      b.x=left+(right-left)*slots[i][0]-b.w/2;b.y=top+(bottom-top)*slots[i][1]-b.h/2;
    }
  }
  return {floor,boxes};
}
export function canStand(x,y,{floor,boxes},radius=10) {
  return x>=floor.left+radius && x<=floor.right-radius &&
    y>=floor.top+radius && y<=floor.bottom-radius &&
    !blocked(x,y,boxes,radius);
}
export function spawnPoint(g,boss) {
  const margin=boss?26:14,{left,top,right,bottom}=g.floor;
  const points=[];
  for(let i=0;i<20;i++){
    const t=(i+Math.random())/20;
    const x=left+margin+(right-left-2*margin)*t,y=top+margin+(bottom-top-2*margin)*t;
    points.push({x,y:top+margin+20},{x,y:bottom-margin},{x:left+margin,y},{x:right-margin,y});
  }
  const legal=points.filter(p=>canStand(p.x,p.y,g,margin));
  const spaced=legal.filter(p=>Math.hypot(p.x-g.x,p.y-g.y)>195 &&
    g.enemies.every(e=>Math.hypot(p.x-e.x,p.y-e.y)>42));
  return spaced[Math.floor(Math.random()*spaced.length)] ?? null;
}

// An unobstructed dash travels 80 px. If that point is inside cover, look beyond
// its far edge, then fall back to the last safe point before cover or a wall.
export function jumpLanding(g,dx,dy){
  const point=distance=>({x:g.x+dx*distance,y:g.y+dy*distance});
  let landing=point(0),wasBlocked=false;
  for(let distance=2;distance<=190;distance+=2){
    const p=point(distance),f=g.floor;
    if(p.x<f.left+10||p.x>f.right-10||p.y<f.top+10||p.y>f.bottom-10)break;
    if(canStand(p.x,p.y,g)){
      if(distance>=80)return p;
      if(!wasBlocked)landing=p;
    }else wasBlocked=true;
  }
  return landing;
}
