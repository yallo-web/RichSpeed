'use strict';
const $=id=>document.getElementById(id);
const STOCK=[{id:'Kestrel',top:285,acc:10.5,grip:6.5,mass:1320},{id:'Manta',top:250,acc:9.5,grip:7.2,mass:1180},{id:'Rook',top:300,acc:11,grip:6,mass:1450},{id:'Solace',top:230,acc:8.5,grip:7.8,mass:1250},{id:'Brass',top:270,acc:10,grip:6.8,mass:1380}];
const PAINT={Kestrel:'#f71d06',Manta:'#2f9bff',Rook:'#e8e8ee',Solace:'#3ddc97',Brass:'#d6a23a'};
const S={set:Object.assign({q:'auto',t:'day',w:'0',s:'0',sh:'Стандарт',v:70,tr:'8',car:'Kestrel',col:'',nick:'Driver',best:0},safe(()=>JSON.parse(localStorage.getItem('rs_set')||'{}'),{})),mode:'menu',paused:false};
function safe(f,d){try{return f();}catch(e){return d;}}
function saveSet(){safe(()=>localStorage.setItem('rs_set',JSON.stringify(S.set)));}
const keys={};let R,world,nav,bounds,grid,roads=[],carCache={},carList=[],cpModel;
const P={x:0,z:0,yaw:0,vx:0,vz:0,steer:0,rot:0,nitro:1,hit:0,slip:0,rpm:0,gear:1,cam:0,camYaw:0,y:0,pitch:0,roll:0};
let traffic=[],ghosts={},T0=0,clock=0,fpsE=16,adapt=0;
// ---------- загрузка и анимация ----------
const ld=$('ld'),lc=ld.getContext('2d');let loadP=0;
function loaderAnim(t0){const W=ld.width=innerWidth,H=ld.height=innerHeight,cx=W/2,cy=H/2;let done=false;const N=110,ln=[];for(let i=0;i<N;i++)ln.push({a:Math.random()*6.283,s:.3+Math.random()*1.4,o:Math.random(),h:Math.random()<.35});
 const txt='RICH SPEED',fs=Math.min(W/7.5,H/4);
 return new Promise(res=>{function fr(now){const t=(now-t0)/1000,e=Math.min(t,4);
  const g=lc.createLinearGradient(0,0,0,H);g.addColorStop(0,'#04060d');g.addColorStop(1,'#0c1330');lc.fillStyle=g;lc.fillRect(0,0,W,H);
  const warp=Math.min(1,t/1.2),dim=t>3.5?Math.max(0,1-(t-3.5)*2):1;
  lc.save();lc.translate(cx,cy);lc.globalAlpha=dim;
  for(const l of ln){const r=((t*l.s*.55+l.o)%1)**2.2,d0=r*Math.hypot(W,H)*.7,len=(30+r*340*warp)*l.s;lc.strokeStyle=l.h?`rgba(255,${90+r*100|0},31,${.15+r*.7})`:`rgba(25,211,255,${.1+r*.6})`;lc.lineWidth=1+r*2.5;
   lc.beginPath();lc.moveTo(Math.cos(l.a)*d0,Math.sin(l.a)*d0);lc.lineTo(Math.cos(l.a)*(d0+len),Math.sin(l.a)*(d0+len));lc.stroke();}
  lc.restore();
  // логотип: буквы влетают по очереди
  lc.save();lc.font=`italic 900 ${fs}px system-ui,sans-serif`;lc.textBaseline='middle';const wd=txt.split('').map(c=>lc.measureText(c).width),tot=wd.reduce((a,b)=>a+b,0);let x=cx-tot/2;
  for(let i=0;i<txt.length;i++){const k=Math.max(0,Math.min(1,(t-.7-i*.11)/.5)),ez=1-Math.pow(1-k,3);
   if(k>0){lc.save();lc.globalAlpha=dim*ez;lc.translate(x+wd[i]/2+(1-ez)*-260,cy-fs*.1);lc.transform(1,0,-.35*(1-ez),1,0,0);
    const hot=i>=5;lc.shadowColor=hot?'#ff5a1f':'#19d3ff';lc.shadowBlur=30*ez;lc.fillStyle=hot?'#ff7a3a':'#fff';lc.textAlign='center';lc.fillText(txt[i],0,0);lc.restore();}
   x+=wd[i];}
  lc.restore();
  const k2=Math.max(0,Math.min(1,(t-2.1)/.6));lc.globalAlpha=dim*k2;lc.fillStyle='#8e9bbd';lc.font=`700 ${Math.max(12,fs*.16)}px system-ui`;lc.textAlign='center';lc.fillText('М О С К В А',cx,cy+fs*.55);lc.globalAlpha=1;
  // силуэт машины с фарами пролетает
  const k3=(t-2.5)/1.1;if(k3>0&&k3<1){const px=-W*.2+k3*W*1.4,py=cy+fs*.95,sc=Math.min(W,900)/900;lc.save();lc.translate(px,py);lc.scale(sc,sc);lc.fillStyle='#04060d';lc.beginPath();lc.moveTo(-130,0);lc.lineTo(-120,-26);lc.lineTo(-60,-34);lc.lineTo(-25,-62);lc.lineTo(40,-62);lc.lineTo(85,-34);lc.lineTo(130,-26);lc.lineTo(135,0);lc.closePath();lc.fill();
   lc.strokeStyle='#19d3ff';lc.lineWidth=3;lc.stroke();const gr=lc.createLinearGradient(135,0,420,0);gr.addColorStop(0,'rgba(120,240,255,.9)');gr.addColorStop(1,'rgba(120,240,255,0)');lc.fillStyle=gr;lc.beginPath();lc.moveTo(135,-18);lc.lineTo(420,-60);lc.lineTo(420,30);lc.lineTo(135,-6);lc.fill();
   lc.fillStyle='#ff2020';lc.shadowColor='#f00';lc.shadowBlur=18;lc.fillRect(-136,-20,10,8);lc.restore();}
  // полоса прогресса
  const pr=Math.min(e/4,loadP);lc.fillStyle='rgba(255,255,255,.1)';lc.fillRect(W*.2,H-46,W*.6,3);const gg=lc.createLinearGradient(W*.2,0,W*.8,0);gg.addColorStop(0,'#19d3ff');gg.addColorStop(1,'#ff5a1f');lc.fillStyle=gg;lc.fillRect(W*.2,H-46,W*.6*pr,3);
  if(t>3.5){const f=Math.min(1,(t-3.5)*2.2);lc.fillStyle=`rgba(255,255,255,${(1-Math.abs(f*2-1))*.35})`;lc.fillRect(0,0,W,H);}
  if(t>=4&&loadP>=1){res();return;}requestAnimationFrame(fr);}requestAnimationFrame(fr);});}
