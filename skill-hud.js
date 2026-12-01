import {builds} from './rules.js?v=03e30579f443';

export const skillIcons=['geometry','electric','chemistry','orbit','whisper','chime','frost'];
export const skillCooldown={arc:3,chem:3.6,frost:2.4};
export const frostChance=rank=>Math.min(50,20+rank*10)/100;

export function createSkillHud(root){
  let signature='',tiles=[],nextUpdate=0;
  return function render(g){
    const ranks=[...g.ranks,g.orbits.radius,g.orbits.guard],key=ranks.join();
    if(key!==signature){
      signature=key;nextUpdate=0;
      tiles=[
        ...builds.map((build,index)=>({
          rank:g.ranks[index],icon:skillIcons[index],name:build[0],
          timer:['','arc','chem','','','reload','frost'][index]
        })),
        {rank:g.orbits.radius,icon:'geometry',name:'Широкая орбита'},
        {rank:g.orbits.guard,icon:'badge',name:'Перехват'}
      ].filter(skill=>skill.rank>0).map(skill=>{
        const tile=document.createElement('span'),icon=document.createElement('img'),meter=document.createElement('progress');
        tile.className='skill-tile';tile.title=skill.name+' · ранг '+skill.rank;
        icon.src='art/'+skill.icon+'.webp';icon.alt='';
        tile.append(icon);
        if(skill.timer){
          const fill=icon.cloneNode();fill.className='skill-charge';
          meter.max=100;meter.setAttribute('aria-label',skill.name+' · готовность');
          tile.append(fill,meter);tile.classList.add('skill-timed');
        }else{
          tile.setAttribute('role','img');tile.setAttribute('aria-label',tile.title+' · пассивный эффект');
        }
        return {...skill,tile,meter};
      });
      root.replaceChildren(...tiles.map(skill=>skill.tile));
    }
    if(g.time<nextUpdate && nextUpdate-g.time<.12)return;
    nextUpdate=g.time+.07;
    for(const {timer,tile,meter} of tiles){
      if(!timer)continue;
      const readiness=timer==='reload'?(g.ammo===g.capacity?1:g.charge):
        Math.min(1,Math.max(0,1-(g.skillReady[timer]-g.time)/skillCooldown[timer]));
      const percent=Math.round(readiness*100);
      if(meter.value===percent && tile.style.getPropertyValue('--spent'))continue;
      meter.value=percent;
      tile.style.setProperty('--spent',(100-percent)+'%');
      tile.classList.toggle('ready',percent===100);
    }
  };
}
