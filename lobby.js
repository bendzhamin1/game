import {loadScenery,paintScenery} from './courtyard.js?v=e917ee83f6b0';
import {drawFigure,idleFrame,imageFor} from './sprites.js?v=15e9e17c865b';
// Keep the scenery independent of the battle clock and the gameplay RNG.
const facade=document.querySelector('.facade'),layer=document.querySelector('.facade-light');
const lobby=document.getElementById('map'),stack=lobby.querySelector('.lobby-stack');
const courtyard=lobby.querySelector('.courtyard-hero'),portrait=document.getElementById('hero-portrait');
const preference=matchMedia('(prefers-reduced-motion: reduce)'),motion=document.getElementById('motion');
let stopped=preference.matches,paint,sceneTime=0,lastPaint=-1,previousModel='',modelTime=0,stillFrame='';
function motionLabel(){
  const label=stopped?'Включить анимацию меню':'Остановить анимацию меню';
  motion.title=label;motion.setAttribute('aria-label',label);motion.textContent='';motion.dataset.paused=String(stopped);
  lobby.dataset.still=String(stopped);
}
motion.onclick=()=>{stopped=!stopped;motionLabel()};
preference.addEventListener('change',()=>{stopped=preference.matches;motionLabel()});motionLabel();
let sceneryVersion=0;
async function prepare(){
  const version=++sceneryVersion,c=layer.getContext('2d'),src=facade.getAttribute('src');
  const name=src.includes('yard')?'yard':src.includes('cellar')?'cellar':'school';
  paint=null;c.clearRect(0,0,640,360);
  try{
    const planes=await loadScenery(name);
    if(version!==sceneryVersion||src!==facade.getAttribute('src'))return;
    paint=t=>paintScenery(c,name,planes,t);stillFrame='';paint(0);
  }catch{ /* The original poster remains visible if a layer cannot be downloaded. */ }
}
facade.addEventListener('load',prepare);if(facade.complete&&facade.naturalWidth)prepare();
function figure(canvas,preview,time){
  const key=canvas.dataset.character,weapon=canvas.dataset.weapon;if(!key)return;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
  const phase=time%7.8;
  let frame=idleFrame(time);
  if(preview && !stopped){
    if(phase<.26)frame=8;
    else if(phase<.55)frame=9;
    else if(phase<.95)frame=10;
    else if(phase>4 && phase<5.55)frame=4+Math.floor((phase-4)*8)%4;
  }
  c.fillStyle=preview?'#17193266':'#141329a8';c.beginPath();c.ellipse(57,86,24,4,0,0,Math.PI*2);c.fill();
  drawFigure(c,key,frame,56,86,75,1,weapon);
}
function tickLobby(now){
  if(document.hidden||lobby.hidden){lastPaint=-1;return}
  if(lastPaint>=0&&now-lastPaint<1000/16)return;
  const dt=lastPaint<0?0:Math.min(.15,(now-lastPaint)/1000);lastPaint=now;
  if(!stopped)sceneTime+=dt;
  const page=stack.dataset.page;
  if(stopped){
    const actor=page==='chapter'?courtyard:portrait;
    if(actor.dataset.character){
      const loaded=imageFor('motion/'+actor.dataset.character).naturalWidth && (!actor.dataset.weapon||imageFor(actor.dataset.weapon).naturalWidth);
      const signature=[page,actor.dataset.character,actor.dataset.weapon,loaded,!!paint].join('/');
      if(signature===stillFrame)return;
      stillFrame=signature;
    }
  }else stillFrame='';
  if(page==='chapter'){
    if(paint)paint(sceneTime);
    figure(courtyard,false,sceneTime);
  }else if(page==='equipment'){
    const model=portrait.dataset.character+'/'+portrait.dataset.weapon;
    if(model!==previousModel){modelTime=0;previousModel=model}
    if(!stopped)modelTime+=dt;
    figure(portrait,true,modelTime);
  }
}
function frame(now){tickLobby(now);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
const tabs=[...document.querySelectorAll('.tab-rail [role="tab"]')];
function selectTab(tab){
  for(const item of tabs){
    const selected=item===tab;
    item.setAttribute('aria-selected',String(selected));
    item.tabIndex=selected?0:-1;
    document.getElementById(item.getAttribute('aria-controls')).hidden=!selected;
  }
  document.querySelector('.lobby-stack').dataset.page=tab.id.split('-')[0];
}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>selectTab(tab);
  tab.onkeydown=e=>{
    const index={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(index===undefined)return;
    e.preventDefault();selectTab(tabs[index]);tabs[index].focus();
  };
});
