'use strict';
// Firebase через REST (без SDK): анонимный вход, Firestore (профиль, рекорды), Realtime Database (мультиплеер).
const Net={
 cfg:window.RS_FIREBASE||{},uid:null,token:null,refresh:null,exp:0,nick:'Driver',room:null,online:false,
 get ready(){return !!(this.cfg.apiKey&&this.cfg.projectId);},
 get rtdb(){return !!(this.cfg.databaseURL&&this.ready);},
 async j(url,opt){const r=await fetch(url,opt);const t=await r.text();let d=null;try{d=t?JSON.parse(t):null;}catch(e){}if(!r.ok)throw new Error((d&&d.error&&(d.error.message||d.error))||('HTTP '+r.status));return d;},
 async login(){if(!this.ready)return false;
  try{const s=JSON.parse(localStorage.getItem('rs_auth')||'null');
   if(s&&s.refresh){this.refresh=s.refresh;this.uid=s.uid;try{await this.renew();this.online=true;return true;}catch(e){}}
   const d=await this.j(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${this.cfg.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
   this.token=d.idToken;this.refresh=d.refreshToken;this.uid=d.localId;this.exp=Date.now()+(+d.expiresIn-60)*1000;
   localStorage.setItem('rs_auth',JSON.stringify({refresh:this.refresh,uid:this.uid}));this.online=true;return true;}
  catch(e){this.online=false;this.err=e.message;return false;}},
 async renew(){const d=await this.j(`https://securetoken.googleapis.com/v1/token?key=${this.cfg.apiKey}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(this.refresh)});
  this.token=d.id_token;this.refresh=d.refresh_token;this.uid=d.user_id;this.exp=Date.now()+(+d.expires_in-60)*1000;localStorage.setItem('rs_auth',JSON.stringify({refresh:this.refresh,uid:this.uid}));},
 async tok(){if(Date.now()>this.exp)await this.renew();return this.token;},
 // --- Firestore ---
 fs(path){return `https://firestore.googleapis.com/v1/projects/${this.cfg.projectId}/databases/(default)/documents/${path}`;},
 enc(o){const f={};for(const k in o){const v=o[k];f[k]=typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):{stringValue:String(v)};}return {fields:f};},
 dec(d){const o={};for(const k in (d.fields||{})){const v=d.fields[k];o[k]=v.integerValue!==undefined?+v.integerValue:v.doubleValue!==undefined?v.doubleValue:v.stringValue;}return o;},
 async fsGet(path){try{return this.dec(await this.j(this.fs(path),{headers:{Authorization:'Bearer '+await this.tok()}}));}catch(e){if(/NOT_FOUND|404/.test(e.message))return null;throw e;}},
 async fsSet(path,o){return this.j(this.fs(path),{method:'PATCH',headers:{Authorization:'Bearer '+await this.tok(),'Content-Type':'application/json'},body:JSON.stringify(this.enc(o))});},
 async saveProfile(nickname,appearance){if(!this.online)return;
  const cur=await this.fsGet('drivers/'+this.uid);const rev=cur?cur.revision+1:1;
  await this.fsSet('drivers/'+this.uid,{nickname,appearance:JSON.stringify(appearance).slice(0,3000),revision:rev});},
 async loadProfile(){if(!this.online)return null;const d=await this.fsGet('drivers/'+this.uid);if(!d)return null;try{d.appearance=JSON.parse(d.appearance);}catch(e){d.appearance={};}return d;},
 async submitScore(ms,car){if(!this.online)return;const cur=await this.fsGet('scores/'+this.uid);
  if(cur&&cur.bestMs<=ms)return;await this.fsSet('scores/'+this.uid,{nickname:this.nick,bestMs:Math.round(ms),car,revision:cur?cur.revision+1:1});},
 async topScores(){if(!this.online)return [];
  const r=await this.j(`https://firestore.googleapis.com/v1/projects/${this.cfg.projectId}/databases/(default)/documents:runQuery`,{method:'POST',headers:{Authorization:'Bearer '+await this.tok(),'Content-Type':'application/json'},
   body:JSON.stringify({structuredQuery:{from:[{collectionId:'scores'}],orderBy:[{field:{fieldPath:'bestMs'},direction:'ASCENDING'}],limit:10}})});
  return r.filter(x=>x.document).map(x=>this.dec(x.document));},
 // --- Realtime Database: комнаты ---
 db(path){return `${this.cfg.databaseURL.replace(/\/$/,'')}/${path}.json`;},
 async dbReq(path,method,body){const t=await this.tok();return this.j(this.db(path)+'?auth='+t,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});},
 async join(code,info){if(!this.rtdb||!this.online)throw new Error('Онлайн недоступен');this.room=code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  await this.dbReq(`rooms/${this.room}/${this.uid}`,'PUT',{...info,nick:this.nick,t:Date.now(),x:0,z:0,y:0,v:0});this.peers={};this.lastSend=0;return this.room;},
 async leave(){if(!this.room)return;const r=this.room;this.room=null;try{await this.dbReq(`rooms/${r}/${this.uid}`,'DELETE');}catch(e){}},
 async push(st){if(!this.room||Date.now()-this.lastSend<160)return;this.lastSend=Date.now();st.t=Date.now();try{await this.dbReq(`rooms/${this.room}/${this.uid}/s`,'PUT',st);}catch(e){}},
 async pull(){if(!this.room)return {};try{const d=await this.dbReq(`rooms/${this.room}`,'GET')||{};delete d[this.uid];return d;}catch(e){return {};}}
};