// ---------- аудио ----------
const A={ctx:null,buf:{},node:{},on:false,
 async load(){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);this.vol();
  await Promise.all(['Motor','Wind','Skid','Boost','Rain','Afterglow'].map(async n=>{try{const r=await fetch(`assets/sound/${n}.wav`);this.buf[n]=await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){}}));},
 vol(){if(this.master)this.master.gain.value=Math.pow(S.set.v/100,1.6);},
 start(){if(!this.ctx||this.on)return;this.ctx.resume();this.on=true;
  for(const n of['Motor','Wind','Skid','Boost','Rain','Afterglow']){if(!this.buf[n])continue;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=this.buf[n];s.loop=true;g.gain.value=0;s.connect(g);g.connect(this.master);s.start();this.node[n]={s,g};}},
 set(n,gain,rate){const o=this.node[n];if(!o)return;o.g.gain.setTargetAtTime(gain,this.ctx.currentTime,.06);if(rate)o.s.playbackRate.setTargetAtTime(rate,this.ctx.currentTime,.05);},
 thud(v){if(!this.ctx)return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(110,c.currentTime);o.frequency.exponentialRampToValueAtTime(35,c.currentTime+.25);g.gain.setValueAtTime(Math.min(1,v/15),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.3);o.connect(g);g.connect(this.master);o.start();o.stop(c.currentTime+.32);},
 update(){if(!this.on)return;const drive=S.mode==='drive'&&!S.paused,v=Math.hypot(P.vx,P.vz),car=curCar(),top=car.top/3.6,sp=Math.min(1,v/top);
  this.set('Afterglow',drive?.12:.55);
  this.set('Motor',drive?.5:0,.55+P.rpm*1.6);this.set('Wind',drive?sp*sp*.9:0,.8+sp*.4);
  this.set('Skid',drive&&P.slip>3.2&&v>6?Math.min(.8,(P.slip-3)/6):0);this.set('Boost',drive&&P.boost?.7:0);this.set('Rain',S.set.w==='1'?.35:0);}};
// ---------- мир ----------
async function loadWorld(prog){
 const y=()=>new Promise(r=>setTimeout(r,16));
 R=new Renderer($('gl'));prog(.03);await y();
 const nb=await (await fetch('assets/Navigation.json')).json();nav=nb;roads=nb.roads;prog(.08);
 const buf=await (await fetch('assets/Moscow.glb')).arrayBuffer();prog(.35);await y();
 const glb=parseGLB(buf);prog(.55);await y();
 let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(const p of glb.parts)for(const k in p.g)for(const a of p.g[k])for(let i=0;i<a.pos.length;i+=3){const x=a.pos[i],z=a.pos[i+2];if(x<mnx)mnx=x;if(x>mxx)mxx=x;if(z<mnz)mnz=z;if(z>mxz)mxz=z;}
 bounds={x0:mnx+8,x1:mxx-8,z0:mnz+8,z1:mxz-8};world=R.model(glb);prog(.7);await y();
 grid=new Map();const C=40;for(const o of nav.obstacles){for(let gx=Math.floor((o[0]-o[2])/C);gx<=Math.floor((o[0]+o[2])/C);gx++)for(let gz=Math.floor((o[1]-o[3])/C);gz<=Math.floor((o[1]+o[3])/C);gz++){const k=gx+','+gz;(grid.get(k)||grid.set(k,[]).get(k)).push(o);}}
 for(const c of STOCK){carCache[c.id]=await buildStock(c.id);prog(.7+.04*(STOCK.indexOf(c)+1));}
 {const b=[],bx=Mods.box(.7,34,.7,-7,17,0,0),b2=Mods.box(.7,34,.7,7,17,0,0),b3=Mods.box(14.7,.7,.7,0,34,0,0);cpModel=R.model({mats:[{name:'Beacon',color:[.1,.8,1]}],parts:[{m:M.id(),g:{0:[{...bx,count:bx.idx.length},{...b2,count:b2.idx.length},{...b3,count:b3.idx.length}]}}]});}
 prog(.92);await A.load();prog(.98);
 refreshCars();
 for(const m of Mods.shaders())if(m.name===S.set.sh){R.setPost(m.code);}
 prog(1);}
async function buildStock(id){const buf=await (await fetch(`assets/cars/${id}.glb`)).arrayBuffer(),glb=parseGLB(buf);return finishCar(glb,glb.parts.length>=5,.338);}
function finishCar(glb,hasWheels,wr){let z=0,n=0;glb.mats.forEach((m,i)=>{if(m.name==='Head'){for(const k in glb.parts[0].g)if(+k===i)for(const a of glb.parts[0].g[k])for(let j=2;j<a.pos.length;j+=3){z+=a.pos[j];n++;}}});
 const front=n&&z/n<0?-1:1,model=R.model(glb);if(hasWheels)model.parts.slice(1).forEach(p=>{p.spin=true;p.front=Math.sign(p.local[2])===front;});
 return {model,flip:front<0?Math.PI:0,wr};}
function refreshCars(){carList=STOCK.map(c=>({...c,col:PAINT[c.id]}));for(const m of Mods.cars())carList.push({id:m.id,mod:m,name:m.name,top:m.topKmh,acc:m.accel,grip:m.grip,mass:m.mass,col:m.color});
 if(!carList.find(c=>c.id===S.set.car))S.set.car='Kestrel';fillShaders();}
