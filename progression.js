// Room saves are checkpoints. Keep the live hero separate until the room is won.
export const newHero = () => ({level:1, xp:0, vitality:0, regen:0});
export const xpNeeded = level => 5 + 2 * (level - 1);
export const skillLevel = level => level % 3 === 0;

export function heroAtCheckpoint(save) {
  if(save.hero) return {...save.hero};
  // Older checkpoints stored cleared rooms and skills, but no XP ledger.
  // Credit their guaranteed regular kills; previous skill choices stay intact.
  const hero = newHero();
  for(let room=0; room<save.level; room++) hero.xp += 18 + 4 * room;
  while(hero.xp >= xpNeeded(hero.level)) {
    hero.xp -= xpNeeded(hero.level);
    hero.level++;
  }
  return hero;
}

export function regenerate(g,dt) {
  if(g.hp >= g.max){g.healing=0;return}
  g.healing += dt * g.hero.regen / 20;
  const points = Math.floor(g.healing);
  if(points){g.hp=Math.min(g.max,g.hp+points);g.healing-=points}
}


// One training point for each distinct campaign room. Training stays with the roster on replay.
export const trainingLimit=16;
export function restoreTraining(save,roster){
  const count=value=>Math.min(trainingLimit,Math.max(0,Math.floor(Number(value)||0)));
  const old=count(save.training);
  save.trainingByHero=Object.fromEntries(roster.map(key=>[key,count(save.trainingByHero?.[key]??(key==='bully'?0:old))]));
  save.spent=count(save.spent);
  delete save.training;
}
export function trainingPoints(save){return Math.max(0,save.cleared-save.spent)}
export function trainEndurance(save,key){
  if(!save.heroes.includes(key)||trainingPoints(save)<1||save.trainingByHero[key]>=trainingLimit)return false;
  save.trainingByHero[key]++;save.spent++;return true;
}
export function heroHealth(save,character){
  return character.hp+save.trainingByHero[character.key]+save.hero.vitality+(save.armor==='badge'?2:0);
}
