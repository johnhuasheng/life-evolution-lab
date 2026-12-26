/* ============================================================
   主线剧情、人物、季节节日、行商与森林年报
   ============================================================ */
const NPC={
  po:{n:'阿婆',d:'老守林人',pal:{hair:[206,206,210],coat:[128,84,136],cd:[98,62,108],pt:[84,70,88],hd:null,sk:[232,186,150],bun:1,scarf:[222,150,70]}},
  su:{n:'苏禾',d:'生态学博士',pal:{hair:[42,36,46],coat:[236,238,234],cd:[196,202,206],pt:[70,86,116],hd:null,sk:[244,206,170],glass:1,scarf:[78,156,190]}},
  mai:{n:'老麦',d:'行商',pal:{hair:[96,64,40],coat:[182,120,58],cd:[142,90,42],pt:[82,74,60],hd:[70,110,74],hat:[92,142,92],sk:[226,176,136],beard:[96,64,40],pk:[150,64,54],scarf:[230,214,150]}},
  bad:{n:'偷猎者',d:'',pal:{hair:[30,28,34],coat:[78,72,70],cd:[56,50,52],pt:[48,46,50],hd:[44,40,46],hat:[58,54,60],sk:[206,164,132],pk:[88,78,60],scarf:[150,48,44]}}};
/* 从守林人的画法扩展出来的人物画笔 */
function paintFolk(view,f,p){const P=new Px(20,28),cx=10,g=26,bt=[48,40,40],mv=f<4,ph=f&3,A1=mv?[2,0,-2,0][ph]:0,b=mv&&(ph&1)?-1:0;
  if(view===0){P.r(cx-1+A1,g-5,2,4,p.pt);P.r(cx-1+A1,g-1,3,1,bt);P.r(cx-1-A1,g-5,2,4,p.pt.map(v=>v*.8));P.r(cx-1-A1,g-1,3,1,bt);if(p.pk)P.r(cx-6,g-15+b,4,9,p.pk);P.r(cx-3,g-13+b,6,9,p.coat);P.r(cx+A1*.6-1,g-12+b,2,5,p.cd);P.r(cx-2,g-19+b,6,6,p.sk);P.r(cx-3,g-20+b,2,6,p.hair);P.p(cx+2,g-17+b,[36,28,30]);P.r(cx-3,g-13+b,6,1,p.scarf);if(p.beard)P.r(cx,g-15+b,4,2,p.beard)}
  else{const bk=view===2;P.r(cx-3,g-5-(A1>0?1:0),2,4,p.pt);P.r(cx-3,g-1-(A1>0?1:0),2,1,bt);P.r(cx+1,g-5-(A1<0?1:0),2,4,p.pt);P.r(cx+1,g-1-(A1<0?1:0),2,1,bt);if(p.pk&&!bk)P.r(cx-5,g-15+b,10,4,p.pk);P.r(cx-4,g-13+b,8,9,p.coat);P.r(cx-6,g-13+b,2,6,p.cd);P.r(cx+4,g-13+b,2,6,p.cd);P.r(cx-4,g-13+b,8,1,p.scarf);if(bk&&p.pk)P.r(cx-4,g-15+b,8,9,p.pk);
    P.r(cx-3,g-19+b,6,6,bk?p.hair:p.sk);if(!bk){P.p(cx-2,g-16+b,[36,28,30]);P.p(cx+1,g-16+b,[36,28,30]);if(p.glass){P.p(cx-3,g-16+b,[60,70,90]);P.p(cx-1,g-16+b,[60,70,90]);P.p(cx,g-16+b,[60,70,90]);P.p(cx+2,g-16+b,[60,70,90])}if(p.beard)P.r(cx-2,g-14+b,4,2,p.beard)}}
  if(p.hd){P.r(cx-4,g-20+b,view===0?9:8,1,p.hd);P.r(cx-3,g-22+b,6,2,p.hat)}else{P.r(cx-3,g-21+b,6,2,p.hair);if(view===1){P.p(cx-3,g-19+b,p.hair);P.p(cx+2,g-19+b,p.hair)}if(p.bun)P.r(cx-1,g-23+b,3,2,p.hair)}
  return P.outline(.34).canvas()}
