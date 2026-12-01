import {enemyKind,enemyName} from './enemies.js?v=32e441de696f';

export function roomWaves(level,{goal,waveSize},chapterStart){
  const waves=[];
  for(let start=0;start<goal;start+=waveSize){
    const size=Math.min(waveSize,goal-start);
    const enemies=Array.from({length:size},(_,i)=>enemyKind(level,start+i,chapterStart));
    waves.push({enemies,spawned:0,defeated:0});
  }
  return waves;
}

export function prepareWaveLine(waves){
  const track=document.getElementById('wave-track');
  track.replaceChildren(...waves.map((wave,i)=>{
    const segment=document.createElement('progress');
    segment.max=wave.enemies.length;segment.value=0;
    segment.setAttribute('aria-label',wave.boss?enemyName(wave.enemies[0]):'Волна '+(i+1));
    if(wave.boss)segment.className='boss-wave';
    return segment;
  }));
}

export function updateWaveLine(waves,finish){
  const segments=document.getElementById('wave-track').children;
  let latest=-1,unfinished=0;
  waves.forEach((wave,i)=>{
    if(wave.spawned)latest=i;
    const complete=wave.defeated===wave.enemies.length;
    if(!complete)unfinished++;
    segments[i].value=wave.defeated;
    segments[i].dataset.state=complete?'cleared':wave.spawned?'active':'waiting';
  });
  const upcoming=waves.find(w=>w.spawned<w.enemies.length);
  const title=latest<0?'Начало боя':waves[latest].boss?'Босс · '+enemyName(waves[latest].enemies[0]):'Волна '+(latest+1)+'/'+waves.length;
  document.getElementById('wave-current').textContent=unfinished?title:'Комната пройдена';
  const preview=document.getElementById('wave-next');
  const kinds=upcoming?[...new Set(upcoming.enemies.slice(upcoming.spawned))]:[];
  const label=upcoming?(upcoming.spawned?'Подкрепление':upcoming.boss?'Дальше':latest<0?'Первая волна':'Дальше · волна '+(waves.indexOf(upcoming)+1))+' · '+kinds.map(enemyName).join(', '):'После боя · '+finish;
  if(preview.dataset.label!==label){
    preview.dataset.label=label;
    const img=document.createElement('img');img.alt='';img.src='art/'+(kinds[0]||'journal')+'.webp';
    preview.replaceChildren(img,document.createTextNode(label));
  }
}
