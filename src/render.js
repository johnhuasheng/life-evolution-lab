/* ============================================================
   渲染：全部素材程序化绘制。只读取模拟状态，不影响模拟结果。
   ============================================================ */
const rgb=(r,g,b)=>(255<<24|clamp(b,0,255)<<16|clamp(g,0,255)<<8|clamp(r,0,255))>>>0;
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const DRYBED=8;

/* ---------- 地表：每个像素存一个调色板编号，季节变化只需换调色板 ---------- */
const Ground={
  pix:new Uint8Array(PW*PH),snowT:new Uint8Array(PW*PH),lut:new Uint32Array(128),strips:[],key:'',row:0,todo:false,tex:null,wh:null,slope:null,
  init(){for(let k=0;k<PH/32;k++){const c=mk(PW,32);this.strips.push({c,x:c.getContext('2d')})}this.buf=this.strips[0].x.createImageData(PW,32);this.b32=new Uint32Array(this.buf.data.buffer);
    const n=256,t=new Float32Array(n*n),wn=new Uint8Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,a=.5,s=16;for(let o=0;o<4;o++){const f=n/s,xi=x/s|0,yi=y/s|0;let u=x/s-xi,w=y/s-yi;u=u*u*(3-2*u);w=w*w*(3-2*w);const H=(p,q)=>hash2(p%f,q%f,o+3);
        v+=a*lerp(lerp(H(xi,yi),H(xi+1,yi),u),lerp(H(xi,yi+1),H(xi+1,yi+1),u),w);a*=.55;s>>=1}t[y*n+x]=v/1.03;wn[y*n+x]=hash2(x,y,99)*256}
    this.tex=t;this.wh=wn},
  build(w){const s=this.slope=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=w.elev[Math.max(0,y-1)*W+Math.max(0,x-1)],b=w.elev[Math.min(H-1,y+1)*W+Math.min(W-1,x+1)];s[y*W+x]=(b-a)*22}
    this.index(w,0,0,PW,PH);this.key='';this.palette(w);for(let r=0;r<PH;r+=32)this.paintRow(r)},
  index(w,x0,y0,x1,y1){const tex=this.tex,wh=this.wh,pix=this.pix,st=this.snowT,bi=w.biome,dry=w.dry,sl=this.slope,sc=new Float32Array(9);
    for(let y=y0;y<y1;y++){const fy=y/T-.5,yi=Math.floor(fy),v=fy-yi,ya=Math.max(0,yi)*W,yb=Math.min(H-1,yi+1)*W;
      for(let x=x0;x<x1;x++){const fx=x/T-.5,xi=Math.floor(fx),u=fx-xi,xa=Math.max(0,xi),xb=Math.min(W-1,xi+1);
        const i0=ya+xa,i1=ya+xb,i2=yb+xa,i3=yb+xb,b0=dry[i0]?8:bi[i0],b1=dry[i1]?8:bi[i1],b2=dry[i2]?8:bi[i2],b3=dry[i3]?8:bi[i3];
        const n1=tex[(y&255)*256+(x&255)],n2=tex[((y*3+77)&255)*256+((x*3+31)&255)],h=wh[((y*7+x*3)&255)*256+((x*5+(y>>3))&255)]/255;
        const w0=(1-u)*(1-v),w1=u*(1-v),w2=(1-u)*v,w3=u*v;let b=b0,wat=0,deep=0;
        if(b0!==b1||b0!==b2||b0!==b3){sc.fill(0);sc[b0]+=w0;sc[b1]+=w1;sc[b2]+=w2;sc[b3]+=w3;deep=sc[0];wat=sc[0]+sc[1]+(n1-.5)*.8;
          if(wat>.5)b=1;else{let m=-1;for(let k=2;k<9;k++)if(sc[k]>0){const q=sc[k]+(tex[((y+k*37)&255)*256+((x+k*61)&255)]-.5)*1.5+(h-.5)*.16;if(q>m){m=q;b=k}}}}
        else if(b0<2){wat=1;deep=b0===0?1:0}
        const slp=(sl[i0]*w0+sl[i1]*w1+sl[i2]*w2+sl[i3]*w3),i=y*PW+x;let p,s;
        if(b<2){const d=deep+(n1-.5)*1.5+(n2-.5)*.5;if(wat<.57&&wat>0&&h>.25)p=64;else if(d>.62)p=56+(n2>.56?1:0)+(n1>.6?1:0);else p=60+(n2>.55?1:0)+(wat<.72?2:0)-(wat<.72&&n2>.55?1:0);st[i]=255}
        else{
          s=3.4+(n1-.5)*5+(n2-.5)*2.6+(h-.5)*1.3+slp*(b===5?1.5:.5);
          if(b===2){if(h>.962)s+=2;else if(h<.03)s-=2}
          else if(b===3)s+=(n2-.5)*3;
          else if(b===4)s+=Math.sin(x*.16+y*.5+n1*13)*1.25;
          else if(b===5){const c=Math.abs(n2-.5);s+=(c<.03?-2.4:0)+(n1>.62?1.4:0)}
          else if(b===7)s+=(h-.5)*2.4;
          else if(b===8)s+=Math.abs(tex[((y*2)&255)*256+((x*2+9)&255)]-.5)<.035?-2.6:0;
          if(w.ash[i0]>120&&w.ash[i3]>120&&b!==4)s-=2.6;
          s=clamp(Math.round(s),0,7);p=(b-2)*8+s;
          if(b===6&&n2>.62)p=72+(n2>.67?1:0);
          else if(b===2&&n1>.56&&h>.93)p=68+((x*13+y*7>>3)&3);
          if(wat>.27&&b!==5)p=65+(h>.5?1:0);
          st[i]=clamp((tex[((y+90)&255)*256+((x+40)&255)]*200+h*44+(b===5?-70:0)+(b===4?70:0)+(b===6?25:0)),1,254)}
        pix[i]=p}}},
  palette(w){const e=w.env,sp=w.day/DPS,si=Math.floor(sp)%4,f=clamp(((sp%1)-.72)/.28,0,1);
    const dry=clamp((.3-e.moist)/.3,0,1),k=[si,Math.round(f*14),Math.round(e.snow*26),Math.round(dry*8),+e.frozen,Math.round(e.dust*5)].join();
    if(k===this.key)return false;this.key=k;this.snow=Math.round(e.snow*26)/26;const L=this.lut,A=GROUND[si],C=GROUND[(si+1)%4],dst=c=>mixc(c,[120,108,98],e.dust*.45);
    const shades=(c,o,n,lo,hi)=>{for(let q=0;q<n;q++){const t=q/(n-1),m=lo+(hi-lo)*t,d=dst(c);L[o+q]=rgb(d[0]*m+(t-.5)*10,d[1]*m+(t-.5)*7,d[2]*m-(t-.5)*13)}};
    for(let b=2;b<8;b++){let c=mixc(A[b],C[b],f);if(b!==4&&b!==5&&b!==7)c=mixc(c,[198,170,106],dry*(b===2?.62:.38));shades(c,(b-2)*8,8,b===5?.66:.8,b===5?1.2:1.17)}
    shades([146,120,88],48,8,.76,1.14);
    let dw=mixc(A[0],C[0],f),sw=mixc(A[1],C[1],f);if(e.frozen){dw=[158,192,214];sw=[186,212,226]}
    L[56]=rgb(...dst(dw));L[57]=rgb(...dst(mixc(dw,sw,.22)));L[58]=rgb(...dst(mixc(dw,sw,.42)));L[59]=L[58];
    L[60]=rgb(...dst(sw));L[61]=rgb(...dst(mixc(sw,[160,214,220],.16)));L[62]=rgb(...dst(mixc(sw,[160,214,220],.3)));L[63]=L[62];
    L[64]=rgb(...dst(mixc(sw,[236,248,246],.62)));const sand=mixc([206,184,132],[182,178,170],e.snow);L[65]=rgb(...dst(sand));L[66]=rgb(...dst(sand.map(v=>v*.92)));
    const bloom=si===0?1-f*.5:si===1?.5*(1-f):si===3?f*.6:0,g=mixc(A[2],C[2],f),fl=[[246,238,244],[246,206,86],[232,142,176],[168,148,226]];for(let q=0;q<4;q++)L[68+q]=rgb(...dst(mixc(g,fl[q],bloom*(1-dry))));
    L[72]=rgb(...dst(mixc([70,98,84],[110,100,78],dry)));L[73]=rgb(...dst(mixc([60,94,92],[100,92,74],dry)));
    shades(SNOW,80,8,.86,1.03);return true},
  paintRow(y0){const o=this.b32,p=this.pix,st=this.snowT,L=this.lut,s=Math.floor((this.snow||0)*255),y1=Math.min(PH,y0+32);let k=0;
    for(let i=y0*PW,e=y1*PW;i<e;i++){const q=p[i];o[k++]=st[i]<s?L[80+(q&7)]:L[q]}
    this.strips[y0>>5].x.putImageData(this.buf,0,0)},
  mini(x,w,h){const k=h/this.strips.length;this.strips.forEach((s,i)=>x.drawImage(s.c,0,i*k,w,k+.5))},
  update(w){
    if(w.dirty.length){const D=w.dirty;w.dirty=[];let x0=W,y0=H,x1=0,y1=0;for(const i of D){const x=i%W,y=i/W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      const rows=new Set();
      if((x1-x0+3)*(y1-y0+3)<D.length*12+40){this.index(w,Math.max(0,x0-1)*T,Math.max(0,y0-1)*T,Math.min(W,x1+2)*T,Math.min(H,y1+2)*T);for(let r=Math.max(0,(y0-1)*T)>>5;r<=Math.min(PH-1,(y1+2)*T)>>5;r++)rows.add(r)}
      else for(const i of D){const x=i%W,y=i/W|0;this.index(w,Math.max(0,x-1)*T,Math.max(0,y-1)*T,Math.min(W,x+2)*T,Math.min(H,y+2)*T);rows.add(Math.max(0,(y-1)*T)>>5);rows.add(Math.min(PH-1,(y+2)*T-1)>>5)}
      for(const r of rows)if(r*32<PH)this.paintRow(r*32);return true}
    if(!this.todo&&this.palette(w)){this.todo=true;this.row=0}
    if(this.todo){for(let k=0;k<3&&this.row<PH;k++,this.row+=32)this.paintRow(this.row);if(this.row>=PH)this.todo=false}
    return false}
};

