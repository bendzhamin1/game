// Keep the scenery independent of the battle clock and the gameplay RNG.
const stars=document.querySelector('.stars');
for(let i=0;i<22;i++){
  const star=document.createElement('i');
  star.style.left=((i*67.4+7)%100)+'%';
  star.style.top=((i*i*1.91+i*5.9)%92)+'%';
  star.style.setProperty('--delay',-(i%11)*.73+'s');
  if(i%7===0)star.className='bright';
  stars.append(star);
}
// Match the lights to the painted panes and moon in the original chapter artwork.
const facade=document.querySelector('.facade');
function paintLights(){
  const layer=document.querySelector('.facade-light');
  const c=layer.getContext('2d');c.drawImage(facade,0,0,layer.width,layer.height);
  const pixels=c.getImageData(0,0,layer.width,layer.height);
  for(let i=0;i<pixels.data.length;i+=4){
    const x=(i/4)%layer.width, y=Math.floor(i/4/layer.width);
    const [r,g,b]=pixels.data.subarray(i,i+3);
    const windowLight=y>115&&y<265&&r>174&&g>70&&r>b*1.4;
    const moonLight=x>512&&y<102&&g>165&&b>165;
    pixels.data[i+3]=windowLight?125:moonLight?85:0;
  }
  c.putImageData(pixels,0,0);
}
if(facade.complete&&facade.naturalWidth)paintLights();else facade.addEventListener('load',paintLights,{once:true});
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