function curCar(){return carList.find(c=>c.id===S.set.car)||carList[0]||STOCK[0];}
async function carModel(c){if(carCache[c.id])return carCache[c.id];
 let m;if(c.mod&&c.mod.glb){const buf=await Mods.idbGet(c.mod.glb.id);if(!buf)throw new Error('Файл .glb не найден');const g=Mods.normalizeGLB(parseGLB(buf),c.mod.glb.yaw,c.mod.glb.scale);m=finishCar(g,false,.34);}
 else if(c.mod){const d=Mods.carData(c.mod);m=finishCar(d.glb,true,d.wheelR);}
 else return carCache.Kestrel;carCache[c.id]=m;return m;}
// ---------- физика ----------
function inp(){const k=keys;return{gas:(k.gas||k.ArrowUp||k.KeyW)?1:0,brk:(k.brake||k.ArrowDown||k.KeyS)?1:0,steer:((k.right||k.ArrowRight||k.KeyD)?1:0)-((k.left||k.ArrowLeft||k.KeyA)?1:0),hand:!!(k.hand||k.Space),nitro:!!(k.nitro||k.ShiftLeft||k.ShiftRight)};}
function obstacles(x,z,r,cb){const C=40,gx=Math.floor(x/C),gz=Math.floor(z/C);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid.get((gx+i)+','+(gz+j));if(l)for(const o of l)cb(o);}}
function step(dt){const c=curCar(),i=inp(),top=c.top/3.6;
 const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
 let vf=P.vx*fx+P.vz*fz,vl=P.vx*rx+P.vz*rz;
 P.boost=i.nitro&&P.nitro>0&&i.gas&&vf>3;P.nitro=Math.max(0,Math.min(1,P.nitro+(P.boost?-.22:.05)*dt));
 const wet=S.set.w==='1'?.78:1,tp=top*(P.boost?1.1:1);let a=0;
 if(i.gas){a=c.acc*Math.max(0,1-Math.pow(Math.max(0,vf)/tp,1.7))*(P.boost?1.7:1)*(vf<0?3:1);if(vf<8)a*=1.15;}
 if(i.brk){if(vf>.6)a-=36*wet;else a=-c.acc*.45*(vf>-12?1:0);}
 if(!i.gas&&!i.brk)a-=Math.sign(vf)*Math.min(Math.abs(vf)/dt,1.4+vf*vf*.0007);
 if(i.hand)a-=Math.sign(vf)*Math.min(Math.abs(vf)/dt,10);
 vf+=a*dt;if(vf>tp*1.04)vf-=(vf-tp)*2*dt;
 const g=c.grip*wet*(i.hand?.22:1);vl*=Math.exp(-g*dt);
 P.steer+=(i.steer-P.steer)*Math.min(1,dt*(Math.abs(i.steer)>0?7:10));
 const sp=Math.abs(vf),ang=P.steer*.52/(1+Math.pow(sp/24,2)),latG=(i.hand?7:11)*wet;let rate=vf*Math.tan(ang)/2.7;const lim=latG/Math.max(sp,2);rate=Math.max(-lim,Math.min(lim,rate))*(i.hand?1.5:1);
 P.yaw+=rate*dt;
 const f2x=Math.sin(P.yaw),f2z=Math.cos(P.yaw),r2x=Math.cos(P.yaw),r2z=-Math.sin(P.yaw);
 P.vx=f2x*vf+r2x*vl;P.vz=f2z*vf+r2z*vl;P.x+=P.vx*dt;P.z+=P.vz*dt;P.slip=Math.abs(vl)+(i.hand&&sp>8?4:0);
 P.rot+=vf*dt/(c.wr||.34);P.vf=vf;
 // столкновения: два круга по длине кузова
 for(const off of[-1.25,1.25]){const px=P.x+f2x*off,pz=P.z+f2z*off,r=1.05;
  obstacles(px,pz,r,o=>{const dx=px-Math.max(o[0]-o[2],Math.min(o[0]+o[2],px)),dz=pz-Math.max(o[1]-o[3],Math.min(o[1]+o[3],pz)),d=Math.hypot(dx,dz);
   if(d<r){let nx,nz,pen;if(d>1e-4){nx=dx/d;nz=dz/d;pen=r-d;}else{nx=px>o[0]?1:-1;nz=0;pen=r;}
    P.x+=nx*pen;P.z+=nz*pen;const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=(1.3)*vn*nx;P.vz-=1.3*vn*nz;P.vx*=.97;P.vz*=.97;if(vn<-4){A.thud(-vn);P.hit=.25;}}}});}
 for(const t of traffic){const dx=P.x-t.x,dz=P.z-t.z,d=Math.hypot(dx,dz);if(d<2.7&&d>.01){const nx=dx/d,nz=dz/d;P.x+=nx*(2.7-d);P.z+=nz*(2.7-d);const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=1.2*vn*nx;P.vz-=1.2*vn*nz;if(vn<-3){A.thud(-vn);P.hit=.3;}}}}
 if(P.x<bounds.x0||P.x>bounds.x1){P.x=Math.max(bounds.x0,Math.min(bounds.x1,P.x));P.vx*=-.3;}if(P.z<bounds.z0||P.z>bounds.z1){P.z=Math.max(bounds.z0,Math.min(bounds.z1,P.z));P.vz*=-.3;}
 // обороты/передача
 const kmh=Math.hypot(P.vx,P.vz)*3.6,gs=Math.min(5,Math.floor(kmh/(c.top*1.02)*6)),fr=kmh/(c.top*1.02)*6-gs;P.gear=vf<-1?-1:Math.max(1,gs+1);P.rpm=Math.max(.14,Math.min(1,.38+fr*.6+(i.gas?.1:0)));
 // крен/тангаж
 P.pitch+=((-a*.004)-P.pitch)*Math.min(1,dt*6);P.roll+=((-P.steer*Math.min(1,sp/30)*.05)-P.roll)*Math.min(1,dt*6);P.hit=Math.max(0,P.hit-dt);}