/* ---------- 像素画笔 ---------- */
class Px{
  constructor(w,h){this.w=w;this.h=h;this.d=new Uint32Array(w*h)}
  p(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=rgb(c[0],c[1],c[2])}
  r(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.p(x+i,y+j,c)}
  l(x0,y0,x1,y1,c,t=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;for(let k=0;k<t;k++)this.p(x+k,y,c)}}
  /* 带上亮下暗体积感的椭圆 */
  e(cx,cy,rx,ry,c,o={}){for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const u=(x-cx)/(rx+.35),v=(y-cy)/(ry+.35);if(u*u+v*v>1)continue;
      let q=c;const t=v-u*.15;if(o.flat);else if(t<-.42)q=c.map(k=>k*1.17+8);else if(t>.42)q=o.belly||c.map(k=>k*.76);this.p(x,y,q)}}
  outline(k=.34){const s=this.d.slice(),w=this.w,h=this.h;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(s[y*w+x])continue;const n=(y<h-1&&s[(y+1)*w+x])||(x>0&&s[y*w+x-1])||(x<w-1&&s[y*w+x+1])||(y>0&&s[(y-1)*w+x]);
      if(n)this.d[y*w+x]=rgb((n&255)*k,(n>>8&255)*k,(n>>16&255)*k*1.12)}return this}
  canvas(){const c=mk(this.w,this.h),x=c.getContext('2d'),i=x.createImageData(this.w,this.h);new Uint32Array(i.data.buffer).set(this.d);x.putImageData(i,0,0);return c}
}

/* ---------- 动物：侧 / 正 / 背三个朝向，行走、奔跑、低头、趴卧 ---------- */
const CELL_W=40,CELL_H=34,GX=19,GY=28;
function paintRabbit(o){
  const P=new Px(CELL_W,CELL_H),{q,c,view,pose,f}=o,dk=c.map(v=>v*.7),lt=c.map(v=>v*1.16+12),w=[246,242,232],z=q>1?1:0,mv=pose===3||(pose===0&&f<4),ph=f&3,up=mv?[0,2,3,1][ph]:0,st=mv?[0,1,2,1][ph]:0,g=GY-up;
  if(view===0){const L=5+z+st;P.e(GX,g-3,L/2+.4,2.3+z*.4-(mv?st*.2:0),c,{belly:mixc(c,w,.5)});P.r(GX-L/2-1.6,g-4,2,2,w);
    P.l(GX-L/2+.6,g-1,GX-L/2+(mv&&ph===2?-1.6:1.8),GY-1-(up>1?1:0),dk,2);P.p(GX+L/2-.6,g-1,dk);P.p(GX+L/2+(mv&&ph===2?1.4:-.4),GY-1-(up>1?1:0),dk);
    const hx=GX+L/2+1.4,hy=pose===1?g-2.2:g-5.2;P.e(hx,hy,1.9,1.7,c);P.p(hx+.7,hy-.4,[24,20,24]);P.p(hx+2,hy+.3,[222,150,150]);
    if(pose===3||pose===2)P.l(hx-1.6,hy-1.6,hx-4.4,hy-2.6,lt,1),P.l(hx-1.4,hy-.8,hx-4,hy-1.6,dk,1);else{const e=o.ear?1.6:0;P.l(hx-.6,hy-2,hx-1.4,hy-5.4-z-e,lt,1);P.l(hx+.6,hy-2,hx+.6,hy-5.2-z-e,dk,1)}
  }else{const b=view===2;P.e(GX,g-3,2.6+z*.4,2.8,c,{belly:b?null:mixc(c,w,.6)});if(b)P.r(GX-1,g-3,2,2,w);P.p(GX-2,GY-1,dk);P.p(GX+2,GY-1,dk);const hy=g-6;P.e(GX,hy,2,1.8,c);P.l(GX-1,hy-2,GX-1.4,hy-5.4,lt,1);P.l(GX+1,hy-2,GX+1.4,hy-5.4,lt,1);if(!b){P.p(GX-1,hy,[24,20,24]);P.p(GX+1,hy,[24,20,24]);P.p(GX,hy+1,[222,150,150])}}
  return P.outline(.36)}
function paintBear(o){
  const P=new Px(CELL_W,CELL_H),{q,c,view,pose,f}=o,dk=c.map(v=>v*.66),lt=c.map(v=>v*1.2+12),mz=mixc(c,[214,176,130],.6),mv=pose===3||(pose===0&&f<4),ph=f&3,A1=mv?[2,0,-2,0][ph]:0,la=mv&&ph===3?1:0,lb=mv&&ph===1?1:0,L=11+q*1.5,bh=7+q*.9,leg=pose===2?0:4,top=GY-leg-bh+(mv&&(ph&1)?-1:0),cy=top+bh/2;
  if(view===0){const x0=GX-L/2-1,x1=GX+L/2-1,lg=(x,dx,u,k)=>{if(leg)P.r(x+dx,GY-leg-1-u,3,leg+1,k),P.r(x+dx,GY-1-u,4,1,[40,32,30])};
    lg(x0+2,-A1,lb,dk.map(v=>v*.8));lg(x1-4,A1,la,dk.map(v=>v*.8));P.e(GX-1,cy,L/2,bh/2,c);P.e(x1-3,cy-1,3.4+q*.3,bh/2+.8,c);P.r(x0-1,top+3,1,2,dk);lg(x0+1,A1,la,dk);lg(x1-3,-A1,lb,dk);
    const hx=x1+2.6,hy=pose===1?GY-4:pose===2?GY-3:cy-1.6;P.e(hx,hy,3.1,2.9,c);P.r(hx+2,hy,3,2,mz);P.p(hx+4.6,hy,[28,22,24]);P.p(hx+1.2,hy-1,[22,18,20]);P.r(hx-2,hy-4,2,2,dk);P.p(hx-1.4,hy-3.4,lt)}
  else{const b=view===2,w=bh/2+2.2;if(leg){P.r(GX-w+1,GY-leg-1-la,3,leg+1,dk);P.r(GX+w-3,GY-leg-1-lb,3,leg+1,dk)}P.e(GX,cy+.6,w,bh/2+1,c);const hy=b?top:top+2;P.r(GX-4,hy-4,2,2,dk);P.r(GX+3,hy-4,2,2,dk);P.e(GX,hy,3.4,3,c);if(!b){P.p(GX-1.6,hy-.8,[22,18,20]);P.p(GX+1.6,hy-.8,[22,18,20]);P.r(GX-1,hy+.6,3,2,mz);P.p(GX,hy+.6,[28,22,24])}else P.r(GX-.5,cy+2,2,2,dk)}
  return P.outline(.34)}
function paintAnimal(o){
  if(o.sp===3)return paintRabbit(o);if(o.sp===4)return paintBear(o);
  const P=new Px(CELL_W,CELL_H),{sp,q,c,horn,juv,view,pose,f}=o,wolf=sp===1,ox=sp===2;
  const dk=c.map(v=>v*.68),lt=c.map(v=>v*1.2+10),far=c.map(v=>v*.55),bel=mixc(c,[244,232,212],wolf?.42:.55),hoof=[46,38,36],hc=ox?[214,206,190]:[232,214,176],eye=wolf?[250,214,92]:[22,18,20],nose=[34,26,28];
  const L=(wolf?10:9)+Math.round(q*1.15),bh=(wolf?4:5)+Math.round(q*(ox?.75:.55)),leg0=(wolf?3:ox?2:4)+(o.lg??1)+(q>2?1:0),lie=pose===2,leg=lie?0:leg0;
  const big=o.ear?1:0;
  const mv=pose===3||(pose===0&&f<4),amp=pose===3?3:2,ph=f&3,A1=mv?[amp,0,-amp,0][ph]:0,B1=-A1,la=mv&&ph===3?1:0,lb=mv&&ph===1?1:0,bob=mv&&(ph&1)?-1:0;
  const top=GY-leg-bh+bob,cy=top+bh/2-.5,hs=juv?1:0;
  if(view===0){
    const x0=GX-L/2,x1=GX+L/2;
    const legd=(x,dx,up,col)=>{if(lie)return;P.l(x,GY-leg+bob-1,x+dx*.45,GY-leg/2-up,col,ox?2:1);P.l(x+dx*.45,GY-leg/2-up,x+dx,GY-1-up,col,ox?2:1);P.p(x+dx,GY-1-up,hoof)};
    legd(x0+2.4,B1,lb,far);legd(x1-1.4,A1,la,far);
    if(wolf){const tw=lie?1:pose===3?-1:mv?(ph&1):0,tl=4+Math.round(q*.6);for(let k=0;k<tl;k++){const ty=cy-1+k*(pose===3?.05:.42)+tw*(k>2?1:0);P.r(x0-1-k,ty-(k>0&&k<tl-1?1:0),1,k>0&&k<tl-1?3:2,k>tl-3?bel:k&1?c:dk)}}
    P.e(GX,cy,L/2,bh/2,c,{belly:bel});
    if(wolf)P.r(x0+3,top,L-5,1,dk);
    if(ox){P.e(x1-2,cy-1,3+q*.3,bh/2+.8,c.map(v=>v*.9));for(let k=0;k<4;k++)P.p(x0+2+k*2.5,top-1,dk)}
    if(!wolf&&!ox){P.r(x0-1,top+1,2,2,[246,240,226]);P.p(x0-2,top+2,[246,240,226]);if(juv||o.spot)for(let k=0;k<4;k++)P.p(x0+2+k*2.2,top+1+(k&1),lt.map(v=>v+34))}
    if(ox){P.p(x0-1,top+2,dk);P.p(x0-1,top+3,dk);P.p(x0-2,top+4,hoof)}
    if(o.fl&&!ox){for(let k=0;k<L-2;k+=2)P.p(x0+1.5+k,top+bh-(k&2?0:.4),mixc(bel,c,.3));P.r(x1-2,cy+bh*.18,2,bh*.42,bel);for(let k=1;k<L-3;k+=3)P.p(x0+1.5+k,top-1,lt)}
    if(lie){P.r(x0+1,GY-1,4,1,dk);P.r(x1-4,GY-1,5,1,dk)}
    else{legd(x0+1.2,A1,la,dk);legd(x1-2.6,B1,lb,dk)}
    const down=pose===1,hr=wolf?2:2.1+(ox?.6:0);let hx=x1+(wolf?2.5:ox?2.5:2.2),hy=wolf?top+(pose===3?1:0):ox?cy-.5:top-3.2+hs*1.4;
    if(down){hx=x1+(wolf?3:3);hy=GY-3}if(lie){hy=top+(wolf?1:-1);hx=x1+1}
    P.l(x1-2.6,cy-(wolf?1:.5),hx-1.4,hy+.6,c,wolf?3:ox?4:2.4|0);if(!wolf&&!down&&!ox)P.l(x1-1.6,cy,hx-.4,hy+1.6,bel,1);
    P.e(hx,hy,hr,hr*.92,c);
    if(wolf){P.r(hx+1.6,hy,3,2,bel);P.p(hx+4.4,hy,nose);P.r(hx+1.6,hy-.6,2,1,c);P.p(hx-1.4,hy-3,dk);P.p(hx-1.4,hy-2,c);P.p(hx+.2,hy-3,c);P.p(hx+.2,hy-4,dk);if(big){P.p(hx+.2,hy-5,dk);P.p(hx-1.4,hy-4,dk)}P.p(hx+1,hy-.6,eye);if(o.fang)P.p(hx+3.4,hy+2,[255,250,240])}
    else{P.r(hx+1.4,hy+(down?1:0),2+(ox?1:0),2,lt);P.p(hx+(ox?4:3.2),hy+(down?2:.4),nose);P.p(hx-2,hy-1.6,dk);P.p(hx-3,hy-2.2,lt);if(big){P.p(hx-4,hy-2.8,lt);P.p(hx-3,hy-1.4,dk)}P.p(hx+.9,hy-.5,eye);
      if(ox){P.l(hx+2.4,hy-1.6,hx+3.6+horn*.5,hy-3-horn,hc);P.p(hx+.6,hy-2.8,hc)}
      else if(horn>0&&!juv){const n=1+horn*1.35;P.l(hx-.4,hy-2.4,hx-1-n*.35,hy-2.4-n,hc);P.p(hx+.2+horn*.3,hy-1.8-n*.75,hc);if(horn>1)P.p(hx-2-n*.35,hy-2.6-n,hc);if(horn>2)P.l(hx+.6,hy-2.6,hx+1.8,hy-2.6-n*.8,hc.map(v=>v*.85))}}
  }else{
    const back=view===2,bw=bh+(ox?3:2),bt=lie?GY-bh:top-1,hh=bh+(lie?0:2);
    const lg=(x,up,col)=>{if(lie)return;P.r(x,GY-leg-1,ox?2:1,leg+1-up,col);P.p(x,GY-1-up,hoof)};
    if(ox||(mv&&(ph&1))){lg(GX-bw/2+2,lb,far);lg(GX+bw/2-2,la,far)}
    if(!back&&wolf&&!lie)P.r(GX-1+(mv?(ph&1):0),bt-2,2,3,dk);
    P.e(GX,bt+hh/2,bw/2,hh/2,c,{belly:back?null:bel});
    lg(GX-bw/2+.6,la,dk);lg(GX+bw/2-.6,lb,dk);
    if(back){if(wolf){const s=mv?[-1,0,1,0][ph]:0;P.r(GX-1,bt+hh/2-1,2,4,dk);P.r(GX-1+s,bt+hh/2+2,2,3,bel)}else if(ox)P.l(GX,bt+3,GX,bt+hh-1,dk);else{P.r(GX-1,bt+hh/2-1,3,3,[246,240,226])}}
    const hy=pose===1&&!back?GY-4:back?bt-1.6+(pose===1?2:0):bt+(wolf||ox?1.4:-.6)+hs,hr=wolf?2.9:ox?2.8:2.4;
    if(!wolf&&!ox&&!back&&pose!==1)P.e(GX,bt+2,1.6,2.4,c);
    P.e(GX,hy,hr,wolf?2.4:hr,c);
    if(wolf){for(const s of[-1,1]){P.p(GX+s*3,hy-4,dk);P.p(GX+s*3,hy-3,c);P.p(GX+s*2,hy-3,dk);P.p(GX+s*3,hy+1,bel)}}else{P.r(GX-4,hy-1.4,2,1,lt);P.r(GX+3,hy-1.4,2,1,lt)}
    if(!back){P.p(GX-1,hy-.3,eye);P.p(GX+1,hy-.3,eye);P.r(GX-1,hy+1.2,3,1,wolf?bel:lt);P.p(GX,hy+2,nose);P.p(GX,hy+1.2,wolf?bel:lt)}
    if(ox)for(const s of[-1,1])P.l(GX+s*2.4,hy-1.6,GX+s*(3.4+horn*.5),hy-3-horn*.6,hc);
    else if(!wolf&&horn>0&&!juv){const n=1+horn*1.3;for(const s of[-1,1]){P.l(GX+s,hy-2.2,GX+s*(1.6+n*.45),hy-2.2-n,hc);if(horn>1)P.p(GX+s*(2.8+n*.3),hy-1.8-n*.55,hc)}}
  }
  return P.outline(wolf?.3:.36)}

