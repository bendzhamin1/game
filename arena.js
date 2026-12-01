import {blocked} from './rules.js?v=8b6427221055';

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