// ---------- дорожные точки, трафик ----------
function placeOn(road,idx){const r=roads[road],a=r[idx],b=r[Math.min(r.length-1,idx+1)],c=r[Math.max(0,idx-1)];P.x=a[0];P.z=a[1];const bb=idx+1<r.length?b:a,aa=idx+1<r.length?a:c;P.yaw=Math.atan2(bb[0]-aa[0],bb[1]-aa[1]);P.vx=P.vz=0;P.steer=0;P.nitro=1;}
function startPos(){placeOn(0,nav.anchors[+S.set.s||0]||0);}
function nearestRoad(x,z){let best=1e18,bi=0;const r=roads[0];for(let i=0;i<r.length;i++){const d=(r[i][0]-x)**2+(r[i][1]-z)**2;if(d<best){best=d;bi=i;}}return bi;}
function initTraffic(){traffic=[];const n=+S.set.tr||0,routes=roads.map((r,i)=>i).filter(i=>roads[i].length>20);if(!n||!routes.length)return;
 for(let k=0;k<n;k++){const ri=routes[k%routes.length],r=roads[ri],cum=[0];for(let i=1;i<r.length;i++)cum.push(cum[i-1]+Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]));
  traffic.push({ri,cum,s:Math.random()*cum[cum.length-1],dir:k%2?1:-1,v:11+Math.random()*12,car:STOCK[k%5].id,x:0,z:0,yaw:0,col:hexc(['#f2f2f2','#202833','#7f8fa6','#b33a3a','#d9b44a','#3b82f6'][k%6])});}}
const hexc=h=>hex2rgb(h);
function updTraffic(dt){for(const t of traffic){const L=t.cum[t.cum.length-1];t.s+=t.dir*t.v*dt;if(t.s>L){t.s=L;t.dir=-1;}if(t.s<0){t.s=0;t.dir=1;}
  let i=1;const cm=t.cum;while(i<cm.length-1&&cm[i]<t.s)i++;const r=roads[t.ri],a=r[i-1],b=r[i],f=(t.s-cm[i-1])/(cm[i]-cm[i-1]||1),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  t.x=a[0]+dx*f+dz/l*2.4*t.dir*-1;t.z=a[1]+dz*f-dx/l*2.4*t.dir*-1;t.yaw=Math.atan2(dx,dz)+(t.dir<0?Math.PI:0);}}
// ---------- режимы ----------
let trial=null;
function startMode(m){carModel(curCar()).catch(()=>{});S.mode='drive';S.paused=false;P.cam=0;$('p-menu').classList.add('hide');showPanel(null);$('hud').classList.remove('hide');$('ctl').classList.remove('hide');startPos();initTraffic();A.start();A.vol();
 trial=null;$('tmx').textContent='';$('tmv').textContent='';
 if(m==='trial'){trial={i:0,t:0,run:false,cps:[],total:0};const r=roads[0];for(let i=18;i<r.length;i+=22)trial.cps.push(i);trial.cps.push(r.length-1);trial.total=trial.cps.length;trial.run=false;
  toast('ЖДИТЕ СТАРТА…',900);P.freeze=1.2;setTimeout(()=>{P.freeze=0;trial.run=true;trial.t=0;toast('ГО!',700);},1300);}
 if(m==='mp'){}
 showTags();}
