// Keep the scenery independent of the battle clock and the gameplay RNG.
const stars=document.querySelector('.stars');
for(let i=0;i<60;i++){
  const star=document.createElement('i');
  star.style.left=((i*67.4+7)%100)+'%';
  star.style.top=((i*i*1.91+i*5.9)%92)+'%';
  star.style.setProperty('--delay',-(i%11)*.73+'s');
  if(i%7===0)star.className='bright';
  stars.append(star);
}
const moon=document.querySelector('#moon').getContext('2d');
for(let y=0;y<28;y++)for(let x=0;x<28;x++){
  const d=Math.hypot(x-13.5,y-13.5);
  if(d>13.2)continue;
  let color=d>12.1?'#83cbff':x+y<29?'#fff8d2':'#bdebf7';
  if([[8,9,2.6],[16,6,1.5],[18,18,3.6],[7,17,1.5]].some(([a,b,r])=>Math.hypot(x-a,y-b)<r))color='#a1d1ec';
  moon.fillStyle=color;moon.fillRect(x,y,1,1);
}
for(const name of ['equipment','route']){
  const panel=document.getElementById(name+'-panel');
  document.getElementById(name+'-open').onclick=()=>panel.showModal();
  panel.querySelector('.dismiss').onclick=()=>panel.close();
  panel.addEventListener('click',event=>{
    if(event.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)panel.close();
  });
}