const Atlas={pages:[],map:new Map(),n:0,per:42,cols:6,left:99,
  init(){this.map.clear();this.n=0;this.gen=(this.gen||0)+1},
  get(key,paint){let s=this.map.get(key);if(s)return s;if(this.n>=this.per*130)this.init();
    const pg=Math.floor(this.n/this.per),k=this.n%this.per;if(!this.pages[pg]){const c=mk(240,238);this.pages[pg]={c,x:c.getContext('2d')}}
    const P=paint(),im=new ImageData(new Uint8ClampedArray(P.d.buffer),P.w,P.h),x=k%this.cols*CELL_W,y=Math.floor(k/this.cols)*CELL_H;this.pages[pg].x.putImageData(im,x,y);
    this.left--;s={c:this.pages[pg].c,x,y};this.map.set(key,s);this.n++;return s}};
function lookOf(a){const g=a.age>=a.mature?1:a.age/a.mature,sz=a.s*(.5+.5*g);return{q:a.sp===3?(sz>.36?2:0):a.sp===4?clamp(Math.round((sz-.7)*4.4),0,5):clamp(Math.round((sz-.4)*4.6),0,5),lg:clamp(Math.round((a.g[2]+a.g[3])/510*6-1.6),0,3),fl:(a.g[18]+a.g[19])/510>.56?1:0,ear:(a.g[4]+a.g[5])/510>.56?1:0,h:clamp(Math.floor(a.hue*14),0,13),l:clamp(Math.floor(a.shade*8),0,7),juv:g<.55?1:0,horn:a.sp>2?0:a.sp===1?(a.atk>19?1:0):a.sp===2?clamp(Math.round(a.def*4),1,3):a.sex===1?clamp(Math.round(.6+a.def*3.4),1,3):0}}
function animalSprite(a,view,pose,f,far){const k=lookOf(a);if(far){k.lg=1;k.fl=k.ear=0;k.h=k.h&~1;k.l=k.l&~1}const key=((((((((a.sp*6+k.q)*14+k.h)*8+k.l)*2+k.juv)*4+k.horn)*3+view)*4+pose)*5+f)*4+(a.rare||0)*32+(k.lg*8+k.fl*4+k.ear*2);
  if(a._spr&&Atlas.left<=0&&!Atlas.map.has(key)&&a._sn===Atlas.gen)return a._spr; // 本帧名额用完时沿用上一张
  a._sn=Atlas.gen;return a._spr=Atlas.get(key,()=>paintAnimal({sp:a.sp,q:k.q,c:RARE[a.rare]||coat(a.sp,(k.h+.5)/14,(k.l+.5)/8),horn:k.horn,fang:k.horn&&a.sp===1,juv:k.juv,spot:k.l>4,view,pose,f,lg:k.lg,fl:k.fl,ear:k.ear}))}
function corpseSprite(q){const st=q.m>q.m0*.6?0:q.m>q.m0*.28?1:2,sz=clamp(Math.round((q.s-.4)*4.6),0,5),key='c'+[q.sp,sz,st,Math.round(q.rgb[0]/24),Math.round(q.rgb[1]/24),Math.round(q.rgb[2]/24)];
  return Atlas.get(key,()=>{const P=new Px(CELL_W,CELL_H),L=9+sz*1.2,c=q.rgb,bone=[232,224,204],red=[164,52,46];
    if(st<2){P.e(GX,GY-2.4,L/2,2.4,c);P.e(GX+L/2+1.5,GY-1.8,2,1.6,c);P.r(GX-L/2-1,GY-1,3,1,c.map(v=>v*.7));P.r(GX+1,GY-1,4,1,c.map(v=>v*.7));if(st===1)P.e(GX-.5,GY-2.6,L/3,1.5,red,{flat:1});else P.r(GX-2,GY-3,3,2,red)}
    if(st>0){for(let k=0;k<(st===2?4:3);k++)P.l(GX-3+k*2,GY-(st===2?4:4),GX-3+k*2+.6,GY-1,bone);if(st===2){P.l(GX-L/2,GY-3,GX+L/2,GY-3,bone);P.e(GX+L/2+1.5,GY-2.4,1.8,1.5,bone,{flat:1});P.p(GX+L/2+2,GY-2.6,[60,50,48])}}
    return P.outline(.32)})}