function toast(s,ms=1200){const t=$('toast');t.textContent=s;t.style.opacity=1;clearTimeout(t._t);t._t=setTimeout(()=>t.style.opacity=0,ms);}
const fmt=ms=>{const s=ms/1000;return Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0');};
function updTrial(dt){if(!trial||!trial.run)return;trial.t+=dt;$('tmx').textContent=`КОНТРОЛЬНАЯ ${trial.i+1}/${trial.total}`;$('tmv').textContent=fmt(trial.t*1000);
 const r=roads[0],cp=r[trial.cps[trial.i]];if(Math.hypot(P.x-cp[0],P.z-cp[1])<24){trial.i++;if(trial.i>=trial.total){trial.run=false;const ms=trial.t*1000;toast('ФИНИШ '+fmt(ms),3000);const pb=!S.set.best||ms<S.set.best;if(pb){S.set.best=ms;saveSet();}Net.nick=S.set.nick;Net.submitScore(ms,S.set.car).catch(()=>{});setTimeout(()=>toMenu(),3200);}else toast('✔ '+fmt(trial.t*1000),700);}}
function toMenu(){S.mp=false;S.mode='menu';S.paused=false;Net.leave();ghosts={};for(const k in keys)keys[k]=false;$('hud').classList.add('hide');$('ctl').classList.add('hide');traffic=[];showPanel('p-menu');}
// ---------- мультиплеер ----------
let pollT=0,picks={};
async function mpStart(){const code=($('room').value||'MOSCOW').toUpperCase();$('mp-st').textContent='Подключение…';$('mp-st').className='msg';
 try{if(!Net.online&&!await Net.login())throw new Error(Net.ready?(Net.err||'нет сети'):'Firebase не настроен (config.js)');if(!Net.rtdb)throw new Error('Не указан databaseURL в config.js');
  Net.nick=S.set.nick;const c=curCar();await Net.join(code,{car:c.id,mod:c.mod?JSON.stringify(c.mod).slice(0,7000):'',col:S.set.col||c.col});
  startMode('free');S.mp=true;toast('Комната '+Net.room,1500);}catch(e){$('mp-st').textContent='Ошибка: '+e.message;$('mp-st').className='msg err';}}
async function mpTick(){if(!Net.room)return;const d=await Net.pull(),now=performance.now();
 for(const id in d){const p=d[id];if(!p||!p.s)continue;let g=ghosts[id];if(!g){g=ghosts[id]={x:p.s.x,z:p.s.z,yaw:p.s.a,rot:0,nick:String(p.nick||'?').slice(0,20),car:p.car,col:p.col,seen:now,st:p.s.t};
   let c=carList.find(x=>x.id===p.car);if(!c&&p.mod){try{const m=Mods.cleanCar(JSON.parse(p.mod));m.id='g'+id;c={id:m.id,mod:m,top:m.topKmh,acc:9,grip:6,col:m.color};}catch(e){}}g.c=c||carList[0];carModel(g.c).then(m=>g.m=m).catch(()=>{});}
  if(p.s.t!==g.st){g.st=p.s.t;g.seen=now;}g.tx=p.s.x;g.tz=p.s.z;g.ta=p.s.a;g.vx=p.s.vx||0;g.vz=p.s.vz||0;}
 for(const id in ghosts)if(!d[id]||now-ghosts[id].seen>6000)delete ghosts[id];}
// ---------- рендер ----------
function angLerp(a,b,k){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;}
function drawCarAt(cm,x,z,yaw,steer,rot,pitch,roll,over){if(!cm)return;const base=M.pose(x,0,z,yaw+cm.flip,pitch,roll);R.draw(cm.model,base,over);
 for(const p of cm.model.parts){if(!p.spin)continue;const mm=M.mul(base,M.pose(p.local[0],p.local[1],p.local[2],p.front?steer*.5:0,rot,0));R.drawPart(cm.model,p,mm,over);}}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-(frame.t||now))/1000);frame.t=now;if(!R)return;clock+=dt;
 fpsE+=(dt*1000-fpsE)*.05;adapt+=dt;if(adapt>1.2){adapt=0;const mx=S.set.q==='low'?.6:S.set.q==='high'?1:1,mn=S.set.q==='high'?.8:.5;if(S.set.q!=='high'||true){if(fpsE>22&&R.scale>mn)R.scale=Math.max(mn,R.scale-.08);else if(fpsE<14.5&&R.scale<mx)R.scale=Math.min(mx,R.scale+.05);}$('fps').textContent=`${(1000/fpsE)|0} FPS · разрешение ×${R.scale.toFixed(2)}`;}
 const c=(S.prev&&S.mode!=='drive'&&carList.find(x=>x.id==='__pv'))||curCar(),drive=S.mode==='drive'&&!S.paused;
 if(drive){if(!P.freeze){P.acc=(P.acc||0)+dt;let n=0;while(P.acc>1/120&&n++<4){step(1/120);P.acc-=1/120;}}else{P.vx=P.vz=0;}updTraffic(dt);updTrial(dt);
  if(S.mp){Net.push({x:+P.x.toFixed(1),z:+P.z.toFixed(1),a:+P.yaw.toFixed(2),vx:+P.vx.toFixed(1),vz:+P.vz.toFixed(1)});pollT+=dt;if(pollT>.28){pollT=0;mpTick();}}
  for(const id in ghosts){const g=ghosts[id];if(g.tx===undefined)continue;const k=Math.min(1,dt*9);g.x+=(g.tx+g.vx*.12-g.x)*k;g.z+=(g.tz+g.vz*.12-g.z)*k;g.yaw=angLerp(g.yaw,g.ta,k);g.rot+=Math.hypot(g.vx,g.vz)*dt*3;}}
 else if(S.mode!=='drive'){P.camYaw+=dt*.35;}
 const v=Math.hypot(P.vx,P.vz),sp=Math.min(1,v/83),dsp=drive?sp:0;
 // камера
 let eye,tgt,fov=1.05;
 if(S.mode==='drive'){const ty=P.yaw+(P.vf<-2?Math.PI:0);P.camYaw=angLerp(P.camYaw,ty+(P.slip>2?-Math.atan2(P.vx*Math.cos(P.yaw)-P.vz*Math.sin(P.yaw),Math.max(8,Math.abs(P.vf)))*.5:0),Math.min(1,dt*4));
  if(P.cam===1){const h=P.yaw;eye=[P.x+Math.sin(h)*.5,1.22,P.z+Math.cos(h)*.5];tgt=[P.x+Math.sin(h)*20,1.1,P.z+Math.cos(h)*20];fov=1.15+sp*.25;}
  else{const d=P.cam===2?5.2:7.6+sp*3,h=P.cam===2?1.6:2.7+sp*.8;eye=[P.x-Math.sin(P.camYaw)*d,h,P.z-Math.cos(P.camYaw)*d];tgt=[P.x+Math.sin(P.camYaw)*5,1.3,P.z+Math.cos(P.camYaw)*5];fov=1.0+sp*.42;}
  if(P.hit>0){eye[0]+=(Math.random()-.5)*P.hit;eye[1]+=(Math.random()-.5)*P.hit;}}
 else{const d=S.mode==='menu'||S.mode==='garage'?8.5:8.5,a=P.camYaw;eye=[P.x+Math.sin(a)*d,2.6,P.z+Math.cos(a)*d];tgt=[P.x,.9,P.z];fov=.9;P.vx=P.vz=0;}
 R.env=Renderer.ENV[S.set.t]||Renderer.ENV.day;R.wet=S.set.w==='1'?1:0;
 R.begin(eye,tgt,fov,dsp,clock);R.draw(world,M.id());
 const cm=carCache[c.id];const col=hex2rgb(S.prev&&S.mode!=='drive'?c.col:(S.set.col||c.col));
 drawCarAt(cm,P.x,P.z,P.yaw,P.steer,P.rot,P.pitch,P.roll,c.mod&&c.mod.glb?null:{Paint:col});
 for(const t of traffic){if((t.x-P.x)**2+(t.z-P.z)**2>600*600)continue;drawCarAt(carCache[t.car],t.x,t.z,t.yaw,0,clock*20,0,0,{Paint:t.col});}
 for(const id in ghosts){const g=ghosts[id];if(g.m)drawCarAt(g.m,g.x,g.z,g.yaw,0,g.rot,0,0,g.c&&g.c.mod&&g.c.mod.glb?null:{Paint:hex2rgb(g.col||'#ffffff')});}
 if(trial&&trial.run){const r=roads[0];for(let k=0;k<2;k++){const ci=trial.i+k;if(ci>=trial.total)break;const p=r[trial.cps[ci]],q=r[Math.min(r.length-1,trial.cps[ci]+1)],yw=Math.atan2(q[0]-p[0],q[1]-p[1]);R.draw(cpModel,M.pose(p[0],0,p[1],yw+Math.PI/2,0,0));}}
 R.end();
 if(drive||S.mode==='drive')hud(drive);A.update();}