function paintCabin(snow){const P=new Px(64,58),lg=[166,116,72],dk=[128,86,52],rf=[168,70,54];
  for(let y=0;y<24;y++)for(let x=0;x<48;x++)P.p(8+x,31+y,y%4===3?dk.map(v=>v*.8):hash2(x>>3,y>>2,3)>.6?lg.map(v=>v*1.08):lg);
  for(let y=0;y<4;y++)for(const x of[6,56]){P.r(x-1,32+y*6,4,4,[190,142,94]);P.p(x,33+y*6,dk)}
  for(let y=0;y<24;y++){const h=8+y*.95;for(let x=-h;x<=h;x++){let c=(y%4===3||(Math.round(x)+(y>>2)*3)%7===0)?rf.map(v=>v*.74):rf;if(x<-h*.2)c=c.map(v=>v*1.12);if(snow&&y<17+hash2(x+60,3,2)*4)c=[236,242,248];P.p(32+x,9+y,c)}}
  P.r(44,4,6,12,[136,130,126]);P.r(43,3,8,2,[108,102,100]);if(snow)P.r(43,2,8,1,[240,244,250]);
  P.r(27,39,10,16,[92,60,40]);P.r(28,40,8,15,[118,78,50]);P.p(34,47,[240,206,110]);P.r(13,39,9,8,[84,58,40]);P.r(42,39,9,8,[84,58,40]);P.r(14,40,7,6,[150,196,214]);P.r(43,40,7,6,[150,196,214]);P.r(17,40,1,6,[84,58,40]);P.r(46,40,1,6,[84,58,40]);
  for(const[x,c]of[[13,[240,120,140]],[16,[250,214,90]],[19,[176,150,236]],[42,[250,214,90]],[45,[240,120,140]],[48,[255,255,255]]])if(!snow){P.p(x,48,c);P.p(x+1,48,[96,160,84])}
  return P.outline(.36).canvas()}
function paintTrap(){const P=new Px(12,8);P.e(6,5,4.4,2,[128,134,140],{flat:1});P.e(6,5,2.6,1,[72,76,82],{flat:1});for(const x of[2,4,6,8,10])P.p(x,3,[214,220,226]);return P.outline(.3).canvas()}

