/* ============================================================
   模拟核心：不依赖任何画面代码。同一种子 + 同样操作 = 同样结果。
   每个 tick 是固定步长，倍速只改变每秒执行多少个 tick。
   ============================================================ */
const T=8, W=160, H=120, PW=W*T, PH=H*T, TPD=480, TPS=20, DPS=6, DPY=DPS*4;
const B={DEEP:0,SHALLOW:1,GRASS:2,FOREST:3,DESERT:4,MOUNT:5,SWAMP:6,BARREN:7};
const BN=['湖泊','河流','草原','森林','沙漠','山地','沼泽','荒地'];
/* 各地形：肥力 / 通行速度 / 遮蔽 / 温差 */
const B_FERT=[0,0,1,.8,.22,.28,1.05,.05];
const B_SPD=[.35,.55,1,.86,.9,.62,.68,.92];
const B_COVER=[0,0,.05,.42,0,.18,.28,0];
const B_TEMP=[0,0,0,-1.5,6,-6,.5,1];
/* 各季节地表主色：渲染取它做调色板，模拟取它算保护色 */
const GROUND=[
 [[38,96,142],[66,142,176],[124,176,82],[74,132,70],[218,190,128],[138,138,128],[96,126,82],[128,112,94]],
 [[34,100,152],[62,150,186],[104,162,66],[52,114,62],[224,192,120],[142,138,124],[82,118,70],[132,112,90]],
 [[40,90,130],[70,132,160],[182,158,78],[150,112,58],[212,182,126],[138,130,118],[122,116,72],[126,108,92]],
 [[44,82,118],[84,130,156],[150,154,118],[104,118,100],[206,188,150],[146,148,148],[112,118,98],[124,116,106]]];
const SNOW=[232,238,244];
const SEASON=['春','夏','秋','冬'];

const GENES=['体型','速度','视野','寿命','繁殖频率','攻击力','防御力','新陈代谢','体温偏好','环境适应','记忆','群居性','警觉性','毛色色相','毛色明度','免疫力'];
const G={SIZE:0,SPEED:1,VIS:2,LIFE:3,REP:4,ATK:5,DEF:6,MET:7,TPREF:8,INS:9,MEM:10,SOC:11,CAU:12,HUE:13,SHADE:14,IMM:15}, NG=16;
const SP=['草鹿','赤狼','铁角兽','野兔','棕熊'], NSP=5;  // 0 草食 1 肉食 2 入侵草食 3 小型草食 4 杂食
const SP_ROLE=['草食动物','肉食动物','入侵草食动物','小型草食动物','杂食动物'];
const RARE=[null,[240,238,230],[54,50,60],[242,198,84]], RAREN=['','白化','黑化','金色'];
const FOUND=[
 [.45,.45,.45,.5,.45,.12,.3,.45,.45,.4,.45,.6,.5,.35,.5,.42],
 [.5,.5,.55,.5,.4,.5,.35,.45,.45,.45,.5,.4,.3,.62,.42,.42],
 [.72,.46,.5,.55,.68,.5,.66,.5,.5,.6,.5,.7,.45,.5,.35,.5],
 [.5,.55,.5,.5,.55,.1,.15,.5,.45,.45,.3,.5,.6,.45,.5,.42],
 [.5,.4,.5,.5,.4,.5,.5,.4,.42,.6,.6,.2,.2,.45,.45,.5]];
const ACT=['休息','觅食','进食','寻找水源','饮水','逃跑','求偶','交配','集群','探索','潜行接近','追击猎物','进食猎物','跟随母亲','警戒','躲进洞穴','捕鱼','冬眠','跟随守林人'];
const A={REST:0,FORAGE:1,EAT:2,SEEKW:3,DRINK:4,FLEE:5,COURT:6,MATE:7,HERD:8,EXPLORE:9,STALK:10,CHASE:11,FEED:12,FOLLOW:13,ALERT:14,HIDE:15,FISH:16,HIB:17,PAL:18};
const CAUSE=['饥饿','脱水','被捕食','衰老','严寒','酷热','陨石撞击','猎物反击','被上帝移除','疫病','山火','兽夹','被偷猎'];
const PTYPE=['草丛','浆果丛','野花','芦苇','仙人掌','高山苔草'];
const DEFAULTS={rain:1,temp:0,regrow:1,mut:.05,migrate:0};

const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const hash2=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  return lerp(lerp(hash2(xi,yi,s),hash2(xi+1,yi,s),fx),lerp(hash2(xi,yi+1,s),hash2(xi+1,yi+1,s),fx),fy)}
function fbm(x,y,s,o){let a=.5,v=0,n=0;for(let i=0;i<o;i++){v+=a*vnoise(x,y,s+i*17);n+=a;a*=.5;x*=2.03;y*=2.03}return v/n}
function hsl(h,s,l){h=((h%360)+360)%360;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)))));return[f(0),f(8),f(4)]}
/* 毛色由两个基因决定，画面与保护色计算共用 */
function coat(sp,hue,shade){
  if(sp===1)return hsl(326+68*hue,.44-.14*shade,.17+.44*shade);
  if(sp===3)return hsl(20+38*hue,.34-.12*shade,.3+.5*shade);
  if(sp===4)return hsl(12+26*hue,.42-.1*shade,.15+.34*shade);
  if(sp===2)return hsl(262+70*hue,.24,.2+.42*shade);
  return hsl(14+82*hue,.46-.12*shade,.27+.5*shade);
}

