/* Sarhad Siege · accounts + database.
   Online: the page's database (claude.use('db')) keeps each player's save privately and a shared leaderboard.
   Offline (database not reachable): everything is kept in this browser instead. */
/* the test account's password is only kept as a hash, never as text */
const ADMIN_HASH='d7148979894cf2ceb51b201c3926a48518f42c9c949c3d423cc5754d9470b127';
async function sha256hex(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const AUTH={isOwner:false,banned:false,motd:'',online:false,db:null,user:null,uid:null,kind:null,name:'',key:null,rec:null,save:NEW_SAVE(),ready:false,_q:{},
 async init(){
  const withTimeout=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
  try{if(window.claude&&typeof window.claude.use==='function'){this.db=await withTimeout(window.claude.use('db'),9000);this.user=await withTimeout(window.claude.use('user'),5000);
   if(this.db&&this.user){this.uid=await withTimeout(this.user.id(),5000);this.online=!!this.uid}
   if(this.online){try{this.isOwner=!!(await withTimeout(this.user.isOwner(),5000))}catch(e){}
    try{const b=await withTimeout(this.db.doc('bans/'+this.uid).get(),6000);this.banned=!!(b&&b.exists)}catch(e){}
    try{const m=await withTimeout(this.db.doc('config/motd').get(),6000);this.motd=m&&m.exists?String(m.data().text||''):''}catch(e){}}}}catch(e){this.online=false}
  if(!this.online){this.db=null}
  this.ready=true;return this.online;
 },
 /* storage backends */
 _local(){try{return JSON.parse(localStorage.getItem('ss_accounts')||'{}')}catch(e){return{}}},
 _localSet(o){try{localStorage.setItem('ss_accounts',JSON.stringify(o))}catch(e){}},
 _ref(key){return this.db.collection('data/users/'+this.uid).doc(key)},
 async _get(key){
  if(this.online){const s=await this._ref(key).get();return s.exists?JSON.parse(JSON.stringify(s.data())):null}
  return this._local()[key]||null;
 },
 _put(key,val){ // one write at a time per document
  const run=async()=>{if(this.online)await this._ref(key).set(val);else{const o=this._local();o[key]=val;this._localSet(o)}};
  const prev=this._q[key]||Promise.resolve();const p=prev.then(run,run);this._q[key]=p.catch(()=>{});return p;
 },
 async _hash(pass,salt){
  try{const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits']);
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:120000,hash:'SHA-256'},k,256);
   return Array.from(new Uint8Array(bits)).map(b=>b.toString(16).padStart(2,'0')).join('')}
  catch(e){let h=2166136261;const s=salt+':'+pass;for(let r=0;r<5000;r++)for(let i=0;i<s.length;i++){h^=s.charCodeAt(i)+r;h=Math.imul(h,16777619)>>>0}return 'f'+h.toString(16)}
 },
 validName(n){return /^[A-Za-z0-9_]{3,16}$/.test(n)},
 async register(name,pass){
  name=name.trim();if(!this.validName(name))throw new Error('Use 3 to 16 letters, numbers or _ for the username.');
  if(pass.length<4)throw new Error('Password needs at least 4 characters.');
  if(name.toLowerCase()==='admin')throw new Error('That username is reserved.');
  const key='local_'+name.toLowerCase();if(await this._get(key))throw new Error('That username is already taken here.');
  const salt=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,'0')).join('');
  const rec={name,salt,hash:await this._hash(pass,salt),save:NEW_SAVE(),created:Date.now()};await this._put(key,rec);this._enter('local',key,rec);
 },
 async login(name,pass){
  name=name.trim();
  if(name.toLowerCase()==='admin'){if(await sha256hex('sarhad-siege/admin:'+pass)!==ADMIN_HASH)throw new Error('Wrong username or password.');let rec=await this._get('local_admin');if(!rec){rec={name:'Admin',admin:true,save:NEW_SAVE(),created:Date.now()}}
   rec.admin=true;rec.save=Object.assign(NEW_SAVE(),rec.save||{});rec.save.owned=ALL_WEAPONS.slice();rec.save.cash=Math.max(rec.save.cash,999999);await this._put('local_admin',rec);this._enter('local','local_admin',rec);return}
  const key='local_'+name.toLowerCase(),rec=await this._get(key);
  if(!rec||rec.hash!==await this._hash(pass,rec.salt))throw new Error('Wrong username or password.');
  this._enter('local',key,rec);
 },
 async claudeProfile(){if(!this.online)return null;return await this._get('profile')},
 async loginClaude(callsign){
  if(!this.online)throw new Error('Online sign-in is not available right now.');
  let rec=await this._get('profile');
  if(!rec){callsign=(callsign||'').trim();if(!this.validName(callsign))throw new Error('Pick a callsign: 3 to 16 letters, numbers or _.');rec={name:callsign,save:NEW_SAVE(),created:Date.now()};await this._put('profile',rec)}
  this._enter('claude','profile',rec);
 },
 _enter(kind,key,rec){this.kind=kind;this.key=key;this.rec=rec;this.name=rec.name;this.save=Object.assign(NEW_SAVE(),rec.save||{});const s=this.save;s.owned=s.owned.filter(id=>ALL_WEAPONS.includes(id));for(const d of['ar','pistol'])if(!s.owned.includes(d))s.owned.push(d);
  if(!WEAPONS.some(w=>w.id===s.pri&&w.slot==='pri'&&s.owned.includes(w.id)))s.pri='ar';if(!WEAPONS.some(w=>w.id===s.sec&&w.slot==='sec'&&s.owned.includes(w.id)))s.sec='pistol';try{localStorage.setItem('ss_session',JSON.stringify({kind,key,online:this.online}))}catch(e){}},
 async restore(){try{const s=JSON.parse(localStorage.getItem('ss_session')||'null');if(!s||s.online!==this.online)return false;const rec=await this._get(s.key);if(!rec)return false;this._enter(s.kind,s.key,rec);return true}catch(e){return false}},
 logout(){this.kind=null;this.key=null;this.rec=null;this.save=NEW_SAVE();try{localStorage.removeItem('ss_session')}catch(e){}},
 persist(){if(!this.key)return Promise.resolve();this.rec=Object.assign({},this.rec,{save:this.save,name:this.name});return this._put(this.key,this.rec).catch(e=>{feed('Could not save to the database');console.warn(e)})},
 recordMatch(m){
  const s=this.save;s.cash+=m.cash;s.earned=(s.earned||0)+m.cash;s.dmg=Math.round((s.dmg||0)+(m.dmg||0));s.kills+=m.kills;s.games++;let newBest=false;
  if(m.score>s.best){s.best=m.score;newBest=true}
  if(m.won){s.maps++;if(!s.cleared.includes(m.map))s.cleared.push(m.map)}
  this.persist();this.submitScore();return{newBest};
 },
 async submitScore(){
  const s=this.save;if(!this.key||this.banned||(this.rec&&this.rec.admin))return;
  const row={name:this.name,best:s.best,kills:s.kills,maps:s.maps,dmg:s.dmg||0,earned:s.earned||0,t:Date.now()};
  if(this.online){try{const ref=this.db.doc('leaderboard/'+this.uid),cur=await ref.get();const c=cur.exists?cur.data():null;
    if(!c||((c.name===row.name||row.best>=(+c.best||0))&&['name','best','kills','maps','dmg','earned'].some(k=>c[k]!==row[k])))await ref.set(row)}catch(e){console.warn('leaderboard write',e)}}
  else{try{const lb=JSON.parse(localStorage.getItem('ss_lb')||'{}');lb[this.key]=row;localStorage.setItem('ss_lb',JSON.stringify(lb))}catch(e){}}
 },
 _unsub:null,
 watchLeaderboard(cb,by){by=by||'best';
  if(this.online){if(this._unsub&&this._by===by)return;if(this._unsub){try{this._unsub()}catch(e){}this._unsub=null}this._by=by;let done=false;const timer=setTimeout(()=>{if(!done)cb(null,'The leaderboard is taking too long to load.')},10000);
   try{this._unsub=this.db.collection('leaderboard').orderBy(by,'desc').limit(10).onSnapshot(snap=>{done=true;clearTimeout(timer);LB_ROWS=snap.docs.map(d=>Object.assign({id:d.id},d.data()));cb(LB_ROWS)},err=>{done=true;clearTimeout(timer);cb(null,'Could not load the leaderboard.')})}
   catch(e){clearTimeout(timer);cb(null,'Could not load the leaderboard.')}}
  else{let lb={};try{lb=JSON.parse(localStorage.getItem('ss_lb')||'{}')}catch(e){}LB_ROWS=Object.keys(lb).map(k=>Object.assign({id:k},lb[k])).sort((a,b)=>(+b[by]||0)-(+a[by]||0)).slice(0,10);cb(LB_ROWS)}
 }
};
let LB_ROWS=null;
