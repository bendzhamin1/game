import {rarities} from './items.js?v=ba4aebf13137';

// The caller commits the reward before the show. Skipping and closing only change the presentation.
export function celebrate({chest,kicker,title,desc='',rewards=[],done,options=[],reveal}){
  const dialog=document.getElementById('celebration'),find=selector=>dialog.querySelector(selector);
  const result=find('.reward-result'),skip=find('.skip-reveal'),actions=find('#reward-actions');
  const rarity=Object.keys(rarities).reverse().find(key=>rewards.some(r=>r.rarity===key));
  dialog.style.setProperty('--prize-color',rarities[rarity]?.color||(chest?'#80daff':'#ffce64'));
  dialog.dataset.kind=chest?'case':'victory';
  if(chest)dialog.style.setProperty('--chest','url("art/'+chest+'.webp")');
  find('#celebrate-kicker').textContent=kicker;find('#celebrate-title').textContent=title;
  find('#celebrate-desc').textContent=desc;find('#celebrate-desc').hidden=!desc;
  find('#reward-list').replaceChildren(...rewards.map(reward=>{
    const row=document.createElement('li'),icon=document.createElement('img'),name=document.createElement('strong');
    icon.src='art/'+reward.icon+'.webp';icon.alt='';name.textContent=reward.text;
    row.append(icon,name);
    if(reward.rarity){
      const grade=rarities[reward.rarity],tag=document.createElement('small');
      row.dataset.rarity=reward.rarity;row.style.setProperty('--tint',grade.color);
      tag.textContent=grade.name;row.append(tag);
    }
    return row;
  }));
  const fireworks=find('.fireworks');fireworks.replaceChildren();
  const colors=['#ffc16b','#7ff7db','#ff99cb','#89baff','#d6a5ff'];
  for(const [i,[x,y]] of [[16,31],[82,21],[70,72],[23,77],[48,16]].entries()){
    const shell=document.createElement('span');
    shell.style.left=x+'%';shell.style.top=y+'%';shell.style.color=colors[i];
    shell.style.setProperty('--delay',(i*.18)+'s');
    for(let n=0;n<16;n++){
      const spark=document.createElement('i'),angle=n*Math.PI/8,radius= n%2?54:87;
      spark.style.setProperty('--dx',Math.round(Math.cos(angle)*radius)+'px');
      spark.style.setProperty('--dy',Math.round(Math.sin(angle)*radius)+'px');
      shell.append(spark);
    }
    fireworks.append(shell);
  }
  let timer;
  function finish(fn){
    clearTimeout(timer);
    dialog.close();fn();
  }
  const main=document.createElement('button');main.className='gold';main.textContent='Готово';
  main.onclick=()=>finish(done);actions.replaceChildren(main);
  for(const [label,fn] of options){
    const button=document.createElement('button');button.textContent=label;
    button.onclick=()=>finish(fn);actions.append(button);
  }
  function displayRewards(){
    clearTimeout(timer);dialog.dataset.phase='rewards';
    result.hidden=false;skip.hidden=true;main.focus();
    if(chest)reveal?.();
  }
  const animate=chest&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  dialog.dataset.phase=animate?'opening':'rewards';
  result.hidden=!!animate;skip.hidden=!animate;
  dialog.showModal();
  if(animate){skip.focus();timer=setTimeout(displayRewards,2050)}
  else displayRewards();
  skip.onclick=displayRewards;
  dialog.oncancel=event=>{
    event.preventDefault();
    if(dialog.dataset.phase==='opening')displayRewards();else finish(done);
  };
}
