import {inventory} from './items.js?v=423ea9d0b842';
import {cases} from './campaign.js?v=3b3f42904e56';
const craftable=['badge','watch'];
const pool=['vest','coil',...craftable];
export function openCase(save,kind,random=Math.random){
  const box=cases[kind];
  if(!box||!(save.cases[kind]>0))return null;
  save.cases[kind]--;
  const tokens=box.tokens+Math.floor(random()*2);
  save.tokens+=tokens;
  const rewards=[{icon:'tokens',text:'Жетоны ×'+tokens}];
  for(let i=0;i<box.rolls;i++){
    const roll=random();
    if(roll<.4){save.parts+=2;rewards.push({icon:'parts',text:'Детали ×2'})}
    else if(roll<.75){save.patches+=2;rewards.push({icon:'patch',text:'Нашивки ×2'})}
    else{
      const id=pool[Math.floor(random()*pool.length)];
      if(save.owned.includes(id)){save.parts+=3;rewards.push({icon:'parts',text:inventory[id].name+' · повтор → 3 детали'})}
      else{save.owned.push(id);rewards.push({icon:inventory[id].icon,text:inventory[id].name})}
    }
  }
  save.lastDrop={box:box.name,rewards};return save.lastDrop;
}
export function craft(save,id){
  if(!craftable.includes(id)||save.owned.includes(id)||save.parts<4||save.tokens<2)return false;
  save.parts-=4;save.tokens-=2;save.owned.push(id);return true;
}
function icon(name){const img=document.createElement('img');img.src='art/'+name+'.webp';img.alt='';return img}
export function showWorkshop(save){
  const shelf=document.getElementById('case-shelf');
  shelf.replaceChildren(...Object.entries(cases).map(([id,box])=>{
    const button=document.createElement('button'),name=document.createElement('strong'),detail=document.createElement('small');
    button.dataset.open=id;button.disabled=!save.cases[id];name.textContent=box.name+' ×'+save.cases[id];
    detail.textContent='Открыть · '+box.tokens+'–'+(box.tokens+1)+' жет. + '+box.rolls+(box.rolls===1?' находка':' находки');
    button.append(icon(box.icon),name,detail);return button;
  }));
  document.getElementById('materials').textContent=save.tokens+' жет. · '+save.parts+' дет.';
  document.getElementById('craft-list').replaceChildren(...craftable.map(id=>{
    const item=inventory[id],b=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
    b.dataset.craft=id;b.disabled=save.owned.includes(id)||save.tokens<2||save.parts<4;
    text.textContent=item.name;sub.textContent=save.owned.includes(id)?'В коллекции':'Собрать · 4 дет. + 2 жет.';
    b.title=item.detail;b.append(icon(item.icon),text,sub);return b;
  }));
  const drop=document.getElementById('case-drop');drop.replaceChildren();
  if(save.lastDrop){
    const heading=document.createElement('strong');heading.textContent=save.lastDrop.box+' · получено';drop.append(heading);
    for(const reward of save.lastDrop.rewards){const entry=document.createElement('span');entry.append(icon(reward.icon),reward.text);drop.append(entry)}
  }
}
