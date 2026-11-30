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