function hud(drive){const v=Math.hypot(P.vx,P.vz)*3.6;$('sv').textContent=Math.round(v);$('gear').textContent=P.gear<0?'R':v<2?'N':P.gear;$('nit').firstChild.style.width=P.nitro*100+'%';
 drawMini();if(S.mp)showTagsFrame();}
let mini;function drawMini(){const cv=$('mini'),g=cv.getContext('2d');if(!mini){mini=document.createElement('canvas');mini.width=mini.height=720;const m=mini.getContext('2d');m.fillStyle='#0a1020';m.fillRect(0,0,720,720);m.lineJoin='round';
  mini.s=720/Math.max(bounds.x1-bounds.x0,bounds.z1-bounds.z0);for(const r of roads){m.strokeStyle=r.length>20?'#5a7bd0':'#2d3a66';m.lineWidth=r.length>20?3:1.5;m.beginPath();r.forEach((p,i)=>{const x=(p[0]-bounds.x0)*mini.s,y=720-(p[1]-bounds.z0)*mini.s;i?m.lineTo(x,y):m.moveTo(x,y);});m.stroke();}}
 const w=cv.width,zoom=.22,sz=720*zoom,cx=(P.x-bounds.x0)*mini.s,cy=720-(P.z-bounds.z0)*mini.s;g.clearRect(0,0,w,w);g.save();g.beginPath();g.arc(w/2,w/2,w/2,0,7);g.clip();g.translate(w/2,w/2);g.rotate(P.yaw);g.drawImage(mini,cx-sz/2,cy-sz/2,sz,sz,-w/2,-w/2,w,w);
 const k=w/sz*mini.s*0+1;g.restore();g.fillStyle='#ff5a1f';g.beginPath();g.moveTo(w/2,w/2-12);g.lineTo(w/2+8,w/2+9);g.lineTo(w/2-8,w/2+9);g.fill();}
function showTags(){$('tags').innerHTML='';}
function showTagsFrame(){const box=$('tags');const ids=Object.keys(ghosts);while(box.children.length<ids.length)box.appendChild(document.createElement('div'));while(box.children.length>ids.length)box.lastChild.remove();
 ids.forEach((id,i)=>{const g=ghosts[id],el=box.children[i],v=[g.x,2.6,g.z,1],m=R.VP;const x=m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],y=m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];
  if(w<=1||w>220){el.style.display='none';return;}el.style.display='';el.textContent=g.nick;el.style.left=(x/w*.5+.5)*innerWidth+'px';el.style.top=(.5-y/w*.5)*innerHeight+'px';});}
// ---------- UI ----------
function showPanel(id){for(const p of document.querySelectorAll('.panel'))p.classList.toggle('hide',p.id!==id);if(id==='p-menu'||id==='p-garage'||id==='p-studio'||id==='p-set'||id==='p-mp')S.mode=id==='p-garage'?'garage':'menu';
 if(id==='p-mp')loadBoard();if(id==='p-studio')studioOpen();if(id==='p-garage')garageShow();if(id==='p-set')fillSet();$('net-st').textContent=Net.ready?(Net.online?'Онлайн · '+S.set.nick:'Без сети (офлайн режим)'):'Офлайн: настройте Firebase в config.js';S.prev=id==='p-studio';}
function garageShow(){const c=curCar();$('cname').textContent=c.name||c.id;$('cinfo').textContent=c.mod?'Мод игрока':'Серийная модель';
 const st=(n,v,m)=>`<div class="stat"><span>${n}</span><i><s style="width:${Math.min(100,v/m*100)}%"></s></i><span style="text-align:right">${Math.round(v)}</span></div>`;
 $('cstats').innerHTML=st('Скорость',c.top,300)+st('Разгон',c.acc,14)+st('Сцепление',c.grip,10)+st('Масса',c.mass,2500);$('ccol').value=toHex(S.set.col||c.col);$('nick').value=S.set.nick;carModel(c).catch(()=>{});}
