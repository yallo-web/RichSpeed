'use strict';
// ---------- math ----------
const M={
 id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
 persp(f,a,n,fa){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(fa+n)/(n-fa);o[11]=-1;o[14]=2*fa*n/(n-fa);return o;},
 look(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
  let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1]);},
 trs(t,q,s){const[x,y,z,w]=q,o=new Float32Array(16);
  o[0]=(1-2*(y*y+z*z))*s[0];o[1]=2*(x*y+z*w)*s[0];o[2]=2*(x*z-y*w)*s[0];
  o[4]=2*(x*y-z*w)*s[1];o[5]=(1-2*(x*x+z*z))*s[1];o[6]=2*(y*z+x*w)*s[1];
  o[8]=2*(x*z+y*w)*s[2];o[9]=2*(y*z-x*w)*s[2];o[10]=(1-2*(x*x+y*y))*s[2];
  o[12]=t[0];o[13]=t[1];o[14]=t[2];o[15]=1;return o;},
 // model = T(p) * Ry(yaw) * Rx(pitch) * Rz(roll) * S
 pose(px,py,pz,yaw,pitch,roll,s=1){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const ry=new Float32Array([cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1]),rx=new Float32Array([1,0,0,0,0,cp,sp,0,0,-sp,cp,0,0,0,0,1]),rz=new Float32Array([cr,sr,0,0,-sr,cr,0,0,0,0,1,0,0,0,0,1]);
  const m=M.mul(ry,M.mul(rx,rz));for(let i=0;i<12;i++)m[i]*=s;m[12]=px;m[13]=py;m[14]=pz;return m;},
 inv(m){const i=new Float32Array(16),a=m;
  const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],
  b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
  let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!d)return M.id();d=1/d;
  i[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;i[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;i[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;i[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
  i[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;i[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;i[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;i[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
  i[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;i[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;i[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;i[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
  i[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;i[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;i[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;i[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return i;}
};
// ---------- GLB ----------
const COMP={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NUMC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function parseGLB(buf){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('Не GLB файл');
 const jl=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl)));
 const bo=20+jl+8,bin=buf.slice(bo,bo+dv.getUint32(20+jl,true));
 const read=i=>{const a=json.accessors[i],bv=json.bufferViews[a.bufferView],n=NUMC[a.type],T=COMP[a.componentType];
  const off=(bv.byteOffset||0)+(a.byteOffset||0),stride=bv.byteStride,out=new T(a.count*n);
  if(!stride||stride===n*T.BYTES_PER_ELEMENT){return new T(bin.slice(off,off+a.count*n*T.BYTES_PER_ELEMENT));}
  const src=new DataView(bin);for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const p=off+k*stride+c*T.BYTES_PER_ELEMENT;
   out[k*n+c]=T===Float32Array?src.getFloat32(p,true):T===Uint16Array?src.getUint16(p,true):T===Uint32Array?src.getUint32(p,true):src.getUint8(p);}return out;};
 const groups={};// material -> {pos:[],nor:[],idx:[]}
 const mats=(json.materials||[]).map((m,i)=>({name:m.name||('m'+i),color:(m.pbrMetallicRoughness&&m.pbrMetallicRoughness.baseColorFactor||[.8,.8,.8,1]).slice(0,3),
   emis:m.emissiveFactor||null,rough:m.pbrMetallicRoughness&&m.pbrMetallicRoughness.roughnessFactor,metal:m.pbrMetallicRoughness&&m.pbrMetallicRoughness.metallicFactor}));
 if(!mats.length)mats.push({name:'default',color:[.7,.7,.7]});
 const nodeMeshes=[];// per node: {mesh matrix, prims}
 const walk=(ni,parent,list)=>{const n=json.nodes[ni];let m=n.matrix?new Float32Array(n.matrix):M.trs(n.translation||[0,0,0],n.rotation||[0,0,0,1],n.scale||[1,1,1]);
  m=M.mul(parent,m);if(n.mesh!==undefined)list.push({node:ni,name:n.name,mesh:n.mesh,m,local:n.translation||[0,0,0]});(n.children||[]).forEach(c=>walk(c,m,list));};
 const list=[];const scene=json.scenes?json.scenes[json.scene||0].nodes:json.nodes.map((_,i)=>i).filter(i=>!json.nodes.some(n=>(n.children||[]).includes(i)));
 scene.forEach(r=>walk(r,M.id(),list));
 const parts=[];// {nodeInfo, groups}
 for(const inst of list){const g={};
  for(const p of json.meshes[inst.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)continue;
   const pos=read(p.attributes.POSITION);let nor=p.attributes.NORMAL!==undefined?read(p.attributes.NORMAL):null;
   let idx=p.indices!==undefined?read(p.indices):null;
   if(!idx||!nor){ // unindex & flat normals
     const cnt=idx?idx.length:pos.length/3,P=new Float32Array(cnt*3),N=new Float32Array(cnt*3);
     for(let k=0;k<cnt;k++){const s=(idx?idx[k]:k)*3;P[k*3]=pos[s];P[k*3+1]=pos[s+1];P[k*3+2]=pos[s+2];}
     for(let t=0;t<cnt;t+=3){const a=t*3,ux=P[a+3]-P[a],uy=P[a+4]-P[a+1],uz=P[a+5]-P[a+2],vx=P[a+6]-P[a],vy=P[a+7]-P[a+1],vz=P[a+8]-P[a+2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;for(let q=0;q<3;q++){N[a+q*3]=nx;N[a+q*3+1]=ny;N[a+q*3+2]=nz;}}
     g[p.material||0]=g[p.material||0]||[];g[p.material||0].push({pos:P,nor:N,idx:null,count:cnt});
   }else{g[p.material||0]=g[p.material||0]||[];g[p.material||0].push({pos,nor,idx,count:idx.length});}}
  parts.push({name:inst.name,m:inst.m,local:inst.local,g});}
 return {mats,parts};
}
// ---------- renderer ----------
const VS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;
uniform mat4 uVP,uM;out vec3 vN,vW;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;in vec3 vN,vW;out vec4 o;
uniform vec3 uCol,uSun,uSunCol,uAmb,uGnd,uFog,uEye;uniform float uFogD,uEm,uSpec,uWet;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uEye-vW);
 float d=max(dot(n,uSun),0.);vec3 hemi=mix(uGnd,uAmb,n.y*.5+.5);
 vec3 c=uCol*(hemi+uSunCol*d);
 vec3 h=normalize(uSun+v);float s=pow(max(dot(n,h),0.),uSpec>0.?mix(24.,160.,uSpec):10.)*(.05+uSpec*.9+uWet*.5);
 float fr=pow(1.-max(dot(n,v),0.),4.)*(uSpec*.6+uWet*.2);
 c+=uSunCol*s+uFog*fr+uCol*uEm;
 float dist=length(uEye-vW);float f=1.-exp(-pow(dist*uFogD,1.6));c=mix(c,uFog,clamp(f,0.,1.));
 o=vec4(c,1.);}`;
const SKYVS=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const SKYFS=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform mat4 uIV;uniform vec3 uTop,uHor,uSun,uSunCol;
void main(){vec4 r=uIV*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(r.xyz/r.w);float h=clamp(d.y,0.,1.);
 vec3 c=mix(uHor,uTop,pow(h,.55));float s=max(dot(d,uSun),0.);c+=uSunCol*(pow(s,600.)*4.+pow(s,12.)*.25);
 o=vec4(c,1.);}`;
const POSTVS=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const POSTHEAD=`#version 300 es
precision highp float;in vec2 vUv;out vec4 oc;uniform sampler2D uScene;uniform float uTime,uSpeed,uWet;uniform vec2 uRes;
`;
const POSTFOOT=`
void main(){oc=vec4(mainImage(vUv,uScene,uTime,uSpeed).rgb,1.);}`;
const DEFAULT_POST=`vec4 mainImage(vec2 uv,sampler2D scene,float time,float speed){
 vec2 c=uv-.5;float r=length(c);vec3 col=vec3(0.);
 float k=speed*.045;
 for(int i=0;i<6;i++){float t=float(i)/5.;col+=texture(scene,.5+c*(1.-k*t)).rgb;}col/=6.;
 float ab=speed*.004*r;col.r=mix(col.r,texture(scene,.5+c*(1.-ab*8.)).r,.5);
 col=col*vec3(1.04,1.0,.97);col=col/(1.+col*.18);col=pow(col,vec3(.93));
 col*=1.-.55*smoothstep(.35,.95,r)*(.6+speed*.4);
 return vec4(col,1.);}`;
class Renderer{
 constructor(canvas){
  const gl=this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!gl)throw new Error('WebGL2 не поддерживается');
  this.canvas=canvas;this.prog=this.link(VS,FS);this.sky=this.link(SKYVS,SKYFS);
  this.u={};for(const n of['uVP','uM','uCol','uSun','uSunCol','uAmb','uGnd','uFog','uEye','uFogD','uEm','uSpec','uWet'])this.u[n]=gl.getUniformLocation(this.prog,n);
  this.vao=gl.createVertexArray();this.scale=1;this.fbo=null;this.postErr='';this.setPost(DEFAULT_POST);
  this.time=1;this.env=Renderer.ENV.day;this.wet=0;
 }
 link(vs,fs){const gl=this.gl,mk=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
 // returns '' on success or compile log; keeps old shader on failure
 setPost(code){try{const p=this.link(POSTVS,POSTHEAD+code+POSTFOOT);if(this.post)this.gl.deleteProgram(this.post);this.post=p;const gl=this.gl;
   this.pu={};for(const n of['uScene','uTime','uSpeed','uWet','uRes'])this.pu[n]=gl.getUniformLocation(p,n);this.postErr='';return '';}
  catch(e){this.postErr=String(e.message||e).slice(0,600);if(!this.post)this.setPost(DEFAULT_POST);return this.postErr;}}
 upload(g){const gl=this.gl;const out=[];
  for(const mi in g){const arr=g[mi];let nv=0,ni=0,indexed=true;for(const a of arr){nv+=a.pos.length/3;}
   const V=new Float32Array(nv*6);let o=0,base=0;const I=[];
   for(const a of arr){const n=a.pos.length/3;for(let k=0;k<n;k++){V.set(a.pos.subarray(k*3,k*3+3),o);V.set(a.nor.subarray(k*3,k*3+3),o+3);o+=6;}
    if(a.idx){for(let k=0;k<a.idx.length;k++)I.push(a.idx[k]+base);}else{for(let k=0;k<n;k++)I.push(base+k);}base+=n;}
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
   const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);
   out.push({vao,count:I.length,mat:+mi,tris:I.length/3});}
  gl.bindVertexArray(null);return out;}
 model(glb){return {mats:glb.mats,parts:glb.parts.map(p=>({name:p.name,m:p.m,local:p.local,draws:this.upload(p.g)}))};}
 dispose(model){const gl=this.gl;for(const p of model.parts)for(const d of p.draws)gl.deleteVertexArray(d.vao);}
 resize(){const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(2,Math.floor(innerWidth*dpr*this.scale)),h=Math.max(2,Math.floor(innerHeight*dpr*this.scale));
  if(w!==this.w||h!==this.h){this.w=w;this.h=h;this.canvas.width=w;this.canvas.height=h;this.makeFbo();}}
 makeFbo(){const gl=this.gl;if(this.fbo){gl.deleteFramebuffer(this.fbo);gl.deleteTexture(this.tex);gl.deleteRenderbuffer(this.rb);}
  this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,this.w,this.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  this.rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,this.w,this.h);
  this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.rb);}
 begin(eye,target,fov,speed01,time){const gl=this.gl,e=this.env;this.resize();
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,this.w,this.h);gl.clearColor(e.hor[0],e.hor[1],e.hor[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const P=M.persp(fov,this.w/this.h,.3,3500),V=M.look(eye,target,[0,1,0]);this.VP=M.mul(P,V);this.eye=eye;this.speed01=speed01;this.ptime=time;
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(this.sky);
  const g=n=>gl.getUniformLocation(this.sky,n);gl.uniformMatrix4fv(g('uIV'),false,M.inv(this.VP));gl.uniform3fv(g('uTop'),e.top);gl.uniform3fv(g('uHor'),e.hor);gl.uniform3fv(g('uSun'),e.sun);gl.uniform3fv(g('uSunCol'),e.sunCol);
  gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.useProgram(this.prog);const u=this.u;
  gl.uniformMatrix4fv(u.uVP,false,this.VP);gl.uniform3fv(u.uSun,e.sun);gl.uniform3fv(u.uSunCol,e.sunCol);gl.uniform3fv(u.uAmb,e.amb);gl.uniform3fv(u.uGnd,e.gnd);gl.uniform3fv(u.uFog,e.hor);gl.uniform3fv(u.uEye,eye);gl.uniform1f(u.uFogD,e.fog*(this.wet?1.6:1));gl.uniform1f(u.uWet,this.wet);}
 draw(model,m,over){const gl=this.gl,u=this.u;gl.uniformMatrix4fv(u.uM,false,m);
  for(const p of model.parts){const mm=p.m===undefined?m:M.mul(m,p.m);if(p.spin)continue;
   if(!p.extra)gl.uniformMatrix4fv(u.uM,false,mm);
   for(const d of p.draws)this.drawMat(model.mats[d.mat],d,over);}}
 drawPart(model,p,mm,over){const gl=this.gl;gl.uniformMatrix4fv(this.u.uM,false,mm);for(const d of p.draws)this.drawMat(model.mats[d.mat],d,over);}
 drawMat(mat,d,over){const gl=this.gl,u=this.u;let c=mat.color,em=0,sp=0;const n=mat.name;
  if(over&&over[n])c=over[n];
  if(n==='Beacon')em=1.5;else if(n==='Head')em=.0+this.env.lamps*2.2;else if(n==='Tail')em=.6+this.env.lamps*1.5;
  if(n==='Glass'||n==='Paint'||n==='Alloy')sp=n==='Glass'?.9:n==='Alloy'?.7:.6;
  if(n==='Glass'&&d.glass===undefined){}
  if(mat.emis&&(mat.emis[0]||mat.emis[1]||mat.emis[2])){em=Math.max(...mat.emis);}
  if(mat.name==='Window'||mat.name==='Lit')em=this.env.lamps*1.2+.15;
  gl.uniform3fv(u.uCol,c);gl.uniform1f(u.uEm,em);gl.uniform1f(u.uSpec,sp);gl.bindVertexArray(d.vao);gl.drawElements(gl.TRIANGLES,d.count,gl.UNSIGNED_INT,0);}
 end(){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.w,this.h);gl.disable(gl.DEPTH_TEST);gl.useProgram(this.post);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tex);const p=this.pu;gl.uniform1i(p.uScene,0);gl.uniform1f(p.uTime,this.ptime);gl.uniform1f(p.uSpeed,this.speed01);gl.uniform1f(p.uWet,this.wet);gl.uniform2f(p.uRes,this.w,this.h);
  gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,3);}
}
Renderer.ENV={
 day:{top:[.16,.33,.72],hor:[.62,.74,.9],sun:norm([.45,.65,.35]),sunCol:[1.1,1.0,.85],amb:[.55,.62,.78],gnd:[.28,.26,.24],fog:.00045,lamps:0},
 sunset:{top:[.14,.17,.4],hor:[.98,.55,.32],sun:norm([.85,.18,.3]),sunCol:[1.5,.8,.4],amb:[.45,.38,.5],gnd:[.22,.15,.14],fog:.0006,lamps:.5},
 night:{top:[.012,.02,.07],hor:[.05,.07,.16],sun:norm([-.4,.5,.2]),sunCol:[.12,.16,.3],amb:[.1,.13,.26],gnd:[.04,.04,.06],fog:.0008,lamps:1}
};
function norm(v){const l=Math.hypot(...v);return v.map(x=>x/l);}