const ISO=.23; // 平均遗传距离超过它就无法交配
const nudge=(v,s)=>v+clamp(s*.034,-.45,.45);
class World{
  constructor(o={}){
    this.seed=(o.seed>>>0)||1; this.mode=o.mode||'normal'; this.scenario=o.scenario||1;
    this.rs=this.seed; this.tick=Math.floor(TPD*.3);
    this.params=Object.assign({},DEFAULTS,o.params);
    this.env={temp:14,air:14,rainNow:0,wx:0,wxLeft:TPD,moist:.6,level:1,snow:0,ice:0,frozen:false,dust:0,droughtTo:0,stormTo:0,iceTo:0,g:1,night:0};
    this.schedule=o.schedule?JSON.parse(JSON.stringify(o.schedule)):[];
    this.nextId=1; this.animals=[]; this.byId=new Map(); this.records=new Map(); this.corpses=[]; this.plants=[]; this.nextPid=1;
    this.born=0; this.died=0; this.cause=SP.map(()=>new Array(CAUSE.length).fill(0)); this.maxGen=0; this.lifeLog=[]; this.wb=0; this.wd=0;
    this.hist=[]; this.histEvery=TPD/2; this.log=[]; this.founderMean=SP.map(()=>null); this.peak=SP.map(()=>0); this.pk=SP.map(()=>0); this.extinct=SP.map(()=>false);
    this.names=new Map(); this.fires=[]; this.burn=new Uint8Array(W*H); this.ash=new Uint8Array(W*H); this.camps=[]; this.ranger=null; this.quest={}; this.plague=0; this.build=new Uint8Array(W*H); this.bridges=[]; this.traps=[]; this.poacher=null; this.eras=[]; this.eraEvery=4;
    this.fx=[]; this.fxOn=false; this.dirty=[]; this.keep=new Set();
    this.biome=new Uint8Array(W*H); this.depth=new Uint8Array(W*H); this.dry=new Uint8Array(W*H);
    this.elev=new Float32Array(W*H); this.fert=new Float32Array(W*H);
    this.wn=new Int32Array(W*H); this.wd2=new Float32Array(W*H);
    this.plantAt=new Int32Array(W*H).fill(-1);
    this.CW=Math.ceil(PW/64); this.CH=Math.ceil(PH/64);
    this.pcell=Array.from({length:this.CW*this.CH},()=>[]);
    this.pbio=new Float32Array(this.CW*this.CH);
    this.head=new Int32Array(this.CW*this.CH).fill(-1); this.next=new Int32Array(4096);
    this.ccount=new Uint16Array(this.CW*this.CH); this.fish=new Float32Array(this.CW*this.CH); this.fcap=new Float32Array(this.CW*this.CH); this.carn=[]; this.bears=[];
    this.genMap(); this.climate(); this.waterField(); this.fish.set(this.fcap.map(v=>v*.8));
    if(!o.bare){
      const c=o.counts||{};
      this.seedPlants(c.plants??300);
      this.found(0,c.herb??80); this.found(1,c.carn??15);
      if(c.rabbit??30)this.found(3,c.rabbit??30); if(c.bear??6)this.found(4,c.bear??6);
      this.sample(true);
      this.note('world','世界诞生：'+(c.herb??80)+' 只草鹿、'+(c.carn??15)+' 只赤狼、'+(c.rabbit??30)+' 只野兔、'+(c.bear??6)+' 头棕熊、'+(c.plants??300)+' 株植物');
    }
  }
  rnd(){let t=this.rs=this.rs+0x6D2B79F5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
  gauss(){return Math.sqrt(-2*Math.log(this.rnd()+1e-12))*Math.cos(6.283185*this.rnd())}
  get day(){return this.tick/TPD}
  get season(){return Math.floor(this.day/DPS)%4}
  note(k,t,id){this.log.push({d:+this.day.toFixed(2),k,t,id});if(this.log.length>120)this.log.shift()}
  fxAdd(k,x,y,v){if(this.fxOn&&this.fx.length<260)this.fx.push({k,x,y,v})}

  /* ---------- 程序化地图 ---------- */
  genMap(){
    const s=this.seed%100000,n=W*H,moist=new Float32Array(n),el=this.elev,isl=this.mode==='islands';
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;
      const wx=x+10*(fbm(x/22,y/22,s+91,2)-.5),wy=y+10*(fbm(x/22,y/22,s+57,2)-.5);
      el[i]=fbm(wx/34,wy/34,s,5); moist[i]=fbm(wx/40+9,wy/40+3,s+300,4);
      this.fert[i]=.55+.9*fbm(x/12,y/12,s+700,3);
    }
    const q=(arr,f,test)=>{const a=[];for(let i=0;i<n;i++)if(!test||test(i))a.push(arr[i]);a.sort((p,r)=>p-r);return a[Math.floor(clamp(f,0,.9999)*a.length)]};
    const lake=q(el,isl?.05:.085),mtn=q(el,.9);
    const bi=this.biome; bi.fill(B.GRASS);
    for(let i=0;i<n;i++){if(el[i]<lake)bi[i]=B.DEEP;else if(el[i]>mtn)bi[i]=B.MOUNT}
    if(isl)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const w=9*(fbm(y/14,x/60,s+44,3)-.5),e=5*(fbm(x/9,y/9,s+45,2)-.3);
      if(Math.abs(x-W/2+w*1.6)<8+e*.4||x<3+e||y<3+e||x>W-4-e||y>H-4-e)bi[y*W+x]=B.DEEP}
    const land=i=>bi[i]===B.GRASS;
    const des=q(moist,.15,land),wet=q(moist,.56,land),low=q(el,.3,land),sw=q(moist,.62,land);
    for(let i=0;i<n;i++)if(land(i)){
      if(moist[i]<des)bi[i]=B.DESERT; else if(moist[i]>sw&&el[i]<low)bi[i]=B.SWAMP; else if(moist[i]>wet)bi[i]=B.FOREST;
    }
    if(!isl)this.genRivers(s,4+(s%2));
    else{ // 每座岛各有一处淡水湖
      for(const cx of[W*.25,W*.75])for(let k=0;k<2;k++){let bx=0,by=0,bs=9;for(let t=0;t<60;t++){const x=Math.floor(cx+(this.rnd()-.5)*44),y=Math.floor(H*(.25+.5*k)+(this.rnd()-.5)*30),e=el[y*W+x];if(bi[y*W+x]!==B.DEEP&&e<bs){bs=e;bx=x;by=y}}
        this.blob(bx,by,3.6,B.DEEP)}
    }
    this.shore();
  }
  blob(cx,cy,r,b){for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(H-1,cy+r);y++)for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(W-1,cx+r);x++)
    if(Math.hypot(x-cx,y-cy)<=r*(.8+.4*hash2(x>>1,y>>1,this.seed)))this.biome[y*W+x]=b}
  /* 河流：从高处沿最小代价路径流向湖泊或世界边缘 */
  genRivers(s,num){
    const bi=this.biome,el=this.elev,n=W*H,src=[];
    const hi=[];for(let i=0;i<n;i++)if(bi[i]===B.MOUNT&&i%7===0)hi.push(i);
    for(let k=0;k<num&&hi.length;k++){let best=-1,bd=-1;for(let t=0;t<30;t++){const c=hi[Math.floor(this.rnd()*hi.length)];let d=1e9;for(const p of src)d=Math.min(d,Math.hypot(c%W-p%W,(c/W|0)-(p/W|0)));if(!src.length)d=el[c]*100;if(d>bd){bd=d;best=c}}src.push(best)}
    for(let k=0;k<src.length;k++){
      const D=new Float32Array(n).fill(1e9),P=new Int32Array(n).fill(-1),bk=[[src[k]]];D[src[k]]=0;let end=-1;
      const sx=src[k]%W,sy=src[k]/W|0;
      for(let c=0;c<bk.length&&end<0;c++){const L=bk[c];if(!L)continue;
        for(let q=0;q<L.length;q++){const i=L[q];if((D[i]|0)<c)continue;const x=i%W,y=i/W|0,far=Math.hypot(x-sx,y-sy);
          if(far>34&&(x===0||y===0||x===W-1||y===H-1||bi[i]===B.DEEP)){end=i;break}
          for(let d=0;d<4;d++){const nx=x+(d===0)-(d===1),ny=y+(d===2)-(d===3);if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;
            const c2=D[i]+1+22*Math.pow(Math.abs(fbm(nx/9,ny/9,s+800+k,3)-.5)*2,.8)+Math.max(0,el[j]-el[i])*160;
            if(c2<D[j]){D[j]=c2;P[j]=i;(bk[c2|0]||(bk[c2|0]=[])).push(j)}}}}
      let len=0;for(let i=end;i>=0;i=P[i]){len++;const x=i%W,y=i/W|0,r=len<30?1.5:1.05;
        for(let yy=-2;yy<=2;yy++)for(let xx=-2;xx<=2;xx++)if(Math.hypot(xx,yy)<=r){const a=x+xx,b=y+yy;if(a>=0&&b>=0&&a<W&&b<H&&bi[b*W+a]!==B.DEEP)bi[b*W+a]=B.SHALLOW}}
    }
  }
  /* 湖岸变浅；depth 决定水位下降时哪些水面先干涸 */
  shore(x0=0,y0=0,x1=W-1,y1=H-1){
    const bi=this.biome;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(W-1,x1);y1=Math.min(H-1,y1);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if(bi[i]>1){this.depth[i]=0;continue}
      let m=3;for(let r=1;r<=2&&m===3;r++)for(let k=0;k<8;k++){const a=x+[1,-1,0,0,1,1,-1,-1][k]*r,b=y+[0,0,1,-1,1,-1,1,-1][k]*r;if(a>=0&&b>=0&&a<W&&b<H&&bi[b*W+a]>1){m=r;break}}
      if(m===1&&bi[i]===B.DEEP)bi[i]=B.SHALLOW;
      this.depth[i]=bi[i]===B.DEEP?160+m*30:Math.floor(35+150*hash2(x>>2,y>>2,this.seed+5)*.8+(m-1)*40);
    }
  }
  isWet(i){return this.biome[i]<2&&!this.dry[i]}
  waterField(){
    this.fcap.fill(0);for(let i=0;i<W*H;i++)if(this.isWet(i))this.fcap[((i/W|0)>>3)*this.CW+((i%W)>>3)]+=this.biome[i]===B.DEEP?.42:.24;
    this.wfield()}
  wfield(){ // 多源 BFS：每个格子最近的水面
    const n=W*H,q=new Int32Array(n);let h=0,t=0;this.wn.fill(-1);this.wd2.fill(1e6);
    for(let i=0;i<n;i++)if(this.isWet(i)){this.wn[i]=i;this.wd2[i]=0;q[t++]=i}
    while(h<t){const i=q[h++],x=i%W,y=i/W|0,o=this.wn[i],ox=o%W,oy=o/W|0;
      for(let k=0;k<8;k++){const a=x+[1,-1,0,0,1,1,-1,-1][k],b=y+[0,0,1,-1,1,-1,1,-1][k];if(a<0||b<0||a>=W||b>=H)continue;const j=b*W+a,d=Math.hypot(a-ox,b-oy);
        if(d<this.wd2[j]-.001){if(this.wn[j]<0)q[t++]=j;this.wd2[j]=d;this.wn[j]=o}}}
  }
  updateDry(){const cut=(1-this.env.level)*190;let ch=0;for(let i=0;i<W*H;i++){if(this.biome[i]>1){if(this.dry[i]){this.dry[i]=0;ch++;this.dirty.push(i)}continue}
      const d=this.depth[i]<cut&&this.env.level<.97?1:0;if(d!==this.dry[i]){this.dry[i]=d;this.dirty.push(i);ch++}}
    if(ch)this.waterField()}

  /* ---------- 气候 ---------- */
  climate(){ // 每 20 tick 更新一次
    const e=this.env,d=this.day,yp=(d/DPY)%1,hr=d%1,P=this.params;
    const ice=e.iceTo>this.tick?1:0;e.ice+=(ice-e.ice)*.02;if(e.ice<.002)e.ice=0;
    e.dust*=.9985;if(e.dust<.01)e.dust=0;
    e.temp=15+10.5*Math.sin(6.28318*(yp-.125))+P.temp-19*e.ice-7*e.dust;
    e.air=e.temp+4*Math.sin(6.28318*(hr-.3))-e.rainNow*2;
    e.night=clamp((Math.cos(6.28318*(hr))-.12)*1.9,0,1);
    const drought=e.droughtTo>this.tick,storm=e.stormTo>this.tick;
    e.wxLeft-=20;
    if(e.wxLeft<=0){const pr=clamp([.4,.34,.3,.28][this.season]*P.rain,0,.95);
      if(e.wx===0&&this.rnd()<pr*1.5){e.wx=this.rnd()<.18*P.rain?2:1;e.wxLeft=TPD*(.25+.5*this.rnd())}
      else{e.wx=0;e.wxLeft=TPD*(.3+.6*this.rnd())}}
    if(P.rain<=0)e.wx=0;
    let target=e.wx===0?0:e.wx===1?.5:1;if(drought)target=0;if(storm)target=1.35;
    e.rainNow+=(target-e.rainNow)*.12;if(e.rainNow<.01)e.rainNow=0;
    const evap=.0026*(.5+Math.max(0,e.temp)/22)*(drought?2.4:1)*(.15+1.35*e.moist);
    e.moist=clamp(e.moist+e.rainNow*.016*(.4+.6*P.rain)-evap,0,1.2);
    const lt=clamp(.12+e.moist*2.1,.12,1);e.level+=(lt-e.level)*.012;
    const lk=Math.round(e.level*24);if(lk!==this._lk){this._lk=lk;this.updateDry()}
    e.snow+=(clamp((9-e.temp)/7,0,1)-e.snow)*.03;
    const fz=e.temp<(e.frozen?-5:-8);if(fz!==e.frozen){e.frozen=fz;this.note('climate',fz?'水面封冻，动物可以踏冰而过':'冰面消融')}
    const tc=e.tc=e.temp<=-3?0:e.temp<14?(e.temp+3)/17:e.temp<27?1:clamp(1-(e.temp-27)/18,.1,1);
    e.g=clamp(e.moist/.33,.03,1.2)*tc*P.regrow*(1-.6*e.dust);
  }
  tileTemp(i){return this.env.air+B_TEMP[this.biome[i]]}
  succession(){ // 缓慢的地貌演替
    for(let k=0;k<3;k++){const i=Math.floor(this.rnd()*W*H),b=this.biome[i],m=this.env.moist;if(b<2)continue;const x=i%W,y=i/W|0;
      const j=clamp(y+(this.rnd()*3|0)-1,0,H-1)*W+clamp(x+(this.rnd()*3|0)-1,0,W-1),nb=this.biome[j];
      let to=-1;
      if(b===B.BARREN&&m>.3&&nb>=2&&this.rnd()<.35)to=nb===B.BARREN?(this.rnd()<.1?B.GRASS:-1):nb===B.MOUNT?B.GRASS:nb;
      else if(b===B.GRASS&&m<.13&&nb===B.DESERT&&this.rnd()<.25)to=B.DESERT;
      else if(b===B.DESERT&&m>.8&&nb===B.GRASS&&this.rnd()<.16)to=B.GRASS;
      if(to>=0){this.biome[i]=to;this.dirty.push(i)}}
  }

  /* ---------- 植物 ---------- */
  seedPlants(n){let t=0;while(this.plants.length<n&&t++<n*60){const i=Math.floor(this.rnd()*W*H);if(this.rnd()<B_FERT[this.biome[i]]*this.fert[i])this.addPlant(i,.6+.4*this.rnd())}}
  crowd(i,r){const x=i%W,y=i/W|0;let c=0;for(let b=Math.max(0,y-r);b<=Math.min(H-1,y+r);b++)for(let a=Math.max(0,x-r);a<=Math.min(W-1,x+r);a++)if(this.plantAt[b*W+a]>=0)c++;return c}
  addPlant(i,f,force,kind){
    const b=this.biome[i];if(b<2||this.plantAt[i]>=0||(!force&&this.plants.length>=1500))return null;
    const r=hash2(i,this.nextPid,this.seed),ty=kind!=null?kind:b===B.DESERT?4:b===B.MOUNT?5:b===B.SWAMP?(r<.65?3:0):b===B.FOREST?(r<.6?1:0):(r<.62?0:r<.82?2:1);
    const max=[62,92,46,76,84,42][ty]*(.75+.5*this.rnd());
    const p={id:this.nextPid++,i,x:(i%W)*T+1.5+5*this.rnd(),y:(i/W|0)*T+2+5*this.rnd(),ty,bio:max*f,max,age:0};
    this.plantAt[i]=this.plants.length;this.plants.push(p);this.pcell[(p.y>>6)*this.CW+(p.x>>6)].push(p);return p}
  delPlant(p){const k=this.plantAt[p.i];if(k<0||this.plants[k]!==p)return;const l=this.plants.pop();if(l!==p){this.plants[k]=l;this.plantAt[l.i]=k}this.plantAt[p.i]=-1;p.bio=-1;
    const c=this.pcell[(p.y>>6)*this.CW+(p.x>>6)],q=c.indexOf(p);if(q>=0){c[q]=c[c.length-1];c.pop()}}
  growPlants(){
    const g=this.env.g,st=16;
    for(let k=this.plants.length-1-(this.tick%st);k>=0;k-=st){const p=this.plants[k];if(!p)continue;const b=this.biome[p.i],f=B_FERT[b]*this.fert[p.i]*(1.25-Math.min(.45,this.wd2[p.i]*.03))*(1+this.ash[p.i]/360);p.age+=st;
      const bank=this.wd2[p.i]<5?.5*this.params.regrow*this.env.tc:0; // 河岸湖畔靠地下水，旱季仍能生长
      const dg=p.ty===4?.55*this.params.regrow*clamp(this.env.temp/14,.1,1):b===B.SWAMP?Math.max(g,.3*this.params.regrow*(g>0?1:0)):Math.max(g,bank);
      if(dg<.07){p.bio-=p.max*.0012*(this.env.moist<.1?1.8:.35);if(p.bio<=.6){this.delPlant(p);continue}}
      if(this.rnd()<.0011*(dg<.35?3:1)){this.delPlant(p);continue} // 自然枯死，严冬与干旱时加剧
      p.bio=Math.min(p.max,p.bio+(.25+.75*p.bio/p.max)*f*dg*st*(GROW/TPD));
      if(p.bio>p.max*.6&&this.rnd()<.035*dg*f){const a=6.283*this.rnd(),r=2+5*this.rnd(),x=(p.i%W)+Math.round(Math.cos(a)*r),y=(p.i/W|0)+Math.round(Math.sin(a)*r);
        if(x>0&&y>0&&x<W-1&&y<H-1){const j=y*W+x;if(this.rnd()<B_FERT[this.biome[j]]*this.fert[j]&&this.crowd(j,2)<3)this.addPlant(j,.12)}}
    }
    if(this.rnd()<.02*g){const j=Math.floor(this.rnd()*W*H);if(this.rnd()<B_FERT[this.biome[j]]&&this.crowd(j,1)<1)this.addPlant(j,.12)} // 土壤种子库
  }

  /* ---------- 遗传 ---------- */
  founderGenes(sp){const g=new Uint8Array(NG*2),m=FOUND[sp];for(let k=0;k<NG;k++)for(let a=0;a<2;a++)g[k*2+a]=clamp(Math.round(m[k]*255+this.gauss()*(k>=G.HUE?42:32)),0,255);return g}
  /* 二倍体：每个基因从父母各随机取一条等位基因，再以一定概率突变 */
  meiosis(ga,gb,mut){const g=new Uint8Array(NG*2);
    for(let k=0;k<NG;k++){g[k*2]=ga[k*2+(this.rnd()<.5?0:1)];g[k*2+1]=gb[k*2+(this.rnd()<.5?0:1)];
      for(let a=0;a<2;a++)if(this.rnd()<this.params.mut){const o=g[k*2+a],d=this.gauss()*(this.rnd()<.06?70:22);let v=Math.round(o+d);if(v<0)v=-v;if(v>255)v=510-v;v=clamp(v,0,255);g[k*2+a]=v;if(v!==o)mut.push([k,v-o])}}
    return g}
  /* 基因型 → 表现型。每一项优势都有对应代价。 */
  express(a){
    const e=k=>(a.g[k*2]+a.g[k*2+1])/510,c=a.sp===1,rb=a.sp===3,br=a.sp===4,pick=(x,y,z)=>rb?y:br?z:x;
    const s=pick(.65+.85*e(G.SIZE),.36+.22*e(G.SIZE),1.3+.5*e(G.SIZE));a.s=s;a.mass=Math.pow(s,2.1);a.m6=Math.pow(a.mass,.6);
    const sp=e(G.SPEED),vi=e(G.VIS),li=e(G.LIFE),re=e(G.REP),at=e(G.ATK),df=e(G.DEF),me=e(G.MET),ins=e(G.INS),mm=e(G.MEM),im=e(G.IMM);
    a.vmax=(c?1.04+1.16*sp:pick(.86+1.2*sp,.92+1.2*sp,.86+.9*sp))*(1.16-.16*s)*(1-(c?.1:.2)*df)*(1-.05*at);
    a.vis=(36+82*vi)*(rb?.85:1);
    a.life=Math.round(TPD*pick(22+34*li,11+15*li,48+50*li)*(.88+.24*this.rnd()));
    a.mature=Math.round(TPD*pick(2.2+3.6*li,1.1+1.4*li,6+5*li)*(1.15-.35*me));
    a.cycle=Math.round(TPD*(c?CC+6*(1-re):pick(HC+4*(1-re),RC+3*(1-re),5+6*(1-re))));
    a.invest=(c?.34:rb?.19:.3)-(rb?.06:.12)*re;                       // 生得越频繁，每个幼崽得到的能量越少
    a.atk=(c?10+18*at:pick(1.2+9*at,.2,16+12*at))*Math.pow(s,.8);
    a.def=df;a.met=me;a.tp=4+26*e(G.TPREF);a.tw=6+13*ins;a.memN=1+Math.floor(mm*5.99);
    a.soc=e(G.SOC);a.cau=e(G.CAU);a.hue=e(G.HUE);a.shade=e(G.SHADE);a.imm=im;a.rgb=RARE[a.rare]||coat(a.sp,a.hue,a.shade);
    a.hpM=(c?46:br?52:34)*Math.pow(a.mass,.65)*(1+.35*df);a.EM=(c?140:pick(115,135,190))*a.mass;
    // 每日基础消耗：体重^0.75 × 各器官维持成本
    a.up=(1+.5*Math.pow(vi,1.6)+(c?.22:.34)*at+.34*df+.24*ins+.16*mm+.3*Math.pow(sp,1.8)+.12*li+.16*re+.16*im)*(.62+.76*me);
    a.basal=(c?CB:br?HB*.6:HB)*Math.pow(a.mass,.75)*a.up/TPD;
    a.mvc=(c?.0085:.0105)*Math.pow(a.mass,.72)*(1+.5*sp);
  }
  found(sp,n,cx,cy){ // 初始个体按小群落分布在食物与水源附近
    const gs=Math.max(1,Math.round(n/[8,3,8,6,2][sp]));let made=0;
    for(let k=0;k<gs;k++){let bx=0,by=0,bs=-1;
      for(let t=0;t<40;t++){let x,y;if(cx!=null){x=clamp(cx+(this.rnd()-.5)*90,12,PW-12);y=clamp(cy+(this.rnd()-.5)*90,12,PH-12)}
        else if(this.mode==='islands'){x=(k%2?.55+.4*this.rnd():.05+.4*this.rnd())*PW;y=(.08+.84*this.rnd())*PH}
        else{x=(.05+.9*this.rnd())*PW;y=(.05+.9*this.rnd())*PH}
        const i=(y/T|0)*W+(x/T|0),b=this.biome[i];if(b<2)continue;let sc=B_FERT[b]*2+this.crowd(i,5)*.25-Math.min(3,this.wd2[i]*.12)+this.rnd();
        if(sp===1&&this.animals.length){let nd=1e9;for(const a of this.animals)nd=Math.min(nd,Math.hypot(a.x-x,a.y-y)+(a.sp===1?60:0));sc+=nd<100?-3:nd<230?2.5:-(nd-230)/120}if(sc>bs){bs=sc;bx=x;by=y}}
      const m=k===gs-1?n-made:Math.round(n/gs);
      for(let j=0;j<m;j++){made++;let x=bx,y=by;for(let t=0;t<12;t++){const p=bx+(this.rnd()-.5)*56,q=by+(this.rnd()-.5)*56;if(p>6&&q>6&&p<PW-6&&q<PH-6&&this.biome[(q/T|0)*W+(p/T|0)]>1){x=p;y=q;break}}
        const a=this.addAnimal(sp,x,y,{sex:made&1});a.age=Math.round(a.mature+(a.life*.5-a.mature)*this.rnd());a.cd=Math.round(a.cycle*this.rnd());a.hx=bx;a.hy=by;this.records.get(a.id).b=this.tick-a.age}}
    this.founderMean[sp]=this.meanGenes(sp);
  }
  meanGenes(sp){const m=new Array(NG).fill(0);let n=0;for(const a of this.animals)if(a.sp===sp){n++;for(let k=0;k<NG;k++)m[k]+=(a.g[k*2]+a.g[k*2+1])/510}return n?m.map(v=>v/n):null}
  addAnimal(sp,x,y,o={}){
    const mut=o.mut||[],g=o.g||this.founderGenes(sp);
    const a={id:this.nextId++,sp,sex:o.sex??(this.rnd()<.5?0:1),x,y,px:x,py:y,h:6.283*this.rnd(),v:0,age:0,g,gen:o.gen||0,pa:o.pa||0,ma:o.ma||0,
      s:1,mass:1,vmax:1,vis:60,life:1,mature:1,cycle:1,invest:.2,atk:1,def:0,met:.5,tp:15,tw:10,memN:3,soc:.5,cau:.5,hue:.5,shade:.5,rgb:null,hpM:1,EM:1,up:1,basal:0,mvc:0,
      E:0,th:.25*this.rnd(),hp:1,st:1,cd:0,preg:0,pg:null,pid:0,act:0,why:'',tid:0,tx:x,ty:y,gait:0,run:0,wait:0,atkcd:0,hurt:-1,tired:0,turn:0,
      mw:[],mf:[],md:[],tr:[],kids:0,kills:0,walk:0,sx:0,sy:0,fl:0,think:0,used:0,ate:0,sick:0,immT:0,hid:0,hx:x,hy:y,rare:o.rare||0,trust:0,imm:.5,fz:0,fzT:0,pgen:0,prare:0,pp:0,dead:false,brT:0,img:.3,m6:1,lw:-1,trap:0};
    this.express(a);a.hp=a.hpM;a.E=o.E??a.EM*(.55+.25*this.rnd());a.cd=Math.round(a.cycle*.3);
    this.animals.push(a);this.byId.set(a.id,a);
    this.records.set(a.id,{id:a.id,sp,sex:a.sex,pa:a.pa,ma:a.ma,gen:a.gen,b:this.tick,d:-1,c:-1,kids:[],g,mut,ev:[],rare:a.rare});
    if(a.gen>this.maxGen)this.maxGen=a.gen;
    if(this.records.size>5000)this.prune();
    return a}
  /* 生平日记：0成年 1交配 2生育 3逃脱 4猎杀 5染病 6康复 7冬眠 8被救治 9被投喂 10躲入洞穴 */
  dia(a,k,v){const r=this.records.get(a.id);if(!r)return;const e=r.ev||(r.ev=[]);if(e.length>=14)e.splice(4,1);e.push([this.tick,k,v||0])}
  prune(){let n=this.records.size-4600;for(const[id,r]of this.records){if(n<=0)break;if(r.d>=0&&!this.keep.has(id)&&!this.names.has(id)){this.records.delete(id);n--}}}
  relate(a,b){let d=0;for(let k=0;k<NG;k++)d+=Math.abs(a.g[k*2]+a.g[k*2+1]-b.g[k*2]-b.g[k*2+1]);return d/(NG*510)}
  kill(a,c){
    if(a.dead)return;a.dead=true;this.byId.delete(a.id);this.died++;this.wd++;this.cause[a.sp][c]++;const r=this.records.get(a.id);if(r){r.d=this.tick;r.c=c;r.k=a.kills;if(!this.keep.has(a.id)&&!this.names.has(a.id))r.ev=null}
    this.lifeLog.push(a.age/TPD);if(this.lifeLog.length>240)this.lifeLog.shift();
    if(c!==8&&c!==12){const gr=this.grow(a);this.corpses.push({id:a.id,sp:a.sp,x:a.x,y:a.y,m:(a.sp===1||a.sp===4?40:a.sp===3?MEAT*1.5:MEAT)*a.mass*(.35+.65*gr)+a.E*.25,m0:0,t:0,rgb:a.rgb,s:a.s*(.55+.45*gr),f:Math.cos(a.h)<0?-1:1});const k=this.corpses[this.corpses.length-1];k.m0=k.m}
    this.fxAdd('die',a.x,a.y,c)}
  grow(a){return a.age>=a.mature?1:a.age/a.mature}

  /* ---------- 空间哈希 ---------- */
  buildGrid(){const h=this.head;h.fill(-1);this.carn=[];this.bears=[];if(this.next.length<this.animals.length)this.next=new Int32Array(this.animals.length*2);if(!this.ax||this.ax.length<this.animals.length+64){const n=this.animals.length*2+256;this.ax=new Float64Array(n);this.ay=new Float64Array(n);this.ac=new Float64Array(n);this.as=new Float64Array(n)}
    for(let i=0;i<this.animals.length;i++){const a=this.animals[i];this.ax[i]=a.x;this.ay[i]=a.y;this.ac[i]=Math.cos(a.h);this.as[i]=Math.sin(a.h);const c=(a.y>>6)*this.CW+(a.x>>6);this.next[i]=h[c];h[c]=i;if(a.sp===1)this.carn.push(a);else if(a.sp===4)this.bears.push(a)}}

  /* ---------- 感知 + 决策 ---------- */
  camo(a){const i=(a.y/T|0)*W+(a.x/T|0),b=this.dry[i]?B.BARREN:this.biome[i],g=GROUND[this.season][b],s=b>1?this.env.snow*.9:0,c=a.rgb;
    const r=g[0]+(SNOW[0]-g[0])*s-c[0],q=g[1]+(SNOW[1]-g[1])*s-c[1],u=g[2]+(SNOW[2]-g[2])*s-c[2];
    return clamp(1-Math.sqrt(r*r+q*q+u*u)/170,0,1)*.5+B_COVER[b]*.8}
  sight(a){const n=this.env.night;return a.vis*(1-(a.sp===1?.22:.42)*n)*(1-.22*Math.min(1,this.env.rainNow))}
  remember(L,x,y,n,near){for(let i=0;i<L.length;i++)if(Math.abs(L[i][0]-x)+Math.abs(L[i][1]-y)<near){L.splice(i,1);break}L.push([Math.round(x),Math.round(y),this.tick]);while(L.length>n)L.shift()}
  nearest(L,a,min){let b=null,bd=1e9;for(const m of L){const d=Math.hypot(m[0]-a.x,m[1]-a.y);if(d>min&&d<bd){bd=d;b=m}}return b}
  /* 探索：比较 9 个方向，按肥力、湿润度、危险记忆、来路打分 */
  explore(a,want,V){
    if(a.act===A.EXPLORE&&a.fl===want&&Math.hypot(a.tx-a.x,a.ty-a.y)>14&&a.wait>0)return;
    for(const q of this.bridges){const d0=Math.hypot(q[0]-a.x,q[1]-a.y),d1=Math.hypot(q[2]-a.x,q[3]-a.y);if(Math.min(d0,d1)<34&&a.brT!==q[4]&&this.rnd()<.4){a.brT=q[4];const f=d0<d1;a.tx=f?q[2]:q[0];a.ty=f?q[3]:q[1];a.wait=Math.round(Math.max(d0,d1)/(a.vmax*.45))+60;a.fl=want;return}}
    let bs=-1e9,bx=a.x,by=a.y;const R=Math.max(56,V*1.1);
    for(let k=0;k<9;k++){const an=a.h+(k-4)*.698,x=a.x+Math.cos(an)*R,y=a.y+Math.sin(an)*R;
      if(x<14||y<14||x>PW-14||y>PH-14)continue;const i=(y/T|0)*W+(x/T|0),m=((a.y+y)/2/T|0)*W+((a.x+x)/2/T|0),b=this.biome[i];
      if(b===B.DEEP||this.biome[m]===B.DEEP)continue;
      let s=-Math.abs(k-4)*.09+this.rnd()*.25;
      if(want===1)s+=(.62-this.elev[i])*5+(b===B.SWAMP?.8:0)-(b===B.DESERT?.6:0); // 找水：顺着低处与湿地
      else if(want===2){s+=B_FERT[b]*.4;for(let q=1;q<=4;q++){const u=a.x+Math.cos(an)*64*q,v=a.y+Math.sin(an)*64*q;if(u<0||v<0||u>=PW||v>=PH)break;s+=Math.min(5,this.ccount[(v>>6)*this.CW+(u>>6)])*[0,.3,.24,.18,.12][q]}s-=(this.wd2[i]>22?.4:0)} // 肉食：循着气味，比较各方向 4 个网格内的猎物痕迹
      else s+=B_FERT[b]*this.fert[i]*1.1+Math.min(1.6,this.pbio[(y>>6)*this.CW+(x>>6)]/(1+this.ccount[(y>>6)*this.CW+(x>>6)])*.006)-(this.wd2[i]>24?.5:0);
      const dt=Math.abs(this.tileTemp(i)-a.tp)-a.tw;if(dt>0)s-=dt*.06;
      for(const q of a.tr)if(Math.abs(q[0]-x)+Math.abs(q[1]-y)<30)s-=.12;
      for(const q of a.md)if(this.tick-q[2]<TPD*1.5&&Math.hypot(q[0]-x,q[1]-y)<70)s-=.7;
      if(s>bs){bs=s;bx=x;by=y}}
    if(bs<-1e8){bx=clamp(a.x+(PW/2-a.x)*.2,14,PW-14);by=clamp(a.y+(PH/2-a.y)*.2,14,PH-14)}
    a.tx=bx;a.ty=by;a.wait=90;a.fl=want}
  set(a,act,gait,x,y,tid,why){a.act=act;a.gait=gait;a.tx=x;a.ty=y;a.tid=tid||0;a.why=why||''}

  decide(a){
    if(a.trap>0){this.set(a,A.ALERT,0,a.x,a.y,0,'被兽夹困住，动弹不得');return}
    const pc=this.poacher;if(pc&&a.sp!==4&&Math.abs(pc.x-a.x)<34&&Math.abs(pc.y-a.y)<34&&!a.hid){const an=Math.atan2(a.y-pc.y,a.x-pc.x);this.set(a,A.FLEE,2,clamp(a.x+Math.cos(an)*50,8,PW-8),clamp(a.y+Math.sin(an)*50,8,PH-8),0,'躲开偷猎者');a.fl=8;return}
    if(a.act===A.CHASE&&a.run>0&&a.st>.1){const t=this.byId.get(a.tid);if(t){const d=Math.hypot(t.x-a.x,t.y-a.y);if(d<Math.max(70,a.vis)){a.sx=a.sy=0;return}}a.tired=40} // 冲刺中保持专注
    if(a.hid>0){if(a.E<a.EM*.3||a.th>.65)a.hid=0;else{this.set(a,A.HIDE,0,a.x,a.y,0,'在洞里很安全');return}}
    if(a.act===A.HIB&&this.env.temp<9&&a.E>a.EM*.1&&!this.fires.length){a.gait=0;return}
    if(this.fires.length&&this.fleeFire(a))return;
    for(const q of this.camps)if(a.sp===1||a.sp===4){const d=Math.hypot(a.x-q.x,a.y-q.y);if(d<CAMP){const an=Math.atan2(a.y-q.y,a.x-q.x);this.set(a,A.EXPLORE,2,clamp(a.x+Math.cos(an)*60,8,PW-8),clamp(a.y+Math.sin(an)*60,8,PH-8),0,'忌惮火光');a.wait=0;return}}
    const rg=this.ranger;if(rg&&rg.on){const d=Math.hypot(a.x-rg.x,a.y-rg.y);
      if(a.trust<2&&a.sp!==4&&d<(16+22*a.cau)*(rg.mv?1:.45)){const an=Math.atan2(a.y-rg.y,a.x-rg.x);this.set(a,A.FLEE,2,clamp(a.x+Math.cos(an)*50,8,PW-8),clamp(a.y+Math.sin(an)*50,8,PH-8),0,'避开守林人');a.fl=8;return}
      if(a.trust>=4&&d<190&&a.E>a.EM*.35&&a.th<.55&&a.act!==A.FLEE){this.set(a,A.PAL,d<26?0:d>70?2:1,rg.x,rg.y,0,'信任你，跟着你走');return}}
    const V=this.sight(a),c=a.sp===1,rb=a.sp===3,br=a.sp===4,CWd=this.CW,adult=a.age>=a.mature,ti=(a.y/T|0)*W+(a.x/T|0),hun=1-a.E/a.EM;
    let thX=0,thY=0,thW=0,thD=1e9,thA=null,alx=0,aly=0,al=0,hx=0,hy=0,hvx=0,hvy=0,hn=0,sx=0,sy=0,mate=null,ms=-1e9,prey=null,ps=-1e9,rival=0,mom=null,bn=null,seeR=0,seeD=0;
    const AX=this.ax,AY=this.ay,AC=this.ac,AS=this.as,VV=V*V,ready=adult&&a.cd<=0&&a.preg<=0&&a.E>a.EM*.52&&a.hp>a.hpM*.55&&a.th<.75;
    const x0=Math.max(0,a.x-V>>6),x1=Math.min(CWd-1,a.x+V>>6),y0=Math.max(0,a.y-V>>6),y1=Math.min(this.CH-1,a.y+V>>6);
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let k=this.head[cy*CWd+cx];k>=0;k=this.next[k]){
      const dx=AX[k]-a.x,dy=AY[k]-a.y,d2=dx*dx+dy*dy;if(d2>VV)continue;const b=this.animals[k];if(b===a||b.dead)continue;const d=Math.sqrt(d2)+.01;
      if(b.id===a.ma)mom=b;
      if(d<17){const q=d<1?17:17-d;sx-=(d<1?Math.cos(a.id*2.4):dx/d)*q;sy-=(d<1?Math.sin(a.id*2.4):dy/d)*q}
      if(b.sp===4&&!br){ // 棕熊：大家都会让开，但不会惊慌
        if(d<30&&b.act!==A.HIB){if(c)bn=b;else{const w=.5*(1-d/34);thX-=dx/d*w;thY-=dy/d*w;thW+=w;if(d<thD){thD=d;thA=b}}}continue}
      if(!c&&!br&&b.sp===1){ // 威胁评估：隐蔽、潜行、保护色都会缩短被发现的距离
        if(b.age<b.mature*.5)continue;
        const see=V*(1-.5*this.camo(b))*(b.act===A.STALK?.72:1);if(d>see)continue;
        const calm=(b.act===A.REST||b.act===A.FEED||b.act===A.DRINK||b.act===A.MATE)?.35:1,fd=V*(.3+.5*a.cau)*calm;
        if(d<fd){const w=(1-d/fd)+.15;thX-=dx/d*w;thY-=dy/d*w;thW+=w;if(d<thD){thD=d;thA=b}}
      }else if(b.sp===a.sp){
        if(!c){hn++;hx+=dx;hy+=dy;hvx+=AC[k];hvy+=AS[k];
          if(b.act===A.FLEE&&b.tid>0&&d<V*.6){al++;alx+=AC[k];aly+=AS[k]}}
        else if(d<90){rival++;hx+=dx;hy+=dy;hn++}
        if(ready&&b.sex!==a.sex&&b.age>=b.mature&&b.cd<=0&&b.preg<=0&&b.E>b.EM*.5&&b.id!==a.pa&&b.id!==a.ma&&a.id!==b.pa&&a.id!==b.ma){
          const rel=this.relate(a,b);if(rel<ISO){const s=b.hp/b.hpM+b.E/b.EM+b.s*.3-d/V*1.2;if(s>ms){ms=s;mate=b}}}
      }else if(br){if(b.sp!==1&&b.sp!==4&&hun>.5&&d<46&&!b.hid&&this.grow(b)<.4&&60-d>ps){ps=60-d;prey=b}}
      else if(c&&b.sp!==1){ if(b.hid>0||this.camps.length&&this.lit(b))continue; // 猎物评估：偏爱老弱病幼、落单者，避开难啃的
        const ca=this.camo(b);if(d>V*(1-HIDE*ca)&&b.id!==a.tid)continue;
        const gr=this.grow(b),old=b.age>b.life*.82?.35:0,weak=(1-b.hp/b.hpM)*.9+(1-gr)*.55+old+(1-b.st)*.4;
        const sr=(b.vmax*(.7+.3*gr)*(1-.3*old))/(a.vmax*(.5+.5*a.st));
        const p=clamp(.62-(sr-1)*1.1+weak*.55-b.def*.28*b.s-d/V*.3,.02,1);
        if(b.sp===3)seeR++;else seeD++;let s=p*(b.sp===3?20*(.62+.9*a.img):(30+30*b.mass*gr)*(1.12-.5*a.img))-d*.16;if(b.id===a.tid)s+=9;if(s>ps){ps=s;prey=b;a.pp=p}}
    }
    a.sx=sx;a.sy=sy;if(seeR+seeD)a.img+=(seeR/(seeR+seeD)-a.img)*.012; // 搜索印象：狼会逐渐专注于更常见的猎物
    const far0=c?HOWL:br?620:HERDR;if(ready&&!mate&&(c||(this.tick+a.id)%18<6))for(const b of c?this.carn:this.animals){ // 远距离嚎叫与气味：周围没有合适对象时靠它找到配偶
      if(b.sp!==a.sp)continue;
      if(b.sex===a.sex||b.dead||b.age<b.mature||b.cd>0||b.preg>0||b.E<b.EM*.5||b.id===a.pa||b.id===a.ma||a.id===b.pa||a.id===b.ma)continue;
      const d=Math.hypot(b.x-a.x,b.y-a.y);if(d<far0&&this.relate(a,b)<ISO){const s=b.hp/b.hpM+b.E/b.EM-d/far0*2;if(s>ms){ms=s;mate=b}}}
    // 记忆：看到的水源
    const wi=this.wn[ti],wd=this.wd2[ti]*T;
    if(wi>=0&&wd<V&&wi!==a.lw){a.lw=wi;this.remember(a.mw,(wi%W)*T+4,(wi/W|0)*T+4,a.memN,40)}
    if(bn&&a.act!==A.CHASE){const dx=a.x-bn.x,dy=a.y-bn.y,l=Math.hypot(dx,dy)||1;this.set(a,A.EXPLORE,2,clamp(a.x+dx/l*55,8,PW-8),clamp(a.y+dy/l*55,8,PH-8),0,'避让棕熊');a.wait=0;return}
    if(rb&&thW>0){const d=Math.hypot(a.hx-a.x,a.hy-a.y);if(d<8){a.hid=110+Math.round(120*this.rnd());this.set(a,A.HIDE,0,a.x,a.y,0,'躲开'+SP[thA.sp]);if(this.rnd()<.3)this.dia(a,10,thA.id);return}
      if(d<150&&(a.hx-a.x)*thX+(a.hy-a.y)*thY>-thW*d*.5){this.set(a,A.FLEE,3,a.hx,a.hy,thA.id,'逃回洞穴');a.fl=20;return}}
    if(!c&&thW>0){ // ---- 逃跑优先于一切
      this.remember(a.md,thA.x,thA.y,a.memN,50);
      let fx=thX+(al?alx/al*.25:0),fy=thY+(al?aly/al*.25:0);if(hn&&a.soc>.3){fx+=hvx/hn*.18*a.soc;fy+=hvy/hn*.18*a.soc}
      const l=Math.hypot(fx,fy)||1;this.set(a,A.FLEE,3,clamp(a.x+fx/l*60,8,PW-8),clamp(a.y+fy/l*60,8,PH-8),thA.id,'发现'+SP[thA.sp]+' #'+thA.id);if(a.fz!==thA.id&&thD<26&&thA.act===A.CHASE&&thA.tid===a.id){a.fz=thA.id;a.fzT=this.tick}a.fl=30;return}
    if(a.fz&&this.tick-a.fzT>90){if(!c)this.dia(a,3,a.fz);a.fz=0}
    if(!c&&al&&a.act!==A.FLEE&&a.cau>.25){const l=Math.hypot(alx,aly)||1;this.set(a,A.FLEE,2,clamp(a.x+alx/l*50,8,PW-8),clamp(a.y+aly/l*50,8,PH-8),0,'同伴示警');a.fl=16;return}
    if(!c&&a.act===A.FLEE&&a.fl>0){a.gait=2;a.tx=clamp(a.x+Math.cos(a.h)*40,8,PW-8);a.ty=clamp(a.y+Math.sin(a.h)*40,8,PH-8);return}
    // ---- 需求竞争：分数最高者决定行动
    const cur=a.act,night=this.env.night,k=.14;
    let uE=Math.pow(clamp(hun,0,1),1.15)*1.25+((cur===A.EAT||cur===A.FEED||cur===A.FORAGE)&&hun>.1?k:0);
    // 口渴的紧迫度会把前往最近已知水源的路程算进去
    const mw=wd<V?null:this.nearest(a.mw,a,0),far=wd<V?wd:mw?Math.hypot(mw[0]-a.x,mw[1]-a.y):V*2.5;
    const tn=a.th+(a.th>.2?far/(.5*a.vmax)*.0005:0);
    let uW=Math.pow(clamp(tn,0,1.3),1.35)*1.5+((cur===A.DRINK&&a.th>.05)?.7:cur===A.SEEKW?k:0);
    let uR=Math.pow(1-a.st,1.3)*1.05+night*(c?.1:.2)+(a.hp<a.hpM*.6?.22:0)+(a.tired>0?.5:0)+(cur===A.REST&&a.st<.95?k:0)+.1;
    let uM=mate?.62+(cur===A.COURT?k:0):0;
    let uH=!c&&hn<3?a.soc*.34:!c?a.soc*.2*clamp(Math.hypot(hx,hy)/hn/40,0,1):0;
    if(!adult&&mom&&a.age<a.mature*.65){const d=Math.hypot(mom.x-a.x,mom.y-a.y);
      if(d>18&&(uE<.75||c)&&uW<.7){this.set(a,A.FOLLOW,d>45?2:1,mom.x,mom.y,mom.id,'幼崽跟随母亲');return}
      if(hun>.25&&mom.E>mom.EM*.3&&d<=18&&a.age<TPD*2.2){this.set(a,A.FOLLOW,0,mom.x,mom.y,mom.id,'吮吸乳汁');return}}
    if(uW>=uE&&uW>=uR&&uW>=uM&&a.th>.22){
      if(wi>=0&&(wd<V||a.th>.8&&wd<V*1.6)){const wx=(wi%W)*T+4,wy=(wi/W|0)*T+4;
        if(Math.hypot(wx-a.x,wy-a.y)<13)this.set(a,A.DRINK,0,wx,wy,0,'口渴');else this.set(a,A.SEEKW,1,wx,wy,0,'看见水面');return}
      const m=this.nearest(a.mw,a,V*.5);if(m){this.set(a,A.SEEKW,1,m[0],m[1],0,'凭记忆前往水源');return}
      this.explore(a,1,V);this.set(a,A.EXPLORE,1,a.tx,a.ty,0,'顺着低地寻找水源');return}
    if(uM>uE&&uM>uR&&uM>uW){this.set(a,A.COURT,Math.hypot(mate.x-a.x,mate.y-a.y)>90?1:2,mate.x,mate.y,mate.id,'状态良好，寻得配偶');return}
    if(br){
      if(this.env.temp<8.3&&hun<.62&&a.th<.6&&a.preg<=0){if(a.act!==A.HIB)this.dia(a,7);this.set(a,A.HIB,0,a.x,a.y,0,'睡到春天再醒');return}
      if(prey&&a.tired<=0&&a.st>.5){a.run=45;this.set(a,A.CHASE,3,prey.x,prey.y,prey.id,'扑向落单的幼崽');return}}
    if(c||br){
      // 尸体（含自己的猎物）优先：最省力的食物
      if(hun>.12){let bc=null,bs=0;for(const q of this.corpses){const d=Math.hypot(q.x-a.x,q.y-a.y);if(d<V*1.25&&q.m>3&&q.sp!==1||d<V&&q.m>3&&hun>.7){const s=Math.min(q.m,60)/(d+25);if(s>bs){bs=s;bc=q}}}
        if(bc&&uE+.25>uR){const d=Math.hypot(bc.x-a.x,bc.y-a.y);this.set(a,A.FEED,d<9?0:hun>.5?2:1,bc.x,bc.y,-bc.id,d<9?'进食中':'闻到血腥味');return}}
      if(br&&hun>.18&&wi>=0&&wd<V*1.4&&!this.env.frozen&&uE>uR){const wx=(wi%W)*T+4,wy=(wi/W|0)*T+4,fc=(wy>>6)*this.CW+(wx>>6);if(this.fish[fc]>(cur===A.FISH?1.5:4)){const d=Math.hypot(wx-a.x,wy-a.y);
        if(d<13)this.set(a,A.FISH,0,wx,wy,0,'盯着水里的鱼');else this.set(a,A.FORAGE,1,wx,wy,0,'去水边捕鱼');return}}}
    if(c){
      const need=hun>.62?6:hun>.42?13:22; // 越饿越愿意冒险；不饿时不做无谓追逐
      if(hun>.3&&prey&&a.tired<=0&&a.st>.45&&ps>need*NEED-(cur===A.CHASE||cur===A.STALK?7:0)&&uE+.18>uR){
        const d=Math.hypot(prey.x-a.x,prey.y-a.y),seen=prey.act===A.FLEE;this.remember(a.mf,prey.x,prey.y,a.memN,60);
        if(cur===A.CHASE&&a.run>0){this.set(a,A.CHASE,3,prey.x,prey.y,prey.id,'追击');return}
        if(d<34||seen&&d<58){a.run=Math.round(70+70*a.st);this.set(a,A.CHASE,3,prey.x,prey.y,prey.id,'发起冲刺')}
        else this.set(a,A.STALK,1,prey.x,prey.y,prey.id,'盯上较弱的猎物');return}
      if(hun>.4&&a.tired<=0&&uE>uR){const m=this.nearest(a.mf,a,30);
        if(m&&this.tick-m[2]<TPD*3&&cur!==A.EXPLORE){this.set(a,A.EXPLORE,1,m[0],m[1],0,'返回记忆中的猎场');a.wait=110;a.fl=2;const q=a.mf.indexOf(m);a.mf.splice(q,1);return}
        this.explore(a,2,V);this.set(a,A.EXPLORE,1,a.tx,a.ty,0,'巡视领地搜寻猎物');return}
      if(ready&&hun<.45&&a.st>.6&&night<.6){this.explore(a,2,V);this.set(a,A.EXPLORE,1,a.tx,a.ty,0,'寻找配偶');return}
      this.set(a,A.REST,0,a.x,a.y,0,hun<.3?'吃饱后节省体力':'猎捕不划算，保存体力');return}
    // ---- 草食
    if(uE>uR&&uE>uH&&hun>.12){
      // 边际值原则：吃剩的草茬不值得守，太贫瘠就迁走；真正挨饿时才来者不拒
      const lo=a.E<a.EM*.12?5:cur===A.EXPLORE?18:10;let bp=null,bs=0;const V2=V*V,px0=Math.max(0,a.x-V>>6),px1=Math.min(CWd-1,a.x+V>>6),py0=Math.max(0,a.y-V>>6),py1=Math.min(this.CH-1,a.y+V>>6);
      for(let cy=py0;cy<=py1;cy++)for(let cx=px0;cx<=px1;cx++){const L=this.pcell[cy*CWd+cx];for(let q=0;q<L.length;q++){const p=L[q];if(p.bio<lo)continue;const dx=p.x-a.x,dy=p.y-a.y,d2=dx*dx+dy*dy;if(d2>V2)continue;
        let s=Math.min(p.bio,50)/(Math.sqrt(d2)+14);if(p.eat&&p.eat!==a.id&&this.tick-p.et<20)s*=.35;if(p.id===a.used)s*=1.4;
        if(this.biome[p.i]===B.MOUNT)s*=.8;if(br&&p.ty===1)s*=2.2;if(s>bs){bs=s;bp=p}}}
      if(bp&&a.md.length){for(const q of a.md)if(this.tick-q[2]<TPD*.4&&Math.hypot(q[0]-bp.x,q[1]-bp.y)<40&&hun<.7){bp=null;break}}
      if(bp){a.used=bp.id;this.remember(a.mf,bp.x,bp.y,a.memN,60);const d=Math.hypot(bp.x-a.x,bp.y-a.y);
        this.set(a,d<6?A.EAT:A.FORAGE,d<6?0:1,bp.x,bp.y,-bp.i-1,d<6?'啃食'+PTYPE[bp.ty]:'走向'+PTYPE[bp.ty]);return}
      const m=this.nearest(a.mf,a,V*.7);if(m&&this.tick-m[2]>TPD*.3&&cur!==A.EXPLORE){this.set(a,A.EXPLORE,1,m[0],m[1],0,'返回记忆中的草场');a.wait=140;a.fl=0;a.mf.splice(a.mf.indexOf(m),1);return}
      this.explore(a,0,V);this.set(a,A.EXPLORE,hun>.75?2:1,a.tx,a.ty,0,'附近没有食物，迁往更肥沃处');return}
    if(rb&&(night>.45||this.env.rainNow>.6)&&uE<.75){const d=Math.hypot(a.hx-a.x,a.hy-a.y);if(d<8){a.hid=90;this.set(a,A.HIDE,0,a.x,a.y,0,'回洞过夜');return}if(d<260){this.set(a,A.HERD,1,a.hx,a.hy,0,'天黑回洞');return}}
    if(uH>uR&&hn){this.set(a,A.HERD,1,clamp(a.x+hx/hn*.7+hvx/hn*14,8,PW-8),clamp(a.y+hy/hn*.7+hvy/hn*14,8,PH-8),0,'靠拢群体');return}
    if((ready&&!mate||!hn&&a.soc>.35)&&a.st>.5&&night<.7){this.explore(a,0,V);this.set(a,A.EXPLORE,1,a.tx,a.ty,0,ready?'寻找配偶':'寻找同伴');return}
    this.set(a,A.REST,0,a.x,a.y,0,night>.5?'夜间休息':'恢复体力')}

  /* ---------- 偷猎者：趁夜进林，在水边放兽夹，带走被困的动物 ---------- */
  stepTraps(){for(let k=this.traps.length-1;k>=0;k--){const q=this.traps[k];const cx=q[0]>>6,cy=q[1]>>6;for(let i=this.head[cy*this.CW+cx];i>=0;i=this.next[i]){const a=this.animals[i];if(a&&!a.dead&&!a.trap&&!a.hid&&a.sp!==4&&Math.abs(a.x-q[0])<4&&Math.abs(a.y-q[1])<4){a.trap=Math.round(TPD*1.1);a.hp-=a.hpM*.12;a.hurt=11;this.dia(a,11);this.fxAdd('hit',a.x,a.y,1);this.note('trap',(this.names.get(a.id)||SP[a.sp]+' #'+a.id)+' 踩中了兽夹',a.id);this.traps.splice(k,1);break}}}}
  waterSpot(x,y,r){for(let t=0;t<60;t++){const u=clamp(x+(this.rnd()-.5)*2*r,16,PW-16),v=clamp(y+(this.rnd()-.5)*2*r,16,PH-16),i=(v/T|0)*W+(u/T|0);if(this.biome[i]>1&&this.biome[i]!==B.MOUNT&&this.wd2[i]>1&&this.wd2[i]<4)return[Math.round(u),Math.round(v)]}return null}
  placeTraps(n,x,y,r){let k=0;for(let t=0;t<n*8&&k<n;t++){const q=this.waterSpot(x,y,r);if(q&&this.traps.every(p=>Math.hypot(p[0]-q[0],p[1]-q[1])>20)){this.traps.push(q);k++}}return k}
  callPoacher(x,y){if(this.poacher)return false;let b=null;for(let t=0;t<90&&!b;t++){const an=6.283*this.rnd(),r=165+75*this.rnd(),u=x+Math.cos(an)*r,v=y+Math.sin(an)*r;if(u<12||v<12||u>PW-12||v>PH-12)continue;if(this.biome[(v/T|0)*W+(u/T|0)]>1)b=[u,v]}if(!b)return false;
    this.poacher={x:b[0],y:b[1],ox:x,oy:y,h:0,n:5,st:'come',tx:x,ty:y,walk:0,got:0,t:0};const q=this.waterSpot(x,y,120);if(q){this.poacher.tx=q[0];this.poacher.ty=q[1]}this.note('poach','有人趁夜色溜进了森林');return true}
  stepPoacher(){const p=this.poacher,hr=this.day%1;p.t++;const go=(sp)=>{const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);if(d<4)return true;const an=Math.atan2(dy,dx);for(const o of[0,.7,-.7,1.4,-1.4,2.2,-2.2]){const x=clamp(p.x+Math.cos(an+o)*sp,6,PW-6),y=clamp(p.y+Math.sin(an+o)*sp,6,PH-6),i=(y/T|0)*W+(x/T|0);if(this.biome[i]===B.DEEP&&!this.dry[i]&&this.build[i]!==2)continue;p.x=x;p.y=y;p.h=an+o;p.walk+=sp;return false}return true};
    if(p.st==='flee'){const e=[[p.x,0],[PW-p.x,1],[p.y,2],[PH-p.y,3]].sort((a,b)=>a[0]-b[0])[0][1];p.tx=e===0?4:e===1?PW-4:p.x;p.ty=e===2?4:e===3?PH-4:p.y;go(p.scared?1.25:.8);if(p.x<12||p.y<12||p.x>PW-12||p.y>PH-12||p.t>TPD*1.5){this.note('poach',p.scared?'偷猎者被赶出了森林':'偷猎者离开了森林'+(p.got?'，带走了 '+p.got+' 只动物':''));this.poacher=null}return}
    if(p.t>TPD*1.1||hr>.34&&hr<.5&&p.t>200){p.st='flee';p.t=0;return}
    let v=null,vd=150;for(const a of this.animals)if(a.trap>0&&!a.dead){const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<vd){vd=d;v=a}}
    if(v){p.tx=v.x;p.ty=v.y;p.st='grab';if(vd<9){this.note('poach',(this.names.get(v.id)||SP[v.sp]+' #'+v.id)+' 被偷猎者带走了',v.id);this.kill(v,12);p.got++}else go(.85);return}
    if(go(.72)){if(p.wait>0){p.wait--;return}if(p.n>0){this.traps.push([Math.round(p.x),Math.round(p.y)]);p.n--;p.wait=40}const q=this.waterSpot(p.ox,p.oy,130);if(q){p.tx=q[0];p.ty=q[1]}}}
  setBuild(i,k){if(i<0||i>=W*H||this.build[i]===k)return false;const w=this.biome[i]<2;if(k===1&&w||k===2&&!w)return false;this.build[i]=k;if(k===1&&this.plantAt[i]>=0)this.delPlant(this.plants[this.plantAt[i]]);this.linkBridges();return true}
  linkBridges(){ // 每座桥找出相距最远、且挨着陆地的两端，动物会从一端走到另一端
    this.bridges=[];const seen=new Uint8Array(W*H);for(let i=0;i<W*H;i++){if(this.build[i]!==2||seen[i])continue;const q=[i],E=[];seen[i]=1;for(let h=0;h<q.length;h++){const x=q[h]%W,y=q[h]/W|0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=x+u,b=y+v;if(a<0||b<0||a>=W||b>=H)continue;const j=b*W+a;if(this.build[j]===2){if(!seen[j]){seen[j]=1;q.push(j)}}else if(this.biome[j]>1)E.push([a*T+4,b*T+4])}}
      let bd=20,B0=null;for(const a of E)for(const b of E){const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d>bd){bd=d;B0=[a[0],a[1],b[0],b[1],i+1]}}if(B0)this.bridges.push(B0)}}
  lit(b){for(const q of this.camps)if(Math.hypot(b.x-q.x,b.y-q.y)<CAMP-8)return true;return false}
  fleeFire(a){const x=a.x/T|0,y=a.y/T|0;let fx=0,fy=0,n=0;for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){const p=x+u,q=y+v;if(p<0||q<0||p>=W||q>=H||!this.burn[q*W+p])continue;const d=u*u+v*v+1;fx-=u/d;fy-=v/d;n++}
    if(!n)return false;const l=Math.hypot(fx,fy)||1;a.hid=0;this.set(a,A.FLEE,3,clamp(a.x+fx/l*70,8,PW-8),clamp(a.y+fy/l*70,8,PH-8),0,'逃离山火');a.fl=14;return true}
  /* ---------- 山火：蔓延取决于可燃物、干燥程度与气温，雨水会浇灭它 ---------- */
  fuel(i){const b=this.biome[i];if(this.ash[i]>90)return 0;return[0,0,.42,1,.02,.16,.3,0][b]+(b>1&&this.plantAt[i]>=0?.22:0)}
  dryness(){const e=this.env;return clamp(1.2-e.moist*1.7-e.rainNow*2,.03,1)*clamp(e.temp/18,.12,1.25)}
  ignite(i){if(i<0||i>=W*H||this.burn[i]||this.fuel(i)<=.05||this.fires.length>900)return false;if(!this.fires.length)this.burned=0;this.burn[i]=1;this.fires.push([i,40+Math.round(50*this.rnd())]);return true}
  stepFire(){const D=this.dryness(),R=this.env.rainNow,F=this.fires,out=[];const n=F.length;
    for(let k=0;k<n;k++){const f=F[k],i=f[0];f[1]-=10+R*45;const x=i%W,y=i/W|0;
      for(let q=0;q<2;q++){const u=x+(this.rnd()*3|0)-1,v=y+(this.rnd()*3|0)-1;if(u<0||v<0||u>=W||v>=H)continue;const j=v*W+u;if(!this.burn[j]&&this.rnd()<.3*this.fuel(j)*D)this.ignite(j)}
      if(f[1]<=0){this.burned++;this.burn[i]=0;this.ash[i]=255;if(this.build[i]===1)this.build[i]=0;if(this.plantAt[i]>=0)this.delPlant(this.plants[this.plantAt[i]]);if(this.biome[i]===B.FOREST&&this.rnd()<.6)this.biome[i]=B.BARREN;this.dirty.push(i)}}
    this.fires=this.fires.filter(f=>f[1]>0);if(!this.fires.length)this.note('fire','山火熄灭，烧过 '+this.burned+' 格土地，灰烬会让土壤更肥沃')}
  startFire(x,y){const i=(y/T|0)*W+(x/T|0);let ok=false;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)if(this.ignite(i+v*W+u))ok=true;if(ok)this.note('fire','山火燃起');return ok}
  /* ---------- 疫病：近距离传播，免疫力基因决定感染率与病程 ---------- */
  infect(a){if(a.sick>0||a.immT>this.tick)return false;a.sick=Math.round(TPD*(1.9-.8*a.imm));this.plague++;this.dia(a,5);return true}
  outbreak(sp){const L=this.animals.filter(a=>a.sp===sp&&!a.dead);if(!L.length)return false;let b=L[0],bn=-1;for(let k=0;k<12;k++){const a=L[Math.floor(this.rnd()*L.length)],n=this.near(a,sp,60);if(n>bn){bn=n;b=a}}
    this.infect(b);this.note('plague','疫病出现在'+SP[sp]+'中，源头是 #'+b.id,b.id);return true}
  stepSick(a){a.sick--;a.hp-=a.hpM*.0019*(1.25-a.imm);a.hurt=9;a.st=Math.max(0,a.st-.0012);
    if((this.tick+a.id)%16===0){this.fxAdd('sick',a.x,a.y-a.s*9,0);for(let cy=Math.max(0,a.y-18>>6);cy<=Math.min(this.CH-1,a.y+18>>6);cy++)for(let cx=Math.max(0,a.x-18>>6);cx<=Math.min(this.CW-1,a.x+18>>6);cx++)for(let k=this.head[cy*this.CW+cx];k>=0;k=this.next[k]){const b=this.animals[k];if(b&&b!==a&&b.sp===a.sp&&!b.dead&&Math.hypot(b.x-a.x,b.y-a.y)<18&&this.rnd()<.13*(1-.8*b.imm))this.infect(b)}}
    if(a.sick<=0){a.immT=this.tick+TPD*25;this.dia(a,6)}}

  /* ---------- 单个个体的一个固定步长 ---------- */
  stepAnimal(a){
    a.px=a.x;a.py=a.y;a.age++;
    if(a.cd>0)a.cd--;if(a.run>0)a.run--;if(a.wait>0)a.wait--;if(a.atkcd>0)a.atkcd--;if(a.tired>0)a.tired--;if(a.hid>0)a.hid--;if(a.fl>0&&a.act===A.FLEE)a.fl--;if(a.sick>0)this.stepSick(a);if(a.age===a.mature)this.dia(a,0);
    if((this.tick+a.id)%6===0)this.decide(a);
    const c=a.sp===1,gr=a.age>=a.mature?1:a.age/a.mature,ti=(a.y/T|0)*W+(a.x/T|0),bi=this.biome[ti],e=this.env;
    // 追踪移动目标
    if(a.tid>0&&(a.act===A.CHASE||a.act===A.STALK||a.act===A.COURT||a.act===A.FOLLOW)){const t=this.byId.get(a.tid);
      if(!t||t.hid>0&&a.act===A.CHASE){a.tid=0;a.act=A.REST;a.gait=0}
      else{a.tx=t.x;a.ty=t.y;const d=Math.hypot(t.x-a.x,t.y-a.y);
        if(a.act===A.CHASE){const lead=Math.min(10,d*.25);a.tx+=Math.cos(t.h)*lead*(t.v>.3);a.ty+=Math.sin(t.h)*lead*(t.v>.3);
          if(d<6+3*a.s)this.bite(a,t,gr);
          else if(a.run<=0||a.st<.1){a.act=A.REST;a.gait=0;a.tired=Math.round(50+70*(1-a.st));a.why='放弃追击，避免空耗体力';a.tid=0}}
        else if(a.act===A.COURT&&d<9)this.mateWith(a,t);
        else if(a.act===A.FOLLOW&&d<20&&a.age<TPD*2.2&&a.E<a.EM*.85&&t.E>t.EM*.3){const m=Math.min(.09*t.mass,a.EM-a.E);t.E-=m*1.1;a.E+=m;if(a.th>.2)a.th-=.004}}}
    // 就地行为
    if(a.act===A.EAT){const k=this.plantAt[-a.tid-1],p=k>=0?this.plants[k]:null;
      if(p&&Math.hypot(p.x-a.x,p.y-a.y)<8){const m=Math.min(p.bio,(BITE*a.m6*(.7+.6*a.met))*(.4+.6*gr),a.EM-a.E+.01);p.bio-=m;a.E+=m*(.92-.1*a.def);a.ate+=m;p.eat=a.id;p.et=this.tick;if((this.tick+a.id)%14===0)this.fxAdd('graze',p.x,p.y,p.ty);
        a.th=Math.max(0,a.th-.0006);if(p.bio<1.2&&this.rnd()<.4)this.delPlant(p);else if(p.bio<.5)p.bio=.5}
      else a.act=A.FORAGE}
    else if(a.act===A.DRINK){a.th=Math.max(0,a.th-.028);if((this.tick+a.id)%16===0)this.fxAdd('drink',a.tx,a.ty,a.s);if(a.th<=.01)a.act=A.REST}
    else if(a.act===A.FEED&&a.tid<0){let q=null;for(const o of this.corpses)if(o.id===-a.tid){q=o;break}
      if(!q||q.m<=0)a.act=A.REST;else if(Math.hypot(q.x-a.x,q.y-a.y)<10){a.gait=0;const m=Math.min(q.m,.62*a.m6*(.5+.5*gr),a.EM-a.E+.01);q.m-=m;a.E+=m*.95;a.ate+=m;a.th=Math.max(0,a.th-.0012)}}
    else if(a.act===A.FISH){const fc=(a.ty>>6)*this.CW+(a.tx>>6),f=this.fish[fc];if((this.tick+a.id)%22===0)this.fxAdd('drink',a.tx,a.ty,1);if(this.rnd()<.016*Math.min(1,f/8)*(.5+.5*gr)){this.fish[fc]=Math.max(0,f-1);a.E=Math.min(a.EM,a.E+20);a.ate+=20;this.fxAdd('fish',a.tx,a.ty,0)}if(a.E>=a.EM*.98)a.act=A.REST}
    if(a.trap>0){a.trap--;a.v=0;a.sx=a.sy=0;a.hp-=a.hpM*.0011;a.hurt=11}
    // 移动
    let want=a.gait===0||a.trap>0?0:a.gait===1?(a.act===A.STALK?.46:.56):a.gait===2?.76:1;
    if(want>0){const dx=a.tx-a.x+a.sx*.4,dy=a.ty-a.y+a.sy*.4,d=Math.hypot(dx,dy);
      if(d<2.5&&a.act!==A.CHASE)want=0;
      else{let an=Math.atan2(dy,dx);
        if(a.turn!==0){an+=a.turn;a.turn*=.93;if(Math.abs(a.turn)<.25)a.turn=0}
        let df=an-a.h;df-=6.283185307179586*Math.round(df/6.283185307179586);const mt=(.34-.1*a.s)*(a.gait===3?.8:1.3);a.h+=clamp(df,-mt,mt)}}
    else if(a.sx||a.sy){const X=clamp(nudge(a.x,a.sx),5,PW-5),Y=clamp(nudge(a.y,a.sy),5,PH-5),j=(Y/T|0)*W+(X/T|0);if(j===ti||this.build[j]!==1&&(this.biome[j]!==B.DEEP||this.dry[j]||bi===B.DEEP)){a.x=X;a.y=Y}}
    const fat=a.st<.3?.45+a.st*1.8:1,bs=this.build[ti]===2?1:e.frozen&&bi<2?.7:B_SPD[bi],old=a.age>a.life*.82?.84:1;
    let v=want*a.vmax*fat*bs*old*(.62+.38*gr)*(a.hp<a.hpM*.4?.82:1);
    a.v+=(v-a.v)*.25;if(a.v<.01)a.v=0;
    if(a.v>0){const nx=a.x+Math.cos(a.h)*a.v,ny=a.y+Math.sin(a.h)*a.v;
      let ok=nx>5&&ny>5&&nx<PW-5&&ny<PH-5;if(ok&&!e.frozen){const nj=(ny/T|0)*W+(nx/T|0);if(this.biome[nj]===B.DEEP&&this.build[nj]!==2&&(bi!==B.DEEP||this.build[ti]===2)&&!this.dry[nj])ok=false}
      if(ok&&this.build[(ny/T|0)*W+(nx/T|0)]===1&&this.build[ti]!==1)ok=false;
      if(ok){a.x=nx;a.y=ny;a.walk+=a.v}
      else{if(a.turn===0)a.turn=((a.id+(this.tick/240|0))&1?1:-1)*1.7;else a.turn=clamp(a.turn*1.25,-2.7,2.7);a.h+=a.turn*.25;a.v*=.4;if(nx<=5||ny<=5||nx>=PW-5||ny>=PH-5){a.wait=0;a.tx=clamp(a.tx,20,PW-20);a.ty=clamp(a.ty,20,PH-20)}}
      const r=a.v/1.5,cost=a.mvc*a.v*(1+2.2*r*r);a.E-=cost;
      if(a.gait===3){a.st-=(c?.0098:.0082)*(1.15-.3*a.met)*(.8+.25*a.s);if((this.tick+a.id)%5===0)this.fxAdd('dust',a.x,a.y,bi)}
    }
    if(a.gait<3)a.st+=(a.gait===0?.0062:a.gait===1?.0026:.0005)*(.6+.8*a.met);a.st=clamp(a.st,0,1);
    // 代谢、体温、口渴
    let drain=a.basal*(a.act===A.HIB?.13:a.act===A.REST||a.act===A.HIDE?.72:1)*(gr<1?.55+.45*gr:1)*(a.preg>0?1.18:1)*(a.E<a.EM*.22?TORP:1); // 饥饿时代谢自动下调
    const tt=this.tileTemp(ti)-a.tp,ex=Math.abs(tt)-a.tw;
    if(ex>0&&a.act!==A.HIB){drain*=1+ex*.045;if(ex>15){a.hp-=(ex-15)*.0016*a.hpM/10;a.hurt=tt<0?4:5}}
    a.E-=drain;a.th+=(.00042+.0002*a.met)*(tt>0?1+tt*.022:1)*(a.gait===3?1.8:1)*(a.act===A.HIB?.1:1);if(this.burn[ti]){a.hp-=a.hpM*.011;a.hurt=10}
    if(a.E<=0){a.E=0;a.hp-=a.hpM*(c?.0026:.004);a.hurt=0}
    if(a.th>=1){a.th=1;a.hp-=a.hpM*.004;a.hurt=1}
    if(a.E>a.EM*.35&&a.th<.75&&a.hp<a.hpM&&ex<15&&a.sick<=0){const m=a.hpM*.0009*(.5+a.met);a.hp=Math.min(a.hpM,a.hp+m);a.E-=m*.25}
    if((this.tick+a.id)%24===0){a.tr.push([Math.round(a.x),Math.round(a.y)]);if(a.tr.length>70)a.tr.shift()}
    if(a.preg>0&&--a.preg===0)this.birth(a);
    if(a.hp<=0)this.kill(a,a.hurt<0?0:a.hurt);else if(a.age>=a.life)this.kill(a,3)}
  bite(a,t,gr){if(a.atkcd>0||t.dead)return;a.atkcd=11;
    const dm=a.atk*(.4+.6*gr)*(.7+.6*this.rnd())*(1-.62*t.def)*(1-.12*(t.s-1));t.hp-=dm;t.hurt=2;t.v*=.55;t.st=Math.min(1,t.st+.06);this.fxAdd('hit',t.x,t.y,1);
    if(t.age>=t.mature&&this.rnd()<.3+.2*t.def){a.hp-=t.atk*(.6+.6*this.rnd())*(1-.4*a.def);a.hurt=7;if(a.hp<=0){this.kill(a,7);return}}
    if(t.hp<=0){this.kill(t,2);a.kills++;a.img=a.img*.75+(t.sp===3?.25:0);this.dia(a,4,t.id);a.act=A.FEED;a.gait=0;a.tid=-t.id;a.tx=t.x;a.ty=t.y;a.run=0}}
  mateWith(a,b){const f=a.sex===0?a:b,m=a.sex===0?b:a;if(f.preg>0||f.cd>0||m.cd>0||f.dead||m.dead)return;
    f.preg=Math.round(TPD*(a.sp===1?1.1:.9));f.pg=Uint8Array.from(m.g);f.pid=m.id;f.pgen=m.gen;f.prare=m.rare;this.dia(f,1,m.id);this.dia(m,1,f.id);m.cd=Math.round(m.cycle*.35);
    f.act=m.act=A.MATE;f.gait=m.gait=0;f.E-=f.EM*.03;m.E-=m.EM*.05;this.fxAdd('love',(f.x+m.x)/2,(f.y+m.y)/2,0)}
  birth(a){
    const c=a.sp===1,rb=a.sp===3,crowd=c?this.near(a,1,TR):rb?this.near(a,3,80)*.8:a.sp===4?this.near(a,4,260)*1.8:0;let n=1;if(rb)n=1+(this.rnd()<.75-crowd*.05)+(this.rnd()<.4-crowd*.05);if(!rb&&a.E>a.EM*.55&&this.rnd()<(c?.7:.4)-crowd*.09)n++;if(c&&a.E>a.EM*.75&&this.rnd()<.4-crowd*.09)n++;
    a.cd=Math.round(a.cycle*(1+crowd*TERR));let k=0; // 领地拥挤时推迟下一次繁殖
   
    for(;k<n;k++){const inv=a.EM*a.invest;if(a.E<inv+a.EM*.08&&k>0)break;a.E=Math.max(a.EM*.04,a.E-inv);
      const mut=[],g=this.meiosis(a.pg,a.g,mut),an=6.283*this.rnd();let x=clamp(a.x+Math.cos(an)*6,6,PW-6),y=clamp(a.y+Math.sin(an)*6,6,PH-6);if(this.biome[(y/T|0)*W+(x/T|0)]===B.DEEP){x=a.x;y=a.y}
      const b=this.addAnimal(a.sp,x,y,{g,mut,rare:a.rare&&this.rnd()<.5?a.rare:a.prare&&this.rnd()<.5?a.prare:this.rnd()<1/320?1+Math.floor(this.rnd()*3):0,gen:Math.max(a.gen,a.pgen||0)+1,pa:a.pid,ma:a.id,E:0});b.E=Math.min(b.EM*.8,inv*.95);b.th=.1;b.cd=0;if(rb&&crowd<5||this.rnd()<.9){b.hx=a.hx;b.hy=a.hy}if(b.rare&&!a.rare&&!a.prare)this.note('rare','罕见的'+RAREN[b.rare]+SP[b.sp]+' #'+b.id+' 出生了',b.id);
      a.kids++;const p=this.byId.get(a.pid);if(p)p.kids++;for(const q of[a.id,a.pid]){const r=this.records.get(q);if(r)r.kids.push(b.id)}
      this.born++;this.wb++;this.fxAdd('born',x,y,0)}
    this.dia(a,2,k);a.pg=null}
  near(a,sp,r){let n=0;for(let cy=Math.max(0,a.y-r>>6);cy<=Math.min(this.CH-1,a.y+r>>6);cy++)for(let cx=Math.max(0,a.x-r>>6);cx<=Math.min(this.CW-1,a.x+r>>6);cx++)for(let k=this.head[cy*this.CW+cx];k>=0;k=this.next[k]){const b=this.animals[k];if(b!==a&&b&&b.sp===sp&&!b.dead&&b.age>=b.mature&&Math.hypot(b.x-a.x,b.y-a.y)<r)n++}return n}

  step(){
    this.tick++;
    if(this.tick%20===0)this.climate();
    if(this.tick%8===0)this.succession();
    while(this.schedule.length&&this.schedule[0].d*TPD<=this.tick)this.runEvent(this.schedule.shift());
    if(this.tick%10===0&&this.fires.length)this.stepFire();
    if(this.camps.length&&this.tick%10===0)this.camps=this.camps.filter(q=>(q.t-=10*(1+this.env.rainNow*2))>0);
    if(this.tick%240===0){const D=this.dryness();if(D>.62&&this.rnd()<.07||this.env.rainNow>.9&&this.env.moist<.4&&this.rnd()<.04){for(let k=0;k<20;k++){const i=Math.floor(this.rnd()*W*H);if(this.biome[i]===B.FOREST){this.startFire((i%W)*T+4,(i/W|0)*T+4);break}}}
      const n=[0,0,0,0,0];for(const a of this.animals)n[a.sp]++;for(const s of[0,2,3,1]){const lim=[260,48,180,120][s];if(n[s]>lim&&this.tick-(this.lastPl||-1e6)>TPD*14&&this.rnd()<.03*(n[s]/lim)*(n[s]/lim)&&(this.lastPl=this.tick))this.outbreak(s)}}
    if(this.tick%60===0){const F=this.fish,C=this.fcap;if(!this.env.frozen)for(let i=0;i<F.length;i++)if(C[i]>1)F[i]=clamp(F[i]+.02*F[i]*(1-F[i]/C[i])+.02,0,C[i]);else F[i]=0}
    if(this.tick%TPD===0)for(let i=0;i<W*H;i++)if(this.ash[i]){const o=this.ash[i];this.ash[i]=Math.max(0,o-14);if(o>120&&this.ash[i]<=120)this.dirty.push(i)}
    this.growPlants();this.buildGrid();
    if(this.tick%60===0){this.ccount.fill(0);for(const a of this.animals)if(a.sp!==1&&a.sp!==4)this.ccount[(a.y>>6)*this.CW+(a.x>>6)]++;
      this.pbio.fill(0);for(const p of this.plants)if(p.bio>8)this.pbio[(p.y>>6)*this.CW+(p.x>>6)]+=p.bio-8}
    if(this.traps.length&&this.tick%3===0)this.stepTraps();if(this.poacher)this.stepPoacher();
    const n=this.animals.length;for(let i=0;i<n;i++){const a=this.animals[i];if(!a.dead)this.stepAnimal(a)}
    let j=0;for(let i=0;i<this.animals.length;i++){const a=this.animals[i];if(!a.dead)this.animals[j++]=a}this.animals.length=j;
    if(this.tick%4===0){let j=0;for(const q of this.corpses){q.t+=4;q.m-=q.m0*.0011;if(q.m>.5)this.corpses[j++]=q;else{const i=(q.y/T|0)*W+(q.x/T|0);if(this.biome[i]>1&&this.crowd(i,1)<2&&this.rnd()<.6)this.addPlant(i,.2)}}this.corpses.length=j}
    if(this.tick%this.histEvery===0)this.sample();
    if(this.params.migrate&&this.tick%(TPD*2)===0)this.migrate();
    if(this.tick%(TPD*this.eraEvery)===0)this.era();
    if(this.tick%(TPD*DPS)===0){this.note('season',SEASON[this.season]+'季到来')}
  }
  /* ---------- 统计：全部来自当前个体 ---------- */
  sample(first){
    const S=SP.map(()=>({n:0,v:0,s:0,e:0,m:new Float64Array(NG*2),q:new Float64Array(NG*2)}));
    for(const a of this.animals){const o=S[a.sp];o.n++;o.v+=a.vmax;o.s+=a.s;o.e+=a.vis;for(let k=0;k<NG;k++){const x=(a.g[k*2])/255,y=a.g[k*2+1]/255;o.m[k]+=x+y;o.q[k]+=x*x+y*y}}
    const f=o=>{if(!o.n)return[null,null,null,null];let d=0;for(let k=0;k<NG;k++){const m=o.m[k]/(2*o.n);d+=Math.sqrt(Math.max(0,o.q[k]/(2*o.n)-m*m))}return[o.v/o.n*TPS/T,o.s/o.n,o.e/o.n/T,d/NG*100].map(v=>+v.toFixed(3))};
    const dd=first?1:this.histEvery/TPD;
    this.hist.push({d:+this.day.toFixed(2),n:S.map(o=>o.n),p:this.plants.length,t:S.map(f),b:+(this.wb/dd).toFixed(2),x:+(this.wd/dd).toFixed(2)});this.wb=this.wd=0;
    if(this.hist.length>=480){const o=this.hist,n=[];for(let i=0;i+1<o.length;i+=2){const r=o[i+1];r.b=(o[i].b+r.b)/2;r.x=(o[i].x+r.x)/2;n.push(r)}this.hist=n;this.histEvery*=2}
    for(let s=0;s<NSP;s++){const n=S[s].n;
      if(n===0&&this.founderMean[s]&&!this.extinct[s]){this.extinct[s]=true;this.note('extinct',SP[s]+'灭绝了');}
      if(n>0){this.extinct[s]=false;if(n>this.peak[s]){if(n>=Math.max([150,34,60,90,12][s],this.pk[s]*1.35)){this.pk[s]=n;this.note('boom',SP[s]+'种群爆发，达到 '+n+' 只')}this.peak[s]=n}}}
  }
  /* 迁入：种群濒危或消失时，世界边缘偶尔会有流浪个体走进来，带来外面的基因 */
  migrate(){const n=SP.map(()=>0);for(const a of this.animals)n[a.sp]++;
    for(const s of[0,1,3,4]){if(!this.founderMean[s]||n[s]>[7,3,0,4,2][s]||this.rnd()>.4)continue;let x=0,y=0,ok=false;
      for(let t=0;t<80&&!ok;t++){const e=Math.floor(this.rnd()*4),r=this.rnd();x=e===0?20:e===1?PW-20:20+r*(PW-40);y=e===2?20:e===3?PH-20:20+r*(PH-40);ok=this.biome[(y/T|0)*W+(x/T|0)]>1}
      if(!ok)continue;const k=[7,4,0,6,2][s],fm=this.founderMean[s];this.found(s,k,x,y);this.founderMean[s]=fm;this.note('migrate',k+' 只流浪的'+SP[s]+'从远方迁入')}}
  era(){const N=SP.map(()=>0);for(const a of this.animals)N[a.sp]++;this.eras.push({d:Math.round(this.day),n:N,g:SP.map((_,s)=>{const m=this.meanGenes(s);return m&&m.map(v=>+v.toFixed(3))})});
    if(this.eras.length>=48){this.eras=this.eras.filter((_,i)=>i%2);this.eraEvery*=2}
    if(this.mode==='islands')for(const s of[0,1,3]){const d=this.isoDist(s);if(d>=ISO&&!(this.split||(this.split={}))[s]){this.split[s]=1;this.note('split','两座岛上的'+SP[s]+'已无法杂交，新物种诞生了')}}}
  isoDist(s){const m=[new Array(NG).fill(0),new Array(NG).fill(0)],n=[0,0];for(const a of this.animals)if(a.sp===s){const k=a.x<PW/2?0:1;n[k]++;for(let q=0;q<NG;q++)m[k][q]+=(a.g[q*2]+a.g[q*2+1])/510}if(n[0]<3||n[1]<3)return null;let d=0;for(let q=0;q<NG;q++)d+=Math.abs(m[0][q]/n[0]-m[1][q]/n[1]);return d/NG}
  avgLife(){const L=this.lifeLog;return L.length?L.reduce((a,b)=>a+b,0)/L.length:0}

  /* ---------- 上帝操作 / 场景事件 ---------- */
  runEvent(o){const P=this.params;
    if(o.k==='drought'){this.env.droughtTo=this.tick+o.days*TPD;this.note('climate','大旱开始')}
    else if(o.k==='storm'){this.env.stormTo=this.tick+o.days*TPD;this.env.droughtTo=0;this.note('climate','暴雨来袭')}
    else if(o.k==='ice'){this.env.iceTo=this.tick+o.days*TPD;this.note('climate','冰河时期降临')}
    else if(o.k==='restore'){const mg=P.migrate;Object.assign(P,DEFAULTS);P.migrate=mg;this.env.droughtTo=this.env.stormTo=this.env.iceTo=0;this.env.moist=Math.max(this.env.moist,.55);this.env.dust=0;this.note('climate','环境恢复正常')}
    else if(o.k==='set'){Object.assign(P,o.p);this.note('climate',o.t)}
    else if(o.k==='fire'){let i=-1;for(let k=0;k<400&&i<0;k++){const j=Math.floor(this.rnd()*W*H);if(this.biome[j]===B.FOREST&&this.fuel(j)>.5)i=j}if(i>=0){this.env.moist=Math.min(this.env.moist,.16);this.env.wx=0;this.env.wxLeft=TPD;this.startFire((i%W)*T+4,(i/W|0)*T+4)}}
    else if(o.k==='plague')this.outbreak(o.sp||0)
    else if(o.k==='meteor')this.meteor(o.x??PW*(.2+.6*this.rnd()),o.y??PH*(.2+.6*this.rnd()),o.r||60)
    else if(o.k==='invade'){this.found(2,o.n,o.x??PW*.1,o.y??PH*.5);this.note('invade',SP[2]+'入侵：'+o.n+' 只外来个体登场')}}
  meteor(x,y,r){
    for(const a of this.animals){const d=Math.hypot(a.x-x,a.y-y);if(d<r){this.kill(a,6)}else if(d<r*2.2){a.hp-=a.hpM*.6*(1-(d-r)/(r*1.2));a.hurt=6;a.act=A.FLEE;a.gait=3;a.fl=60;a.h=Math.atan2(a.y-y,a.x-x);a.tx=clamp(a.x+Math.cos(a.h)*90,8,PW-8);a.ty=clamp(a.y+Math.sin(a.h)*90,8,PH-8)}}
    for(let k=this.plants.length-1;k>=0;k--){const p=this.plants[k];if(p&&Math.hypot(p.x-x,p.y-y)<r*1.15)this.delPlant(p)}
    this.paint(x,y,r*.8,B.BARREN);this.env.dust=Math.min(1,this.env.dust+r/110);this.animals=this.animals.filter(a=>!a.dead);this.note('meteor','陨石撞击，尘埃遮蔽天空');this.fxAdd('boom',x,y,r)}
  paint(px,py,r,b){const cx=px/T,cy=py/T,R=Math.max(.6,r/T),x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(W-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(H-1,Math.ceil(cy+R));let ch=0;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(Math.hypot(x+.5-cx,y+.5-cy)>R)continue;const i=y*W+x;if(this.biome[i]===b)continue;this.biome[i]=b;this.dry[i]=0;ch++;this.build[i]=0;if(b<2&&this.plantAt[i]>=0)this.delPlant(this.plants[this.plantAt[i]])}
    if(!ch)return 0;this.shore(x0-3,y0-3,x1+3,y1+3);for(let y=Math.max(0,y0-3);y<=Math.min(H-1,y1+3);y++)for(let x=Math.max(0,x0-3);x<=Math.min(W-1,x1+3);x++){const i=y*W+x;this.dirty.push(i);if(this.biome[i]<2&&this.plantAt[i]>=0)this.delPlant(this.plants[this.plantAt[i]])}
    this.updateDry();this.waterField();if(this.bridges.length)this.linkBridges();return ch}
  removeAt(x,y,r){let n=0;for(const a of this.animals)if(Math.hypot(a.x-x,a.y-y)<r){this.kill(a,8);n++}this.animals=this.animals.filter(a=>!a.dead);
    for(let k=this.plants.length-1;k>=0;k--){const p=this.plants[k];if(p&&Math.hypot(p.x-x,p.y-y)<r){this.delPlant(p);n++}}this.corpses=this.corpses.filter(q=>Math.hypot(q.x-x,q.y-y)>=r);return n}

  /* ---------- 存档 ---------- */
  save(){
    const b64=u=>{let s='';for(let i=0;i<u.length;i+=4096)s+=String.fromCharCode.apply(null,u.subarray(i,i+4096));return btoa(s)},hex=u=>u?Array.from(u,v=>v.toString(16).padStart(2,'0')).join(''):null;
    const o={app:'evolution-lab',v:1};
    for(const k of['seed','mode','scenario','rs','tick','params','env','schedule','nextId','nextPid','born','died','cause','maxGen','lifeLog','wb','wd','hist','histEvery','log','founderMean','peak','pk','extinct','corpses','fires','camps','ranger','quest','plague','burned','lastPl','eras','eraEvery','split','traps','poacher','_lk'])o[k]=this[k];
    o.biome=b64(this.biome);o.depth=b64(this.depth);o.dry=b64(this.dry);o.ccount=Array.from(this.ccount);o.ash=b64(this.ash);o.build=b64(this.build);o.fish=Array.from(this.fish);o.names=[...this.names];o.pbio=Array.from(this.pbio);
    o.plants=this.plants.map(p=>[p.id,p.i,p.x,p.y,p.ty,p.bio,p.max,p.age,p.eat||0,p.et||0]);
    o.animals=this.animals.map(a=>{const r={};for(const k in a)if(k[0]!=='_')r[k]=a[k];r.g=hex(a.g);r.pg=hex(a.pg);return r});
    o.records=[...this.records.values()].map(r=>[r.id,r.sp,r.sex,r.pa,r.ma,r.gen,r.b,r.d,r.c,r.kids,hex(r.g),r.mut,r.k||0,r.ev&&r.ev.length?r.ev:0,r.rare||0]);
    return o}
  static load(o){
    if(!o||o.app!=='evolution-lab'||!Array.isArray(o.animals)||typeof o.biome!=='string')throw new Error('不是有效的生命进化实验室存档');
    const un=(s,u)=>{const b=atob(s);if(b.length!==u.length)throw new Error('存档地图尺寸不符');for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)},uh=s=>s?Uint8Array.from(s.match(/../g).map(h=>parseInt(h,16))):null;
    const w=new World({seed:o.seed,mode:o.mode,bare:true});
    for(const k of['scenario','rs','tick','params','env','schedule','nextId','nextPid','born','died','cause','maxGen','lifeLog','wb','wd','hist','histEvery','log','founderMean','peak','pk','extinct','corpses','fires','camps','ranger','quest','plague','burned','lastPl','eras','eraEvery','split','traps','poacher','_lk'])if(o[k]!==undefined)w[k]=JSON.parse(JSON.stringify(o[k]));
    un(o.biome,w.biome);un(o.depth,w.depth);un(o.dry,w.dry);w.ccount.set(o.ccount);w.pbio.set(o.pbio);w.waterField();
    // 兼容旧版存档：补齐新物种、新基因与新字段
    const pad=(L,f)=>{while(L.length<NSP)L.push(f());return L},pg=g=>{if(!g||g.length>=NG*2)return g;const n=new Uint8Array(NG*2).fill(108);n.set(g);return n};
    pad(w.founderMean,()=>null).forEach(m=>{if(m)while(m.length<NG)m.push(.42)});pad(w.cause,()=>[]).forEach(q=>{while(q.length<CAUSE.length)q.push(0)});if(!w.pk)w.pk=[];pad(w.pk,()=>0);pad(w.peak,()=>0);pad(w.extinct,()=>false);
    if(o.ash)un(o.ash,w.ash);if(o.build){un(o.build,w.build);w.linkBridges()}if(o.fish)w.fish.set(o.fish);w.names=new Map(o.names||[]);for(const f of w.fires)w.burn[f[0]]=1;
    for(const q of o.plants){const p={id:q[0],i:q[1],x:q[2],y:q[3],ty:q[4],bio:q[5],max:q[6],age:q[7]};if(q[8]){p.eat=q[8];p.et=q[9]}w.plantAt[p.i]=w.plants.length;w.plants.push(p);w.pcell[(p.y>>6)*w.CW+(p.x>>6)].push(p)}
    for(const r of o.records)w.records.set(r[0],{id:r[0],sp:r[1],sex:r[2],pa:r[3],ma:r[4],gen:r[5],b:r[6],d:r[7],c:r[8],kids:r[9],g:pg(uh(r[10])),mut:r[11],k:r[12],ev:r[13]||null,rare:r[14]||0});
    for(const r of o.animals){const a=JSON.parse(JSON.stringify(r));for(const k in a)if(k[0]==='_')delete a[k];a.g=pg(uh(r.g));a.pg=pg(uh(r.pg));if(a.hid===undefined)Object.assign(a,{sick:0,immT:0,hid:0,hx:a.x,hy:a.y,rare:0,trust:0,imm:.42,brT:0});w.animals.push(a);w.byId.set(a.id,a)}
    for(const a of w.animals){if(a.img===undefined)a.img=.3;if(a.m6===undefined){a.m6=Math.pow(a.mass,.6);a.lw=-1;a.trap=0}}w.dirty=[];return w}
}
let GROW=18, HB=8, CB=4.2, HOWL=460, HERDR=280, BITE=.55, TORP=.55, HIDE=.9, MEAT=82, TERR=.55, CC=3.6, HC=1.4, RC=1.6, CAMP=78, NEED=1, TR=170; // 植物日生长量、草食 / 肉食每日基础代谢系数