/* ---------- 植被与山石 ---------- */
const Flora={trees:{},plants:{},shadow:{},
  init(){
    const leaf={o:[[[142,196,96],[126,184,84],[238,170,190]],[[72,144,68],[86,156,72],[62,132,70]],[[220,128,52],[198,78,48],[228,178,66]],null]};
    for(let s=0;s<4;s++)for(let v=0;v<3;v++){this.trees['b'+s+v]=this.broad(leaf.o[s]&&leaf.o[s][v],v,s);this.trees['p'+s+v]=this.pine(v,s);this.trees['w'+s+v]=this.willow(v,s);this.trees['m'+s+v]=this.peak(v,s);this.trees['r'+s+v]=this.rock(v,s);this.trees['d'+s+v]=this.dead(v)}
    for(let ty=0;ty<6;ty++)for(let s=0;s<4;s++)for(let g=0;g<4;g++)for(let v=0;v<2;v++)this.plants[ty*32+s*8+g*2+v]=this.plant(ty,s,g,v);
    for(const[k,w,h]of[['s',12,5],['t',24,9],['m',30,9]]){const c=mk(w,h),x=c.getContext('2d');x.fillStyle='#0d1a2e';for(let j=0;j<h;j++){const u=(j+.5-h/2)/(h/2),q=Math.sqrt(1-u*u)*w/2;x.fillRect(Math.round(w/2-q),j,Math.round(q*2),1)}this.shadow[k]=c}
  },
  blobs(P,L,c,seed,snow){ // 多团树冠，左上受光
    const tone=[.6,.78,1,1.17,1.32];
    for(let y=0;y<P.h;y++)for(let x=0;x<P.w;x++){let bz=-9,sh=0;for(const[cx,cy,r]of L){const u=(x-cx)/r,v=(y-cy)/r,d=u*u+v*v;if(d>1)continue;const z=Math.sqrt(1-d)*r-cy*.35;if(z>bz){bz=z;sh=-u*.42-v*.72+Math.sqrt(1-d)*.35}}
      if(bz>-9){const n=hash2(x,y,seed)-.5,t=clamp(Math.round(2+sh*2.1+n*1.5),0,4);let q=c.map(k=>k*tone[t]+(t>2?8:0));q[2]+=t<2?10:-6;if(snow&&sh>.35+n*.5)q=[236,242,248];P.p(x,y,q)}}},
  broad(c,v,s){const P=new Px(30,36),tr=[104,74,52],R=1+v*.06;P.r(13,24,4,10,tr);P.r(13,24,1,10,[132,98,68]);P.p(12,34,tr);P.p(17,34,tr);
    if(!c){for(const[a,b,d,e]of[[15,25,8,12],[15,24,21,10],[14,20,15,7],[11,17,6,16],[19,16,24,15],[9,13,10,8],[20,12,19,7]])P.l(a,b,d,e,tr,2);for(const[a,b]of[[8,11],[21,9],[15,6],[6,15],[24,14],[10,7],[19,6]])P.r(a,b,2,1,[238,243,248])}
    else this.blobs(P,[[15,10,8*R],[8.5,15,6.4*R],[21.5,15,6.4*R],[15,18,7.5*R],[11,9,5],[19.5,9.5,5]],c,v*7+s);
    return P.outline(.4).canvas()},
  pine(v,s){const P=new Px(24,38),c=[[62,118,78],[48,106,72],[56,104,66],[52,98,80]][s];P.r(11,31,3,5,[92,66,48]);const n=4,ht=28+v;
    for(let k=n-1;k>=0;k--){const y0=2+k*6.4,w=3.4+k*2.3+v*.4;for(let y=0;y<10;y++)for(let x=-w;x<=w;x++){const lim=(y/9)*w+(hash2(x+9,y+k*11,v)-.5)*1.6;if(Math.abs(x)>lim)continue;const sh=(-x/w)*.5+(y<4?.35:-.2)+(hash2(x+20,y,k)-.5)*.5;let q=c.map(u=>u*(1+sh*.45));if(s===3&&y<5&&sh>.1)q=[234,241,247];P.p(12+x,y0+y+(ht-28),q)}}
    return P.outline(.38).canvas()},
  willow(v,s){const P=new Px(32,34),c=[[136,172,92],[96,136,80],[176,150,76],[128,124,104]][s];P.r(14,18,4,14,[86,72,58]);P.p(13,31,[86,72,58]);P.p(18,31,[86,72,58]);this.blobs(P,[[16,9,7.5],[9,12,6],[23,12,6]],c,v+40,s===3);
    for(let k=0;k<13;k++){const x=3+k*2.1,l=6+hash2(k,v,3)*9;for(let y=0;y<l;y++)P.p(x+Math.sin(y*.5+k)*.6,13+y,c.map(u=>u*(y%3?.78:1.02)))}return P.outline(.4).canvas()},
  peak(v,s){const w=[30,38,26][v],h=[28,36,22][v],P=new Px(w+4,h+4),c=[132,130,130],cx=w*.46+2,cap=(s===3?.62:s===1?.2:.36);
    for(let y=0;y<h;y++){const t=y/h,hw=t*w/2,j=(hash2(y>>1,v,5)-.5)*3*t,rid=cx+Math.sin(y*.55+v)*2.2*t+t*2;for(let x=Math.floor(cx-hw+j);x<=cx+hw+j*.5;x++){const n=hash2(x>>1,y>>1,v+9)-.5,lit=x<rid;let q=c.map((k,i)=>k*(lit?1.2+n*.22:.66+n*.16)+(lit?6:i*5));if(t<cap+n*.18+(lit?.05:-.05))q=lit?[242,246,250]:[178,194,218];else if(t>.82&&n>.15)q=mixc(q,[104,132,78],.5);P.p(x,2+y,q)}}
    return P.outline(.42).canvas()},
  rock(v,s){const P=new Px(16,12);P.e(8,7,[6,4.4,5][v],[3.6,3,4][v],[142,140,134]);if(v===0)P.e(11.5,8.4,2.6,2,[126,124,120]);if(s===3)P.r(5,3,5,1,[240,244,248]);return P.outline(.4).canvas()},
  dead(v){const P=new Px(20,24),t=[124,102,84];P.r(9,10,2,12,t);P.l(10,12,4+v,5,t);P.l(10,10,15-v,3,t);P.l(6+v,8,3,8,t);P.l(13,6,16,7,t);return P.outline(.4).canvas()},
  plant(ty,s,g,v){const P=new Px(18,18),x=8,y=16,G=[[118,186,74],[92,164,58],[196,164,74],[158,156,116]][s],k=g+1,R=(a,b)=>hash2(a,b,ty*9+v);
    if(ty===0){const n=2+k;for(let i=0;i<n;i++){const bx=x-k*1.5+i*(k*3/(n-1)),l=2+k*1.1+R(i,1)*4,lean=(i/(n-1)-.5)*4+(R(i,3)-.5)*2;P.l(bx,y,bx+lean,y-l,G.map(u=>u*(.72+R(i,2)*.55)));if(g>2&&i%2)P.p(bx+lean,y-l-1,[226,206,120])}}
    else if(ty===1){const r=2+k*1.1,c=s===2?[172,96,52]:s===3?[120,112,96]:[[86,152,70],[60,128,64]][s];this.blobs(P,[[x-1,y-r,r+.6],[x+2.4,y-r*.8,r*.8],[x-3,y-r*.7,r*.7]],c,v+60,s===3);if(g>0&&s!==3)for(let i=0;i<k*2;i++)P.p(x-r+R(i,3)*r*2,y-1-R(i,4)*r*1.7,s===0?[250,240,244]:v?[214,62,74]:[104,84,190])}
    else if(ty===2){for(let i=0;i<=k;i++){const bx=x-k*1.4+i*2.8,l=1+R(i,5)*4+k*.7;P.l(bx,y,bx,y-l,G);if(s<2||g>2){const c=[[240,130,164],[250,214,90],[176,150,236]][(i+v)%3];P.p(bx,y-l-1,c);P.p(bx-1,y-l,c);P.p(bx+1,y-l,c);P.p(bx,y-l,[255,246,210])}}}
    else if(ty===3){for(let i=0;i<2+k;i++){const bx=x-k+i*2,l=6+k*1.4+R(i,6)*3;P.l(bx,y,bx+(R(i,7)-.5)*2,y-l,s>1?[172,156,96]:[112,156,84]);if(g>0){P.r(bx,y-l-2,1,3,[126,82,52])}}}
    else if(ty===4){const h=4+k*2,c=[92,148,92];P.r(x-1,y-h,3,h,c);P.r(x-1,y-h,1,h,c.map(u=>u*1.25));P.r(x+1,y-h,1,h,c.map(u=>u*.74));if(g>0){P.r(x-4,y-h+3,1,3,c);P.r(x-4,y-h+5,3,1,c)}if(g>1){P.r(x+4,y-h+1,1,4,c.map(u=>u*.8));P.r(x+2,y-h+4,2,1,c.map(u=>u*.8))}if(g>2&&s<2)P.r(x-1,y-h-1,3,1,[240,120,150])}
    else{for(let i=0;i<4+k*2;i++){const a=R(i,8)*6.28,r=R(i,9)*(1.5+k);P.r(x+Math.cos(a)*r,y-1-Math.abs(Math.sin(a)*r*.6),2,1,(s===3?[196,206,204]:[138,166,96]).map(u=>u*(.78+R(i,2)*.5)))}if(g>1)P.p(x,y-3,[236,226,150])}
    return P.outline(.5).canvas()}
};
/* 装饰性树木与山石：位置由地形唯一决定，也提供遮蔽（森林的 B_COVER） */
const Scenery={rows:[],
  build(w){this.rows=Array.from({length:H},()=>[]);for(let y=0;y<H;y++)this.row(w,y)},
  row(w,y){const R=[],s=w.seed%9973;for(let x=0;x<W;x++){const i=y*W+x,b=w.biome[i];if(b<2)continue;const r=hash2(x,y,s+1),k=hash2(x,y,s+2),v=Math.floor(hash2(x,y,s+3)*3);
      const nw=(x>0&&w.biome[i-1]<2)||(x<W-1&&w.biome[i+1]<2)||(y>0&&w.biome[i-W]<2)||(y<H-1&&w.biome[i+W]<2);let t=null;
      if(b===3&&r<.21)t=k<(w.elev[i]>.55?.6:.22)?'p':'b';else if(b===5){if(r<.12)t='m';else if(r<.2)t='r';else if(r<.24)t='p'}else if(b===6&&r<.085)t='w';else if(b===2){if(r<.012)t='b';else if(r<.02)t='r'}else if(b===4){if(r<.016)t='r';else if(r<.022)t='d'}else if(b===7&&r<.03)t='d';
      if(!t||(nw&&t!=='r'))continue;R.push({x:x*T+1+hash2(x,y,s+4)*6|0,y:y*T+2+hash2(x,y,s+5)*5|0,t,v,h:hash2(x,y,s+6)})}
    R.sort((a,b)=>a.y-b.y);this.rows[y]=R}};

