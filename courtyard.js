// Planes use the same 640×360 scene coordinates. Moving subjects have an independent
// alpha silhouette, and background pixels behind them belong to the sky plane.
const manifests={
  school:['sky','stars','moon','clouds','masonry','windows','water','bell','dial','foreground'],
  yard:['architecture','moon','clouds','lamps','water','foreground'],
  cellar:['architecture','lamps','water','foreground']
};
const scenes=new Map();
export function loadScenery(name){
  if(!scenes.has(name))scenes.set(name,Promise.all(manifests[name].map(async key=>{
    const img=new Image();img.src='art/layers/'+name+'/'+key+'.webp';await img.decode();
    return [key,img];
  })).then(Object.fromEntries));
  return scenes.get(name);
}
function halo(c,x,y,r,color,strength){
  c.save();c.globalAlpha=strength;
  const glow=c.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,color);glow.addColorStop(.48,color+'99');glow.addColorStop(1,color+'00');
  c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function moonlight(c,planes,x,y,r,t){
  x+=Math.round(Math.sin(t*.23)*11);y+=Math.round(Math.sin(t*.33)*3);
  halo(c,x,y,r*2.15,'#128dc4',.81+.08*Math.sin(t*.85));
  // Flat bands preserve the original pixel-art halo. The entire glow stays behind the clouds.
  if(r===42){
    c.save();c.globalAlpha=.78+.09*Math.sin(t*.85);
    for(const [radius,color] of [[74,'#153475'],[65,'#07588a'],[55,'#0084b2'],[47,'#08bfd5']]){
      c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    c.restore();
  }
  c.drawImage(planes.moon,x-r,y-r);
  c.save();c.globalCompositeOperation='screen';halo(c,x,y,r*1.12,'#69e7ff',.13+.10*Math.sin(t*.85));c.restore();
}
function water(c,layer,top,t){
  for(let y=top;y<360;y+=2){
    const shift=Math.round(2*Math.sin(y*.57+t*2.7)+Math.sin(t*1.6-y*.22));
    c.drawImage(layer,0,y,640,2,shift,y,640,2);
  }
}
function weather(c,t,rain,top){
  if(rain)for(let i=0;i<34;i++){
    const x=(i*89+650-Math.floor(t*45)%650)%650,y=(i*53+Math.floor(t*132))%360;
    c.strokeStyle=i%4?'#b0c9fb42':'#bcf0ff88';c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+8);c.stroke();
  }
  for(let i=0;i<7;i++){
    const phase=(t*.91+i*.37)%1,x=126+(i*101)%386,y=top+(i*17)%30;
    c.strokeStyle='rgba(164,231,255,'+(.63*(1-phase))+')';c.beginPath();c.ellipse(x,y,2+phase*13,1+phase*2,0,0,Math.PI*2);c.stroke();
  }
}
function school(c,p,t){
  c.drawImage(p.sky,0,0,640,360);
  c.drawImage(p.stars,Math.round(2*Math.sin(t*.13)),0);
  moonlight(c,p,523,48,42,t);
  c.drawImage(p.clouds,Math.round(5*Math.sin(t*.16)),0);
  c.fillStyle='#170e35';
  for(let i=0;i<5;i++){
    const x=Math.round(685-(t*32+i*21+102)%775),y=Math.round(38+Math.sin(t*1.2+i)*6+i*3),wing=Math.round(3*Math.sin(t*8+i));
    c.fillRect(x-1,y,3,2);c.fillRect(x-4,y+wing,3,2);c.fillRect(x+2,y+wing,3,2);
  }
  c.drawImage(p.masonry,0,0);
  for(let bank=0;bank<10;bank++){
    c.globalAlpha=.5+.48*Math.sin(t*(1.12+bank*.03)+bank*2.31);
    c.drawImage(p.windows,bank*64,102,64,195,bank*64,102,64,195);
  }
  c.globalAlpha=1;
  c.save();c.translate(321,102);c.rotate(Math.sin(t*2.7)*.4);c.drawImage(p.bell,-10,-1);c.restore();
  c.drawImage(p.dial,304,60);
  for(const [angle,length,width] of [[t*.36-1.6,12,1.35],[t*.03-2.45,8,2]]){
    c.strokeStyle='#4d2028';c.lineWidth=width;c.beginPath();c.moveTo(321.5,77.5);
    c.lineTo(321.5+length*Math.cos(angle),77.5+length*Math.sin(angle));c.stroke();
  }
  c.fillStyle='#ffb136';c.fillRect(320,76,3,3);
  for(const x of [231,410])halo(c,x,222,16,'#ffaa44',.38+.14*Math.sin(t*2+x));
  water(c,p.water,308,t);c.drawImage(p.foreground,0,0);weather(c,t,true,316);
}
export function paintScenery(c,name,p,t){
  c.save();c.imageSmoothingEnabled=false;c.clearRect(0,0,640,360);
  if(name==='school')school(c,p,t);
  else{
    c.drawImage(p.architecture,0,0);
    if(name==='yard'){moonlight(c,p,573,30,22,t);c.drawImage(p.clouds,Math.round(2*Math.sin(t*.13)),0)}
    c.globalAlpha=.68+.3*Math.sin(t*1.6);c.drawImage(p.lamps,0,0);c.globalAlpha=1;
    water(c,p.water,name==='yard'?245:176,t);
    c.drawImage(p.foreground,0,0);weather(c,t,name==='yard',name==='yard'?289:278);
  }
  c.restore();
}