const SCENES=[
 {n:'正常生态平衡',t:'80 只草鹿、15 只赤狼、300 株植物的标准开局。濒危物种会有外来个体迁入。',w:'看两条种群曲线如何错峰起伏。',o:{params:{migrate:1}}},
 {n:'肉食动物过多',t:'开局 60 只赤狼围着 70 只草鹿。',w:'猎物先崩溃，还是赤狼先饿死？',o:{counts:{herb:70,carn:60,plants:300}}},
 {n:'完全没有天敌',t:'只有草鹿和野兔，没有任何捕食者。',w:'没有捕食压力，速度与毛色会往哪里走？',o:{counts:{herb:80,carn:0,plants:300,bear:0}}},
 {n:'食物极度匮乏',t:'只有 150 株植物和 4 只赤狼，再生速度降到 60%。',w:'省能量的小体型往往更容易留下后代。',o:{counts:{herb:80,carn:4,plants:150,rabbit:10,bear:2},params:{regrow:.6}}},
 {n:'长期干旱',t:'5 只赤狼，降雨略少，第 3 天起大旱 5 天。',w:'河床逐段干涸，水源附近的竞争与伏击增多。',o:{counts:{herb:80,carn:5,plants:340,bear:2},params:{rain:.9},schedule:[{d:3,k:'drought',days:5}]}},
 {n:'极高基因突变率',t:'每条等位基因有 45% 概率突变。',w:'多样性飙升，但优良组合也难以保留。',o:{params:{mut:.45}}},
 {n:'两座隔离岛屿',t:'一道深水海峡把两个种群彻底隔开。',w:'对比两岛的平均基因，看它们如何分道扬镳。',o:{mode:'islands',counts:{herb:100,carn:14,plants:380}}},
 {n:'大规模环境变化',t:'气温与降雨每隔十几天剧烈摆动。',w:'环境适应基因开始变得值钱。',o:{schedule:[{d:12,k:'set',p:{temp:6,rain:.8},t:'气候转为炎热干燥'},{d:28,k:'set',p:{temp:-4,rain:1.1},t:'气候急转寒冷'},{d:44,k:'storm',days:3},{d:48,k:'set',p:{temp:6,rain:1.5},t:'气候转为湿热'},{d:64,k:'meteor',r:70},{d:74,k:'set',p:{temp:-4,rain:.9},t:'气候再度转冷'},{d:92,k:'restore'}]}},
 {n:'优势物种入侵',t:'第 8 天，18 只体大、防高、多产的铁角兽从西侧闯入。',w:'它们与草鹿争夺同一片草场，且无法杂交。',o:{schedule:[{d:8,k:'invade',n:18}]}},
 {n:'少量个体起源',t:'只有 8 只草鹿和 200 株植物，第 30 天才有 6 只赤狼到来。',w:'奠基者效应：后代的基因全部来自这 8 只。',o:{counts:{herb:8,carn:0,plants:200,rabbit:4,bear:0},schedule:[{d:30,k:'wolves',n:6}]}},
 {n:'山火与重生',t:'第 9 天森林起火，此后气候偏干，山火可能再来。',w:'烧过的土地更肥沃，看草木与动物怎样回来。',o:{params:{rain:.8},schedule:[{d:9,k:'fire'}]}},
 {n:'瘟疫的考验',t:'第 6 天、第 40 天和第 80 天，疫病三次袭击草鹿。',w:'每次过后，免疫力基因会不会更高？',o:{counts:{herb:120,carn:10,plants:400},schedule:[{d:6,k:'plague'},{d:40,k:'plague'},{d:80,k:'plague'}]}}
];
World.prototype._run=World.prototype.runEvent;
World.prototype.runEvent=function(o){if(o.k==='wolves'){this.found(1,o.n);this.note('invade',o.n+' 只赤狼迁入')}else this._run(o)};