/* ---------- 主视图 ---------- */
const View={
  cv:null,cx:null,dpr:1,w:0,h:0,cam:{x:PW/2,y:PH/2,z:2},goal:{x:PW/2,y:PH/2,z:2},parts:[],q:1,t:0,flash:0,shake:0,meteors:[],sel:0,showTrail:true,showSense:true,ring:null,inset:0,fps:60,clouds:null,
  init(cv){this.cv=cv;this.cx=cv.getContext('2d',{alpha:false});Ground.init();Atlas.init();Flora.init();
    const c=mk(256,256),x=c.getContext('2d'),im=x.createImageData(256,256),d=new Uint32Array(im.data.buffer);for(let i=0;i<65536;i++){const n=Ground.tex[i]*.55+Ground.tex[((i>>8)*2&255)*256+((i&255)*2&255)]*.45;d[i]=(clamp((n-.5)*900,0,120)<<24|0x2e1c10)>>>0}x.putImageData(im,0,0);this.clouds=c;
    const g=mk(32,32),gx=g.getContext('2d'),gr=gx.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(236,255,150,.95)');gr.addColorStop(.25,'rgba(200,240,110,.35)');gr.addColorStop(1,'rgba(160,220,80,0)');gx.fillStyle=gr;gx.fillRect(0,0,32,32);this.glow=g;
    const g2=mk(64,64),h2=g2.getContext('2d'),r2=h2.createRadialGradient(32,32,0,32,32,32);r2.addColorStop(0,'rgba(255,190,96,.95)');r2.addColorStop(.35,'rgba(230,130,50,.45)');r2.addColorStop(1,'rgba(120,50,20,0)');h2.fillStyle=r2;h2.fillRect(0,0,64,64);this.warm=g2;this.initExtras();
    const ht=new Px(9,9),hc=[238,92,120];for(const[y,a]of[[1,[1,2,5,6]],[2,[0,1,2,3,4,5,6,7]],[3,[0,1,2,3,4,5,6,7]],[4,[1,2,3,4,5,6]],[5,[2,3,4,5]],[6,[3,4]]])for(const k of a)ht.p(k,y,hc);ht.p(1,2,[255,190,200]);this.heart=ht.outline(.3).canvas()},
  resize(w,h){this.w=w;this.h=h;this.tier=this.q<.35?0:this.q<.65?1:2;this.dpr=Math.min(window.devicePixelRatio||1,[1,1.5,2][this.tier]);this.cv.width=Math.round(w*this.dpr);this.cv.height=Math.round(h*this.dpr);this.clampCam()},
  minZ(){return Math.max(.28,Math.min(1.2,Math.min(this.w/PW,this.h/PH)))},
  clampCam(){const g=this.goal;g.z=clamp(g.z,this.minZ(),9);const mx=Math.min(PW/2,this.w/2/g.z-10/g.z),my=Math.min(PH/2,this.h/2/g.z-10/g.z);g.x=clamp(g.x,mx,PW-mx);g.y=clamp(g.y,my,PH-my)},
  toWorld(sx,sy){const c=this.cam;return[(sx-this.w/2)/c.z+c.x,(sy-(this.h-this.inset)/2)/c.z+c.y]},
  setWorld(w){Ground.build(w);w.dirty=[];Scenery.build(w);this.parts=[];this.meteors=[];w.fx=[];w.fxOn=true},
  part(o){if(this.parts.length<60+340*this.q)this.parts.push(o)},
  consume(w){for(const e of w.fx){const R=Math.random,c=this.cam,m=60;if(e.k!=='boom'&&(Math.abs(e.x-c.x)>this.w/2/c.z+m||Math.abs(e.y-c.y)>this.h/2/c.z+m))continue;if(this.onfx)this.onfx(e);
      if(e.k==='dust'&&R()<this.q){const g=GROUND[w.season][e.v]||GROUND[0][2];this.part({k:'d',x:e.x-2+R()*4,y:e.y-R()*2,vx:(R()-.5)*7,vy:-4-R()*6,l:.5,m:.5,c:e.v<2?'#cfe6ea':`rgb(${g.map(v=>Math.min(255,v*.6+96)|0)})`,s:R()<.4?2:1})}
      else if(e.k==='graze'){for(let i=0;i<3;i++)this.part({k:'g',x:e.x+(R()-.5)*5,y:e.y-4,vx:(R()-.5)*14,vy:-10-R()*10,l:.5,m:.5,c:i?'#8fc65a':'#d7e08a',s:1})}
      else if(e.k==='drink')this.part({k:'rip',x:e.x,y:e.y,l:1.3,m:1.3,vx:0,vy:0});
      else if(e.k==='hit'){for(let i=0;i<5;i++)this.part({k:'g',x:e.x,y:e.y-7,vx:(R()-.5)*46,vy:-18-R()*18,l:.4,m:.4,c:i<3?'#c23b34':'#fff1d8',s:1})}
      else if(e.k==='fish'){this.part({k:'rip',x:e.x,y:e.y,l:1.3,m:1.3,vx:0,vy:0});this.part({k:'fish',x:e.x,y:e.y-4,vx:8,vy:-34,l:.75,m:.75});for(let i=0;i<6;i++)this.part({k:'g',x:e.x,y:e.y-2,vx:(R()-.5)*40,vy:-20-R()*22,l:.5,m:.5,c:'#dff2f8',s:1})}
      else if(e.k==='sick')for(let i=0;i<2;i++)this.part({k:'d',x:e.x+(R()-.5)*8,y:e.y,vx:(R()-.5)*4,vy:-7,l:1,m:1,c:'#a6d85a',s:1});
      else if(e.k==='love')for(let i=0;i<3;i++)this.part({k:'heart',x:e.x-6+i*5,y:e.y-14-R()*4,vx:0,vy:-9,l:1.3+i*.2,m:1.5});
      else if(e.k==='born')for(let i=0;i<7;i++){const a=R()*6.28;this.part({k:'d',x:e.x,y:e.y-4,vx:Math.cos(a)*16,vy:Math.sin(a)*10,l:.8,m:.8,c:i%2?'#fff6c2':'#a8f0c0',s:1})}
      else if(e.k==='die')for(let i=0;i<5;i++)this.part({k:'d',x:e.x+(R()-.5)*8,y:e.y-4,vx:(R()-.5)*5,vy:-8-R()*6,l:1.1,m:1.1,c:'#e9edf0',s:2});
      else if(e.k==='boom'){this.flash=1;this.shake=1;for(let i=0;i<120;i++){const a=R()*6.28,v=30+R()*130;this.parts.push({k:'g',x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7-50*R(),l:.7+R()*.9,m:1.6,c:['#ffd36b','#ff8a3d','#8a6a58','#4e4340'][i&3],s:1+(R()*3|0)})}this.parts.push({k:'wave',x:e.x,y:e.y,r:e.v,l:1,m:1,vx:0,vy:0})}}
    w.fx.length=0},
  viewOf(a){const c=Math.cos(a.h),s=Math.sin(a.h),p=a._v;let v=p||0;const d=v===0?.9:.8;if(Math.abs(s)>d)v=s>0?1:2;else v=0;a._v=v;if(Math.abs(c)>.12)a._f=c<0?-1:1;return v},
  frame(w,al,dt){
    const x=this.cx,c=this.cam,g=this.goal,k=1-Math.pow(.0009,dt);this.t+=dt;this.W0=w;const t=this.t;
    c.x+=(g.x-c.x)*k;c.y+=(g.y-c.y)*k;c.z*=Math.pow(g.z/c.z,k);
    this.consume(w);const redraw=Ground.update(w);if(redraw)Scenery.build(w);
    const Z=c.z*this.dpr,e=w.env;let ox=this.w/2*this.dpr-c.x*Z,oy=(this.h-this.inset)/2*this.dpr-c.y*Z;
    if(this.shake>0){this.shake=Math.max(0,this.shake-dt*1.1);ox+=Math.sin(t*71)*this.shake*9*this.dpr;oy+=Math.cos(t*83)*this.shake*9*this.dpr}ox=Math.round(ox);oy=Math.round(oy);
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#10201f';x.fillRect(0,0,this.cv.width,this.cv.height);
    x.imageSmoothingEnabled=Z<1;x.setTransform(Z,0,0,Z,ox,oy);
    const L=Math.max(0,Math.floor(-ox/Z)),U=Math.max(0,Math.floor(-oy/Z)),R=Math.min(PW,Math.ceil((this.cv.width-ox)/Z)),D=Math.min(PH,Math.ceil((this.cv.height-oy)/Z));if(R<=L||D<=U)return;
    x.setTransform(1,0,0,1,0,0);for(let k=U>>5;k<=Math.min(Ground.strips.length-1,(D-1)>>5);k++){const y0=Math.round(k*32*Z+oy),y1=Math.round((k+1)*32*Z+oy),X0=Math.round(L*Z+ox);x.drawImage(Ground.strips[k].c,L,0,R-L,32,X0,y0,Math.round(R*Z+ox)-X0,y1-y0)}
    x.setTransform(Z,0,0,Z,ox,oy);Atlas.left=this.q<.5?5:10;
    const tx0=L>>3,ty0=U>>3,tx1=Math.min(W-1,R>>3),ty1=Math.min(H-1,D>>3),far=c.z<.95,rd=v=>Math.round(v*Z)/Z;
    // 动态水波
    if(!e.frozen&&!(far&&this.q<.5)){const step=far?2:1;for(let pass=0;pass<2;pass++){x.fillStyle=pass?'rgba(20,60,96,.20)':'rgba(226,246,250,.36)';
        for(let y=ty0;y<=ty1;y+=step)for(let q=tx0;q<=tx1;q+=step){const i=y*W+q;if(w.biome[i]>1||w.dry[i])continue;const h=hash2(q,y,5+pass);if(h>.62)continue;const ph=(t*(.35+h*.5)+h*17)%1,l=Math.sin(ph*3.1416)*5|0;if(l>0)x.fillRect(q*T+(h*31%6|0)-(l>>1)+(ph*4|0),y*T+(h*97%7|0),l+1,1)}}}
    if(w.bridges.length||w.nb)for(let y=ty0;y<=ty1;y++)for(let q=tx0;q<=tx1;q++){const i=y*W+q;if(w.build[i]!==2)continue;const X=q*T,Y=y*T,v=w.build[i-W]===2||w.build[i+W]===2,h=w.build[i-1]===2||w.build[i+1]===2,up=v&&!(h&&(w.biome[i-W]>1||w.biome[i+W]>1));
      x.fillStyle='rgba(10,26,46,.35)';x.fillRect(X,Y+T,T,2);x.fillStyle='#a87a4c';x.fillRect(X,Y,T,T);x.fillStyle='#8a6038';for(let k=0;k<T;k+=3)h&&!v||!up&&h?x.fillRect(X+k,Y,1,T):x.fillRect(X,Y+k,T,1);x.fillStyle='#c79a66';if(w.build[i-W]!==2)x.fillRect(X,Y,T,1);x.fillStyle='#5e4026';if(w.build[i+W]!==2)x.fillRect(X,Y+T-1,T,1);if(w.build[i-1]!==2&&!h)x.fillRect(X,Y,1,T);if(w.build[i+1]!==2)x.fillRect(X+T-1,Y,1,T)}
    // 阴影与分层排序
    const n0=e.night,sun=1-e.night*.72-e.rainNow*.25;x.globalAlpha=.26*sun;const S=Flora.shadow,shad=this.q>.35;
    const yMax=Math.min(H-1,ty1+4);
    if(shad)for(let y=ty0;y<=yMax;y++)for(const s of Scenery.rows[y]){if(s.x<L-20||s.x>R+20||w.ranger&&Math.abs(s.x-w.ranger.cx)<66&&s.y>w.ranger.cy-26&&s.y<w.ranger.cy+62)continue;const m=s.t==='m',im=m?S.m:s.t==='r'||s.t==='d'?S.s:S.t;x.drawImage(im,s.x-im.width/2+(m?4:5),s.y-im.height/2+1)}
    const rows=this.rows||(this.rows=Array.from({length:H},()=>[]));for(const r of rows)r.length=0;
    const big=far?Math.pow(.95/c.z,.75):1;
    for(const a of w.animals){if(a.hid>0)continue;const ax=a.px+(a.x-a.px)*al,ay=a.py+(a.y-a.py)*al;if(ax<L-20||ax>R+20||ay<U-10||ay>D+26)continue;a._x=ax;a._y=ay;rows[ay>>3].push(a);if(shad){const sw=(9+a.s*5)*big;x.drawImage(S.s,ax-sw/2,ay-1.6*big,sw,4*big)}}
    x.globalAlpha=1;
    for(const q of w.corpses)if(q.x>L-20&&q.x<R+20&&q.y>U-10&&q.y<D+20)rows[q.y>>3].push(q);
    this.extras(w,rows,L,U,R,D,t);
    if(this.sel)this.drawSel(w,al,Z);
    const cg=w.ranger,rg=cg&&cg.on?cg:null,sa=this.sel&&w.byId.get(this.sel); // 挡住被观察个体的树变半透明
    const sp=w.day/DPS,si=Math.floor(sp)%4,sf=clamp((sp%1-.7)/.3,0,1),skip=far&&this.q<.4;
    for(let y=ty0;y<=yMax;y++){
      for(let q=tx0-1;q<=tx1+1;q++){if(q<0||q>=W)continue;const k=w.plantAt[y*W+q];if(k<0||(skip&&q&1))continue;const p=w.plants[k],s=(p.id*7%16)/16<sf?(si+1)%4:si,gr=clamp(Math.floor(p.bio/p.max*3.6),0,3),sway=!far&&p.ty!==4?Math.round(Math.sin(t*1.6+p.x*.08+p.y*.03)*.6*(1+e.rainNow)):0;
        x.drawImage(Flora.plants[p.ty*32+s*8+gr*2+(p.id&1)],Math.round(p.x)-8+sway*.5,Math.round(p.y)-16)}
      const A=Scenery.rows[y],Bv=rows[y];if(Bv.length>1)Bv.sort((a,b)=>(a._y??a.y)-(b._y??b.y));let i=0,j=0;
      while(i<A.length||j<Bv.length){const useA=j>=Bv.length||(i<A.length&&A[i].y<=(Bv[j]._y??Bv[j].y));
        if(useA){const s=A[i++];if(s.x<L-22||s.x>R+22||cg&&Math.abs(s.x-cg.cx)<66&&s.y>cg.cy-26&&s.y<cg.cy+62)continue;const se=s.h<sf?(si+1)%4:si,im=Flora.trees[s.t+se+s.v],hid=sa&&s.y>sa._y&&s.y-im.height<sa._y-3&&Math.abs(s.x-sa._x)<im.width*.55||rg&&s.y>rg.y&&s.y-im.height<rg.y-2&&Math.abs(s.x-rg.x)<im.width*.62;if(hid)x.globalAlpha=.32;x.drawImage(im,s.x-(im.width>>1),s.y-im.height+2);if(hid)x.globalAlpha=1}
        else{const a=Bv[j++];if(a.g)this.drawAnimal(x,a,t,big,rd);else if(a.draw)a.draw(x,t);else{const q=corpseSprite(a);if(a.f<0){x.save();x.translate(a.x|0,0);x.scale(-1,1);x.drawImage(q.c,q.x,q.y,CELL_W,CELL_H,-GX,(a.y|0)-GY+1,CELL_W,CELL_H);x.restore()}else x.drawImage(q.c,q.x,q.y,CELL_W,CELL_H,(a.x|0)-GX,(a.y|0)-GY+1,CELL_W,CELL_H)}}}
    }
    this.drawParts(x,dt);this.life(x,w,t,dt,L,U,R,D,n0);
    this.weather(x,w,t,L,U,R,D,Z,ox,oy,tx0,ty0,tx1,ty1);
    this.overlay(x,w,t,Z,ox,oy);this.sky(x,w,t,dt)},
  drawAnimal(x,a,t,big,rd){
    const v=this.viewOf(a);let pose=0,f=4;
    if(a.v>.06){const st=a.v>.95?3:0;pose=st;f=Math.floor(a.walk/(st?3.4:2.3))&3}
    else if(a.act===A.HIB){pose=2;f=4}
    else if(a.act===A.EAT||a.act===A.DRINK||a.act===A.FEED||a.act===A.FISH){pose=1;f=(Math.floor(t*3+a.id)&1)?4:0;if(f===0)f=4}
    else if(a.act===A.REST&&(a.st<.97||a.why==='夜间休息'||a.sp===1&&a.wait===0)&&a.age%2000>60)pose=2;
    const vv=pose===2?0:v,s=animalSprite(a,vv,pose,f,big!==1),fl=vv===0&&(a._f||1)<0,X=rd(a._x),Y=rd(a._y);
    // 涉水时水面遮住四肢
    const wd=this.W0,ti=wd?(a.y/T|0)*W+(a.x/T|0):0,wade=wd&&!wd.env.frozen&&wd.biome[ti]<2&&!wd.dry[ti]&&wd.build[ti]!==2&&big===1?GY-3:CELL_H;
    if(wade<CELL_H){x.fillStyle='rgba(228,246,250,.6)';x.fillRect(Math.round(X-7-a.s*2),Math.round(Y)-1,Math.round(14+a.s*4),1)}
    const nod=pose===1&&Math.floor(t*3+a.id)&1?1:0;
    if(fl||big!==1){x.save();x.translate(X,Y);x.scale(fl?-big:big,big);x.drawImage(s.c,s.x,s.y,CELL_W,wade,-GX,-GY+(wade<CELL_H?3:1)+nod*.5,CELL_W,wade);x.restore()}
    else x.drawImage(s.c,s.x,s.y,CELL_W,wade,X-GX,Y-GY+(wade<CELL_H?3:1)+nod*.5,CELL_W,wade)},
  drawSel(w,al,Z){const a=w.byId.get(this.sel),x=this.cx;if(!a)return;const ax=a.px+(a.x-a.px)*al,ay=a.py+(a.y-a.py)*al,col=UIC[a.sp];
    if(this.showTrail&&a.tr.length>1){x.fillStyle=col;for(let i=0;i<a.tr.length;i++){x.globalAlpha=.15+.7*i/a.tr.length;x.fillRect(a.tr[i][0]-1,a.tr[i][1]-1,2,2)}x.globalAlpha=1}
    if(this.showSense){const r=w.sight(a);x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.arc(ax,ay,r,0,6.283);x.fill();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.2/this.cam.z;x.setLineDash([4,3]);x.stroke();
      if(a.gait>0){x.strokeStyle=col;x.beginPath();x.moveTo(ax,ay);x.lineTo(a.tx,a.ty);x.stroke();x.setLineDash([]);x.strokeRect(a.tx-3,a.ty-3,6,6)}x.setLineDash([])}
    x.strokeStyle=col;x.lineWidth=1.6/Math.max(1,this.cam.z*.5);x.beginPath();x.ellipse(ax,ay,8+a.s*4,4+a.s*2,0,0,6.283);x.stroke()},
  drawParts(x,dt){let j=0;for(const p of this.parts){p.l-=dt;if(p.l<=0)continue;this.parts[j++]=p;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==='g')p.vy+=70*dt;const a=clamp(p.l/p.m*1.5,0,1);
      if(p.k==='rip'){const q=1-p.l/p.m;x.globalAlpha=a*.75;x.strokeStyle='#eaf8fb';x.lineWidth=.8;for(let r=0;r<2;r++){const z=(q*9-r*3.4);if(z>.5){x.beginPath();x.ellipse(p.x,p.y,z,z*.5,0,0,6.283);x.stroke()}}}
      else if(p.k==='heart'){x.globalAlpha=a;x.drawImage(this.heart,Math.round(p.x+Math.sin(p.l*6)*1.5),Math.round(p.y))}
      else if(p.k==='fish'){p.vy+=80*dt;x.globalAlpha=1;x.drawImage(this.spr.fish,Math.round(p.x)-4,Math.round(p.y)-3)}
      else if(p.k==='lamp'){x.globalAlpha=Math.min(1,p.l)*.5;x.drawImage(this.warm,p.x-7+Math.sin(p.l+p.s)*5,p.y-7,14,14);x.globalAlpha=Math.min(1,p.l);x.fillStyle='#ffe9a8';x.fillRect(Math.round(p.x+Math.sin(p.l+p.s)*5)-1,Math.round(p.y)-1,3,3)}
      else if(p.k==='print'){x.globalAlpha=a*.4;x.fillStyle='#5c7186';x.fillRect(p.x,p.y,1,1)}
      else if(p.k==='leaf'){x.globalAlpha=a;x.fillStyle=p.c;x.fillRect(Math.round(p.x+Math.sin(p.l*4+p.s)*4),Math.round(p.y),2,1)}
      else if(p.k==='wave'){const q=1-p.l;x.globalAlpha=p.l*.8;x.strokeStyle='#ffe9b8';x.lineWidth=5*p.l+1;x.beginPath();x.ellipse(p.x,p.y,p.r*(.3+q*2.2),p.r*(.2+q*1.6),0,0,6.283);x.stroke()}
      else{x.globalAlpha=a*.9;x.fillStyle=p.c;x.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}}
    this.parts.length=j;x.globalAlpha=1;
    for(const m of this.meteors){m.t+=dt/1.15;const q=Math.min(1,m.t),k=1-q,mx=m.x+k*260,my=m.y-k*420;x.globalAlpha=.35*q;x.fillStyle='#1a1410';x.beginPath();x.ellipse(m.x,m.y,m.r*q,m.r*.6*q,0,0,6.283);x.fill();x.globalAlpha=1;for(let i=14;i>=0;i--){x.fillStyle=['#fff3c4','#ffc65a','#ff8436','#c4472a'][Math.min(3,i>>2)];x.globalAlpha=1-i/16;const s=10-i*.5;x.fillRect(mx+i*6-s/2,my-i*9.6-s/2,s,s)}x.globalAlpha=1;x.fillStyle='#54423c';x.fillRect(mx-5,my-5,10,10);if(q>=1&&!m.done){m.done=true;m.hit()}}
    this.meteors=this.meteors.filter(m=>!m.done)},
  weather(x,w,t,L,U,R,D,Z,ox,oy,tx0,ty0,tx1,ty1){
    const e=w.env,CW=this.cv.width,CH=this.cv.height;
    // 云影
    if(this.q>.6){x.globalAlpha=(.55+.4*e.rainNow)*(1-e.night*.6);x.imageSmoothingEnabled=true;const s=1024,dx=(t*7)%s,dy=(t*2.5)%s;for(let a=-1;a*s+dx<R;a++)for(let b=-1;b*s+dy<D;b++){const X=a*s+dx,Y=b*s+dy;if(X+s>L&&Y+s>U)x.drawImage(this.clouds,X,Y,s,s)}x.globalAlpha=1}
    // 昼夜：正片叠底，晨昏偏暖、夜晚偏蓝
    const hr=w.day%1,n=e.night,dusk=Math.max(0,1-Math.abs(hr-.785)/.09),dawn=Math.max(0,1-Math.abs(hr-.225)/.08);
    let m=mixc([255,255,255],[92,112,178],n*.86);m=mixc(m,[255,176,122],dusk*.42);m=mixc(m,[255,206,168],dawn*.34);m=mixc(m,[142,156,180],e.rainNow*.32*(1-n));m=mixc(m,[176,140,112],e.dust*.4);
    x.setTransform(1,0,0,1,0,0);if(m[0]<250||m[2]<250){x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${m.map(v=>v|0)})`;x.fillRect(0,0,CW,CH);x.globalCompositeOperation='source-over'}
    x.setTransform(Z,0,0,Z,ox,oy);
    // 夜间：萤火虫、水面月光、捕食者眼睛反光
    if(n>.12&&(w.camps.length||w.fires.length||w.ranger)){x.globalCompositeOperation='lighter';const g=this.warm,fl=1+Math.sin(t*9)*.04+Math.sin(t*23)*.03;Story.lights(x,w,n,g,fl);
      for(const q of w.camps){const r=74*fl;x.globalAlpha=n*.75;x.drawImage(g,q.x-r,q.y-r*.8,r*2,r*1.6)}
      let k=0;for(const f of w.fires){if((k++&3)||f[0]%W*T<L-40||f[0]%W*T>R+40)continue;x.globalAlpha=n*.3;x.drawImage(g,f[0]%W*T-34,(f[0]/W|0)*T-34,68,68)}
      if(w.ranger&&w.ranger.on){const lr=w.ranger.lamp?84:44;x.globalAlpha=n*(w.ranger.lamp?.36:.34);x.drawImage(g,w.ranger.x-lr,w.ranger.y-lr,lr*2,lr*1.75)}x.globalCompositeOperation='source-over';x.globalAlpha=1}
    if(n>.25){
      x.globalCompositeOperation='lighter';
      if(e.temp>12&&e.rainNow<.3&&this.cam.z>.9)for(let y=ty0;y<=ty1;y++)for(let q=tx0;q<=tx1;q++){const h=hash2(q,y,31);if(h>.035)continue;const b=w.biome[y*W+q];if(b!==2&&b!==6&&b!==3)continue;const p=Math.sin(t*(1.1+h*20)+h*900);if(p<0)continue;const fx=q*T+4+Math.sin(t*.7+h*400)*7,fy=y*T-4+Math.cos(t*.9+h*300)*5;x.globalAlpha=p*n;x.drawImage(this.glow,fx-7,fy-7,14,14)}
      x.globalAlpha=n*.5;x.fillStyle='#9db8ee';if(!e.frozen)for(let y=ty0;y<=ty1;y++)for(let q=tx0;q<=tx1;q++){const i=y*W+q;if(w.biome[i]>1||w.dry[i])continue;const h=hash2(q,y,77);if(h>.16)continue;if(Math.sin(t*1.7+h*200)>.2)x.fillRect(q*T+(h*300%6|0),y*T+(h*700%7|0),2,1)}
      x.globalCompositeOperation='source-over';
      if(this.cam.z>1.2){x.globalAlpha=n;x.fillStyle='#ffe27a';for(const a of w.carn||[]){if(a.dead||a._v===2||a.act===A.REST)continue;const s=a._f||1;if(a._v===1){x.fillRect(a._x-1,a._y-a.s*8,1,1);x.fillRect(a._x+1,a._y-a.s*8,1,1)}}}
      x.globalAlpha=1}
    // 雨雪：屏幕空间
    x.setTransform(1,0,0,1,0,0);
    if(e.rainNow>.04){const snow=e.temp<6,N=Math.floor((snow?150:210)*e.rainNow*(.35+.65*this.q)*Math.min(2.2,CW*CH/9e5)),d=this.dpr;
      if(snow){x.fillStyle='#f6faff';for(let i=0;i<N;i++){const h=hash2(i,1,3),k=hash2(i,2,3),s=(1+((i%3)))*d,sp=40+k*50;x.globalAlpha=.55+.4*k;x.fillRect((h*CW*1.2+Math.sin(t*1.2+i)*16*d+t*14*d)%CW,(k*CH+t*sp*d)%CH,s,s)}}
      else{x.strokeStyle='rgba(206,226,246,.55)';x.lineWidth=d;x.beginPath();for(let i=0;i<N;i++){const h=hash2(i,1,3),k=hash2(i,2,3),sp=620+k*380,Y=(k*CH*1.3+t*sp*d)%(CH+30)-20,X=((h*CW*1.3-t*sp*.2*d)%CW+CW)%CW,l=(9+k*9)*d;x.moveTo(X,Y);x.lineTo(X-l*.2,Y+l)}x.stroke();
        x.setTransform(Z,0,0,Z,ox,oy);x.strokeStyle='rgba(230,242,250,.6)';x.lineWidth=.5;x.beginPath();const M=N>>2;for(let i=0;i<M;i++){const tk=Math.floor(t*2.6+hash2(i,9,9)*7),ph=(t*2.6+hash2(i,9,9)*7)%1,X=L+hash2(i,tk,11)*(R-L),Y=U+hash2(i,tk,12)*(D-U),r=.5+ph*1.7;x.moveTo(X+r,Y);x.ellipse(X,Y,r,r*.5,0,0,6.283)}x.stroke();x.setTransform(1,0,0,1,0,0)}
      x.globalAlpha=1;if(e.rainNow>.95&&!this.calm&&Math.random()<.004)this.flash=Math.max(this.flash,.5)}
    if(this.flash>0){x.globalAlpha=this.flash*.75;x.fillStyle='#fffdf0';x.fillRect(0,0,CW,CH);x.globalAlpha=1;this.flash=Math.max(0,this.flash-.045)}
    if(e.frozen||e.ice>.1){const g=x.createLinearGradient(0,0,0,CH);g.addColorStop(0,'rgba(210,232,250,.22)');g.addColorStop(.5,'rgba(210,232,250,.04)');g.addColorStop(1,'rgba(210,232,250,.2)');x.fillStyle=g;x.fillRect(0,0,CW,CH)}},
  overlay(x,w,t,Z,ox,oy){
    x.setTransform(Z,0,0,Z,ox,oy);x.imageSmoothingEnabled=false;
    if(w.names.size||w.ranger&&w.ranger.on){const fs=clamp(13/this.cam.z,2.5,9);x.font=`600 ${fs}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;x.textAlign='center';x.textBaseline='alphabetic';
      for(const[id,nm]of w.names){const a=w.byId.get(id);if(!a||a._x==null||a.hid>0)continue;const y=a._y-15-a.s*11;x.lineWidth=fs*.28;x.lineJoin='round';x.strokeStyle='#10201b';x.strokeText(nm,a._x,y);x.fillStyle='#fff6d8';x.fillText(nm,a._x,y)}
      if(w.ranger&&w.ranger.on)for(const a of w.animals)if(a.trust>0&&a._x!=null&&Math.hypot(a.x-w.ranger.x,a.y-w.ranger.y)<70)for(let k=0;k<Math.min(5,a.trust);k++)x.drawImage(this.heart,a._x-Math.min(5,a.trust)*2.5+k*5,a._y-12-a.s*10,5,5)}
    const a=this.sel&&w.byId.get(this.sel);if(a&&a._x!=null){const y=a._y-16-a.s*11-Math.abs(Math.sin(t*3))*3;x.fillStyle='#10201b';x.fillRect(a._x-4,y-1,9,5);x.fillStyle=UIC[a.sp];x.fillRect(a._x-3,y,7,2);x.fillRect(a._x-2,y+2,5,1);x.fillRect(a._x-1,y+3,3,1);x.fillRect(a._x,y+4,1,1)}
    if(this.ring){const r=this.ring;x.strokeStyle='#fff';x.lineWidth=1.6/this.cam.z;x.setLineDash([5/this.cam.z,4/this.cam.z]);x.beginPath();x.arc(r.x,r.y,r.r,0,6.283);x.stroke();x.setLineDash([])}}
};

