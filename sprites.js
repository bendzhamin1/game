// Each 96px cell shares its foot pivot (48,82); the grip follows the drawn hand in each pose.
const grips={
  hero:[[60,63],[58,59],[59,59],[59,63],[70,55],[66,55],[72,53],[65,56],[35,45],[74,50],[67,54],[74,51]],
  athlete:[[62,50],[66,44],[63,48],[60,53],[67,49],[61,54],[61,55],[60,54],[68,57],[72,46],[63,55],[78,57]],
  scholar:[[58,59],[59,51],[58,49],[58,58],[67,49],[67,52],[68,51],[65,51],[54,55],[72,44],[64,48],[64,25]],
  bully:[[59,57],[59,57],[59,58],[59,57],[65,57],[62,55],[63,59],[63,55],[56,49],[72,52],[60,53],[60,40]],
  quiet:[[60,58],[65,45],[65,50],[60,56],[68,51],[63,56],[69,53],[60,55],[68,45],[74,44],[66,51],[75,50]]
};
const images=new Map(),hurtSheets=new Map(),iceSheets=new Map();
export function imageFor(path){
  if(!images.has(path)){
    const image=new Image();image.src='art/'+path+'.webp';images.set(path,image);
  }
  return images.get(path);
}
const itemGrip={
  pencil:[.32,.68],chalk:[.45,.65],nib:[.46,.56],racket:[.16,.85],ball:[.43,.88],
  whistle:[.53,.52],prism:[.40,.83],shards:[.48,.78],dividers:[.27,.28],
  plane:[.32,.72],sling:[.15,.88],red:[.46,.55]
};
export const hues={wad:'#fff5cc',caps:'#fea342',top:'#4eedce',pencil:'#ffcc68',chalk:'#adfdff',nib:'#7dcfff',racket:'#92ffe7',ball:'#ffa144',whistle:'#ffdb6c',prism:'#eaabff',shards:'#b4daff',dividers:'#ffcb7a',plane:'#ffeda7',sling:'#8df496',red:'#ff7383'};
export function idleFrame(time){
  const phase=time%2.6;
  return phase<.74?0:phase<1.38?1:phase<1.55?2:phase<1.95?1:3;
}
export function actorFrame(g){
  if(g.dash || g.castUntil>g.time)return 11;
  if(g.time-g.lastShot<.16)return 9;
  if(!g.ammo && !g.walking)return g.charge<.78?10:8;
  if(g.aiming && g.ammo && g.shot<.10)return 8;
  return g.walking?4+Math.floor(g.stride)%4:idleFrame(g.time);
}
export function drawFigure(c,key,frame,x,y,height,facing=1,weapon='',tilt=0,hurt=0,chill=0){
  const sheet=imageFor('motion/'+key);
  if(!sheet.naturalWidth)return;
  const sx=(frame%4)*96,sy=Math.floor(frame/4)*96,scale=height/67;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale*facing,scale);
  c.drawImage(sheet,sx,sy,96,96,-48,-82,96,96);
  if(chill>0){
    if(!iceSheets.has(key)){
      const buffer=document.createElement('canvas');buffer.width=sheet.width;buffer.height=sheet.height;
      const paint=buffer.getContext('2d');paint.drawImage(sheet,0,0);
      const bitmap=paint.getImageData(0,0,buffer.width,buffer.height),data=bitmap.data;
      for(let i=0;i<data.length;i+=4){
        const light=.30*data[i]+.55*data[i+1]+.15*data[i+2];
        data[i]=light*.65;data[i+1]=60+light*.83;data[i+2]=148+light*.42;
      }
      paint.putImageData(bitmap,0,0);iceSheets.set(key,buffer);
    }
    c.save();c.globalAlpha*=Math.min(1,chill*6);c.drawImage(iceSheets.get(key),sx,sy,96,96,-48,-82,96,96);c.restore();
  }
  if(hurt>0){
    if(!hurtSheets.has(key)){
      const buffer=document.createElement('canvas');buffer.width=sheet.width;buffer.height=sheet.height;
      const paint=buffer.getContext('2d');paint.drawImage(sheet,0,0);paint.globalCompositeOperation='source-atop';
      paint.fillStyle='#ff494b';paint.fillRect(0,0,buffer.width,buffer.height);hurtSheets.set(key,buffer);
    }
    c.save();c.globalAlpha*=Math.min(.88,hurt);c.drawImage(hurtSheets.get(key),sx,sy,96,96,-48,-82,96,96);c.restore();
  }
  if(weapon){
    const hand=grips[key][frame],item=imageFor(weapon);
    if(hand && item.naturalWidth){
      const [xGrip,yGrip]=itemGrip[weapon]||[.4,.7];
      const size=weapon==='ball'||weapon==='prism'?22:weapon==='racket'?36:30;
      const ratio=size/Math.max(item.width,item.height),w=item.width*ratio,h=item.height*ratio;
      c.translate(hand[0]-48,hand[1]-82);
      const reversed=['nib','red','pencil'].includes(weapon)?Math.PI:0;
      c.rotate(tilt+reversed+(frame===8?-.65:frame===10?-.9:frame===9?.78:0));
      c.drawImage(item,-xGrip*w,-yGrip*h,w,h);
      // A finger overlaps the handle so the weapon reads as held instead of floating.
      c.fillStyle='#b06a52';c.fillRect(-2,0,4,2);c.fillStyle='#ffcd94';c.fillRect(-2,-1,3,2);
    }
  }
  c.restore();
}
export function drawProjectile(c,b,weapon,t){
  const icon=weapon.icon,color=hues[icon]||'#fff4b5';
  const travel=Math.hypot(b.x-b.startX,b.y-b.startY);
  const reach=20*Math.max(0,1-travel/85);
  c.save();c.translate(b.x+reach*b.dx,b.y-18+reach*b.dy);c.rotate(Math.atan2(b.dy,b.dx));
  c.strokeStyle=color;c.lineWidth=2;
  c.beginPath();c.moveTo(-14,0);c.lineTo(-2,0);c.stroke();
  if(['ball','plane','prism','shards','chalk','wad','caps','top'].includes(icon)){
    const item=imageFor(icon);
    if(item.naturalWidth){
      c.rotate(icon==='ball'||icon==='shards'?t*10:Math.PI/4);
      const size=icon==='ball'?17:13;c.drawImage(item,-size/2,-size/2,size,size);
    }
  }else if(icon==='whistle'){
    for(let i=0;i<2;i++){c.beginPath();c.arc(-i*5,0,7-i,-.85,.85);c.stroke()}
  }else{
    c.fillStyle=color;c.fillRect(-9,-2,12,4);c.fillStyle='#fff7d9';c.fillRect(2,-1,4,2);
    if(icon==='racket'){c.beginPath();c.moveTo(-6,0);c.lineTo(-13,-4);c.lineTo(-13,4);c.closePath();c.stroke()}
  }
  c.restore();
}
