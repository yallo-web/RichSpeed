'use strict';
const hex2rgb=h=>{h=String(h||'#888888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h.slice(0,6),16)||0;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255].map(v=>Math.pow(v,2.2));};
const clamp=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d;};
const SPECIAL={Paint:1,Glass:1,Head:1,Tail:1,Trim:1,Alloy:1,Rotor:1};
const SPECIAL_COL={Paint:[.8,.1,.1],Glass:[.02,.04,.07],Head:[.5,.95,1],Tail:[1,.01,.01],Trim:[.013,.016,.023],Alloy:[.62,.66,.72],Rotor:[.13,.13,.15]};
const Mods={
 KEY:'rs_mods',
 all(){try{return JSON.parse(localStorage.getItem(this.KEY)||'[]');}catch(e){return [];}},
 save(list){localStorage.setItem(this.KEY,JSON.stringify(list));},
 put(m){const l=this.all(),i=l.findIndex(x=>x.id===m.id);if(i<0)l.push(m);else l[i]=m;this.save(l);},
 del(id){this.save(this.all().filter(x=>x.id!==id));this.idbDel(id);},
 uid(){return 'm'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);},
 cars(){return this.all().filter(m=>m.type==='car');},shaders(){return this.all().filter(m=>m.type==='shader');},
 // безопасная нормализация: скорость ≤ 300 км/ч, лимиты на размеры/число частей
 cleanCar(o){const c={type:'car',id:String(o.id||this.uid()),name:String(o.name||'Мой мод').slice(0,24),
  topKmh:clamp(o.topKmh,80,300,240),accel:clamp(o.accel,4,20,9),grip:clamp(o.grip,3,10,6),mass:clamp(o.mass,700,2500,1300),color:/^#[0-9a-f]{3,6}$/i.test(o.color)?o.color:'#ff5a1f',
  wheels:{r:clamp(o.wheels&&o.wheels.r,.25,.55,.34),x:clamp(o.wheels&&o.wheels.x,.6,1.1,.85),z:clamp(o.wheels&&o.wheels.z,.9,1.9,1.3),w:clamp(o.wheels&&o.wheels.w,.15,.4,.26)},
  glb:o.glb?{id:String(o.glb.id).slice(0,40),yaw:clamp(o.glb.yaw,-360,360,0),scale:clamp(o.glb.scale,.2,5,1)}:null,
  parts:(Array.isArray(o.parts)?o.parts:[]).slice(0,60).map(p=>({s:[0,1,2].map(i=>clamp(p.s&&p.s[i],.04,6,.5)),p:[0,1,2].map(i=>clamp(p.p&&p.p[i],-4,4,0)),ry:clamp(p.ry,-180,180,0),m:SPECIAL[p.m]?p.m:(/^#[0-9a-f]{3,6}$/i.test(p.m)?p.m:'Paint'),b:Math.max(0,Math.min(1,+p.b||0))}))};
  return c;},
 templateCar(n){return this.cleanCar({name:n||'Новая машина',topKmh:280,accel:10,grip:6.5,mass:1250,color:'#19d3ff',parts:[
  {s:[1.8,.42,4.3],p:[0,.52,0],m:'Paint'},{s:[1.5,.4,2.0],p:[0,.92,-.2],m:'Glass'},{s:[1.45,.08,1.2],p:[0,1.14,-.2],m:'Paint'},
  {s:[.4,.14,.06],p:[.62,.62,2.17],m:'Head',b:1},{s:[.4,.14,.06],p:[-.62,.62,2.17],m:'Head',b:1},
  {s:[.5,.12,.06],p:[.6,.66,-2.17],m:'Tail',b:1},{s:[.5,.12,.06],p:[-.6,.66,-2.17],m:'Tail',b:1},
  {s:[1.9,.06,.5],p:[0,1.0,-2.0],m:'Trim'}]});},
 // --- построение модели ---
 box(sx,sy,sz,px,py,pz,ry){const pos=[],nor=[],idx=[];const c=Math.cos(ry),s=Math.sin(ry);
  const F=[[[1,0,0],[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],[[-1,0,0],[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],[[0,1,0],[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],[[0,-1,0],[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]],[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]];
  F.forEach((f,i)=>{const n=f[0];for(let k=1;k<5;k++){const v=f[k];const x=v[0]*sx/2,y=v[1]*sy/2,z=v[2]*sz/2;pos.push(px+x*c+z*s,py+y,pz-x*s+z*c);nor.push(n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c);}
   const b=i*4;idx.push(b,b+1,b+2,b,b+2,b+3);});
  return {pos:new Float32Array(pos),nor:new Float32Array(nor),idx:new Uint32Array(idx)};},
 cyl(r,w,seg=14){const pos=[],nor=[],idx=[];// ось X
  for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,y=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(-w/2,y,z,w/2,y,z);nor.push(0,Math.cos(a),Math.sin(a),0,Math.cos(a),Math.sin(a));if(i<seg){const b=i*2;idx.push(b,b+1,b+3,b,b+3,b+2);}}
  for(const sd of[-1,1]){const b=pos.length/3;pos.push(sd*w/2,0,0);nor.push(sd,0,0);for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;pos.push(sd*w/2,Math.cos(a)*r,Math.sin(a)*r);nor.push(sd,0,0);if(i<seg)idx.push(b,b+1+i+(sd>0?1:0),b+1+i+(sd>0?0:1));}}
  return {pos:new Float32Array(pos),nor:new Float32Array(nor),idx:new Uint32Array(idx)};},
 // -> {glb-like data for Renderer.model(), meta}
 carData(mod){const mats=[],matIdx={},g={};const mi=n=>{if(!(n in matIdx)){matIdx[n]=mats.length;mats.push({name:SPECIAL[n]?n:('c'+mats.length),color:SPECIAL[n]?SPECIAL_COL[n]:hex2rgb(n)});}return matIdx[n];};
  let minZ=9,maxZ=-9;
  for(const p of mod.parts){const k=mi(p.m),b=this.box(p.s[0],p.s[1],p.s[2],p.p[0],p.p[1],p.p[2],p.ry*Math.PI/180);(g[k]=g[k]||[]).push({...b,count:b.idx.length});minZ=Math.min(minZ,p.p[2]-p.s[2]/2);maxZ=Math.max(maxZ,p.p[2]+p.s[2]/2);}
  const w=mod.wheels,cy=this.cyl(w.r,w.w),wg={};wg[mi('Trim')]=[{...cy,count:cy.idx.length}];
  const parts=[{name:'body',m:M.id(),local:[0,0,0],g}];
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])parts.push({m:M.trs([sx*w.x,w.r,sz*w.z],[0,0,0,1],[1,1,1]),local:[sx*w.x,w.r,sz*w.z],g:wg});
  return {glb:{mats,parts},front:1,wheelR:w.r};},
 // --- загруженный GLB: нормализуем длину 4.4 м, центр, низ на y=0, поворот yaw ---
 normalizeGLB(glb,yaw,scale){let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(const p of glb.parts)for(const k in p.g)for(const a of p.g[k])for(let i=0;i<a.pos.length;i+=3)for(let c=0;c<3;c++){const v=a.pos[i+c]*1;mn[c]=Math.min(mn[c],v);mx[c]=Math.max(mx[c],v);}
  const L=Math.max(mx[0]-mn[0],mx[2]-mn[2])||1,s=4.4/L*scale,cx=(mn[0]+mx[0])/2,cz=(mn[2]+mx[2])/2,a=yaw*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
  for(const p of glb.parts){p.m=M.id();p.local=[0,0,0];for(const k in p.g)for(const t of p.g[k]){const P=new Float32Array(t.pos.length),N=new Float32Array(t.nor.length);
   for(let i=0;i<P.length;i+=3){const x=(t.pos[i]-cx)*s,y=(t.pos[i+1]-mn[1])*s,z=(t.pos[i+2]-cz)*s;P[i]=x*co+z*si;P[i+1]=y;P[i+2]=-x*si+z*co;const nx=t.nor[i],nz=t.nor[i+2];N[i]=nx*co+nz*si;N[i+1]=t.nor[i+1];N[i+2]=-nx*si+nz*co;}
   t.pos=P;t.nor=N;}}
  return glb;},
 // --- IndexedDB для GLB ---
 idb(){return new Promise((res,rej)=>{const r=indexedDB.open('rs_glb',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});},
 async idbPut(id,buf){const d=await this.idb();return new Promise((res,rej)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(buf,id);t.oncomplete=res;t.onerror=()=>rej(t.error);});},
 async idbGet(id){const d=await this.idb();return new Promise((res,rej)=>{const r=d.transaction('f').objectStore('f').get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});},
 async idbDel(id){try{const d=await this.idb();d.transaction('f','readwrite').objectStore('f').delete(id);}catch(e){}},
 SHADERS:{
 'Стандарт':DEFAULT_POST,
 'Неон':`vec4 mainImage(vec2 uv,sampler2D s,float t,float sp){vec3 c=texture(s,uv).rgb;float l=dot(c,vec3(.3,.6,.1));
 vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture(s,uv+vec2(cos(a),sin(a))*.004).rgb;}b/=8.;
 c=c*vec3(.8,.9,1.2)+max(b-.55,0.)*vec3(1.4,.3,1.6);c=pow(c,vec3(.9));c*=1.-.5*smoothstep(.4,1.,length(uv-.5));return vec4(c,1.);}`,
 'VHS':`vec4 mainImage(vec2 uv,sampler2D s,float t,float sp){float j=sin(uv.y*400.+t*8.)*.0006*(1.+sp*3.);vec3 c;
 c.r=texture(s,uv+vec2(j+.003,0.)).r;c.g=texture(s,uv+vec2(j,0.)).g;c.b=texture(s,uv+vec2(j-.003,0.)).b;
 c*=.88+.12*sin(uv.y*800.);c=mix(vec3(dot(c,vec3(.33))),c,1.2);c+=.03*fract(sin(dot(uv+t,vec2(12.9,78.2)))*43758.);return vec4(c,1.);}`,
 'Нуар':`vec4 mainImage(vec2 uv,sampler2D s,float t,float sp){vec3 c=texture(s,uv).rgb;float l=dot(c,vec3(.3,.59,.11));l=smoothstep(.05,.95,l);
 l*=1.-.7*smoothstep(.3,.9,length(uv-.5));return vec4(vec3(l)*vec3(1.,.96,.9),1.);}`,
 'Глубина':`vec4 mainImage(vec2 uv,sampler2D s,float t,float sp){vec2 w=vec2(sin(uv.y*18.+t*2.),cos(uv.x*14.+t*1.6))*.004;vec3 c=texture(s,uv+w).rgb;
 c=c*vec3(.35,.8,1.1)+vec3(0.,.04,.1);c*=1.-.6*length(uv-.5);return vec4(c,1.);}`,
 'Варп':`vec4 mainImage(vec2 uv,sampler2D s,float t,float sp){vec2 d=uv-.5;float r=length(d);vec3 c=vec3(0.);
 for(int i=0;i<12;i++){float k=float(i)/11.;c+=texture(s,.5+d*(1.-k*(.03+sp*.14))).rgb;}c/=12.;c+=vec3(.0,.05,.12)*sp*smoothstep(.2,.8,r);return vec4(c,1.);}`
 }
};
