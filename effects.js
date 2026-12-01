import {drawFigure} from './sprites.js?v=15e9e17c865b';

const tau=Math.PI*2;
export function burst(g,kind,x,y,r,color,duration){
  g.effects.push({kind,x,y,r,color,duration,life:duration});
}
function circle(c,x,y,r){
  c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
}
export function drawEffect(c,f,t,reduced){
  c.save();
  const p=Math.max(0,Math.min(1,1-f.life/(f.duration||.4))),ease=1-(1-p)**2;
  c.strokeStyle=f.color;c.fillStyle=f.color;c.lineWidth=2;
  if(f.kind==='trail'){
    c.globalAlpha=(reduced?.14:.44)*(1-p);
    drawFigure(c,'athlete',11,f.x,f.y+6,53,f.facing,f.weapon);
  }else if(f.kind==='pulse'){
    const r=Math.max(2,f.r*ease);c.globalAlpha=(1-p)*(reduced?.48:.93);
    c.lineWidth=8*(1-p)+1;circle(c,f.x,f.y,r);
    c.strokeStyle='#e2ffff';c.lineWidth=2;circle(c,f.x,f.y,Math.max(1,r-4));
    if(p>.12)circle(c,f.x,f.y,Math.max(1,(p-.12)*f.r*.88));
    for(let i=0;i<12;i++){
      const a=i*tau/12;c.fillRect(f.x+Math.cos(a)*(r+5),f.y+Math.sin(a)*(r+5),4,3);
    }
  }else if(f.kind==='stomp'){
    c.translate(f.x,f.y);c.scale(1,.63);c.globalAlpha=1-p;
    c.lineWidth=5*(1-p)+1;circle(c,0,0,6+ease*f.r);
    for(let i=0;i<9;i++){
      c.rotate(tau/9);c.beginPath();c.moveTo(6,0);c.lineTo(ease*f.r*.38,5);
      c.lineTo(ease*f.r*.63,-4);c.lineTo(ease*f.r,1);c.stroke();
    }
  }else if(f.kind==='plan'){
    c.translate(f.x,f.y);c.rotate(-p*.8);c.globalAlpha=(1-p)*.85;
    const r=14+ease*f.r;circle(c,0,0,r);
    for(let i=0;i<12;i++){c.rotate(tau/12);c.fillRect(-1,-r,2,i%3?5:10)}
    c.rotate(p*3);c.fillRect(-1,-r*.63,2,r*.63);c.rotate(1.6);c.fillRect(-1,-r*.37,2,r*.37);
  }else if(f.kind==='paper'){
    c.globalAlpha=1-p;
    for(let i=0;i<7;i++){
      const a=i*2.4,r=ease*f.r;
      c.save();c.translate(f.x+Math.cos(a)*r,f.y-14+Math.sin(a)*r*.58-p*12);
      c.rotate(a+p*3);c.fillStyle=i%2?'#e1ccff':'#9585c8';c.fillRect(-3,-5,6,9);
      c.fillStyle='#504466';c.fillRect(-2,-2,4,1);c.restore();
    }
  }else if(f.kind==='dust'||f.kind==='shatter'||f.kind==='impact'){
    c.globalAlpha=1-p;
    for(let i=0;i<(f.kind==='impact'?4:7);i++){
      const a=i*2.4+f.x,r=(.2+ease)*f.r;
      c.fillRect(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r*.72-6*p,Math.max(2,5*(1-p)),3);
    }
  }else if(f.r){
    c.globalAlpha=Math.min(1,f.life*5);circle(c,f.x,f.y,Math.max(1,f.r*(.28+ease*.72)));
  }else{
    c.globalAlpha=Math.min(1,f.life*5);c.beginPath();c.moveTo(f.x,f.y);
    for(let i=1;i<5;i++){
      const q=i/5,wobble=Math.sin(i*17+Math.floor(t*22))*7;
      c.lineTo(f.x+(f.ex-f.x)*q+wobble,f.y+(f.ey-f.y)*q-wobble);
    }
    c.lineTo(f.ex,f.ey);c.stroke();
  }
  c.restore();
}
