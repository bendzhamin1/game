// Coordinates are in the original 640 × 360 painting. All layers share its pixel grid.
export function makeCourtyard(image,canvas){
  const c=canvas.getContext('2d');
  const lights=document.createElement('canvas');
  lights.width=640;lights.height=360;
  const mask=lights.getContext('2d');
  mask.drawImage(image,0,0);
  const pixels=mask.getImageData(0,0,640,360);
  for(let y=0;y<360;y++)for(let x=0;x<640;x++){
    const i=4*(y*640+x),r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
    const warm=(y>105&&y<279)||(y>308&&y<354);
    pixels.data[i+3]=warm && r>138 && r>b*1.14 && g>48?Math.min(245,(r-110)*2):0;
  }
  mask.putImageData(pixels,0,0);
  const unlit=document.createElement('canvas');unlit.width=640;unlit.height=360;
  const dim=unlit.getContext('2d');dim.drawImage(lights,0,0);dim.globalCompositeOperation='source-in';dim.fillStyle='#622750';dim.fillRect(0,0,640,360);
  // Paint out just the baked-in hands, retaining the ring, numeral marks and masonry.
  const face=document.createElement('canvas');face.width=face.height=34;
  const f=face.getContext('2d');f.drawImage(image,304,60,34,34,0,0,34,34);
  f.strokeStyle='#ffea69';f.lineWidth=2.8;f.lineCap='round';
  for(const [x,y] of [[7,8],[27,8],[17,4],[20,20]]){
    f.beginPath();f.moveTo(17,17);f.lineTo(x,y);f.stroke();
  }
  // Separate the moving subjects from the painting so their old silhouettes do not show through.
  const background=document.createElement('canvas');background.width=640;background.height=360;
  const back=background.getContext('2d');back.drawImage(image,0,0);
  const moon=document.createElement('canvas');moon.width=164;moon.height=122;
  const mc=moon.getContext('2d'),sky=back.getImageData(444,0,164,122),disc=mc.createImageData(164,122);
  for(let y=0;y<122;y++)for(let x=0;x<164;x++){
    const i=4*(y*164+x),r=sky.data[i],g=sky.data[i+1],b=sky.data[i+2];
    const radius=Math.hypot(x-81,y-48);
    if(radius>79 || (radius>47 && (g<22||b<g*.85||r>g*1.35)))continue;
    disc.data.set([r,g,b,255],i);sky.data.set([11,4,43,255],i);
  }
  back.putImageData(sky,444,0);mc.putImageData(disc,0,0);
  const bell=document.createElement('canvas');bell.width=20;bell.height=23;
  const bc=bell.getContext('2d'),metal=back.getImageData(311,101,20,23);
  for(let y=0;y<23;y++)for(let x=0;x<20;x++){
    const i=4*(y*20+x);
    if(Math.abs(x-10)>(y<5?2:y<14?4:8)||metal.data[i]<48||metal.data[i+2]>metal.data[i]*1.3){metal.data[i+3]=0;continue}
    back.fillStyle=y<15?'#220d33':'#160a32';back.fillRect(x+311,y+101,1,1);
  }
  bc.putImageData(metal,0,0);
  const banks=[[43,79],[122,69],[193,66],[269,40],[310,26],[340,42],[386,66],[454,53],[519,64]];
  function halo(x,y,r,rgb,alpha){
    const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'rgba('+rgb+','+alpha+')');glow.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
  }
  return function paint(t){
    c.imageSmoothingEnabled=false;c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(background,0,0);
    const mx=Math.round(12*Math.sin(t*.34)),my=Math.round(4*Math.sin(t*.5));
    c.drawImage(moon,444+mx,my);
    c.save();c.translate(321,102);c.rotate(Math.sin(t*2.7)*.4);c.drawImage(bell,-10,-1);c.restore();
    const tide=(Math.sin(t*.85)+1)/2;
    // A one-pixel displacement refracts the actual painted reflections in the courtyard.
    for(let y=310;y<353;y+=2){
      const edge=78+Math.max(0,y-323)*.8;
      const shift=Math.round(4*Math.sin(y*.57+t*2.7)+2*Math.sin(t*1.6-y*.22));
      c.drawImage(image,edge,y,640-2*edge,2,edge+shift,y,640-2*edge,2);
    }
    c.globalCompositeOperation='screen';
    for(let i=0;i<banks.length;i++){
      const [x,w]=banks[i],pulse=.5+.5*Math.tanh(2.2*Math.sin(t*(1.12+i*.035)+i*2.31));
      c.globalCompositeOperation='source-over';c.globalAlpha=(1-pulse)*.89;c.drawImage(unlit,x,105,w,177,x,105,w,177);
      c.globalCompositeOperation='screen';c.globalAlpha=pulse;c.drawImage(lights,x,105,w,177,x,105,w,177);
      c.globalAlpha=.3+pulse*.5;c.drawImage(lights,x,308,w,47,x,308,w,47);
    }
    c.globalAlpha=1;
    halo(525+mx,49+my,71,'67,217,255',.24+.32*tide);
    halo(525+mx,49+my,46,'163,248,255',.10+.23*tide);
    for(const x of [231,410])halo(x,222,16,'255,172,46',.36+.2*Math.sin(t*2+x));
    for(let i=0;i<18;i++){
      const x=125+(i*83)%395,y=314+(i*17)%32;
      c.globalAlpha=(.5+.5*Math.sin(t*2.1+i*3.1))*.72;
      c.fillStyle=i%3?'#ffc57d':'#65eaff';c.fillRect(x+Math.round(2*Math.sin(t+i)),y,3+(i%7),1);
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(face,304,60);
    for(const [angle,length,width] of [[t*.36-1.6,12,1.35],[t*.03-2.45,8,2]]){
      c.strokeStyle='#4d2028';c.lineWidth=width;c.beginPath();c.moveTo(321.5,77.5);
      c.lineTo(321.5+length*Math.cos(angle),77.5+length*Math.sin(angle));c.stroke();
    }
    c.fillStyle='#ffb136';c.fillRect(320,76,3,3);
    // A small flock crosses the moon; roof lights and ripples are visible even on a phone.
    c.fillStyle='#170e35';
    for(let i=0;i<5;i++){
      const x=Math.round(685-(t*32+i*21+102)%775),y=Math.round(38+Math.sin(t*1.2+i)*6+i*3);
      const wing=Math.round(3*Math.sin(t*8+i));
      c.fillRect(x-1,y,3,2);c.fillRect(x-4,y+wing,3,2);c.fillRect(x+2,y+wing,3,2);
    }
    for(let i=0;i<34;i++){
      const x=(i*89+650-Math.floor(t*45)%650)%650,y=(i*53+Math.floor(t*132))%360;
      c.strokeStyle=i%4?'#b0c9fb42':'#bcf0ff88';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+8);c.stroke();
    }
    for(let i=0;i<7;i++){
      const phase=(t*.91+i*.37)%1,x=126+(i*101)%386,y=316+(i*17)%30;
      c.strokeStyle='rgba(164,231,255,'+(.78*(1-phase))+')';c.beginPath();c.ellipse(x,y,2+phase*13,1+phase*2,0,0,Math.PI*2);c.stroke();
    }
  };
}