/* ---------- 守林人、营地与火焰的素材，以及环境小生命 ---------- */
Object.assign(View,{
  spr:{},birds:[],bfly:[],rain0:0,bow:0,star:0,
  initExtras(){
    const S=this.spr,f=new Px(9,7);f.e(3.5,3,3,1.6,[150,186,206]);f.p(7,2,[110,146,170]);f.p(7,4,[110,146,170]);f.p(2,2,[20,24,30]);S.fish=f.outline(.35).canvas();
    S.fire=[0,1,2].map(k=>{const P=new Px(12,16);for(let y=0;y<13;y++){const w=(1-Math.pow(y/13,1.5))*4.6,c=y>8?[206,72,38]:y>4?[244,138,48]:[255,216,104];for(let u=-w;u<=w;u++)P.p(6+u+Math.sin(y*.8+k*2.1)*(y/6),14-y,Math.abs(u)>w-1.3?[214,82,40]:c)}return P.canvas()});
    const cp=new Px(18,9);cp.l(3,7,14,4,[112,76,50],2);cp.l(3,4,14,7,[134,92,60],2);for(const[a,b]of[[1,7],[5,8],[9,8],[13,8],[16,6]])cp.r(a,b-1,2,2,[142,140,136]);S.logs=cp.outline(.4).canvas();
    const t=new Px(38,30);for(let y=0;y<22;y++){const h=y*.78;for(let u=-h;u<=h;u++){const l=u<-h*.1;t.p(19+u,5+y,(l?[226,196,132]:[186,146,92]).map(v=>v*(hash2(u|0,y,4)*.08+.94)))}}for(let y=8;y<22;y++){const h=(y-8)*.36;for(let u=-h;u<=h;u++)t.p(17+u,5+y,[62,48,44])}t.l(19,2,19,6,[120,84,54]);t.r(20,2,5,3,[214,84,60]);S.tent=t.outline(.38).canvas();
    const b=new Px(14,8);b.e(7,5,5.4,2.4,[128,98,68]);b.e(7,5,3,1.5,[40,30,28],{flat:1});S.hole=b.outline(.5).canvas();
    const bo=new Px(5,6);bo.r(1,1,3,2,[226,70,56]);bo.r(1,3,3,1,[250,244,236]);S.bob=bo.outline(.3).canvas();
    S.rg={};for(let v=0;v<3;v++)for(let k=0;k<5;k++)S.rg[v+''+k]=this.paintRanger(v,k);
  },
  paintRanger(view,f){const P=new Px(20,28),cx=10,g=26,sk=[240,196,156],hat=[196,154,88],hd=[152,112,62],coat=[62,132,104],cd=[44,98,80],pt=[92,76,66],bt=[56,44,42],pk=[176,92,58],mv=f<4,ph=f&3,A1=mv?[2,0,-2,0][ph]:0,bob=mv&&(ph&1)?-1:0,b=bob;
    if(view===0){P.r(cx-1+A1,g-5,2,4,pt);P.r(cx-1+A1,g-1,3,1,bt);P.r(cx-1-A1,g-5,2,4,pt.map(v=>v*.8));P.r(cx-1-A1,g-1,3,1,bt);P.r(cx-5,g-13+b,3,6,pk);P.r(cx-3,g-13+b,6,8,coat);P.r(cx-3,g-7+b,6,1,cd);P.r(cx+A1*.6-1,g-12+b,2,5,cd);P.p(cx+A1*.6,g-7+b,sk);P.r(cx-2,g-19+b,6,6,sk);P.r(cx-3,g-19+b,2,4,[96,62,44]);P.p(cx+2,g-17+b,[36,28,30]);P.r(cx-5,g-20+b,11,1,hd);P.r(cx-3,g-23+b,7,3,hat);P.r(cx-3,g-21+b,7,1,[214,84,60])}
    else{const bk=view===2;P.r(cx-3,g-5-(A1>0?1:0),2,4,pt);P.r(cx-3,g-1-(A1>0?1:0),2,1,bt);P.r(cx+1,g-5-(A1<0?1:0),2,4,pt);P.r(cx+1,g-1-(A1<0?1:0),2,1,bt);P.r(cx-4,g-13+b,8,8,coat);P.r(cx-4,g-7+b,8,1,cd);P.r(cx-6,g-13+b,2,5+(A1>0?1:0),cd);P.r(cx+4,g-13+b,2,5+(A1<0?1:0),cd);if(bk){P.r(cx-3,g-13+b,6,6,pk);P.r(cx-3,g-11+b,6,1,pk.map(v=>v*.7))}else{P.p(cx-6,g-8+b,sk);P.p(cx+5,g-8+b,sk);P.r(cx-1,g-13+b,2,2,[236,216,160])}
      P.r(cx-3,g-19+b,6,6,bk?[96,62,44]:sk);if(!bk){P.p(cx-2,g-16+b,[36,28,30]);P.p(cx+1,g-16+b,[36,28,30])}P.r(cx-6,g-20+b,12,1,hd);P.r(cx-3,g-23+b,6,3,hat);P.r(cx-3,g-21+b,6,1,[214,84,60])}
    return P.outline(.34).canvas()},
  extras(w,rows,L,U,R,D,t){const S=this.spr,put=(x,y,draw)=>{if(x<L-40||x>R+40||y<U-40||y>D+40)return;rows[clamp(y>>3,0,H-1)].push({x,y,draw})};
    if(t-(this.holeT||-9)>1.5||this.holeW!==w){this.holeT=t;this.holeW=w;const m=new Map();for(const a of w.animals)if(a.sp===3){const k=(a.hx>>3)*1000+(a.hy>>3);const o=m.get(k);if(o)o.n++;else m.set(k,{x:Math.round(a.hx),y:Math.round(a.hy),n:1})}this.holes=[...m.values()]}
    for(const q of this.holes)put(q.x,q.y-3,x=>{x.drawImage(S.hole,q.x-7,q.y-6)});
    for(const f of w.fires){const X=f[0]%W*T+4,Y=(f[0]/W|0)*T+6;put(X,Y,x=>{x.drawImage(S.fire[Math.floor(t*9+f[0])%3],X-6,Y-14+(f[0]%3))});if(Math.random()<.02*this.q)this.part({k:'d',x:X,y:Y-12,vx:4+Math.random()*6,vy:-14-Math.random()*8,l:1.6,m:1.6,c:Math.random()<.3?'#ffb35c':'#6a6462',s:Math.random()<.3?1:3})}
    for(const q of w.camps){put(q.x,q.y,x=>{x.drawImage(S.logs,q.x-9,q.y-6);if(q.t>60)x.drawImage(S.fire[Math.floor(t*8)%3],q.x-6,q.y-15)});if(Math.random()<.05)this.part({k:'d',x:q.x,y:q.y-14,vx:3,vy:-13,l:1.5,m:1.5,c:Math.random()<.4?'#ffc36a':'#8b8886',s:1})}
    if(!w.nbT||w.nbT<t-1||w.nbD){w.nbT=t;w.nbD=0;w.fence=[];for(let i=0;i<W*H;i++)if(w.build[i]===1)w.fence.push(i)}
    for(const i of w.fence){const X=i%W*T,Y=(i/W|0)*T+7,l=w.build[i-1]===1,r=w.build[i+1]===1,u=w.build[i-W]===1,d=w.build[i+W]===1;put(X+4,Y,x=>{x.fillStyle='rgba(13,26,46,.25)';x.fillRect(X+3,Y,5,1);x.fillStyle='#4a3220';x.fillRect(X+2,Y-9,4,9);x.fillStyle='#a5764a';x.fillRect(X+3,Y-8,2,8);x.fillStyle='#cfa070';x.fillRect(X+3,Y-8,1,1);
      const H1=(a,b)=>{for(const h of[-7,-4]){x.fillStyle='#4a3220';x.fillRect(a,Y+h-.5,b,2.4);x.fillStyle='#b9865a';x.fillRect(a,Y+h,b,1.2)}};if(l)H1(X,3);if(r)H1(X+5,3);if(u||d){x.fillStyle='#4a3220';x.fillRect(X+2.5,Y-(u?12:7),3,u?8:7);x.fillStyle='#b9865a';x.fillRect(X+3.2,Y-(u?12:7),1.4,u?8:7)}})}
    if(typeof Story!=='undefined')Story.draw(put,w,t);
    const g=w.ranger;if(g){if(!g.cabin)put(g.cx,g.cy,x=>{x.drawImage(S.tent,g.cx-19,g.cy-26)});
      if(g.on)put(g.x,g.y,x=>{const v=g.view||0,f=g.mv?Math.floor((g.walk||0)/5)&3:4,im=S.rg[v+''+f],ri=(g.y/T|0)*W+(g.x/T|0),wet=w.biome[ri]<2&&w.build[ri]!==2&&!w.env.frozen;x.globalAlpha=.25;x.drawImage(Flora.shadow.s,g.x-6,g.y-2);x.globalAlpha=1;const h=wet?23:28;x.save();x.translate(g.x,g.y);if(v===0&&g.f<0)x.scale(-1,1);x.drawImage(im,0,0,20,h,-10,-26+(wet?3:0),20,h);x.restore();
        if(g.cast){const c=g.cast;x.strokeStyle='#f3efe0';x.lineWidth=.5;x.beginPath();x.moveTo(g.x+(c.x>g.x?6:-6),g.y-16);x.quadraticCurveTo((g.x+c.x)/2,g.y-20,c.x,c.y-3);x.stroke();x.drawImage(S.bob,c.x-2,c.y-4+(c.bite?3:Math.sin(t*3)*.8));if(c.bite){x.fillStyle='#10201b';x.fillRect(g.x-2,g.y-36,5,10);x.fillStyle='#f4d35e';x.fillRect(g.x-1,g.y-35,3,5);x.fillRect(g.x-1,g.y-29,3,2)}}})}
  },
  /* 蝴蝶、落叶、花瓣、雪地脚印、鱼跃、飞鸟 */
  life(x,w,t,dt,L,U,R,D,n){const e=w.env,s=w.season,Q=this.q,near=this.cam.z>1.1,rn=Math.random;if(this.calm)return;
    if(near&&Q>.3){
      if((s===0||s===2)&&rn()<dt*(s===2?9:5)*Q){const q=Scenery.rows[clamp((U+rn()*(D-U))>>3,0,H-1)];const b=q.length&&q[rn()*q.length|0];if(b&&b.t==='b'&&b.x>L&&b.x<R&&(s===2||b.v===2))this.part({k:'leaf',x:b.x+(rn()-.5)*14,y:b.y-22,vx:5,vy:9,l:2.4,m:2.4,s:rn()*6,c:s===2?['#e0803a','#c8503a','#e6b848'][b.v]:'#f4b8cc'})}
      if(e.snow>.35)for(const a of w.animals)if(a.v>.25&&a._x>L&&a._x<R&&a._y>U&&a._y<D&&rn()<dt*7*Q&&w.biome[(a.y/T|0)*W+(a.x/T|0)]>1)this.part({k:'print',x:a._x+(rn()<.5?-2:1),y:a._y,vx:0,vy:0,l:7,m:7});
      if(!e.frozen&&rn()<dt*.9){const X=L+rn()*(R-L),Y=U+rn()*(D-U),i=(Y/T|0)*W+(X/T|0);if(w.biome[i]===0&&w.fish[(Y>>6)*w.CW+(X>>6)]>3){this.part({k:'fish',x:X,y:Y,vx:10,vy:-30,l:.7,m:.7});this.part({k:'rip',x:X,y:Y,l:1.3,m:1.3,vx:0,vy:0})}}
      const want=s<2&&n<.3&&e.rainNow<.2&&e.temp>10?Math.round(7*Q):0;while(this.bfly.length<want)this.bfly.push({x:L+rn()*(R-L),y:U+rn()*(D-U),a:rn()*6,c:['#f6e27a','#f4a6c0','#a8c8f8','#ffffff'][rn()*4|0]});if(this.bfly.length>want)this.bfly.length=want;
      for(const b of this.bfly){b.a+=(rn()-.5)*dt*9;b.x+=Math.cos(b.a)*dt*16;b.y+=Math.sin(b.a)*dt*11;if(b.x<L-20||b.x>R+20||b.y<U-20||b.y>D+20){b.x=L+rn()*(R-L);b.y=U+rn()*(D-U)}const f=Math.sin(t*22+b.a)>0;x.fillStyle=b.c;const X=Math.round(b.x),Y=Math.round(b.y+Math.sin(t*5+b.a)*2);if(f){x.fillRect(X-2,Y-1,2,2);x.fillRect(X+1,Y-1,2,2)}else{x.fillRect(X-1,Y-2,1,2);x.fillRect(X+1,Y-2,1,2)}x.fillStyle='#3a2c28';x.fillRect(X,Y-1,1,2)}
    }
    if(n<.5&&e.rainNow<.5&&this.birds.length<1&&rn()<dt*.05){const d=rn()<.5?1:-1,y=U+rn()*(D-U)*.8;this.birds.push({x:d>0?L-60:R+60,y,d,n:4+(rn()*5|0)})}
    for(const b of this.birds){b.x+=b.d*dt*58;b.y-=dt*5;for(let k=0;k<b.n;k++){const r=(k+1)>>1,X=Math.round(b.x-b.d*r*11),Y=Math.round(b.y+(k&1?1:-1)*r*7),f=Math.sin(t*9+k)>0;x.globalAlpha=.16;x.fillStyle='#0d1a2e';x.fillRect(X-3+10,Y+44,6,2);x.globalAlpha=1;x.fillStyle='#f4f2ec';x.fillRect(X-1,Y,3,1);x.fillStyle='#46505a';if(f){x.fillRect(X-3,Y-1,2,1);x.fillRect(X+2,Y-1,2,1);x.fillRect(X-4,Y-2,1,1);x.fillRect(X+4,Y-2,1,1)}else{x.fillRect(X-3,Y+1,2,1);x.fillRect(X+2,Y+1,2,1)}}}
    this.birds=this.birds.filter(b=>b.x>L-90&&b.x<R+90)},
  /* 天象：雨后彩虹、冬夜极光、晴夜流星 */
  sky(x,w,t,dt){const e=w.env,CW=this.cv.width,CH=this.cv.height;x.setTransform(1,0,0,1,0,0);if(this.calm)return;
    if(this.rain0>.35&&e.rainNow<.2&&e.night<.15&&e.temp>6)this.bow=1;this.rain0+=(e.rainNow-this.rain0)*Math.min(1,dt*2);if(e.rainNow>.3)this.rain0=Math.max(this.rain0,e.rainNow);this.bow=Math.max(0,this.bow-dt*.07);
    if(this.bow>0){const a=Math.sin(Math.min(1,this.bow)*3.1416),r=Math.max(CW*.62,CH*.42);x.lineWidth=CH*.013;['#e8604c','#f2a24a','#f4dc62','#7cc66a','#5aa8e0','#8d7ce0'].forEach((c,i)=>{x.globalAlpha=a*.5*Math.max(0,1-e.night*2.5);x.strokeStyle=c;x.beginPath();x.arc(CW*.55,CH*.62,r-i*x.lineWidth,3.35,6.07);x.stroke()});x.globalAlpha=1}
    if(e.night>.6&&e.temp<7&&e.rainNow<.15){const a=(e.night-.6)*.75;x.globalCompositeOperation='lighter';for(let i=0;i<34;i++){const p=i/34,h=CH*(.12+.09*Math.sin(t*.35+p*7)+.05*Math.sin(t*.8+p*17)),y=CH*(.15+.05*Math.sin(p*5+t*.2));x.globalAlpha=a*(.26+.2*Math.sin(t*.6+p*11));x.fillStyle=i%5===0?'#8a6cf0':'#4fe0a4';x.fillRect(p*CW,y,CW/34+1,h)}x.globalCompositeOperation='source-over';x.globalAlpha=1}
    if(e.night>.7&&e.rainNow<.1){if(this.star<=0&&Math.random()<dt*.12){this.star=1;this.sx=CW*(.2+.7*Math.random());this.sy=CH*(.05+.25*Math.random())}}if(this.star>0){const p=1-this.star,k=this.dpr;x.fillStyle='#fffbe0';for(let i=0;i<12;i++){x.globalAlpha=(1-i/12)*Math.sin(p*3.1416);x.fillRect(this.sx-p*150*k+i*4*k,this.sy+p*70*k-i*1.9*k,2*k,2*k)}x.globalAlpha=1;this.star-=dt*1.5}},
});
const UIC=['#3987e5','#d95926','#9085e9','#c98500','#d55181'];
