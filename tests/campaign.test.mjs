import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../campaign.js';
import {duels,startDuel,tickDuel,duelPose} from '../duels.js';
import {grantPrize,restoreInventory} from '../items.js';
import {craft,openCase} from '../workshop.js';

test('each chapter has one midpoint duel and one final duel',()=>{
  for(const chapter of chapters){
    const encounters=chapter.rooms.map((_,i)=>duels[chapter.start+i]).filter(Boolean);
    assert.equal(encounters.length,2);
    assert.equal(duels[chapter.start+chapter.rooms.length/2-1].minor,true);
    assert.equal(duels[chapter.start+chapter.rooms.length-1].kind,chapter.boss);
  }
});

test('bosses warn before attacks and major bosses switch to a distinct second phase',()=>{
  for(const spec of Object.values(duels)){
    const g={x:390,y:395,floor:{left:45,top:140,right:855,bottom:440},hostileShots:[],bossScale:1};
    const enemy=startDuel(g,spec),attacks=[new Set(),new Set()];
    let shiftTime=0,secondLook=false,moved=false,origin=enemy.x;
    for(let i=0;i<3500;i++){
      if(i===1400)enemy.hp=enemy.max*.4;
      const before=enemy.phase;
      tickDuel(g,enemy,.02,()=>{});
      if(enemy.phase==='warn'){attacks[enemy.form-1].add(enemy.title);assert.ok(enemy.shapes.length)}
      if(enemy.phase==='shift'){shiftTime+=.02;secondLook||=duelPose(enemy)}
      if(before!==enemy.phase && ['strike','rush','sweep'].includes(enemy.phase))assert.equal(before,'warn');
      if(spec.motion==='hunt' && before!=='shift' && before!==enemy.phase && enemy.phase==='recover'){
        assert.equal(enemy.timer,enemy.form===1?.79:.52);
      }
      moved||=Math.abs(enemy.x-origin)>20;
      assert.ok(enemy.x>=g.floor.left && enemy.x<=g.floor.right && enemy.y>=g.floor.top && enemy.y<=g.floor.bottom);
    }
    assert.equal(attacks[0].size,spec.pattern.length);
    assert.equal(attacks[1].size,spec.second?.length||0);
    if(!spec.minor){assert.ok(secondLook&&shiftTime>1);assert.equal(enemy.form,2)}
    else assert.equal(shiftTime,0);
    if(spec.motion==='hunt'){assert.ok(moved);assert.equal(enemy.damage,5);assert.ok(attacks[1].has('Перевод стрелок'))}
  }
});

test('old checkpoints receive cases once, spending survives reload and duplicates become parts',()=>{
  const save={level:8,cleared:8,patches:5,owned:['vest'],character:'quiet'};
  restoreInventory(save);
  assert.deepEqual(save.cases,{school:6,honors:2});assert.equal(save.heroes.length,5);
  assert.equal(grantPrize(save,7),false);
  const rolls=[0,.99,0];openCase(save,'school',()=>rolls.shift());
  assert.equal(save.parts,3);assert.equal(save.tokens,1);
  openCase(save,'school',()=>0);
  assert.ok(craft(save,'watch'));assert.equal(craft(save,'watch'),false);
  const reload=JSON.parse(JSON.stringify(save));restoreInventory(reload);
  assert.deepEqual(reload,save);
});

import {restoreTraining,trainEndurance,trainingPoints} from '../progression.js';
import {orbitUpgrades,orbitBlockChance,orbitRadius} from '../rules.js';
test('old training survives, new training belongs to its recipient',()=>{
  const keys=['hero','athlete','bully'],save={cleared:8,spent:3,training:3,heroes:['hero','athlete']};
  restoreTraining(save,keys);assert.deepEqual(save.trainingByHero,{hero:3,athlete:3,bully:0});
  assert.equal(trainEndurance(save,'bully'),false);assert.equal(trainEndurance(save,'athlete'),true);
  assert.equal(trainingPoints(save),4);restoreTraining(save,keys);assert.deepEqual(save.trainingByHero,{hero:3,athlete:4,bully:0});
});
test('orbit branches scale independently and cap at three upgrades',()=>{
  assert.equal(orbitBlockChance(orbitUpgrades()),0);
  assert.equal(orbitRadius(orbitUpgrades({radius:8})),108);
  assert.equal(orbitBlockChance(orbitUpgrades({radius:1,guard:3})),.36);
});

import {applyFrost} from '../enemies.js';
test('duel frost has fixed duration and a volley cannot refresh it',()=>{
  for(const rank of [1,2,7]){
    const boss={encounter:true};
    assert.equal(applyFrost(boss,rank),true);assert.equal(boss.chill,.32);
    boss.chill=.1;assert.equal(applyFrost(boss,rank),false);assert.equal(boss.chill,.1);
    boss.chill=0;boss.frostWard=.7;assert.equal(applyFrost(boss,rank),false);
    boss.frostWard=0;assert.equal(applyFrost(boss,rank),true);
  }
  const mob={};applyFrost(mob,2);assert.equal(mob.chill,2);
});

import {enemyKind,chapterEnemies,updateShots} from '../enemies.js';
import {jumpLanding,canStand} from '../arena.js';
import {frostChance} from '../skill-hud.js';
test('each chapter uses a disjoint roster in wave and spawn selection',()=>{
  const roster=chapters.flatMap(c=>chapterEnemies(c.start));
  assert.equal(new Set(roster).size,roster.length);
  for(const chapter of chapters){
    const members=new Set(chapterEnemies(chapter.start));
    for(let i=0;i<40;i++)assert.ok(members.has(enemyKind(10,i,chapter.start)));
  }
});
test('athlete jumps past cover and returns to a legal point if there is no landing',()=>{
  const arena={x:100,y:160,floor:{left:0,top:0,right:360,bottom:320},boxes:[{x:130,y:125,w:70,h:70}]};
  const landing=jumpLanding(arena,1,0);
  assert.ok(landing.x>=210&&canStand(landing.x,landing.y,arena));
  arena.floor.right=200;
  const before=jumpLanding(arena,1,0);
  assert.ok(before.x<=120&&canStand(before.x,before.y,arena));
});
test('frost chance caps and different hostile shots preserve their behavior',()=>{
  assert.equal(Math.round(frostChance(1)*100),30);assert.equal(frostChance(20),.5);
  const g={x:350,y:390,floor:{left:40,right:400,top:50,bottom:410},boxes:[],
    hostileShots:[{x:395,y:120,vx:100,vy:0,r:9,life:5,bounce:1},{x:120,y:220,vx:110,vy:0,split:.08,r:5,life:5}]};
  updateShots(g,.1,()=>{throw new Error('distant target should be safe')});
  assert.equal(g.hostileShots.length,4);assert.equal(g.hostileShots[0].vx,-100);
});
