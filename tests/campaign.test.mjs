import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../campaign.js';
import {duels,startDuel,tickDuel} from '../duels.js';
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

test('each boss warns before every attack and gives reload time even in phase two',()=>{
  for(const spec of Object.values(duels)){
    const g={x:390,y:395,floor:{left:45,top:140,right:855,bottom:440},hostileShots:[],bossScale:1};
    const enemy=startDuel(g,spec),attacks=new Set();
    enemy.hp=enemy.max*.4;
    for(let i=0;i<1800;i++){
      const before=enemy.phase;
      tickDuel(g,enemy,.02,()=>{});
      if(enemy.phase==='warn'){attacks.add(enemy.title);assert.ok(enemy.shapes.length)}
      if(before!==enemy.phase && ['strike','rush'].includes(enemy.phase))assert.equal(before,'warn');
      if(before!==enemy.phase && enemy.phase==='recover')assert.ok(enemy.timer>=1);
      assert.ok(enemy.x>=g.floor.left && enemy.x<=g.floor.right && enemy.y>=g.floor.top && enemy.y<=g.floor.bottom);
    }
    assert.equal(attacks.size,spec.pattern.length);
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