const toHex=c=>/^#/.test(c)?(c.length===4?'#'+c.slice(1).split('').map(x=>x+x).join(''):c):'#ff5a1f';
async function pickCar(d){const i=carList.findIndex(c=>c.id===S.set.car);S.set.car=carList[(i+d+carList.length)%carList.length].id;S.set.col='';saveSet();garageShow();syncProfile();}
function fillSet(){$('s-q').value=S.set.q;$('s-t').value=S.set.t;$('s-w').value=S.set.w;$('s-s').value=S.set.s;$('s-v').value=S.set.v;$('vv').textContent=S.set.v+'%';$('s-tr').value=S.set.tr;fillShaders();}
function fillShaders(){const s=$('s-sh');if(!s)return;const names=Object.keys(Mods.SHADERS).concat(Mods.shaders().map(m=>m.name));s.innerHTML=names.map(n=>`<option>${n}</option>`).join('');s.value=names.includes(S.set.sh)?S.set.sh:'Стандарт';}
function applyShaderByName(n){const m=Mods.shaders().find(x=>x.name===n);const code=m?m.code:Mods.SHADERS[n];if(code)R.setPost(code);}
async function loadBoard(){const l=$('lb');$('mp-st').textContent=Net.online?'Подключено':(Net.ready?'Подключаюсь…':'Firebase не настроен: вставьте ключи в config.js. Пока доступна игра одному.');$('mp-st').className='msg';
 if(!Net.ready)return;if(!Net.online)await Net.login();$('mp-st').textContent=Net.online?'Подключено · '+S.set.nick:('Нет подключения: '+(Net.err||''));
 try{const r=await Net.topScores();l.innerHTML=r.length?r.map((x,i)=>`<div><span>${i+1}. ${esc(x.nickname)}</span><b>${fmt(x.bestMs)}</b></div>`).join(''):'<div><span>Рекордов пока нет</span></div>';}catch(e){}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let sp;function syncProfile(){clearTimeout(sp);sp=setTimeout(()=>{Net.nick=S.set.nick;if(Net.online)Net.saveProfile(S.set.nick,{car:S.set.car,col:S.set.col}).catch(()=>{});},1500);}
// ---------- мод-студия ----------
let cur=null;
function studioOpen(){const l=$('m-list'),cars=Mods.cars();l.innerHTML=cars.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')||'<option value="">— нет модов —</option>';
 if(!cur||!cars.find(m=>m.id===cur.id))cur=cars[0]||null;if(cur)l.value=cur.id;showMod();const xl=$('x-list'),sh=Mods.shaders();xl.innerHTML='<option value="">— мои шейдеры —</option>'+sh.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
 $('x-pre').innerHTML='<option value="">Шаблон…</option>'+Object.keys(Mods.SHADERS).map(n=>`<option>${n}</option>`).join('');}
function showMod(){const j=$('m-json');if(!cur){j.value='';return;}const c=Mods.cleanCar(cur);cur=c;j.value=JSON.stringify(c,null,1);$('m-top').value=c.topKmh;$('m-tv').textContent=c.topKmh;$('m-col').value=toHex(c.color);previewMod();}
let pvT;function previewMod(){clearTimeout(pvT);pvT=setTimeout(async()=>{if(!cur)return;const id='__pv';const c=Mods.cleanCar(cur);delete carCache[id];const m={...c,id};
  try{let cm;if(m.glb){const b=await Mods.idbGet(m.glb.id);if(!b)throw new Error('нет glb');cm=finishCar(Mods.normalizeGLB(parseGLB(b),m.glb.yaw,m.glb.scale),false,.34);}else{const d=Mods.carData(m);cm=finishCar(d.glb,true,d.wheelR);}
   if(carCache[id])R.dispose(carCache[id].model);carCache[id]=cm;const i=carList.findIndex(x=>x.id==='__pv');const e={id,mod:m,name:m.name,top:m.topKmh,acc:m.accel,grip:m.grip,mass:m.mass,col:m.color};if(i<0)carList.push(e);else carList[i]=e;S.prevId=id;
   $('m-st').textContent=`✔ ${m.parts.length} блоков · ${m.topKmh} км/ч`;$('m-st').className='msg ok';}catch(e){$('m-st').textContent=e.message;$('m-st').className='msg err';}},250);}
function jsonEdited(){try{cur=Mods.cleanCar(Object.assign({},cur,JSON.parse($('m-json').value)));$('m-top').value=cur.topKmh;$('m-tv').textContent=cur.topKmh;$('m-col').value=toHex(cur.color);previewMod();}catch(e){$('m-st').textContent='JSON: '+e.message;$('m-st').className='msg err';}}
function setupStudio(){
 $('tab-car').onclick=()=>{$('st-car').classList.remove('hide');$('st-sh').classList.add('hide');$('tab-car').classList.add('pri');$('tab-sh').classList.remove('pri');};
 $('tab-sh').onclick=()=>{$('st-sh').classList.remove('hide');$('st-car').classList.add('hide');$('tab-sh').classList.add('pri');$('tab-car').classList.remove('pri');if(!$('x-code').value)$('x-code').value=Mods.SHADERS['Неон'];};
 $('m-list').onchange=e=>{cur=Mods.cars().find(m=>m.id===e.target.value)||cur;showMod();};
 $('m-new').onclick=()=>{cur=Mods.templateCar('Машина '+(Mods.cars().length+1));Mods.put(cur);studioOpen();};
 $('m-part').onclick=()=>{if(!cur)$('m-new').click();cur.parts.push({s:[.5,.3,.5],p:[0,1.3,0],ry:0,m:'Paint',b:0});showMod();};
 $('m-json').oninput=jsonEdited;
 $('m-top').oninput=e=>{if(!cur)return;cur.topKmh=+e.target.value;$('m-tv').textContent=cur.topKmh;$('m-json').value=JSON.stringify(Mods.cleanCar(cur),null,1);previewMod();};
 $('m-col').oninput=e=>{if(!cur)return;cur.color=e.target.value;$('m-json').value=JSON.stringify(Mods.cleanCar(cur),null,1);previewMod();};
 $('m-save').onclick=async()=>{if(!cur)return;cur=Mods.cleanCar(cur);Mods.put(cur);delete carCache[cur.id];refreshCars();S.set.car=cur.id;S.set.col='';saveSet();await carModel(curCar()).catch(e=>{$('m-st').textContent=e.message;});S.set.col='';showPanel('p-garage');toast('Мод сохранён',1200);};
 $('m-del').onclick=()=>{if(cur&&confirm('Удалить «'+cur.name+'»?')){Mods.del(cur.id);if(S.set.car===cur.id)S.set.car='Kestrel';cur=null;refreshCars();studioOpen();}};
 $('m-exp').onclick=()=>{if(!cur)return;dl(cur.name+'.richspeed.json',JSON.stringify(cur));};
 const fi=$('f-in');let fmode;$('m-glb').onclick=()=>{fmode='glb';fi.accept='.glb';fi.click();};$('m-imp').onclick=()=>{fmode='json';fi.accept='.json,application/json';fi.click();};
 fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(!f)return;try{
  if(fmode==='glb'){const buf=await f.arrayBuffer();if(buf.byteLength>12e6)throw new Error('Файл больше 12 МБ');parseGLB(buf);const id='g'+Mods.uid();await Mods.idbPut(id,buf);cur=Mods.cleanCar({name:f.name.replace(/\.glb$/i,''),glb:{id,yaw:0,scale:1},topKmh:240,color:'#ffffff'});Mods.put(cur);}
  else{const o=JSON.parse(await f.text());if(o.type==='shader'){o.id=Mods.uid();Mods.put({type:'shader',id:o.id,name:String(o.name||'Шейдер').slice(0,24),code:String(o.code||'').slice(0,8000)});}else{o.id=Mods.uid();cur=Mods.cleanCar(o);Mods.put(cur);}}
  studioOpen();}catch(e){$('m-st').textContent='Импорт: '+e.message;$('m-st').className='msg err';}};
 // шейдеры
 $('x-pre').onchange=e=>{if(e.target.value)$('x-code').value=Mods.SHADERS[e.target.value];};
 $('x-list').onchange=e=>{const m=Mods.shaders().find(x=>x.id===e.target.value);if(m)$('x-code').value=m.code;};
 $('x-apply').onclick=()=>{const err=R.setPost($('x-code').value);$('x-st').textContent=err?('Ошибка компиляции:\n'+err):'✔ Применено';$('x-st').className='msg '+(err?'err':'ok');};
 $('x-save').onclick=()=>{const err=R.setPost($('x-code').value);if(err){$('x-st').textContent='Ошибка компиляции:\n'+err;$('x-st').className='msg err';return;}const n=prompt('Название шейдера','Мой шейдер');if(!n)return;Mods.put({type:'shader',id:Mods.uid(),name:n.slice(0,24),code:$('x-code').value.slice(0,8000)});S.set.sh=n.slice(0,24);saveSet();fillShaders();studioOpen();$('x-st').textContent='✔ Сохранено и включено';$('x-st').className='msg ok';};
 $('x-del').onclick=()=>{const id=$('x-list').value;if(id){Mods.del(id);R.setPost(DEFAULT_POST);S.set.sh='Стандарт';fillShaders();studioOpen();}};}