const FEST=[['花朝节','漫山的花都开了。阿婆说，这天种下的种子最容易活。'],['萤火夜','把写着心愿的灯放上水面，萤火虫会替你带去远方。'],['丰收宴','锅里煮着一整个秋天。带上你的收成，分给大家。'],['雪灯节','雪地里点起灯，动物们也敢靠近了。']];
const Story={
  paused:false,q:null,sprites:null,
  init(){this.sp={};for(const k in NPC){this.sp[k]={};for(let v=0;v<3;v++)for(let f=0;f<5;f++)this.sp[k][v+''+f]=paintFolk(v,f,NPC[k].pal)}this.cab=[paintCabin(0),paintCabin(1)];this.trap=paintTrap()},
  get g(){return S.w&&S.w.ranger},
  s(){const g=this.g;return g?(g.story||(g.story={i:0,on:0,base:null,fest:{},rep:0,last:0})):null},
  fest(w){const d=w.day%DPS,h=w.day%1;return d>=3&&d<4?{k:w.season,id:Math.floor(w.day/DPS),eve:h>.6&&h<.98}:null},
  /* 人物站位：绕着营地找最近的陆地 */
  spots(){const g=this.g,w=S.w;if(g.np&&g.npk===(g.cabin?1:0)+':'+w.seed)return g.np;const find=(x,y)=>{let b=[g.cx,g.cy+12],bd=1e9;for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){const X=((x/T|0)+u)*T+4,Y=((y/T|0)+v)*T+6;if(X<10||Y<20||X>PW-10||Y>PH-10)continue;const i=(Y/T|0)*W+(X/T|0);if(w.biome[i]<2||Math.abs(X-g.cx)<26&&Y<g.cy+6&&Y>g.cy-30)continue;const d=Math.hypot(X-x,Y-y);if(d<bd){bd=d;b=[X,Y]}}return b};
    g.npk=(g.cabin?1:0)+':'+w.seed;return g.np={po:find(g.cx-40,g.cy+6),su:find(g.cx+44,g.cy+8),mai:find(g.cx+6,g.cy+40)}},
  here(){const w=S.w,g=this.g;if(!g)return[];const s=this.s(),h=w.day%1,f=this.fest(w),day=h>.14&&h<.9,L=[],p=this.spots();
    if(day||f&&f.eve)L.push('po');if(s.i>=3&&(day||f&&f.eve))L.push('su');if(Math.floor(w.day)%4===2&&day||f&&f.eve)L.push('mai');return L.map(k=>({k,x:p[k][0],y:p[k][1]}))},
  /* ---------- 主线。goal 返回 [当前, 目标]，全部来自世界真实状态 ---------- */
  steps:[
   {ch:'第一章　接过帽子',who:'po',t:'种下 3 丛浆果',say:['你总算来了。这顶帽子我戴了四十年，今天该换个人戴了。','守林人不用管太多事。看着它们活，别让它们白白死掉，就够了。','先种下三丛浆果吧。草鹿熬冬天，靠的就是这些。'],goal:(w,g,b)=>[g.st.plant-b.plant,3],ok:['种得不错，根压得很实。这几根树枝你拿着。'],give:{wood:4}},
   {who:'po',t:'在夜里点篝火，再睡到天亮',say:['天一黑，狼就出来找吃的了。别恨它们，它们也有崽要喂。','不过火光能让它们离远些。今晚点一堆篝火，然后好好睡一觉。'],goal:(w,g,b)=>[Math.min(1,g.st.nightcamp-b.nightcamp)+Math.min(1,g.st.sleep-b.sleep),2],ok:['睡得还好吗？夜里森林比白天热闹得多，听久了就习惯了。'],give:{seeds:5}},
   {ch:'第二章　小木屋',who:'po',t:'攒够 18 根树枝盖木屋',say:['帐篷可熬不过冬天。去攒十八根树枝，我教你盖一间小木屋。','树下都能拾到，别砍活的。'],goal:(w,g)=>[g.wood,18],ok:['好，动手吧。','……看，屋顶还是歪了点。没关系，我那间也是歪的。','对了，城里来了位博士，说要研究这片森林。你去见见她。'],end:(w,g)=>{g.wood-=18;g.cabin=1;Snd.play('chop')}},
   {who:'su',t:'拍下 3 种不同的动物',say:['你好，我叫苏禾，研究进化。书上写的都是几百万年的事，可我总想亲眼看一次。','这里的动物寿命短，一代接一代。也许我们真的能看见。','能帮我拍下三种不同的动物吗？我想先认识它们。'],goal:(w,g)=>[Object.keys(g.snap||{}).length,3],ok:['拍得真清楚！我把它们贴在墙上，过一阵子再拍一次，就能比较了。'],give:{herb:3}},
   {who:'su',t:'等到第 6 代动物出生',say:['进化不是哪一只变强了，而是活下来的那些，把基因留给了下一代。','你救了谁，谁的孩子就会多一点。连你也是自然选择的一部分。','我们等等看。等第六代出生，再来找我。时间可以走快一点。'],goal:w=>[w.maxGen,6],ok:()=>Story.evidence(),give:{fish:2}},
   {ch:'第三章　水边的脚印',who:'po',t:'找到并拆除 5 个兽夹',say:['出事了。我今早去打水，看见了兽夹，还不止一个。','是偷猎的又回来了。兽夹都放在水边，动物一低头喝水就会踩上。','去把它们拆掉，五个就能救不少命。小地图上我给你标了红点。'],begin:(w,g)=>{w.placeTraps(7,g.cx,g.cy,170)},keep:(w,g,b)=>{if(w.traps.length<Math.max(0,5-(g.st.trap-b.trap)))w.placeTraps(3,g.cx,g.cy,170)},goal:(w,g,b)=>[g.st.trap-b.trap,5],ok:['五个都在这儿了……这铁齿，看着都疼。','他发现夹子没了，一定会再来。'],give:{wood:4}},
   {who:'po',t:'在夜里找到偷猎者，吹哨赶走他',say:['拿着这个哨子。夜里他一露面，你就靠过去吹响它。','别跟他动手。他怕的是被人看见。','他多半今晚就来，小地图上会有红色的人影。'],keep:(w,g)=>{const h=w.day%1;if(!w.poacher&&(h>.7||h<.12)&&Math.random()<.5)w.callPoacher(clamp(g.x,200,PW-200),clamp(g.y,200,PH-200))},goal:(w,g,b)=>[g.st.whistle-b.whistle,1],ok:['我听见哨声了，整个山谷都听见了。','他还会来的，别的夜里也留点心。不过他现在知道，这里有人守着。'],give:{fish:3,herb:2}},
   {ch:'第四章　漫长的冬天',who:'po',latch:1,t:'让 3 只动物不再怕你（亲近 2 以上）',say:['冬天要来了。雪一盖，能吃的就少了。','你得让它们敢靠近你，这样它们饿的时候，才肯吃你手里的东西。','站着别动，慢慢来。先让三只动物不怕你。'],goal:w=>[w.animals.reduce((n,a)=>n+(a.trust>=2),0),3],ok:['我这辈子，也就让十来只信过我。你学得很快。'],give:{seeds:8}},
   {who:'po',t:'陪森林度过一个冬天',say:['剩下的就是等了。等雪落下来，再等它化掉。','我们守林人一年到头，就是为了看见春天又来一次。'],goal:(w,g)=>{const s=Story.s();if(w.season===3)s.win=1;return[(s.win?1:0)+(s.win&&w.season===0?1:0),2]},ok:['听见了吗？冰在响。','又是春天了。去找苏禾吧，她有东西要给你看。'],give:{herb:4}},
   {ch:'第五章　森林年报',who:'su',t:'和苏禾一起完成森林年报',say:['我把这段时间的记录都整理好了，每一次出生、每一次死亡，一条不差。','这份年报有你一半的功劳。来，一起看看。'],goal:()=>[1,1],instant:1,ok:['以后每年春天，我都会写一份新的。你随时可以来找我看。','阿婆昨天跟我说，她终于可以睡个懒觉了。'],end:(w,g)=>{g.title=1;Story.report()}}],
  /* 用真实基因数据说话 */
  evidence(){const w=S.w;let b=null;for(const s of[0,3,1,4]){const f=w.founderMean[s],m=w.meanGenes(s);if(!f||!m)continue;for(let k=0;k<NG;k++){const d=(m[k]-f[k])*100;if(!b||Math.abs(d)>Math.abs(b[2]))b=[s,k,d]}}
    const n=w.cause[0][2],h=w.cause[0][0];return['第六代了！我把它们和最初那批比了比。',b&&Math.abs(b[2])>=3?`你看，${SP[b[0]]}的“${GENES[b[1]]}”平均${b[2]>0?'升':'降'}了 ${Math.abs(b[2]).toFixed(0)} 分。也就是说，它们${TELL[b[1]][b[2]>0?0:1]}。`:'变化还很小。这也是答案：没有压力，就没有方向。',`到现在，草鹿有 ${n} 只死于捕食，${h} 只死于饥饿。每一次，都在替下一代做选择。`]},
  base(){return Object.assign({plant:0,nightcamp:0,sleep:0,trap:0,whistle:0},JSON.parse(JSON.stringify(this.g.st)))},
  fix(){const t=this.g.st;for(const k of['trap','whistle','free','trade','fest'])if(t[k]===undefined)t[k]=0},
  cur(){const s=this.s();return s&&this.steps[s.i]},
  prog(){const s=this.s(),c=this.cur();if(!c||!s.on)return null;let[a,b]=c.goal(S.w,this.g,s.base);if(c.latch)a=s.pk=Math.max(s.pk||0,a);return[clamp(a,0,b),b]},
  mark(k){const s=this.s(),c=this.cur(),f=this.fest(S.w);if(f&&f.eve&&!s.fest[f.id]&&k==='po')return'!';if(!c||c.who!==k)return'';if(!s.on)return'!';const p=this.prog();return p[0]>=p[1]?'?':''},
  tick(){if(!Rg.on())return;const w=S.w,g=this.g,s=this.s(),c=this.cur();this.fix();
    if(c&&s.on&&c.keep)c.keep(w,g,s.base);
    if(s.i>6&&!w.poacher&&w.day-(s.last||0)>9&&w.day%1>.8&&Math.random()<.05){s.last=w.day;w.callPoacher(clamp(g.x,200,PW-200),clamp(g.y,200,PH-200))}
    const f=this.fest(w);if(f&&s.said!==f.id){s.said=f.id;toast('今天是'+FEST[f.k][0]+'，傍晚营地会点灯')}
    this.hud()},
  hud(){const el=$('#goal');if(!Rg.on()||S.sleep){el.hidden=true;return}const s=this.s(),c=this.cur(),f=this.fest(S.w);let h='';
    if(f&&f.eve&&!s.fest[f.id])h=`<b>${FEST[f.k][0]}</b><span>回营地找阿婆</span>`;else if(c){const p=this.prog();h=!s.on?`<b>主线</b><span>去营地找${NPC[c.who].n}说话</span>`:p[0]>=p[1]?`<b>已完成</b><span>回去告诉${NPC[c.who].n}</span>`:`<b>${c.t}</b><span class="num">${p[0]} / ${p[1]}</span>`}
    el.hidden=!h;if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}},
  /* ---------- 对话框 ---------- */
  say(k,lines,then){const el=$('#talk');if(this.q)return;this.q={k,L:lines.slice(),then};if(S.run){this.paused=true;S.run=false;sync()}Rg.joy=null;Rg.goal=null;Rg.keys={};el.hidden=false;this.next()},
  next(ch){const q=this.q,el=$('#talk');if(!q)return;if(!q.L.length){const t=q.then;this.close();if(t)t();return}const l=q.L.shift(),c=typeof l==='object'?l:null;
    el.innerHTML=`<canvas width="60" height="54"></canvas><div><b>${NPC[q.k].n}<small>${NPC[q.k].d}</small></b><p></p></div>${c?`<div class="row">${c.ch.map((o,i)=>`<button class="btn${o.on?' on':''}" data-c="${i}" ${o.no?'disabled':''}>${esc(o.t)}</button>`).join('')}</div>`:'<span class="mute more">点一下继续</span>'}`;el.querySelector('p').textContent=c?c.p:l;
    const x=el.querySelector('canvas').getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(this.sp[q.k]['14'],0,1,20,18,0,0,60,54);Snd.play('talk');
    el.onclick=c?null:()=>this.next();if(c)el.querySelectorAll('[data-c]').forEach(b=>b.onclick=e=>{e.stopPropagation();const o=c.ch[b.dataset.c];q.L=[];q.then=o.f;this.next()})},
  close(){this.q=null;$('#talk').hidden=true;if(this.paused){this.paused=false;S.run=true;sync()}},
  talk(k){const w=S.w,g=this.g,s=this.s(),c=this.cur(),f=this.fest(w);this.fix();
    if(f&&f.eve&&!s.fest[f.id]&&k==='po')return this.festival(f,s);
    if(c&&c.who===k){if(!s.on)return this.say(k,(c.ch?['【'+c.ch+'】']:[]).concat(c.say),()=>{s.on=1;s.base=this.base();if(c.begin)c.begin(w,g);if(c.instant)this.finish(k,c,s);else Snd.play('done');this.hud()});
      const p=this.prog();if(p[0]>=p[1])return this.finish(k,c,s);return this.say(k,[{po:'不急，慢慢来。',su:'我还在整理数据，等你的好消息。'}[k]+`（${c.t}：${p[0]} / ${p[1]}）`])}
    if(k==='mai')return this.shop();
    if(k==='su'&&s.i>=this.steps.length)return this.say(k,[{p:'要看看最新的森林年报吗？',ch:[{t:'看年报',on:1,f:()=>this.report()},{t:'下次吧',f:()=>0}]}]);
    const n=S.n,L=k==='po'?[w.season===3?'雪地里脚印最好认。小的一跳一跳是兔子，直直一行是狼。':w.env.rainNow>.4?'下雨天别乱跑，坐着听一会儿雨。':n[1]<5?'狼少了，鹿就会多得吃光草。别只心疼鹿。':n[0]>300?'鹿太多了。再这样下去，不是闹饥荒就是闹瘟疫。':g.cabin?'木屋住得惯吗？早上门口的柴是我放的。':'我年轻的时候，这条河还要宽一倍。']:[`今天林子里有 ${w.animals.length} 只动物，最高到第 ${w.maxGen} 代了。`];this.say(k,L)},
  finish(k,c,s){const w=S.w,g=this.g,L=typeof c.ok==='function'?c.ok():c.ok;this.say(k,L,()=>{if(c.end)c.end(w,g);for(const i in c.give||{})g[i]+=c.give[i];if(c.give)toast('获得 '+Object.entries(c.give).map(([i,v])=>RN[i]+' '+v).join('、'));s.i++;s.on=0;s.base=null;s.pk=0;Snd.play('done');this.hud();if(S.tab==='note')draw(true)})},
  festival(f,s){const w=S.w,g=this.g,R=[['seeds',8],['fish',3],['wood',6],['herb',5]][f.k];this.say('po',[`【${FEST[f.k][0]}】`,FEST[f.k][1],{p:'要一起过节吗？',ch:[{t:['撒一把花种','放一盏水灯','把食物放进锅里','点亮雪灯'][f.k],on:1,f:()=>{s.fest[f.id]=1;g.st.fest++;g[R[0]]+=R[1];let n=0;
      if(f.k===0){for(let i=0;i<60;i++){const x=g.cx+(Math.random()-.5)*190,y=g.cy+(Math.random()-.5)*150;if(x>0&&y>0&&x<PW&&y<PH&&w.addPlant((y/T|0)*W+(x/T|0),.8,true,2))n++}}
      for(const a of w.animals)if(Math.hypot(a.x-g.cx,a.y-g.cy)<200){if(f.k===2)a.E=Math.min(a.EM,a.E+a.EM*.3);if(f.k===3)a.trust=Math.min(5,a.trust+1);if(f.k>1)n++}
      for(let i=0;i<26;i++)View.part({k:'lamp',x:g.cx+(Math.random()-.5)*120,y:g.cy+20+(Math.random()-.5)*60,vx:(Math.random()-.5)*5,vy:-5-Math.random()*5,l:7+Math.random()*4,m:11,s:Math.random()*6});
      toast([`营地四周开出了 ${n} 丛野花`,'水灯漂向了远处',`${n} 只动物饱餐了一顿`,`附近 ${n} 只动物更亲近你了`][f.k]+`，获得${RN[R[0]]} ${R[1]}`);Snd.play('done');this.hud()}},{t:'再等等',f:()=>0}]}])},
  shop(){const g=this.g,has=o=>Object.entries(o).every(([k,v])=>g[k]>=v),cost=o=>Object.entries(o).map(([k,v])=>RN[k]+v).join(' '),buy=(o,f)=>()=>{for(const k in o)g[k]-=o[k];f();g.st.trade++;Snd.play('pick');this.shop()};
    const I=[['换种子 5',{fish:2},()=>g.seeds+=5],['换草药 2',{seeds:3},()=>g.herb+=2],['换树枝 6',{herb:2},()=>g.wood+=6],['换鱼 1',{wood:4},()=>g.fish++]];
    if(!g.boots)I.push(['轻便靴子',{fish:4,herb:3},()=>{g.boots=1;toast('走路更快了')}]);if(!g.rod)I.push(['好鱼竿',{wood:8,seeds:6},()=>{g.rod=1;toast('鱼上钩更快，也更不容易跑')}]);if(!g.lamp)I.push(['提灯',{fish:3,wood:6},()=>{g.lamp=1;toast('夜里看得更远了')}]);
    this.say('mai',[{p:`走南闯北，什么都收。你有种子 ${g.seeds}、草药 ${g.herb}、树枝 ${g.wood}、鱼 ${g.fish}。`,ch:I.map(([t,o,f])=>({t:t+'（'+cost(o)+'）',no:!has(o),f:buy(o,f)})).concat([{t:'不用了',on:1,f:()=>0}])}])},
  /* ---------- 森林年报：每一行都来自当前世界的记录 ---------- */
  report(){const w=S.w,g=this.g,R=[...w.records.values()],n=S.n,mom=R.filter(r=>r.sex===0).sort((a,b)=>b.kids.length-a.kids.length)[0],old=R.filter(r=>r.d>=0&&r.b>=0).sort((a,b)=>(b.d-b.b)-(a.d-a.b))[0],nm=r=>esc(w.names.get(r.id)||SP[r.sp]+' #'+r.id);
    const ev=[0,1,3,4].map(s=>{const f=w.founderMean[s],m=w.meanGenes(s);if(!f)return'';if(!m)return`<li><b>${SP[s]}</b>已经从这里消失。</li>`;let b=0;for(let k=1;k<NG;k++)if(Math.abs(m[k]-f[k])>Math.abs(m[b]-f[b]))b=k;const d=(m[b]-f[b])*100;return`<li><b>${SP[s]}</b>现有 ${n[s]} 只。${Math.abs(d)>=3?TELL[b][d>0?0:1]+`（${GENES[b]} ${d>0?'+':'−'}${Math.abs(d).toFixed(0)}）`:'和最初相比变化不大'}。</li>`}).join('');
    const c=CAUSE.map((t,i)=>[t,w.cause.reduce((a,q)=>a+(q[i]||0),0)]).sort((a,b)=>b[1]-a[1])[0],D=$('#dawn');
    D.innerHTML=`<h2>森林年报</h2><p class="mute">第 ${Math.floor(w.day)+1} 天，记录人苏禾、守林人</p><p>这里先后出生了 ${w.born} 只动物，送走了 ${w.died} 只，最远已经到第 ${w.maxGen} 代。最常见的死因是${c[0]}，共 ${c[1]} 例。</p><ul>${ev}</ul>${mom?`<p>生育最多的母亲是${nm(mom)}，有 ${mom.kids.length} 个孩子。</p>`:''}${old?`<p>最长寿的是${nm(old)}，活了 ${ageD(old.d-old.b)} 天。</p>`:''}<p>守林人种下 ${g.st.plant} 丛浆果，救治 ${g.st.heal} 只动物，拆掉 ${g.st.trap||0} 个兽夹，拍了 ${g.st.photo} 张照片。</p><button class="btn on" id="up">合上年报</button>`;D.hidden=false;$('#up').onclick=()=>{D.hidden=true;if(!this.s().rep){this.s().rep=1;toast('主线完成。从今天起，你是这片森林正式的守林人')}}},
  panel(){const s=this.s(),c=this.cur(),done=s.i,N=this.steps.length;let ch='';for(let i=0;i<=Math.min(s.i,N-1);i++)if(this.steps[i].ch)ch=this.steps[i].ch;const p=c&&this.prog();
    return`<h3>主线 ${done}/${N}</h3>${c?`<div class="quest"><span><b style="background:none;height:auto;display:block">${ch}</b>${s.on?c.t:'去营地找'+NPC[c.who].n+'说话'}</span><span class="num mute">${p?p[0]+'/'+p[1]:''}</span><b><i style="width:${p?p[0]/p[1]*100:0}%"></i></b><small class="mute">阿婆和苏禾白天都在营地，老麦每四天来一次</small></div>`:'<p>五章全部完成。你可以随时去找苏禾看最新的年报。</p>'}`},
  /* ---------- 绘制 ---------- */
  draw(put,w,t){const S0=this.sp,g=w.ranger;if(!this.sp)return;
    for(const q of w.traps)put(q[0],q[1],x=>{x.drawImage(this.trap,q[0]-6,q[1]-6);if(Math.sin(t*2.6+q[0])>.86){x.fillStyle='#fff';x.fillRect(q[0]+1,q[1]-6,1,3);x.fillRect(q[0],q[1]-5,3,1)}});
    for(const a of w.animals)if(a.trap>0&&a._x!=null)put(a._x,a._y+.5,x=>x.drawImage(this.trap,a._x-6,a._y-5));
    const p=w.poacher;if(p)put(p.x,p.y,x=>this.folk(x,'bad',p.x,p.y,Math.abs(Math.cos(p.h))>.6?0:Math.sin(p.h)>0?1:2,Math.floor(p.walk/5)&3,Math.cos(p.h)<0));
    if(!g)return;if(g.cabin)put(g.cx,g.cy,x=>{x.globalAlpha=.24;x.drawImage(Flora.shadow.m,g.cx-32,g.cy-6,68,12);x.globalAlpha=1;x.drawImage(this.cab[w.env.snow>.45?1:0],g.cx-32,g.cy-55);if(w.env.night>.3){x.fillStyle='#ffd982';x.fillRect(g.cx-18,g.cy-15,7,6);x.fillRect(g.cx+11,g.cy-15,7,6)}if(Math.random()<.05)View.part({k:'d',x:g.cx+15,y:g.cy-54,vx:4,vy:-9,l:2.2,m:2.2,c:'#d8d8d4',s:2})});
    const f=this.fest(w);if(f&&w.day%1>.5)for(let i=0;i<9;i++){const an=-2.9+i*.36+3.14*1,X=g.cx+Math.cos(i/8*6.283)*62,Y=g.cy+10+Math.sin(i/8*6.283)*34,c=['#f4a0bc','#ffe27a','#f2954a','#bfe2ff'][f.k];if(i<8)put(X,Y,x=>{x.fillStyle='#4a3220';x.fillRect(X-1,Y-20,2,20);x.fillStyle='#3a2620';x.fillRect(X-3,Y-26,7,8);x.fillStyle=c;x.fillRect(X-2,Y-25,5,6)})}
    if(g.on)for(const q of this.here()){const near=Math.hypot(q.x-g.x,q.y-g.y)<60;put(q.x,q.y,x=>{const dx=g.x-q.x,dy=g.y-q.y,v=near?(Math.abs(dx)>Math.abs(dy)*1.2?0:dy>0?1:2):1;this.folk(x,q.k,q.x,q.y,v,4,dx<0);const m=this.mark(q.k);if(m){const Y=q.y-36+Math.sin(t*4)*1.5;x.fillStyle='#10201b';x.fillRect(q.x-3,Y-1,6,11);x.fillStyle='#f4d35e';if(m==='!'){x.fillRect(q.x-1.5,Y,3,6);x.fillRect(q.x-1.5,Y+7.5,3,2)}else{x.fillRect(q.x-2,Y,4,2);x.fillRect(q.x,Y+2,2,2);x.fillRect(q.x-1,Y+4,2,2);x.fillRect(q.x-1,Y+7.5,2,2)}}})}},
  folk(x,k,X,Y,v,f,flip){x.globalAlpha=.25;x.drawImage(Flora.shadow.s,X-6,Y-2);x.globalAlpha=1;x.save();x.translate(X,Y);if(v===0&&flip)x.scale(-1,1);x.drawImage(this.sp[k][v+''+f],-10,-26);x.restore()},
  lights(x,w,n,g2,fl){const g=w.ranger;if(!g)return;const f=this.fest(w);if(g.cabin){x.globalAlpha=n*.34;x.drawImage(g2,g.cx-60,g.cy-48,120,84)}if(f&&w.day%1>.5)for(let i=0;i<8;i++){const X=g.cx+Math.cos(i/8*6.283)*62,Y=g.cy-12+Math.sin(i/8*6.283)*34;x.globalAlpha=Math.max(.25,n)*.42;x.drawImage(g2,X-22,Y-20,44,40)}},
};