function dl(name,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
// ---------- события ----------
function setupUI(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const g=b.dataset.go;A.start();if(g==='free'||g==='trial')startMode(g);else{if(g==='p-menu'){delete carCache.__pv;const i=carList.findIndex(c=>c.id==='__pv');if(i>=0)carList.splice(i,1);S.set.nick=($('nick').value||S.set.nick||'Driver').slice(0,20);saveSet();}showPanel(g);}});
 $('cprev').onclick=()=>pickCar(-1);$('cnext').onclick=()=>pickCar(1);$('ccol').oninput=e=>{S.set.col=e.target.value;saveSet();};$('nick').onchange=e=>{S.set.nick=e.target.value.slice(0,20)||'Driver';saveSet();syncProfile();};
 $('s-q').onchange=e=>{S.set.q=e.target.value;R.scale=S.set.q==='low'?.6:1;saveSet();};$('s-t').onchange=e=>{S.set.t=e.target.value;saveSet();};$('s-w').onchange=e=>{S.set.w=e.target.value;saveSet();};
 $('s-s').onchange=e=>{S.set.s=e.target.value;saveSet();startPos();};$('s-sh').onchange=e=>{S.set.sh=e.target.value;applyShaderByName(e.target.value);saveSet();};
 $('s-v').oninput=e=>{S.set.v=+e.target.value;$('vv').textContent=S.set.v+'%';A.vol();saveSet();};$('s-tr').onchange=e=>{S.set.tr=e.target.value;saveSet();};
 $('mp-join').onclick=()=>{A.start();mpStart();};
 $('resume').onclick=()=>{S.paused=false;showPanel(null);};$('tomenu').onclick=()=>toMenu();
 const pause=()=>{if(S.mode!=='drive')return;S.paused=!S.paused;showPanel(S.paused?'p-pause':null);if(S.paused)for(const k in keys)keys[k]=false;};
 const act={pause,cam:()=>{P.cam=(P.cam+1)%3;},reset:()=>{const i=nearestRoad(P.x,P.z);placeOn(0,i);}};
 for(const el of document.querySelectorAll('.k')){if(el.dataset.t){el.addEventListener('pointerdown',e=>{e.preventDefault();act[el.dataset.t]();});continue;}
  const k=el.dataset.k;const on=e=>{e.preventDefault();keys[k]=true;el.classList.add('on');try{el.setPointerCapture(e.pointerId);}catch(_){}},off=e=>{keys[k]=false;el.classList.remove('on');};
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('lostpointercapture',off);}
 addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;keys[e.code]=true;if(e.code==='Escape'||e.code==='KeyP')pause();if(e.code==='KeyC')act.cam();if(e.code==='KeyR')act.reset();if(/Arrow|Space/.test(e.code))e.preventDefault();});
 addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S.mode==='drive'&&!S.paused)pause();A.ctx&&A.ctx.suspend();}else A.ctx&&A.on&&A.ctx.resume();});
 addEventListener('touchmove',e=>{if(!e.target.closest('.panel'))e.preventDefault();},{passive:false});addEventListener('contextmenu',e=>e.preventDefault());
 setupStudio();}
// ---------- старт ----------
(async function main(){
 const t0=performance.now();setupUI();const an=loaderAnim(t0);
 try{await loadWorld(p=>{loadP=p;});}catch(e){document.title='ERR';loadP=1;console.error(e);const d=document.createElement('div');d.style.cssText='position:fixed;z-index:99;left:10px;top:10px;color:#f66;font:14px monospace;white-space:pre-wrap';d.textContent='Ошибка запуска: '+(e.message||e);document.body.appendChild(d);}
 for(const id of Object.keys(carCache)){} 
 if(R){await carModel(curCar()).catch(()=>{});startPos();R.scale=S.set.q==='low'?.6:.9;requestAnimationFrame(frame);}
 await an;ld.style.opacity=0;setTimeout(()=>ld.classList.add('hide'),500);if(R)showPanel('p-menu');
 if(Net.ready)Net.login().then(ok=>{if(ok){Net.nick=S.set.nick;Net.loadProfile().then(p=>{if(p&&p.nickname&&!safe(()=>localStorage.getItem('rs_set')))S.set.nick=p.nickname;}).catch(()=>{});}});
 window.__rs={S,P,startMode,keys,get fps(){return 1000/fpsE;},R:()=>R};
})();
