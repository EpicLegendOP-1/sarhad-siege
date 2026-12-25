/* Sarhad Siege · 1v1 Duel: online, first to 5 kills.
   Matchmaking and the handshake go through Supabase Realtime (a lobby and a room channel).
   Gameplay goes straight between the two browsers (WebRTC data channel), so it costs almost no
   Supabase messages. If the direct link cannot open, the match falls back to Realtime broadcast.
   The other player is an ENEMIES entry (type 'rival', remote:true), so every gun, headshot zone,
   projectile and damage number already works on them. Each player's own browser applies the damage
   it takes and says when it dies; the server only counts a result both sides agree on. */
'use strict';
const PICK_SLOTS=['pri','sec','mel','utl'],PICK_NAMES={pri:'Primary weapon',sec:'Secondary weapon',mel:'Melee',utl:'Utility'};
const DUEL_MODES={
 '1v1':  {id:'1v1',  label:'1v1',  max:2,teams:2,perTeam:1,ffa:false,note:'One real player, first to 5 rounds. You vote for the map when the match is found.'},
 '2v2':  {id:'2v2',  label:'2v2',  max:4,teams:2,perTeam:2,ffa:false,note:'2 vs 2 teams · eliminate the enemy team to win each round · first to 5. Friendly fire is off.'},
 '3v3':  {id:'3v3',  label:'3v3',  max:6,teams:2,perTeam:3,ffa:false,note:'3 vs 3 teams · eliminate the enemy team to win each round · first to 5. Friendly fire is off.'},
 '1v1v1':{id:'1v1v1',label:'1v1v1',max:3,teams:3,perTeam:1,ffa:true, note:'3-player Free-For-All · last survivor takes the round · first to 5.'}
};
const DUEL_TO=5,DUEL_ROUND_PAUSE=1.2,DUEL_LOADOUT_TIME=15,DUEL_READY_TIME=2,DUEL_BETWEEN=7.5,DUEL_COUNT=3,DUEL_ROUND_TIME=90,DUEL_VOTE_TIME=12;
/* network: 30 updates a second over the direct link, 8 over the server relay (it has a message budget) */
const DUEL_MS_P2P=33,DUEL_MS_RELAY=125;
/* short-lived TURN logins come from our own Vercel function (api/turn.js). The app build is not on vercel.app, so it asks the live site. */
const DUEL_TURN_URL=/\.vercel\.app$/.test(location.hostname)?'/api/turn':'https://sarhadsiege2.vercel.app/api/turn';
const MY_DEV=()=>(SETTINGS.touch||COARSE)?'mobile':'pc';
ETYPE.rival={name:'Rival',hp:150,score:0,cash:0,body:0x2e4a66,trim:0x1b2c3d,visor:0x50e0ff,scale:1,speed:0,radius:.45};
SCREENS.push('duel');

const DUEL={
 active:false,state:'idle',fmt:'1v1',role:null,id:null,map:null,opp:null,me:{},net:null,round:0,my:0,their:0,
 players:[],rivals:{},myTeam:0,scores:[0,0],dead:false,accs:{},lastAttacker:null,roomSeen:false,earlyVotes:{},invited:new Set(),
 rival:null,rs:null,lastRx:0,acc:null,bucket:170,bucketT:0,timers:[],lobby:null,room:null,mode:'quick',code:'',
 sendIv:null,reported:false,lockAt:null,sbuf:[],off:undefined,jit:0,lq:undefined,sq:0,rtt:0,_ice:null,_iceP:null,lseq:0,myReady:false,oppReadySeq:0,drawNext:false,lastBanner:'',lgSent:false,
 mCfg(){return DUEL_MODES[this.fmt]||DUEL_MODES['1v1']},
 isMulti(){return this.mCfg().max>2},
 isAlly(p){return !!(p&&!this.mCfg().ffa&&this.isMulti()&&p.team===this.myTeam)},
 playerByUid(uid){return this.players.find(p=>p.uid===uid)||null},
 setFmt(f){if(!DUEL_MODES[f])return;this.fmt=f;
  document.querySelectorAll('#dModes button').forEach(b=>b.classList.toggle('on',b.dataset.fmt===f));
  const c=this.mCfg(),mn=$('dModeNote');if(mn)mn.textContent=c.note;
  $('dFind').textContent='Find '+c.label+' match'},
 /* ---------- lobby screen ---------- */
 pref(){try{return JSON.parse(localStorage.getItem('ss_duel')||'{}')}catch(e){return{}}},
 savePref(){},
 /* duels use the guns equipped in the Armory; there is no weapon picking on the Duels screen */
 myLoadout(){const s=AUTH.save;return{pri:s.owned.includes(s.pri)&&W(s.pri).slot==='pri'?s.pri:'ar',sec:s.owned.includes(s.sec)&&W(s.sec).slot==='sec'?s.sec:'pistol'}},
 open(){
  $('dMap').value='any';const L=this.myLoadout();$('dGuns').textContent=W(L.pri).name+' + '+W(L.sec).name;
  this.setFmt(this.fmt||'1v1');
  const ok=AUTH.kind==='online';['dFind','dHost','dJoin','dCode'].forEach(i=>$(i).disabled=!ok);
  this.status(ok?'':AUTH.online?'Duels need an online account. Sign out, then sign in with a username and password.':'Duels need the game server, and it could not be reached. Check your internet and reopen the game.');
  $('dCancel').hidden=true;$('dRoom').textContent='';MODE.cur='duel';show('duel');
 },
 status(t){$('dMsg').textContent=t||''},
 searching(on){['dFind','dHost','dJoin','dCode','dBack'].forEach(i=>$(i).disabled=on);document.querySelectorAll('#dModes button').forEach(b=>b.disabled=on);$('dCancel').hidden=!on;if(!on&&AUTH.kind!=='online')['dFind','dHost','dJoin','dCode'].forEach(i=>$(i).disabled=true)},
 myInfo(){const L=this.myLoadout();
  return{uid:AUTH.uid,name:AUTH.name,dev:MY_DEV(),map:'any',fmt:this.fmt||'1v1',pri:L.pri,sec:L.sec,mel:L.mel||'fists',utl:L.utl||'grenade',skin:(window.SKINS&&SKINS.mine())||'',t:Date.now()}},

 /* quick match: 1v1 uses ss-duel-lobby; 2v2/3v3/1v1v1 each use their own lobby channel with match broadcast so no one is ever stranded by presence leave races */
 lobbyName(){return this.isMulti()?'ss-duel-lobby-'+this.fmt:'ss-duel-lobby'},
 openLobby(){
  this.leaveLobby();
  const ch=AUTH.sb.channel(this.lobbyName(),{config:{presence:{key:AUTH.uid},broadcast:{self:false}}});this.lobby=ch;
  ch.on('presence',{event:'sync'},()=>this.pairUp());
  ch.on('broadcast',{event:'match'},({payload})=>this.onLobbyMatch(payload));
  ch.subscribe(st=>{if(st==='SUBSCRIBED')ch.track(this.me);else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){this.status('Could not reach the duel server. Try again.');this.cancel(true)}});
 },
 findMatch(){
  if(AUTH.kind!=='online')return;this.savePref();this.cleanup();this.mode='quick';this.me=this.myInfo();this.fetchIce();this.searching(true);
  this.status(this.isMulti()?'Looking for '+this.fmt+' players… 1 / '+this.mCfg().max+' in queue':'Looking for an opponent…');
  this.openLobby();
 },
 pairUp(){
  if(!this.lobby||this.room)return;const st=this.lobby.presenceState(),list=[];
  const wantFmt=this.fmt||'1v1',need=this.mCfg().max;
  for(const k in st){const m=st[k]&&st[k][0];if(m&&m.uid===k&&(m.fmt||'1v1')===wantFmt)list.push(m)}
  list.sort((a,b)=>a.t-b.t||(a.uid<b.uid?-1:1));
  const others=list.length-1;
  if(need>2){
   const names=list.map(p=>String(p.name||'Player').slice(0,12)).join(', ');
   this.status('Looking for '+wantFmt+'… '+list.length+' / '+need+' in queue'+(names?' ('+names+')':''));
   for(let i=0;i+need<=list.length;i+=need){
    const grp=list.slice(i,i+need);
    if(grp.some(p=>p.uid===AUTH.uid)){this.pairedMulti(grp);return}
   }
   return;
  }
  this.status(others>0?'Looking for an opponent… '+others+' other player'+(others>1?'s':'')+' searching':'Looking for an opponent… nobody else is searching yet');
  const fits=(a,b)=>a.map==='any'||b.map==='any'||a.map===b.map,used=new Set();
  for(let i=0;i<list.length;i++){if(used.has(i))continue;for(let j=i+1;j<list.length;j++){if(used.has(j)||!fits(list[i],list[j]))continue;used.add(i);used.add(j);
   const a=list[i],b=list[j];if(a.uid===AUTH.uid||b.uid===AUTH.uid){const o=a.uid===AUTH.uid?b:a;this.paired(o,Math.min(a.t,b.t));return}break}}
 },
 pairedMulti(grp){
  if(this.room)return;
  const sorted=grp.slice().sort((a,b)=>a.uid<b.uid?-1:1),leader=sorted[0],uids=sorted.map(p=>p.uid);
  const t0=Math.min(...grp.map(p=>p.t)),nonce='m'+t0.toString(36);
  let h=0;for(const c of uids.join(':')+nonce)h=(h*31+c.charCodeAt(0))>>>0;
  const map=MAPS[h%MAPS.length].id,rid='m:'+this.fmt+':'+h.toString(36)+nonce,roomName='ss-duel-m-'+this.fmt+'-'+h.toString(36)+nonce;
  const payload={rid,room:roomName,map,fmt:this.fmt,uids,host:leader.uid};
  /* leader broadcasts match invite multiple times and delays leaving the lobby so no peer misses it */
  const lb=this.lobby;
  if(AUTH.uid===leader.uid&&lb){
   const sendM=()=>{if(this.lobby===lb)lb.send({type:'broadcast',event:'match',payload})};
   sendM();this.later(sendM,450);this.later(sendM,900);
  }
  this.expectedUids=uids;
  this.later(()=>{if(this.lobby===lb)this.leaveLobby()},AUTH.uid===leader.uid?1500:800);
  this.joinRoom(rid,AUTH.uid===leader.uid?'host':'guest',map,roomName);
 },
 onLobbyMatch(p){
  if(!p||this.room||!Array.isArray(p.uids)||!p.uids.includes(AUTH.uid))return;
  if(p.fmt&&DUEL_MODES[p.fmt]&&this.fmt!==p.fmt)this.setFmt(p.fmt);
  const lb=this.lobby;
  this.expectedUids=p.uids;
  this.later(()=>{if(this.lobby===lb)this.leaveLobby()},600);
  this.joinRoom(p.rid,AUTH.uid===p.host?'host':'guest',p.map,p.room);
 },
 paired(o,t0){
  const lo=AUTH.uid<o.uid?AUTH.uid:o.uid,hi=AUTH.uid<o.uid?o.uid:AUTH.uid,nonce='q'+t0.toString(36);
  let map=this.me.map!=='any'?this.me.map:o.map;if(map==='any'){let h=0;for(const c of lo+hi+nonce)h=(h*31+c.charCodeAt(0))>>>0;map=MAPS[h%MAPS.length].id}
  this.leaveLobby();this.joinRoom(lo+':'+hi+':'+nonce,AUTH.uid===lo?'host':'guest',map,'ss-duel-r-'+lo.slice(0,8)+hi.slice(0,8)+nonce);
 },
 leaveLobby(){if(this.lobby){const c=this.lobby;this.lobby=null;try{c.untrack()}catch(e){}AUTH.sb.removeChannel(c)}},

 /* private room: one player makes a code, the others type it */
 host(){if(AUTH.kind!=='online')return;this.savePref();this.cleanup();this.mode='code';this.me=this.myInfo();this.fetchIce();
  const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';this.code=Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>A[b%A.length]).join('');
  if(this.me.map==='any')this.me.map=pick(MAPS).id;this.me.host=1;
  const need=this.mCfg().max-1;
  this.searching(true);$('dRoom').textContent=this.code;
  this.status('Room made ('+this.fmt+'). Share code: '+this.code+'. Waiting for '+(need===1?'your friend':need+' more players')+' to join…');this.codeRoom()},
 join(){if(AUTH.kind!=='online')return;const c=$('dCode').value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c)){this.status('Type the 5-letter room code your friend sees.');return}
  this.savePref();this.cleanup();this.mode='code';this.code=c;this.me=this.myInfo();this.fetchIce();this.searching(true);this.status('Joining room '+c+'…');this.codeRoom();
  this.later(()=>{if(!this.opp&&!this.players.length&&!this.roomSeen)this.status('Nobody is in room '+c+' yet. Check the code, or wait for your friend to make the room.')},6000)},
 codeRoom(){this.openRoom('ss-duel-c-'+this.code)},

 /* ---------- room: players meet here, then open the link ---------- */
 joinRoom(id,role,map,name){this.id=id;this.role=role;this.map=map;this.openRoom(name);
  this.later(()=>{if(!this.opp&&!this.players.length&&this.room){this.status('Not enough players connected. Looking again…');this.closeRoom();this.expectedUids=null;this.findMatchAgain()}},15000)},
 findMatchAgain(){const me=this.me;this.mode='quick';this.me=Object.assign({},me,{t:Date.now()});this.openLobby()},
 openRoom(name){
  const ch=AUTH.sb.channel(name,{config:{presence:{key:AUTH.uid},broadcast:{self:false}}});this.room=ch;
  ch.on('presence',{event:'sync'},()=>this.roomSync());
  ch.on('presence',{event:'leave'},({key})=>{
   if(this.isMulti()&&this.active){const p=this.playerByUid(key);if(p&&!p.left)this.later(()=>{if(this.active&&this.state!=='done'&&!p.left&&performance.now()-(p.lastRx||0)>3500)this.peerLeft(key)},4000);return}
   if(this.opp&&key===this.opp.uid&&this.active)this.later(()=>{if(this.active&&this.state!=='done'&&performance.now()-this.lastRx>3000)this.oppLeft()},3500)});
  ch.on('broadcast',{event:'sig'},({payload})=>this.onSig(payload));
  ch.on('broadcast',{event:'go'},({payload})=>this.onRoomGo(payload));
  ch.on('broadcast',{event:'g'},({payload})=>{if(this.net&&(this.net.kind==='relay'||this.net.kind==='mesh'))this.rx(payload)});
  ch.subscribe(st=>{if(st==='SUBSCRIBED')ch.track(this.me);else if((st==='CHANNEL_ERROR'||st==='TIMED_OUT')&&!this.active){this.status('Could not reach the duel server. Try again.');this.cancel(true)}});
 },
 onRoomGo(p){
  if(!p||!Array.isArray(p.grp)||this.players.length||this.active||this.voting)return;
  if(!p.grp.some(x=>x.uid===AUTH.uid))return;
  if(p.fmt&&DUEL_MODES[p.fmt]&&this.fmt!==p.fmt)this.setFmt(p.fmt);
  if(p.id)this.id=p.id;if(p.map)this.map=p.map;
  this.initMulti(p.grp);
 },
 sanPlayer(o){
  return{uid:o.uid,name:String(o.name||'Rival').slice(0,16),dev:o.dev==='mobile'?'mobile':'pc',
   skin:typeof o.skin==='string'?o.skin.slice(0,24):'',
   pri:W(o.pri).slot==='pri'?W(o.pri).id:'ar',
   sec:WEAPONS.some(w=>w.id===o.sec&&w.slot==='sec')?o.sec:'pistol',
   mel:WEAPONS.some(w=>w.id===o.mel&&w.slot==='mel')?o.mel:'fists',
   utl:WEAPONS.some(w=>w.id===o.utl&&w.slot==='utl')?o.utl:'grenade',
   t:o.t||0,host:!!o.host}},
 initMulti(group){
  if(this.players.length)return;
  const cfg=this.mCfg();
  const sorted=group.slice().sort((a,b)=>(b.host?1:0)-(a.host?1:0)||(a.uid<b.uid?-1:1));
  const now=performance.now();
  this.players=sorted.map((o,i)=>{const p=this.sanPlayer(o);p.idx=i;p.team=cfg.ffa?i:(i%2);p.alive=true;p.hp=150;p.score=0;p.readySeq=0;p.vote=this.earlyVotes[p.uid]||null;p.lastRx=now;p.rs=null;p.sbuf=[];p.off=undefined;p.jit=0;p.lq=undefined;p.rival=null;p.left=false;return p});
  const meP=this.playerByUid(AUTH.uid);this.myTeam=meP?meP.team:0;
  this.scores=cfg.ffa?[0,0,0]:[0,0];
  this.rivals={};this.accs={};this.dead=false;this.lastAttacker=null;
  this.opp=this.players.find(p=>p.uid!==AUTH.uid)||null;
  this.role=sorted[0].uid===AUTH.uid?'host':'guest';
  if(!MAPS.some(m=>m.id===this.map))this.map=MAPS[0].id;
  this.status(cfg.label+' match ready ('+this.players.map(p=>p.name).join(', ')+'). Starting…');
  /* direct links to every other player (like 1v1); anyone without one yet gets the messages through the server */
  this.rq=[];this.net={kind:'mesh',open:true,hiIn:true,hiOut:true,via:'server',peers:{}};this.sq=0;this.rtt=0;this.meshConnect();
  /* host broadcasts 'go' twice so any slightly-behind guest starts immediately too */
  if(this.role==='host'&&this.room){
   const payload={id:this.id,map:this.map,fmt:this.fmt,grp:sorted.map(o=>this.sanPlayer(o))};
   const sendGo=()=>{if(this.room&&!this.active)this.room.send({type:'broadcast',event:'go',payload})};
   sendGo();this.later(sendGo,500);
  }
  this.later(()=>{if(this.room&&!this.voting&&!this.active)this.startVote()},350);
 },
 roomSync(){
  if(!this.room||this.opp||this.players.length)return;
  const st=this.room.presenceState(),list=[];for(const k in st){const m=st[k]&&st[k][0];if(m&&m.uid===k)list.push(m)}
  if(this.mode==='code'){
   const host=list.filter(m=>m.host).sort((a,b)=>a.t-b.t)[0];if(!host)return;
   this.roomSeen=true;
   const fmt=DUEL_MODES[host.fmt]?host.fmt:'1v1';if(this.fmt!==fmt)this.setFmt(fmt);
   const need=DUEL_MODES[fmt].max;
   if(need>2){
    const guests=list.filter(m=>m.uid!==host.uid).sort((a,b)=>a.t-b.t||(a.uid<b.uid?-1:1));
    const group=[host,...guests.slice(0,need-1)];
    const iAmInList=list.some(p=>p.uid===AUTH.uid);
    /* never kick a joining player before their own presence track arrives, and only if the room already has all slots filled */
    if(iAmInList&&group.length>=need&&!group.some(p=>p.uid===AUTH.uid)){this.status('Room '+this.code+' is already full.');this.cancel(true);return}
    if(group.length<need){
     this.status('Room '+this.code+' ('+fmt+'): '+group.length+' / '+need+' joined ('+group.map(p=>String(p.name||'Player').slice(0,12)).join(', ')+'). Waiting for '+(need-group.length)+' more…');
     if(typeof ONLINE!=='undefined')ONLINE.render();
     return;
    }
    if(!group.some(p=>p.uid===AUTH.uid))return;
    this.map=host.map;this.id='m:'+fmt+':c'+this.code.toLowerCase()+host.t.toString(36);
    this.initMulti(group);return;
   }
   const others=list.filter(m=>m.uid!==AUTH.uid);if(!others.length)return;
   const guest=list.filter(m=>!m.host).sort((a,b)=>a.t-b.t)[0];if(!guest)return;
   if(host.uid!==AUTH.uid&&guest.uid!==AUTH.uid){this.status('Room '+this.code+' is already full.');this.cancel(true);return}
   if(host.uid===guest.uid){this.status('You cannot duel yourself. Use a second account.');this.cancel(true);return}
   const o=host.uid===AUTH.uid?guest:host,lo=AUTH.uid<o.uid?AUTH.uid:o.uid,hi=AUTH.uid<o.uid?o.uid:AUTH.uid;
   this.role=host.uid===AUTH.uid?'host':'guest';this.map=host.map;this.id=lo+':'+hi+':c'+this.code.toLowerCase()+host.t.toString(36);this.opp=o;
  }else if(this.isMulti()){
   const need=this.mCfg().max;
   if(list.length<need){this.status('Connecting '+this.fmt+' players… '+list.length+' / '+need);return}
   const group=list.slice().sort((a,b)=>a.uid<b.uid?-1:1).slice(0,need);
   if(!group.some(p=>p.uid===AUTH.uid))return;
   this.initMulti(group);return;
  }else{const others=list.filter(m=>m.uid!==AUTH.uid);if(!others.length)return;const o=others.find(m=>this.id.includes(m.uid));if(!o)return;this.opp=o}
  const o=this.opp;o.pri=W(o.pri).slot==='pri'?W(o.pri).id:'ar';o.sec=WEAPONS.some(w=>w.id===o.sec&&w.slot==='sec')?o.sec:'pistol';o.name=String(o.name||'Rival').slice(0,16);o.dev=o.dev==='mobile'?'mobile':'pc';o.skin=typeof o.skin==='string'?o.skin.slice(0,24):'';
  if(!MAPS.some(m=>m.id===this.map))this.map=MAPS[0].id;
  this.status('Opponent found: '+o.name+'. Connecting…');this.connect();
 },

 /* ---------- direct link (WebRTC) with Realtime broadcast as the backup ---------- */
 /* TURN = a relay server close to the players that carries the direct link when phone networks block a true direct one
    (common on mobile data). Without it those matches fall back to the much slower Supabase relay. */
 fetchIce(){
  if(this._ice&&this._ice.exp>Date.now()+10*60e3)return Promise.resolve(this._ice.list);if(this._iceP)return this._iceP;
  this._iceP=(async()=>{try{
   const s=await AUTH.sb.auth.getSession(),tok=s&&s.data&&s.data.session&&s.data.session.access_token;if(!tok)return null;
   const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);
   const r=await fetch(DUEL_TURN_URL,{headers:{Authorization:'Bearer '+tok},signal:ctl.signal,cache:'no-store'});clearTimeout(t);if(!r.ok)return null;
   const j=await r.json();if(!j||!Array.isArray(j.iceServers)||!j.iceServers.length)return null;
   this._ice={list:j.iceServers,exp:Date.now()+(+j.ttl||3600)*1000};return j.iceServers}catch(e){return null}finally{this._iceP=null}})();
  return this._iceP},
 iceList(){const L=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];if(this._ice&&this._ice.exp>Date.now())L.push(...this._ice.list);return L},
 tickMs(){return this.net&&(this.net.kind==='p2p'||this.net.kind==='mesh')?DUEL_MS_P2P:DUEL_MS_RELAY},
 restartTick(){if(this.sendIv){clearInterval(this.sendIv);this.sendIv=setInterval(()=>this.netTick(),this.tickMs())}},
 /* forget the other player's timing (new link = new delay) */
 resetSnaps(){this.sbuf=[];this.off=undefined;this.jit=0},
 connect(){
  this.rq=[];this.net={kind:'p2p',pc:null,u:null,r:null,open:false,hiIn:false,hiOut:false,via:'direct'};this.lq=undefined;this.sq=0;this.rtt=0;this.resetSnaps();
  let pc;try{pc=new RTCPeerConnection({iceServers:this.iceList()})}catch(e){this.useRelay();return}
  this.net.pc=pc;
  pc.onicecandidate=e=>{if(e.candidate)this.sig({k:'ice',c:e.candidate.toJSON()})};
  /* if the direct link breaks mid-match, carry on over the server relay instead of ending the duel */
  const toRelay=()=>{if(this.net&&this.net.kind==='p2p'&&this.net.pc===pc){this.sig({k:'relay'});this.useRelay()}};
  pc.onconnectionstatechange=()=>{const st=pc.connectionState;
   if(st==='failed'){if(this.active)this.oppLeftSoon();toRelay()}
   else if(st==='disconnected')this.later(()=>{if(pc.connectionState==='disconnected'||pc.connectionState==='failed')toRelay()},2500)};
  const wire=(dc)=>{dc.onopen=()=>{if(dc.label==='r'){this.net.open=true;this.hello();this.later(()=>this.linkKind(pc),1500)}};dc.onmessage=e=>{try{this.rx(JSON.parse(e.data))}catch(err){}};if(dc.label==='u')this.net.u=dc;else this.net.r=dc};
  if(this.role==='host'){wire(pc.createDataChannel('u',{ordered:false,maxRetransmits:0}));wire(pc.createDataChannel('r',{ordered:true}));
   pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>this.sig({k:'sdp',d:pc.localDescription.toJSON()})).catch(()=>this.useRelay())}
  else pc.ondatachannel=e=>wire(e.channel);
  this._pend=[];
  this.later(()=>{if(this.net&&!this.net.hiIn&&this.net.kind==='p2p'){this.sig({k:'relay'});this.useRelay()}},8000);
 },
 /* is the direct link going through a TURN relay? (only for the ping label) */
 linkKind(pc){if(!pc||!pc.getStats)return;pc.getStats().then(st=>{let pair=null;st.forEach(r=>{if(r.type==='transport'&&r.selectedCandidatePairId)pair=st.get(r.selectedCandidatePairId)});
  if(!pair)st.forEach(r=>{if(r.type==='candidate-pair'&&r.nominated&&r.state==='succeeded')pair=r});const loc=pair&&st.get(pair.localCandidateId),rem=pair&&st.get(pair.remoteCandidateId);
  if(this.net&&this.net.pc===pc)this.net.via=(loc&&loc.candidateType==='relay')||(rem&&rem.candidateType==='relay')?'turn':'direct'}).catch(()=>{})},
 sig(o){if(this.room)this.room.send({type:'broadcast',event:'sig',payload:Object.assign({to:this.opp&&this.opp.uid,from:AUTH.uid},o)})},
 /* ---------- 2v2 / 3v3 / 1v1v1: one direct link to each other player (the lower id makes the offer) ---------- */
 meshConnect(){for(const p of this.players)if(p.uid!==AUTH.uid)this.meshPeer(p.uid,AUTH.uid<p.uid);
  for(const x of (this._esig||[]).splice(0))this.meshSig(x)},
 meshPeer(uid,offer){const n=this.net;if(!n||n.kind!=='mesh')return;let pc;try{pc=new RTCPeerConnection({iceServers:this.iceList()})}catch(e){return}
  const L={pc,u:null,r:null,ok:false,pend:[]};n.peers[uid]=L;
  L.sig=o=>{if(this.room)this.room.send({type:'broadcast',event:'sig',payload:Object.assign({to:uid,from:AUTH.uid,mesh:1},o)})};
  pc.onicecandidate=e=>{if(e.candidate)L.sig({k:'ice',c:e.candidate.toJSON()})};
  pc.onconnectionstatechange=()=>{const st=pc.connectionState;if(st==='failed'||st==='closed'){L.ok=false;this.meshVia()}
   else if(st==='disconnected')this.later(()=>{if(pc.connectionState!=='connected'){L.ok=false;this.meshVia()}},2500)};
  const wire=dc=>{dc.onopen=()=>{if(dc.label==='r'){L.ok=true;this.meshVia()}};dc.onclose=()=>{if(dc.label==='r'){L.ok=false;this.meshVia()}};
   dc.onmessage=e=>{try{this.rx(JSON.parse(e.data))}catch(err){}};if(dc.label==='u')L.u=dc;else L.r=dc};
  if(offer){wire(pc.createDataChannel('u',{ordered:false,maxRetransmits:0}));wire(pc.createDataChannel('r',{ordered:true}));
   pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>L.sig({k:'sdp',d:pc.localDescription.toJSON()})).catch(()=>{})}
  else pc.ondatachannel=e=>wire(e.channel)},
 async meshSig(p){const n=this.net,L=n&&n.kind==='mesh'&&n.peers[p.from];
  if(!L){if(!this.players.length){const q=this._esig||(this._esig=[]);if(q.length<200)q.push(p)}return}
  const pc=L.pc;
  try{if(p.k==='sdp'){await pc.setRemoteDescription(p.d);for(const c of L.pend.splice(0))await pc.addIceCandidate(c).catch(()=>{});
    if(p.d.type==='offer'){const a=await pc.createAnswer();await pc.setLocalDescription(a);L.sig({k:'sdp',d:pc.localDescription.toJSON()})}}
   if(p.k==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(p.c).catch(()=>{});else L.pend.push(p.c)}}catch(e){console.warn('mesh signalling',e)}},
 meshVia(){const n=this.net;if(!n||n.kind!=='mesh')return;const others=this.players.filter(p=>p.uid!==AUTH.uid&&!p.left),ok=others.filter(p=>n.peers[p.uid]&&n.peers[p.uid].ok).length;
  n.via=ok&&ok===others.length?'direct':ok?'mixed':'server'},
 meshClose(uid){const n=this.net;if(!n||!n.peers)return;const L=n.peers[uid];if(L){try{L.pc.close()}catch(e){}delete n.peers[uid]}},
 async onSig(p){if(!p||p.to!==AUTH.uid)return;if(p.mesh)return this.meshSig(p);
  if(!this.opp||p.from!==this.opp.uid)return;
  if(p.k==='relay'){this.useRelay();return}
  const n=this.net;if(!n||n.kind!=='p2p'||!n.pc)return;const pc=n.pc;
  try{
   if(p.k==='sdp'){await pc.setRemoteDescription(p.d);for(const c of this._pend.splice(0))await pc.addIceCandidate(c).catch(()=>{});
    if(p.d.type==='offer'){const a=await pc.createAnswer();await pc.setLocalDescription(a);this.sig({k:'sdp',d:pc.localDescription.toJSON()})}}
   if(p.k==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(p.c).catch(()=>{});else this._pend.push(p.c)}
  }catch(e){console.warn('duel signalling',e)}},
 useRelay(){const n=this.net;if(n&&n.kind==='relay')return;if(n&&n.pc)try{n.pc.close()}catch(e){}
  this.net={kind:'relay',open:true,hiIn:n?n.hiIn:false,hiOut:false,via:'server'};this.resetSnaps();this.restartTick();console.info('Duel: direct link not possible, using the server relay');this.hello()},
 /* say hello until the other side answers (a message sent before they were listening is lost) */
 hello(){const n=this.net;if(!n||n.hiOut)return;n.hiOut=true;const go=()=>{if(this.net!==n||n.hiIn||this.active)return;this.tx({t:'hi',v:1},true);this.later(go,700)};go()},
 tx(m,rel){const n=this.net;if(!n||!n.open)return;
  if(this.isMulti()&&m&&typeof m==='object'&&!m.from)m=Object.assign({from:AUTH.uid},m);
  if(n.kind==='mesh'){const str=JSON.stringify(m);let need=null;
   for(const p of this.players){if(p.uid===AUTH.uid||p.left)continue;const L=n.peers[p.uid];
    const dc=L&&L.ok?(rel?L.r:(L.u&&L.u.readyState==='open'?L.u:L.r)):null;
    if(dc&&dc.readyState==='open'){try{dc.send(str)}catch(e){(need||(need=[])).push(p.uid)}}else(need||(need=[])).push(p.uid)}
   if(need&&this.room){const q=this.rq||(this.rq=[]);q.push(Object.assign({},m,{_to:need}));if(q.length>40)q.splice(0,q.length-40);if(rel&&m.t!=='h')this.flushRelay(true)}
   return}
  if(n.kind==='p2p'){const dc=rel?n.r:(n.u&&n.u.readyState==='open'?n.u:n.r);if(dc&&dc.readyState==='open')try{dc.send(JSON.stringify(m))}catch(e){}}
  else if(this.room){
   /* the server relay limits how many messages each player may send per second; going over makes them queue up
      for seconds (that was the 1-3 s ping). So everything waits for the next tick and goes out as one bundle,
      8 a second; only rare important messages (round over, quit, vote, hello) go at once. */
   const q=this.rq||(this.rq=[]);q.push(m);if(q.length>40)q.splice(0,q.length-40);
   if(rel&&m.t!=='h')this.flushRelay()}},
 flushRelay(force){const q=this.rq;if(!q||!q.length||!this.room||!this.net)return;const k=this.net.kind;if(k!=='relay'&&k!=='mesh')return;
  /* players without a direct link get server updates 8 times a second at most (the server has a message budget) */
  if(k==='mesh'&&!force){const t=performance.now();if(t-(this._rf||0)<110)return;this._rf=t}this.rq=[];
  /* keep only the newest position update in a bundle */
  let last=-1;for(let i=q.length-1;i>=0;i--)if(q[i].t==='s'){last=i;break}
  const out=q.filter((x,i)=>x.t!=='s'||i===last);
  this.room.send({type:'broadcast',event:'g',payload:out.length===1?out[0]:{t:'b',m:out}})},
 rx(m){if(!m||typeof m!=='object')return;
  if(m.t==='b'){if(Array.isArray(m.m))for(const x of m.m.slice(0,40))if(x&&x.t!=='b')this.rx(x);return}
  if(Array.isArray(m._to)&&!m._to.includes(AUTH.uid))return;
  if(this.isMulti()&&m.from===AUTH.uid)return;
  this.lastRx=performance.now();
  const p=this.isMulti()&&m.from?this.playerByUid(m.from):null;
  if(p)p.lastRx=this.lastRx;
  switch(m.t){
   case'hi':if(!this.isMulti()){if(!m.a)this.tx({t:'hi',v:1,a:1},true);if(!this.net.hiIn){this.net.hiIn=true;this.startVote()}}break;
   case'v':if(MAPS.some(x=>x.id===m.m)){if(this.isMulti()){if(p)p.vote=m.m;else if(m.from)this.earlyVotes[m.from]=m.m}else if(this.voting)this.oppVote=m.m;if(this.voting){this.renderVote();this.maybeResolve()}}break;
   case'mp':if((this.voting||this.players.length)&&!this.active&&this.role==='guest'&&MAPS.some(x=>x.id===m.m))this.reveal(m.m);break;
   case'to':if(this.role==='guest'&&m.r===this.round){if(this.isMulti())this.multiTimeUp(m.w);else this.timeUp(m.w==='draw'?'draw':m.w===this.role)}break;
   case'rw':if(this.isMulti()&&this.role==='guest'&&m.r===this.round&&this.state==='fight')this.multiRoundOver(m.w,m.why||'');break;
   case's':this.onState(m,p);break;
   case'pi':if(!this.isMulti()||m.to===AUTH.uid)this.tx({t:'po',n:m.n,to:m.from});break;
   case'po':if((!this.isMulti()||m.to===AUTH.uid)&&typeof m.n==='number'){const r=performance.now()-m.n;if(r>=0&&r<5000)this.rtt=this.rtt?this.rtt*.7+r*.3:r}break;
   case'ld':{const tgt=this.isMulti()?p:this.opp;if(tgt)for(const k of PICK_SLOTS)if(m[k]&&WEAPONS.some(w=>w.id===m[k]&&w.slot===k))tgt[k]=m[k]}break;
   case'lr':if(typeof m.s==='number'){if(this.isMulti()){if(p)p.readySeq=m.on?m.s:0}else this.oppReadySeq=m.on?m.s:0;if(this.state==='loadout'&&m.s===this.lseq){this.renderLoadoutHint();this.maybeEndLoadout()}}break;
   case'pt':if(this.role==='guest'&&this.state==='loadout'&&m.s===this.lseq&&typeof m.ms==='number')this.pickEnd=performance.now()+Math.max(0,m.ms-(this.rtt||0)/2);break;
   case'lg':if(this.role==='guest'){if(this.state==='loadout'||this.state==='round')this.finishLoadout(m.s);else if(MODE.cur==='load'&&m.s===1)this.lgPending=1}break;
   case'f':this.remoteShot(m,p);break;
   case'p':this.remoteProj(m);break;
   case'h':this.inHit(m,p);break;
   case'c':CHAT.recv(m,this.isMulti()?p:this.opp);break;
   case'k':if(m.r===this.round&&this.state==='fight'){if(this.isMulti())this.onMultiKill(p,m);else this.roundOver(true,!!m.hd)}break;
   case'q':if(this.isMulti()){if(p)this.peerLeft(p.uid)}else this.oppLeft();break;
  }},

 /* ---------- match ---------- */
 /* ---------- map vote: 4 maps, all players vote, ties = coin flip ---------- */
 sideClass(p){if(!this.isMulti())return p&&p.uid===AUTH.uid?'me':'op';if(this.mCfg().ffa)return p.uid===AUTH.uid?'me':(p.team===(this.myTeam+1)%3?'op':'p3');return p.team===this.myTeam?'me':'op'},
 renderSidesHtml(idA,idB){
  if(!this.isMulti()){$(idA).innerHTML=chip(AUTH.name,MY_DEV(),'me');$(idB).innerHTML=chip(this.opp.name,this.opp.dev,'op');return}
  if(this.mCfg().ffa){
   const meP=this.playerByUid(AUTH.uid),others=this.players.filter(p=>p.uid!==AUTH.uid);
   $(idA).innerHTML=chip(meP.name,meP.dev,'me');
   $(idB).innerHTML='<div class="vteam">'+others.map(p=>chip(p.name,p.dev,this.sideClass(p))).join('')+'</div>';
   return;
  }
  const mine=this.players.filter(p=>p.team===this.myTeam),theirs=this.players.filter(p=>p.team!==this.myTeam);
  $(idA).innerHTML='<div class="vteam">'+mine.map(p=>chip(p.name,p.dev,'me')).join('')+'</div>';
  $(idB).innerHTML='<div class="vteam">'+theirs.map(p=>chip(p.name,p.dev,'op')).join('')+'</div>';
 },
 startVote(){
  if(this.voting||this.active)return;this.voting=true;this.myVote=null;this.oppVote=null;this.resolved=false;this.lastRx=performance.now();
  if(this.isMulti())for(const p of this.players)p.vote=this.earlyVotes[p.uid]||null;
  this.searching(false);this.status('');$('dRoom').textContent='';
  clearInterval(this.sendIv);this.sendIv=setInterval(()=>this.netTick(),this.tickMs());
  try{document.exitPointerLock()}catch(e){}
  this.voteEnd=performance.now()+DUEL_VOTE_TIME*1000;MODE.cur='dvote';show('dvote');$('dvote').classList.remove('rolling');
  this.renderSidesHtml('vMe','vOp');
  $('vMaps').innerHTML=MAPS.map(m=>{const c=x=>'#'+x.toString(16).padStart(6,'0');return '<button class="vmap" data-m="'+m.id+'" style="--sky:'+c(m.sky)+';--gr:'+c(m.ground)+'"><span class="vimg" style="background-image:url(images/maps/'+m.id+'.jpg)"></span><span class="vart"></span><b>'+esc(m.name)+'</b><small>'+esc(m.side)+'</small><span class="vv"></span></button>'}).join('');
  this.renderVote();SFX.wave();
  const t=()=>{if(!this.voting||this.resolved)return;const left=Math.max(0,Math.ceil((this.voteEnd-performance.now())/1000));$('vTime').textContent=left;
   $('vBar').style.width=Math.max(0,(this.voteEnd-performance.now())/(DUEL_VOTE_TIME*10))+'%';
   if(left<=0){if(this.role==='host')this.resolveVote();else this.later(()=>{if(this.voting&&!this.resolved)this.voteAbort('Could not agree on a map. Try again.')},8000);return}this.later(t,200)};t();
 },
 vote(id){if(!this.voting||this.resolved||!MAPS.some(m=>m.id===id))return;this.myVote=id;if(this.isMulti()){const mp=this.playerByUid(AUTH.uid);if(mp)mp.vote=id}this.tx({t:'v',m:id},true);this.renderVote();this.maybeResolve()},
 renderVote(){
  if(this.isMulti()){
   const active=this.players.filter(p=>!p.left),voted=active.filter(p=>p.vote).length;
   document.querySelectorAll('#vMaps .vmap').forEach(b=>{const id=b.dataset.m,vs=active.filter(p=>p.vote===id);
    b.classList.toggle('mine',this.myVote===id);b.classList.toggle('theirs',vs.some(p=>p.uid!==AUTH.uid));
    b.querySelector('.vv').innerHTML=vs.map(p=>'<i class="v'+this.sideClass(p)+'">'+esc(initial(p.name))+'</i>').join('')});
   $('vHint').textContent=voted>=active.length?'All '+active.length+' voted':(this.myVote?'Waiting for others ('+voted+'/'+active.length+' voted)…':'Tap a map to vote ('+voted+'/'+active.length+')');
   return;
  }
  document.querySelectorAll('#vMaps .vmap').forEach(b=>{const id=b.dataset.m,me=this.myVote===id,op=this.oppVote===id;b.classList.toggle('mine',me);b.classList.toggle('theirs',op);
   b.querySelector('.vv').innerHTML=(me?'<i class="vme">'+esc(initial(AUTH.name))+'</i>':'')+(op?'<i class="vop">'+esc(initial(this.opp.name))+'</i>':'')});
  $('vHint').textContent=this.myVote?(this.oppVote?'Both voted':'Waiting for '+this.opp.name+'…'):'Tap a map to vote'},
 maybeResolve(){
  if(this.role!=='host'||this.resolved)return;
  if(this.isMulti()){const active=this.players.filter(p=>!p.left);if(active.length&&active.every(p=>p.vote))this.later(()=>this.resolveVote(),600);return}
  if(this.myVote&&this.oppVote)this.later(()=>this.resolveVote(),600)},
 resolveVote(){if(this.resolved||!this.voting)return;
  const pick0=()=>MAPS[Math.floor(Math.random()*MAPS.length)].id;
  if(this.isMulti()){
   const cnt={};for(const p of this.players)if(!p.left&&p.vote)cnt[p.vote]=(cnt[p.vote]||0)+1;
   let best=0,top=[];for(const k in cnt){if(cnt[k]>best){best=cnt[k];top=[k]}else if(cnt[k]===best)top.push(k)}
   const pick=top.length?top[Math.floor(Math.random()*top.length)]:pick0();
   this.tx({t:'mp',m:pick},true);this.later(()=>{if(this.voting&&this.resolved)this.tx({t:'mp',m:pick},true)},450);this.reveal(pick);return;
  }
  const a=this.myVote,b=this.oppVote;
  const pick=a&&b?(a===b?a:(Math.random()<.5?a:b)):(a||b||pick0());
  this.tx({t:'mp',m:pick},true);this.reveal(pick)},
 reveal(pick){if(this.resolved)return;this.resolved=true;this.map=pick;const a=this.myVote,b=this.oppVote,cards=[...document.querySelectorAll('#vMaps .vmap')];
  const two=!this.isMulti()&&a&&b&&a!==b?[a,b]:null;$('vTime').textContent='';$('vBar').style.width='0%';
  const land=()=>{cards.forEach(c=>c.classList.toggle('won',c.dataset.m===pick));cards.forEach(c=>c.classList.remove('spin'));const m=MAPS.find(x=>x.id===pick);$('vHint').textContent=m.name+(two?' wins the coin flip':'');SFX.kill();
   this.later(()=>{this.voting=false;this.begin()},1500)};
  if(!two){land();return}
  $('dvote').classList.add('rolling');$('vHint').textContent='Different picks: 50/50 coin flip…';let i=0,steps=12+(two[1]===pick?1:0)+Math.floor(Math.random()*2)*2;
  const spin=()=>{const cur=two[i%2];cards.forEach(c=>c.classList.toggle('spin',c.dataset.m===cur));SFX.click();i++;if(i<steps)this.later(spin,80+i*14);else{const cur2=two[(i-1)%2];if(cur2!==pick)cards.forEach(c=>c.classList.toggle('spin',c.dataset.m===pick));land()}};spin()},
 voteAbort(msg){this.voting=false;this.tx({t:'q'},true);clearInterval(this.sendIv);this.sendIv=null;this.cleanup();this.searching(false);this.open();this.status(msg)},
 begin(){
  if(this.active)return;const m=MAPS.find(x=>x.id===this.map),o=this.opp,cfg=this.mCfg();this.active=true;this.round=0;this.my=0;this.their=0;this.reported=false;this.lastRx=performance.now();
  this.lseq=1;this.lgPending=0;this.myReady=false;this.oppReadySeq=0;this.drawNext=false;this.lastBanner='';this.lgSent=false;this.dead=false;
  this.searching(false);this.status('');$('dRoom').textContent='';
  loadout=Object.assign({},loadout,this.myLoadout());for(const k of PICK_SLOTS)this.me[k]=loadout[k];
  if(!this.isMulti()&&o)AUTH.sb.rpc('duel_open',{p_duel:this.id,p_opp:o.uid}).then(r=>{if(r&&r.error)console.warn('duel_open',r.error.message)},()=>{});
  clearInterval(this.sendIv);this.sendIv=setInterval(()=>this.netTick(),this.tickMs());
  document.body.classList.add('induel');
  const sub=this.isMulti()?cfg.label+' · first to '+DUEL_TO:'Duel vs '+o.name+' · first to '+DUEL_TO;
  const tips=this.isMulti()?(cfg.ffa?['1v1v1 Free-For-All: last player standing wins the round. First to '+DUEL_TO+' wins!','Each player starts in a protected corner with jump stairs nearby.','Pick all 4 weapons at match start. Press M between rounds to swap.']:[cfg.label+': eliminate the enemy team to win each round. Friendly fire is off!','Stick with your team or flank from the corner jump stairs.','Pick all 4 weapons at match start. Press M between rounds to swap.']):['Duel: first to '+DUEL_TO+' kills wins.','You start in opposite corners, each behind a wall. Step out when the countdown ends.','You get '+DUEL_LOADOUT_TIME+' seconds to pick your 4 weapons. Between rounds, press M to change them.'];
  loading(m.name,sub,tips,1400,()=>{clearActors();buildMap(m);this.makeSpawns();applyQuality()},()=>{
   MATCH.mode='duel';MATCH.map=m;MATCH.state='duel';MATCH.score=0;MATCH.cash=0;MATCH.kills=0;MATCH.dmg=0;
   STRIKE.cd=0;if(STRIKE.active){scene.remove(STRIKE.active.g);STRIKE.active=null}bossSig='';$('boss').innerHTML='';
   if(this.isMulti()){this.rivals={};for(const p of this.players)if(p.uid!==AUTH.uid){const e=this.makeRival(p);p.rival=e;this.rivals[p.uid]=e}this.rival=this.opp&&this.opp.rival||null}
   else this.makeRival();
   if(this.lgPending===1){this.lgPending=0;MODE.cur='play';show('hud');if(!SETTINGS.touch)tryLock();this.startRound()}
   else{this.state='round';this.openLoadout(1)}
  });
 },
 /* spawns: opposite corners for 1v1/2v2/3v3 (teammates spread behind their corner wall), or 3 corners for 1v1v1 */
 CORNER:{torkham:[12,57]},
 buildCorner(sx,sz,s){
  const m=MAP,c=this.CORNER[m.id]||[m.bx-5,m.bz-5];
  let[x,z]=freeSpot(sx*c[0],sz*c[1],0,2.4);
  const wz=z-sz*3,wx=x-sx*2;
  solidBox(wx,0,wz,7.5,2.8,.5,0xb9b3a6).userData.kind='concrete';
  deco(BOXG,0x8f8a80,wx,.25,wz,7.7,.5,1.1);deco(BOXG,0xa39d92,wx,2.86,wz,7.6,.14,.6);
  for(const k of[-1,1])deco(BOXG,0x9a948a,wx+k*3.2,1.4,wz-sz*.32,.3,2.7,.16);
  solidBox(wx-sx*4.1,0,wz-sz*.1,1.1,1.05,1.1,0x7b6a4e);
  const dir=sz<0?'z+':'z-';
  let stX=Math.max(-m.bx+2.4,Math.min(m.bx-2.4,wx-sx*6.2)),stZ=Math.max(-m.bz+2.4,Math.min(m.bz-2.4,z-sz*2.2));
  for(const[ox,oz]of[[wx-sx*6.2,z-sz*2.2],[wx-sx*9.2,z-sz*2.2],[wx-sx*3.5,z-sz*5.5],[x-sx*6,z-sz*6.5]]){
   const cx=Math.max(-m.bx+2.4,Math.min(m.bx-2.4,ox)),cz=Math.max(-m.bz+2.4,Math.min(m.bz-2.4,oz));
   if(!inSolid(cx,cz-sz*3.5,2.2,4.5)&&!inSolid(cx,cz-sz*7,2.2,4.5)){stX=cx;stZ=cz;break}}
  jumpStairs(stX,stZ,dir,3.6,3.0);
  return pBlocked(x,z,0,2.4)?freeSpot(x,z,0,2.4):[x,z];
 },
 makeSpawns(){const m=MAP,sp={};
  if(this.isMulti()&&this.mCfg().ffa){
   sp.t0=this.buildCorner(-1,-1,-1);
   sp.t1=this.buildCorner(1,1,1);
   sp.t2=this.buildCorner(-1,1,1);
  }else{
   sp.host=this.buildCorner(-1,-1,-1);
   sp.guest=this.buildCorner(1,1,1);
   if(this.isMulti()){
    /* spread teammates cleanly behind each team's corner wall */
    for(const[k,base,sgn]of[['t0',sp.host,-1],['t1',sp.guest,1]]){
     const n=this.mCfg().perTeam,offs=n===2?[-1.4,1.4]:[-2.4,0,2.4];
     sp[k]=offs.map(dx=>{const tx=clamp(base[0]+dx,-m.bx+2,m.bx-2),tz=base[1];return pBlocked(tx,tz,0,2.4)?freeSpot(tx,tz,0,2.4):[tx,tz]});
    }
   }
  }
  this.sp=sp;this.spMap=m.id},
 spawnFor(role){if(!this.sp||this.spMap!==MAP.id)this.makeSpawns();return this.sp[role]},
 spawnForPlayer(p){
  if(!this.sp||this.spMap!==MAP.id)this.makeSpawns();
  if(this.mCfg().ffa)return this.sp['t'+p.team]||this.sp.t0;
  const list=this.players.filter(x=>x.team===p.team),slot=Math.max(0,list.indexOf(p));
  const arr=this.sp['t'+p.team];return(arr&&arr[slot])||(p.team===0?this.sp.host:this.sp.guest);
 },
 startRound(cdSec){
  for(const p of PPROJ)scene.remove(p.g);PPROJ.length=0;
  for(const p of RPROJ)scene.remove(p.g);RPROJ.length=0;
  for(const f of FIRES)disposeFire(f);FIRES.length=0;
  this.round++;this.dead=false;this.specUid=null;this.lastAttacker=null;this.accs={};
  let x,z,faceNorth;
  if(this.isMulti()){
   const meP=this.playerByUid(AUTH.uid);
   [x,z]=this.spawnForPlayer(meP);faceNorth=z<0;
   resetPlayer(x,z,faceNorth);this.lockAt=[x,z];
   for(const p of this.players){p.alive=!p.left;p.hp=p.left?0:150;p.sbuf=[];p.predKill=0;p.hitT=0;
    if(p.rival){const r=p.rival;r.alive=!p.left;r.g.visible=!p.left;r.burn=0;r.inFireT=0;r.fireTick=0;r.burnTick=0;r.hp=150;const[ox,oz]=this.spawnForPlayer(p);r.g.position.set(ox,0,oz);r.tgt=null}}
  }else{
   [x,z]=this.spawnFor(this.role);resetPlayer(x,z,this.role==='host');this.lockAt=[x,z];
   const r=this.rival;if(r){r.alive=true;r.g.visible=true;r.burn=0;r.inFireT=0;r.fireTick=0;r.burnTick=0;r.hp=150;const[ox,oz]=this.spawnFor(this.role==='host'?'guest':'host');r.g.position.set(ox,0,oz);r.tgt=null}
  }
  this.state='count';this.acc=null;this.bucket=170;this.sbuf=[];this.predKill=0;this.hitT=0;mouseL=mouseR=false;P.adsK=0;$('scope').classList.remove('on');
  this.sendLoadout();hudHp();hudAmmo();this.hud();
  /* dynamic sky: Match Point (red) & Sudden Death (black-red pitch) */
  let sA=this.my,sB=this.their;
  if(this.isMulti()&&this.mCfg().ffa){const sc=this.scores.slice().sort((a,b)=>b-a);sA=sc[0]||0;sB=sc[1]||0}
  const mp=sA===DUEL_TO-1||sB===DUEL_TO-1,sd=sA===DUEL_TO-1&&sB===DUEL_TO-1;
  if(window.SKY_FX&&MAP)SKY_FX.forDuel(sA,sB,DUEL_TO,MAP.id);
  const sub=this.isMulti()?(this.mCfg().ffa?this.players.map((p,i)=>p.name+' '+(this.scores[i]||0)).join(' · '):'Your Team '+this.my+' · Enemy Team '+this.their+' · first to '+DUEL_TO):'You '+this.my+' · '+this.opp.name+' '+this.their+' · first to '+DUEL_TO;
  bigMsg(sd?'Sudden Death':mp?'Match Point':'Round '+this.round,sub);SFX.wave();
  /* round 1 follows the weapon pick screen: short 3 s countdown. Every later round: 7.5 s, and M opens the weapon menu */
  const dur=cdSec||DUEL_COUNT,canSwap=dur>DUEL_COUNT,end=performance.now()+dur*1000,seq=this.round;
  this.countEnd=end;this.canSwap=canSwap;document.body.classList.toggle('dswap',canSwap);
  const keyM=SETTINGS.touch?'tap Weapons':'press M';let lastSec=-1;
  const tick=()=>{if(!this.active||this.state!=='count'||this.round!==seq)return;
   const ms=end-performance.now();
   if(ms>0){const sec=Math.ceil(ms/1000);
    $('hWave').textContent=canSwap?'Round starts in '+(ms/1000).toFixed(1)+' · '+keyM+' to change weapons':'Starting in '+sec;
    if(sec!==lastSec){if(!canSwap||sec<=3)SFX.click();lastSec=sec}
    if(this.menuOpen)this.menuTick(ms,dur);
    this.later(tick,canSwap?100:Math.min(1000,ms%1000||1000));return}
   if(this.menuOpen)this.closeMenu(true);
   this.canSwap=false;document.body.classList.remove('dswap');
   this.state='fight';this.lockAt=null;this.roundEnd=performance.now()+DUEL_ROUND_TIME*1000;this.toSent=false;feed('Fight!');SFX.siren();this.hud()};
  tick();
 },
 onMultiKill(p,m){
  if(!p||!p.alive)return;
  p.alive=false;p.hp=0;
  if(p.rival){spark(p.rival.g.position.clone().setY(1.2),0x50e0ff,8);p.rival.alive=false;p.rival.g.visible=false;p.rival.hp=0}
  const killer=m.killer?this.playerByUid(m.killer):null;
  if(m.killer===AUTH.uid){MATCH.kills++;if(p.predKill!==this.round){SFX.kill();hitmark(!!m.hd,true)}}
  feed((killer?killer.name:'Someone')+' eliminated '+p.name+(m.hd?' (HS)':''));
  this.hud();
  if(this.role==='host')this.checkMultiRoundEnd();
 },
 checkMultiRoundEnd(){
  if(this.state!=='fight'||!this.isMulti())return;
  const aliveTeams=new Set();
  for(const p of this.players)if(p.alive&&!p.left)aliveTeams.add(p.team);
  if(aliveTeams.size<=1){
   const w=aliveTeams.size===1?[...aliveTeams][0]:-1;
   this.tx({t:'rw',r:this.round,w,why:''},true);
   this.multiRoundOver(w,'');
  }
 },
 multiRoundOver(winTeam,why){
  if(this.state!=='fight')return;
  this.state='round';this.dead=false;const tm=why==='time'?'Time up · ':'';
  if(winTeam==='draw'||winTeam<0){
   bigMsg('Time up · draw','No point this round');this.hud();this.queueLoadout('Round '+this.round+' · Draw',true);return;
  }
  this.scores[winTeam]=(this.scores[winTeam]||0)+1;
  const iWon=winTeam===this.myTeam;
  if(!this.mCfg().ffa){this.my=this.scores[this.myTeam]||0;this.their=this.scores[1-this.myTeam]||0}
  else{this.my=this.scores[this.myTeam]||0;this.their=Math.max(...this.scores.filter((_,i)=>i!==this.myTeam))}
  const wName=this.mCfg().ffa?(iWon?'You':(this.players[winTeam]?this.players[winTeam].name:'Player '+(winTeam+1))):(iWon?'Your Team':'Enemy Team');
  const sub=this.mCfg().ffa?this.players.map((p,i)=>p.name+' '+(this.scores[i]||0)).join(' · '):'Your Team '+this.my+' · Enemy Team '+this.their;
  SFX.wave();bigMsg(tm+wName+' took the round',sub);
  this.hud();
  if(this.scores[winTeam]>=DUEL_TO){this.later(()=>this.finish(iWon,'',winTeam),1600);return}
  this.queueLoadout(tm+wName+' took Round '+this.round,false);
 },
 multiTimeUp(w){if(this.state!=='fight')return;this.multiRoundOver(w,'time')},
 roundOver(iWon,head,why){
  if(this.state!=='fight')return;this.state='round';const tm=why==='time'?'Time up · ':'';let banner='';
  if(iWon){this.my++;if(!tm){MATCH.kills++;if(this.predKill!==this.round){SFX.kill();hitmark(!!head,true)}const r=this.rival;if(r){spark(r.g.position.clone().setY(1.2),0x50e0ff,8);r.alive=false;r.g.visible=false;r.hp=0}}else SFX.wave();
   banner=tm+'You took Round '+this.round+(head?' · headshot':'');
   bigMsg(tm+'You took the round'+(head?' · headshot':''),'You '+this.my+' · '+this.opp.name+' '+this.their)}
  else{this.their++;this.lockAt=[P.pos.x,P.pos.z];
   banner=tm+this.opp.name+' took Round '+this.round;
   bigMsg(tm+this.opp.name+' took the round','You '+this.my+' · '+this.opp.name+' '+this.their)}
  this.hud();
  if(this.my>=DUEL_TO||this.their>=DUEL_TO){this.later(()=>this.finish(this.my>=DUEL_TO),1600);return}
  this.queueLoadout(banner,false);
 },
 /* round clock ran out: more health wins the round, equal health is a draw (the host decides) */
 timeUp(res){if(this.state!=='fight')return;
  if(res==='draw'){this.state='round';bigMsg('Time up · draw','No point this round');this.hud();this.queueLoadout('Round '+this.round+' · Time up (draw)',true);return}
  this.roundOver(res,false,'time')},
 /* ---------- between rounds: short pause, then the next round starts with your current weapons (M changes them) ---------- */
 queueLoadout(banner,isDraw){
  this.lseq=(this.lseq||0)+1;const seq=this.lseq;
  this.drawNext=!!isDraw;this.myReady=false;this.lgSent=false;this.lastBanner=banner||'';
  this.later(()=>{if(!this.active||this.state!=='round'||this.lseq!==seq)return;
   if(this.role==='host')this.endLoadout(seq);
   /* the host starts the round; if its message is lost the guest starts on its own a moment later */
   else this.later(()=>{if(this.active&&this.state==='round'&&this.lseq===seq)this.finishLoadout(seq)},1500)},DUEL_ROUND_PAUSE*1000);
 },
 /* ---------- start of the match: 15 s to pick all 4 weapons. Picking your last one makes you ready;
    when both players are ready the clock drops to 2 s. There is no Lock in button. ---------- */
 openLoadout(seq){
  if(!this.active||this.state!=='round'||this.lseq!==seq)return;
  this.state='loadout';this.lgSent=false;this.myReady=false;this.pickMode='start';this.pickSlot='pri';this.picked={pri:false,sec:false,mel:false,utl:false};this.pickMsg='';
  mouseL=mouseR=false;TOUCH.fire=TOUCH.aim=TOUCH.crouch=TOUCH.sprint=false;TOUCH.mx=TOUCH.my=0;
  P.adsK=0;$('scope').classList.remove('on');$('slideFx').style.opacity=0;$('dmg').style.opacity=0;
  for(const k in VM)VM[k].visible=false;
  MODE.cur='dpick';show('dpick');
  try{document.exitPointerLock()}catch(e){}
  this.pickDur=DUEL_LOADOUT_TIME;this.pickEnd=performance.now()+DUEL_LOADOUT_TIME*1000;
  const nextR=this.drawNext?this.round:this.round+1;
  const mName=(MATCH.map&&MATCH.map.name)||((MAPS.find(x=>x.id===this.map)||MAPS[0]).name);
  this.fillPickHead('Map: '+mName+' · Round '+nextR,this.lastBanner);
  this.renderLoadout();
  let lastSec=-1;
  const tick=()=>{
   if(!this.active||this.state!=='loadout'||this.lseq!==seq)return;
   const ms=this.pickEnd-performance.now(),left=Math.max(0,Math.ceil(ms/1000));
   this.menuTick(ms,this.pickDur);
   if(left!==lastSec){if(lastSec!==-1&&left>0&&left<=3)SFX.click();lastSec=left;if(this.role==='host')this.tx({t:'pt',s:seq,ms:Math.max(0,Math.round(ms))},true)}
   if(ms<=0){
    if(this.role==='host')this.endLoadout(seq);
    else this.later(()=>{if(this.active&&this.state==='loadout'&&this.lseq===seq)this.finishLoadout(seq)},3000);
    return;
   }
   this.later(tick,100);
  };
  tick();
  this.maybeEndLoadout();
 },
 fillPickHead(title,res){
  this.renderSidesHtml('dpMe','dpOp');
  $('dpMyN').textContent=this.my;$('dpOpN').textContent=this.their;
  $('dpRes').textContent=res||'';$('dpTitle').textContent=title;
 },
 menuTick(ms,dur){const left=Math.max(0,Math.ceil(ms/1000));
  $('dpTime').textContent=left+'s';$('dpTime').classList.toggle('low',left<=3&&left>0);
  $('dpBar').style.width=Math.max(0,Math.min(100,ms/(dur*10)))+'%'},
 renderLoadout(){
  const s=AUTH.save||{owned:['ar','pistol','fists','grenade'],cash:0},U=window.GUNUI,ico=id=>U?U.icon(id):'';
  const slot=this.pickSlot||'pri',pk=this.picked||{};
  $('dpCash').textContent=money(s.cash);
  for(const k of PICK_SLOTS){const b=$('dpSlot_'+k),im=$('dpImg_'+k);if(!b)continue;b.classList.toggle('on',slot===k);b.classList.toggle('got',!!pk[k]);
   if(pk[k]){im.src=ico(loadout[k]);im.hidden=false}else im.hidden=true}

  const list=WEAPONS.filter(w=>w.slot===slot);
  const owned=list.filter(w=>s.owned.includes(w.id)),locked=list.filter(w=>!s.owned.includes(w.id));
  const rndSvg=U?U.RAND_SVG:'',lkSvg=U?U.LOCK_SVG:'';
  let html='<button type="button" class="dptile rnd" data-rnd="1">'+rndSvg+'<span class="dpnm">Random</span></button>';
  html+=owned.map(w=>{
   const eq=loadout[slot]===w.id&&pk[slot];
   return '<button type="button" class="dptile'+(eq?' eq':'')+'" data-w="'+w.id+'"><img alt="" src="'+ico(w.id)+'"><span class="dpnm">'+esc(w.name)+'</span></button>';
  }).join('');
  html+=locked.map(w=>{
   const can=(s.cash||0)>=w.price;
   return '<button type="button" class="dptile lk'+(can?' can':'')+'" data-buy="'+w.id+'"><span class="dplk">'+lkSvg+money(w.price)+'</span><img alt="" src="'+ico(w.id)+'"><span class="dpnm">'+esc(w.name)+'</span></button>';
  }).join('');
  $('dpGrid').innerHTML=html;

  $('dpGuns').textContent=PICK_SLOTS.map(k=>W(loadout[k]).name).join(' + ');
  const rb=$('dpReady');rb.hidden=this.pickMode!=='menu';rb.textContent=SETTINGS.touch?'Done':'Done (M)';
  this.renderLoadoutHint();
 },
 renderLoadoutHint(){
  const slot=this.pickSlot||'pri';
  const base=this.pickMsg||('Pick your '+PICK_NAMES[slot]+(slot==='pri'?' (or unlock a locked one with cash)':''));
  if(this.pickMode==='menu'){$('dpHint').textContent=this.pickMsg||(SETTINGS.touch?'Tap a slot to change it. Tap Done':'Pick a slot to change it. Press M')+' to go back. Not changing keeps your weapons.';return}
  if(this.isMulti()){
   const active=this.players.filter(p=>!p.left),readyN=active.filter(p=>p.uid===AUTH.uid?this.myReady:p.readySeq===this.lseq).length;
   $('dpHint').textContent=this.myReady?(readyN>=active.length?'All ready · starting…':'Ready · '+readyN+'/'+active.length+' players ready…'):(readyN>0?readyN+'/'+active.length+' ready · '+base:base);
   return;
  }
  const opR=this.oppReadySeq===this.lseq,opN=this.opp?this.opp.name:'Opponent';
  $('dpHint').textContent=this.myReady?(opR?'Both ready · starting…':'Ready · waiting for '+opN+'…'):(opR?opN+' is ready · '+base:base);
 },
 setPickSlot(slot){
  if(!this.pickOpen()||!PICK_SLOTS.includes(slot))return;
  this.pickSlot=slot;this.pickMsg='';this.renderLoadout();
 },
 pickOpen(){return this.active&&(this.state==='loadout'||(this.menuOpen&&this.state==='count'))},
 applyPick(w){
  if(!w)return;
  loadout[w.slot]=w.id;this.me[w.slot]=w.id;
  if(!this.picked)this.picked={};
  this.picked[w.slot]=true;
  if(this.pickMode==='menu')this.menuDirty=true;
  else{
   /* move on to the next empty slot; picking the last one makes you ready */
   const next=PICK_SLOTS.find(k=>!this.picked[k]);
   if(next)this.pickSlot=next;
   else if(!this.myReady){this.myReady=true;this.tx({t:'lr',s:this.lseq,on:1},true);this.maybeEndLoadout()}
  }
  this.sendLoadout();this.renderLoadout();
 },
 pickGun(id){
  if(!this.pickOpen())return;
  const w=WEAPONS.find(x=>x.id===id),s=AUTH.save;
  if(!w||!s||!s.owned.includes(w.id))return;
  this.pickMsg='';this.applyPick(w);
 },
 pickRandom(){
  if(!this.pickOpen())return;
  const s=AUTH.save,slot=this.pickSlot||'pri';if(!s)return;
  const pool=WEAPONS.filter(w=>w.slot===slot&&s.owned.includes(w.id));
  if(!pool.length)return;
  const cur=loadout[slot],others=pool.filter(w=>w.id!==cur);
  const w=pick(others.length?others:pool);
  this.pickMsg='Random: '+w.name;this.applyPick(w);
 },
 buyInDuel(id){
  if(!this.pickOpen())return;
  const w=WEAPONS.find(x=>x.id===id),s=AUTH.save;if(!w||!s)return;
  if(s.owned.includes(w.id)){this.applyPick(w);return}
  if((s.cash||0)<w.price){SFX.empty();this.pickMsg='Need $'+w.price+' to unlock '+w.name+' (you have $'+(s.cash||0)+')';this.renderLoadoutHint();return}
  s.cash-=w.price;s.owned.push(w.id);s[w.slot]=w.id;AUTH.persist();
  if(window.UISFX)UISFX.play('buy');else SFX.pick();
  this.pickMsg='Unlocked '+w.name+' (-$'+w.price+')';
  this.applyPick(w);
 },
 sendLoadout(){this.tx({t:'ld',pri:loadout.pri,sec:loadout.sec,mel:loadout.mel,utl:loadout.utl},true)},
 /* both ready: the clock drops to 2 s (never adds time) */
 maybeEndLoadout(){
  if(this.state!=='loadout'||!this.myReady)return;
  const allReady=this.isMulti()?this.players.filter(p=>!p.left).every(p=>p.uid===AUTH.uid?this.myReady:p.readySeq===this.lseq):(this.oppReadySeq===this.lseq);
  if(allReady){const t=performance.now()+DUEL_READY_TIME*1000;if(this.pickEnd>t)this.pickEnd=t;this.renderLoadoutHint()}
 },
 endLoadout(seq){
  if(this.lgSent||this.lseq!==seq)return;
  this.lgSent=true;this.tx({t:'lg',s:seq},true);this.finishLoadout(seq);
 },
 saveLoadout(){const s=AUTH.save;if(!s)return;let ch=false;
  for(const k of PICK_SLOTS)if(s[k]!==loadout[k]&&s.owned.includes(loadout[k])){s[k]=loadout[k];ch=true}
  if(ch)AUTH.persist()},
 finishLoadout(seq){
  if(!this.active||(this.state!=='loadout'&&this.state!=='round')||seq!==this.lseq)return;
  const first=this.state==='loadout';
  this.saveLoadout();this.pickMode=null;
  if(this.drawNext){this.drawNext=false;this.round--}
  MODE.cur='play';show('hud');if(first&&!SETTINGS.touch)tryLock();
  this.startRound(first?DUEL_COUNT:DUEL_BETWEEN);
 },
 /* ---------- M menu: change weapons during the 7.5 s before a round ---------- */
 toggleMenu(){if(this.menuOpen)this.closeMenu();else this.openMenu()},
 openMenu(){
  if(!this.active||this.state!=='count'||!this.canSwap||this.menuOpen)return;
  this.menuOpen=true;this.menuDirty=false;this.pickMode='menu';this.pickSlot='pri';this.picked={pri:true,sec:true,mel:true,utl:true};this.pickMsg='';
  this.camSave={p:rig.position.clone(),r:rig.rotation.clone(),x:pitchO.rotation.x};
  mouseL=mouseR=false;TOUCH.fire=TOUCH.aim=false;TOUCH.mx=TOUCH.my=0;
  MODE.cur='dpick';show('dpick');
  try{document.exitPointerLock()}catch(e){}
  this.fillPickHead('Change weapons · Round '+this.round,'');
  this.menuTick(this.countEnd-performance.now(),DUEL_BETWEEN);
  this.renderLoadout();
 },
 closeMenu(auto){
  if(!this.menuOpen)return;this.menuOpen=false;this.pickMode=null;
  const c=this.camSave;if(c){rig.position.copy(c.p);rig.rotation.copy(c.r);pitchO.rotation.x=c.x}
  if(this.menuDirty){this.menuDirty=false;this.saveLoadout();
   /* new weapons: fresh ammo and start on the Primary, same spot and facing */
   const rr=rig.rotation.y,px=pitchO.rotation.x,L=this.lockAt;resetPlayer(L?L[0]:P.pos.x,L?L[1]:P.pos.z,false);rig.rotation.y=rr;pitchO.rotation.x=px;
   if(L){L[0]=P.pos.x;L[1]=P.pos.z}hudHp();hudAmmo()}
  this.menuClosedAt=performance.now();
  MODE.cur='play';show('hud');if(!SETTINGS.touch){if(!auto)tryLock();else if(!locked)feed('Click to aim')}
 },
 checkClock(){if(this.state!=='fight'||this.role!=='host'||this.toSent||performance.now()<this.roundEnd)return;this.toSent=true;
  if(this.isMulti()){
   const cfg=this.mCfg(),sums={};
   for(const p of this.players){if(p.left)continue;const hp=p.uid===AUTH.uid?(this.dead?0:Math.ceil(P.hp)):(p.alive?Math.ceil(p.hp||0):0);
    if(!sums[p.team])sums[p.team]={alive:0,hp:0};if(hp>0){sums[p.team].alive++;sums[p.team].hp+=hp}}
   let bestT='draw',bestA=-1,bestH=-1,tie=false;
   for(const k in sums){const t=+k,s=sums[k];if(s.alive>bestA||(s.alive===bestA&&s.hp>bestH)){bestT=t;bestA=s.alive;bestH=s.hp;tie=false}else if(s.alive===bestA&&s.hp===bestH)tie=true}
   const w=tie?'draw':bestT;
   this.tx({t:'to',r:this.round,w},true);this.multiTimeUp(w);return;
  }
  const mine=Math.ceil(P.hp),theirs=this.rival?Math.ceil(this.rival.hp):150,w=mine===theirs?'draw':mine>theirs?'host':'guest';
  this.tx({t:'to',r:this.round,w},true);this.timeUp(w==='draw'?'draw':w==='host')},
 iDied(head){if(this.state!=='fight'||this.dead)return;
  if(this.isMulti()){
   this.dead=true;this.lockAt=[P.pos.x,P.pos.z];
   const meP=this.playerByUid(AUTH.uid);if(meP){meP.alive=false;meP.hp=0}
   for(const k in VM)VM[k].visible=false;
   this.tx({t:'k',r:this.round,killer:this.lastAttacker||'',hd:head?1:0},true);
   bigMsg('Eliminated','Waiting for round to finish…');this.hud();
   if(this.role==='host')this.checkMultiRoundEnd();
   return;
  }
  this.tx({t:'k',r:this.round,hd:head?1:0},true);this.roundOver(false)},
 finish(won,why,winTeam){
  if(this.state==='done')return;this.state='done';clearInterval(this.sendIv);
  if(!this.isMulti())this.report(won?'win':'loss');
  this.tx({t:'q'},true);
  let msg,res;
  if(this.isMulti()){
   const cfg=this.mCfg();
   if(cfg.ffa){
    const wP=this.players[winTeam];
    msg=why==='left'?'Other players left the '+cfg.label+' match. You win!':(won?'You won the '+cfg.label+' Free-For-All!':(wP?wP.name:'A rival')+' won the '+cfg.label+' Free-For-All.');
    res='<div class="dres multi">'+this.players.map((p,i)=>'<div class="dres-row'+(i===winTeam?' win':'')+'">'+chip(p.name,p.dev,this.sideClass(p))+'<b>'+(this.scores[i]||0)+'</b></div>').join('')+'</div>';
   }else{
    const sc=this.my+' to '+this.their;
    msg=why==='left'?'Enemy team left the '+cfg.label+' match. Your team wins '+sc+'!':(won?'Your team won '+cfg.label+' ('+sc+')!':'Enemy team won '+cfg.label+' ('+this.their+' to '+this.my+').');
    const mine=this.players.filter(p=>p.team===this.myTeam),theirs=this.players.filter(p=>p.team!==this.myTeam);
    res='<div class="dres multi"><div class="dres-row'+(won?' win':'')+'">'+mine.map(p=>chip(p.name,p.dev,'me')).join('')+'<b>'+this.my+'</b></div><span>-</span><div class="dres-row'+(!won?' win':'')+'"><b>'+this.their+'</b>'+theirs.map(p=>chip(p.name,p.dev,'op')).join('')+'</div></div>';
   }
  }else{
   const o=this.opp?this.opp.name:'Rival',sc=this.my+' to '+this.their;
   msg=why==='left'?o+' left the duel. You win '+sc+'.':(won?'You beat '+o+' '+sc+'.':o+' won '+this.their+' to '+this.my+'.')+' Duel results show on the Duels tab of the leaderboard.';
   res='<div class="dres">'+chip(AUTH.name,MY_DEV(),'me')+'<b>'+this.my+'</b><span>-</span><b>'+this.their+'</b>'+chip(o,this.opp?this.opp.dev:'pc','op')+'</div>';
  }
  this.later(()=>{this.teardown();endScreen(won?'Victory':'Defeat',msg,'Duel again',false);$('oDuel').innerHTML=res;$('oDuel').hidden=false;$('oStats').hidden=true;$('over').classList.remove('won','lost');$('over').classList.toggle('dwin',won);$('over').classList.toggle('dlose',!won);DUEL.lastEnded=true},why==='left'?200:400);
 },
 /* 2v2 / 3v3 / 1v1v1: once I am out, the camera follows a teammate who is still alive (or anyone still alive) until the round ends */
 spectate(dt){const alive=this.players.filter(p=>p.uid!==AUTH.uid&&p.alive&&!p.left&&p.rival&&p.rival.g.visible);if(!alive.length)return;
  for(const k in VM)VM[k].visible=false;
  const t=alive.find(p=>this.isAlly(p))||alive[0],e=t.rival,yw=e.yaw-Math.PI,g=e.g.position;
  if(this.specUid!==t.uid){this.specUid=t.uid;feed('Watching '+t.name)}
  const tx=g.x+Math.sin(yw)*3.2,tz=g.z+Math.cos(yw)*3.2,k=Math.min(1,dt*8);
  rig.position.x+=(tx-rig.position.x)*k;rig.position.y+=(g.y+2.6-rig.position.y)*k;rig.position.z+=(tz-rig.position.z)*k;
  rig.rotation.y=this.lerpYaw(rig.rotation.y,yw,k);pitchO.rotation.x=-.32},
 peerLeft(uid){
  const p=this.playerByUid(uid);if(!p||p.left)return;p.left=true;p.alive=false;p.hp=0;this.meshClose(uid);this.meshVia();
  if(p.rival){p.rival.alive=false;scene.remove(p.rival.g);const i=ENEMIES.indexOf(p.rival);if(i>=0)ENEMIES.splice(i,1);delete this.rivals[uid];p.rival=null;rebuildTargets()}
  if(this.voting){this.voteAbort(p.name+' left before the match started.');return}
  if(!this.active||this.state==='done'||this.scores.some(x=>x>=DUEL_TO))return;
  feed(p.name+' left the match');
  /* if host left, lowest remaining UID takes over host duties seamlessly */
  const rem=this.players.filter(x=>!x.left);
  if(rem.length&&rem[0].uid===AUTH.uid)this.role='host';
  const teamsLeft=new Set(rem.map(x=>x.team));
  if(teamsLeft.size<=1){this.finish(teamsLeft.has(this.myTeam),'left',this.myTeam);return}
  this.hud();
  if(this.state==='fight'&&this.role==='host')this.checkMultiRoundEnd();
  if(this.state==='loadout')this.maybeEndLoadout();
 },
 oppLeftSoon(){this.later(()=>{if(this.active&&this.state!=='done'&&performance.now()-this.lastRx>4000)this.oppLeft()},4500)},
 oppLeft(){if(this.voting){this.voteAbort((this.opp?this.opp.name:'Your opponent')+' left before the match started.');return}if(!this.active||this.state==='done'||this.my>=DUEL_TO||this.their>=DUEL_TO)return;this.finish(true,'left')},
 quit(){ // leaving early counts as a loss
  if(!this.active)return;if(this.state!=='done'){this.state='done';this.tx({t:'q'},true);if(!this.isMulti())this.report('loss')}this.teardown()},
 report(res){if(this.reported||!this.id)return;this.reported=true;
  const args={p_duel:this.id,p_result:res,p_my:Math.min(this.my,DUEL_TO),p_their:Math.min(this.their,DUEL_TO)};
  AUTH.sb.rpc('record_duel',args).then(r=>{if(r&&r.error)console.warn('record_duel',r.error.message);LB_ROWS=null},e=>console.warn(e))},
 /* closing the tab mid-duel still tells the server you gave up */
 beacon(){if(!this.active||this.reported||!this.id||this.state==='done')return;this.reported=true;this.tx({t:'q'},true);if(this.isMulti())return;
  try{const tok=AUTH._session&&AUTH._session.access_token||this._tok;if(!tok)return;
   fetch(SUPABASE_URL+'/rest/v1/rpc/record_duel',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({p_duel:this.id,p_result:'loss',p_my:this.my,p_their:this.their})})}catch(e){}},
 teardown(){this.active=false;CHAT.close(true);clearInterval(this.sendIv);this.sendIv=null;for(const t of this.timers)clearTimeout(t);this.timers=[];
  if(this.net&&this.net.pc)try{this.net.pc.close()}catch(e){}if(this.net&&this.net.peers)for(const k in this.net.peers)this.meshClose(k);this.net=null;this._esig=[];this.closeRoom();this.leaveLobby();
  for(const k in this.rivals){const r=this.rivals[k];if(r){r.alive=false;scene.remove(r.g);const i=ENEMIES.indexOf(r);if(i>=0)ENEMIES.splice(i,1)}}
  this.rivals={};this.players=[];this.accs={};this.dead=false;this.lastAttacker=null;this.expectedUids=null;this.roomSeen=false;this.earlyVotes={};this.invited=new Set();
  if(this.rival){this.rival.alive=false;scene.remove(this.rival.g);const i=ENEMIES.indexOf(this.rival);if(i>=0)ENEMIES.splice(i,1);this.rival=null}
  rebuildTargets();
  for(const p of RPROJ)scene.remove(p.g);RPROJ.length=0;
  for(const f of FIRES)disposeFire(f);FIRES.length=0;
  const db=$('dbar');if(db){db.classList.remove('ffa');db.dataset.who=''}
  document.body.classList.remove('induel','dswap');this.menuOpen=false;this.canSwap=false;this.pickMode=null;this.voting=false;this.myReady=false;this.oppReadySeq=0;this.drawNext=false;this.lgSent=false;MATCH.mode='waves';if(MATCH.state==='duel')MATCH.state='done';this.opp=null;this.rs=null;this.lockAt=null;$('boss').innerHTML='';bossSig=''},
 closeRoom(){if(this.room){const c=this.room;this.room=null;try{c.untrack()}catch(e){}AUTH.sb.removeChannel(c)}},
 cleanup(){CHAT.clear();for(const t of this.timers)clearTimeout(t);this.timers=[];if(this.net&&this.net.peers)for(const k in this.net.peers)this.meshClose(k);this._esig=[];this.closeRoom();this.leaveLobby();this.opp=null;this.players=[];this.rivals={};this.expectedUids=null;this.roomSeen=false;this.earlyVotes={};this.invited=new Set();this.net=null;this.id=null},
 cancel(keepMsg){this.cleanup();this.searching(false);$('dRoom').textContent='';if(!keepMsg)this.status('')},
 later(f,ms){const t=setTimeout(()=>{this.timers=this.timers.filter(x=>x!==t);f()},ms);this.timers.push(t);return t},

 /* ---------- the rival(s) on my screen ---------- */
 makeRival(p){
  const o=p||this.opp,ally=p?this.isAlly(p):false;
  const e=makeEnemy('rival',0,0);e.remote=true;e.ally=ally;e.uid=o?o.uid:'';e.team=p?p.team:1;e._p=p||null;
  e.hp=e.max=150;e.T=Object.assign({},ETYPE.rival,{name:o?o.name:'Rival'});
  e.gun=gunIn(e.arms[1],.7);e.arms[1].rotation.x=-1.45;e.arms[0].rotation.x=-1.2;e.arms[0].rotation.z=-.45;
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='600 32px Rubik,sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.8)';
  const label=(ally?'[ALLY] ':'')+(o?o.name:'Rival');
  x.strokeText(label,128,44);x.fillStyle=ally?'#58d4ff':(p&&this.mCfg().ffa&&this.sideClass(p)==='p3'?'#d8a6ff':'#ffd27a');x.fillText(label,128,44);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));tag.scale.set(1.7,.42,1);tag.position.y=2.45;tag.renderOrder=5;e.g.add(tag);
  if(!p)this.rival=e;return e},
 /* each rival's health comes from their own updates; an update from an older round never counts */
 syncHp(e,s,p){e=e||this.rival;s=s||(e&&e._rs)||this.rs;if(!e||!s||s.hp===undefined)return;
  const ht=p?(p.hitT||0):(this.hitT||0),pk=p?(p.predKill||0):this.predKill;
  if(s.r===this.round){if(this.state==='fight'&&performance.now()-ht<this.confirmMs())e.hp=Math.min(e.hp,s.hp);else e.hp=s.hp;
   if(pk===this.round&&e.hp>0&&performance.now()-ht>=this.confirmMs()){if(p)p.predKill=0;else this.predKill=0}}
  else if(s.r<this.round&&this.state!=='round'&&this.state!=='loadout')e.hp=150;
  if(p)p.hp=e.hp},
 lerpYaw(a,b,k){let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*k},
 onState(m,p){
  if(this.isMulti()){
   if(!p)return;
   if(typeof m.q==='number'){if(p.lq!==undefined&&m.q<=p.lq)return;p.lq=m.q}
   if(m.lp&&WEAPONS.some(w=>w.id===m.lp&&w.slot==='pri'))p.pri=m.lp;
   if(m.ls&&WEAPONS.some(w=>w.id===m.ls&&w.slot==='sec'))p.sec=m.ls;
   if(m.lm&&WEAPONS.some(w=>w.id===m.lm&&w.slot==='mel'))p.mel=m.lm;
   if(m.lu&&WEAPONS.some(w=>w.id===m.lu&&w.slot==='utl'))p.utl=m.lu;
   p.rs=m;if(p.rival)p.rival._rs=m;
   if(this.state!=='round'&&this.state!=='loadout'&&p.rival)this.syncHp(p.rival,m,p);
   if(m.r<this.round)return;const now=performance.now();if(typeof m.ts!=='number')m.ts=now;
   const off=now-m.ts;if(p.off===undefined||off<p.off)p.off=off;else p.off+=(off-p.off)*.004;
   p.jit+=(Math.min(off-p.off,400)-p.jit)*.06;
   const B=p.sbuf;if(B.length&&m.ts<=B[B.length-1].ts)return;B.push(m);if(B.length>40)B.shift();
   return;
  }
  if(typeof m.q==='number'){if(this.lq!==undefined&&m.q<=this.lq)return;this.lq=m.q}
  if(this.opp){if(m.lp&&WEAPONS.some(w=>w.id===m.lp&&w.slot==='pri'))this.opp.pri=m.lp;if(m.ls&&WEAPONS.some(w=>w.id===m.ls&&w.slot==='sec'))this.opp.sec=m.ls}
  this.rs=m;if(this.state!=='round'&&this.state!=='loadout')this.syncHp();
  if(m.r<this.round)return;const now=performance.now();if(typeof m.ts!=='number')m.ts=now;
  const off=now-m.ts;if(this.off===undefined||off<this.off)this.off=off;else this.off+=(off-this.off)*.004;
  this.jit+=(Math.min(off-this.off,400)-this.jit)*.06;
  const B=this.sbuf;if(B.length&&m.ts<=B[B.length-1].ts)return;B.push(m);if(B.length>40)B.shift()},
 viewDelay(p){const j=p?p.jit:this.jit;return clamp(this.tickMs()*1.25+j*2+8,45,320)},
 updRival(e,dt){
  const p=e._p,s=p?p.rs:this.rs;if(!s)return;this.syncHp(e,s,p);const g=e.g.position,B=p?p.sbuf:this.sbuf,off=p?(p.off||0):(this.off||0);
  let x=s.x,y=s.y,z=s.z,yw=s.yw;
  if(B.length){const rt=performance.now()-off-this.viewDelay(p);
   while(B.length>2&&B[1].ts<=rt)B.shift();
   const a=B[0],b=B[1];
   if(b&&a.ts<=rt&&rt<=b.ts){const k=(rt-a.ts)/((b.ts-a.ts)||1);x=a.x+(b.x-a.x)*k;y=a.y+(b.y-a.y)*k;z=a.z+(b.z-a.z)*k;yw=this.lerpYaw(a.yw,b.yw,k)}
   else if(rt<a.ts){x=a.x;y=a.y;z=a.z;yw=a.yw}
   else{const L=B[B.length-1],ex=clamp((rt-L.ts)/1000,0,.12);x=L.x+(L.vx||0)*ex;y=L.y;z=L.z+(L.vz||0)*ex;yw=L.yw}}
  const k=Math.min(1,dt*30);
  if(!e.tgt||Math.hypot(x-g.x,z-g.z)>8){g.set(x,y,z);e.yaw=yw+Math.PI}else{g.x+=(x-g.x)*k;g.y+=(y-g.y)*k;g.z+=(z-g.z)*k;e.yaw=this.lerpYaw(e.yaw,yw+Math.PI,k)}
  e.tgt=1;e.walk=Math.hypot(s.vx||0,s.vz||0);e.g.rotation.y=e.yaw;
  e.air=y>.05;
  animateLegs(e,dt);this.pose(e,s,dt);
  if(this.state==='fight'||this.state==='count'){const pk=p?(p.predKill||0):this.predKill;const dead=(p&&!p.alive)||(s.r===this.round&&s.hp<=0)||pk===this.round;e.g.visible=!dead}
 },
 /* Body poses on the rival, eased in and out so nothing snaps:
    slide = hips drop to the ground, torso leans back, both legs stretch forward along the floor (one higher), the gun stays
    level on you, dust kicks up behind; crouch = hips drop, one knee forward and one back, slight forward lean. */
 pose(e,s,dt){const k=Math.min(1,dt*12),sl=(e._sl=lerp(e._sl||0,s.sl?1:0,k)),cr=(e._cr=lerp(e._cr||0,s.c&&!s.sl?1:0,k));
  const b=e.body;b.scale.y=1;b.rotation.x=-.6*sl+.14*cr;b.position.z=.1*sl;b.position.y=-.45*sl-.26*cr;
  if(sl>.02||cr>.02){const L=e.legs;L[0].rotation.x=lerp(L[0].rotation.x,-.85,sl)-.62*cr;L[1].rotation.x=lerp(L[1].rotation.x,-.55,sl)+.5*cr}
  e.arms[1].rotation.x=-1.45-(s.pt||0)*.8+.6*sl-.14*cr;
  /* slide start: the slide sound (quieter far away) and a dust trail */
  if(s.sl&&!e._slOn){e._slOn=1;const d=e.g.position.distanceTo(P.pos);if(d<35&&MG){const v=MG.gain.value;MG.gain.value=v*clamp(1.2-d/35,.2,1);SFX.slide();MG.gain.value=v}}
  if(!s.sl)e._slOn=0;
  if(sl>.5&&e.g.visible){e._dust=(e._dust||0)-dt;if(e._dust<=0){e._dust=.06;slideDust(e.g.position)}}},
 /* ---------- my side: send state, shots, hits ---------- */
 netTick(){
  if(!this.net)return;if(this.active)this.checkClock();const now=performance.now();
  const hasRival=this.isMulti()?Object.keys(this.rivals).length>0:!!this.rival;
  if(!hasRival){if(now-(this._pg||0)>1000){this._pg=now;this.tx({t:'pg'})}}
  else if(this.state!=='done'){
   const w=cw(),hpNow=this.dead?0:Math.ceil(P.hp);
   this.tx({t:'s',q:++this.sq,ts:Math.round(now),r:this.round,x:+P.pos.x.toFixed(2),y:+P.pos.y.toFixed(2),z:+P.pos.z.toFixed(2),vx:+P.vel.x.toFixed(1),vz:+P.vel.z.toFixed(1),yw:+rig.rotation.y.toFixed(3),pt:+pitchO.rotation.x.toFixed(2),w:w.id,lp:loadout.pri,ls:loadout.sec,c:(P.slide>0||K[BINDS.crouch]||TOUCH.crouch)&&P.ground?1:0,sl:P.slide>0&&P.ground?1:0,hp:hpNow});
   if(this.isMulti()){
    for(const uid in this.accs){const a=this.accs[uid];if(a&&a.d>0&&now-a.t0>=(this.net.peers&&this.net.peers[uid]&&this.net.peers[uid].ok?30:110)){this.tx({t:'h',to:uid,r:this.round,d:Math.round(a.d*10)/10,hd:a.hd?1:0,w:a.w,x:+P.pos.x.toFixed(1),z:+P.pos.z.toFixed(1)},true);delete this.accs[uid]}}
   }else{
    const a=this.acc;if(a&&a.d>0&&now-a.t0>=(this.net.kind==='p2p'?30:110)){this.tx({t:'h',r:this.round,d:Math.round(a.d*10)/10,hd:a.hd?1:0,w:a.w,x:+P.pos.x.toFixed(1),z:+P.pos.z.toFixed(1)},true);this.acc=null}
   }
  }
  if(now-(this._pi||0)>(this.net.kind!=='relay'?1000:3000)){this._pi=now;const pt=this.isMulti()?this.players.find(p=>!p.left&&p.uid!==AUTH.uid):null;this.tx(pt?{t:'pi',n:Math.round(now),to:pt.uid}:{t:'pi',n:Math.round(now)})}
  if(this.isMulti()){if(this.active&&this.state!=='done')for(const p of this.players)if(p.uid!==AUTH.uid&&!p.left&&now-(p.lastRx||0)>18000)this.peerLeft(p.uid)}
  else if(now-this.lastRx>15000&&this.state!=='done')this.oppLeft();
  if(this.net&&(this.net.kind==='relay'||this.net.kind==='mesh'))this.flushRelay();
 },
 /* how long to trust my own hits before their side confirms: about two round trips, at least 1.2 s */
 confirmMs(){return Math.max(1200,(this.rtt||300)*2.5)},
 outHit(e,d,head){if(this.state!=='fight'||this.dead||!(d>0)||e.ally)return;dmgNum(e,d,head);e.hurt=.1;
  const p=e._p,now=performance.now();
  if(p)p.hitT=now;else this.hitT=now;
  e.hp=Math.max(0,e.hp-d);if(p)p.hp=e.hp;
  const pk=p?(p.predKill||0):this.predKill;
  if(e.hp<=0&&pk!==this.round){if(p)p.predKill=this.round;else this.predKill=this.round;SFX.kill();hitmark(!!head,true);spark(e.g.position.clone().setY(1.2),0x50e0ff,8);e.g.visible=false}
  this.hud();
  if(this.isMulti()&&e.uid){const a=this.accs[e.uid]||(this.accs[e.uid]={d:0,hd:false,w:this._w||cw().id,t0:now});a.d+=d;a.hd=a.hd||!!head}
  else{const a=this.acc||(this.acc={d:0,hd:false,w:this._w||cw().id,t0:now});a.d+=d;a.hd=a.hd||!!head}},
 inHit(m,p){
  if(this.state!=='fight'||this.dead||m.r!==this.round||!(m.d>0))return;
  if(this.isMulti()){if(m.to&&m.to!==AUTH.uid)return;if(!p||this.isAlly(p))return}
  const o=this.isMulti()?p:this.opp;if(!o)return;
  const okW=!m.w||[o.pri,o.sec,o.mel||'fists',o.utl||'grenade'].includes(m.w);if(!okW)return;
  const now=performance.now()/1000;this.bucket=Math.min(170,this.bucket+(now-(this.bucketT||now))*220);this.bucketT=now;
  const d=Math.min(m.d,this.bucket,200);this.bucket-=d;if(d<=0)return;
  this.lastAttacker=o.uid;
  P.hp=Math.max(0,P.hp-d);SFX.hurt();P.shake=Math.max(P.shake,.15);$('dmg').style.opacity=1;setTimeout(()=>$('dmg').style.opacity=0,120);
  if(m.x!==undefined){const a=Math.atan2(m.x-P.pos.x,m.z-P.pos.z),f=rig.rotation.y+Math.PI,dir=$('dir');dir.style.transition='none';dir.style.opacity=1;dir.style.transform='rotate('+(-(a-f))+'rad)';requestAnimationFrame(()=>{dir.style.transition='opacity .8s';dir.style.opacity=0})}
  hudHp();if(P.hp<=0)this.iDied(!!m.hd);
 },
 remoteShot(m,p){const r=(p&&p.rival)||this.rival;if(!r||!r.g.visible)return;const w=W(m.w);
  const from=r.g.position.clone();from.y+=r.body.scale.y*1.45;const d=new V3(m.d[0],m.d[1],m.d[2]).normalize();
  LOS.set(from,d);LOS.far=120;const h=LOS.intersectObjects(solidMeshes,false)[0];const end=h?h.point:from.clone().addScaledVector(d,120);
  const mz=from.clone().addScaledVector(d,.8);if(w.beam)beam(mz,end,w.beam);else tracer(mz,end,0xffb070);const fl=glowSprite(0xffd27a,.7);fl.position.copy(mz);scene.add(fl);FX.push({o:fl,t:.05,kill(){scene.remove(fl);fl.material.dispose()}});
  const dist=from.distanceTo(P.pos),v=MG?MG.gain.value:0;if(MG){MG.gain.value=v*clamp(1.2-dist/60,.25,1);SFX.gun(w.snd);MG.gain.value=v}},
 remoteProj(m){const g=new THREE.Group(),k=m.k;
  if(k==='grenade'){g.add(mesh(SPH,0x2f3539,.09,.09,.13,false));g.add(glowSprite(0xff5a2a,.5))}
  else if(k==='dagger'){const b=new THREE.Mesh(BOXG,gmat(0xd5dbe0,'metal'));b.scale.set(.03,.012,.32);g.add(b);g.add(glowSprite(0xcfe8ff,.25))}
  else{g.add(mesh(SPH,mat(0xffd0a0,1),.07,.07,.07,false));g.add(glowSprite(0xff4a1a,1.4))}
  g.position.set(m.o[0],m.o[1],m.o[2]);scene.add(g);RPROJ.push({g,v:new V3(m.v[0],m.v[1],m.v[2]),grav:m.g||14,t:4,k})},
 hud(){if(!this.active||(!this.opp&&!this.players.length))return;this.bar();const cfg=this.mCfg();
  $('hMap').textContent=(MATCH.map?MATCH.map.name:'Arena')+' · '+cfg.label;
  if(this.state!=='count')$('hWave').textContent='First to '+DUEL_TO+' · Round '+this.round;
  $('hScore').textContent=this.my+' - '+this.their;$('hCashN').textContent=this.isMulti()?cfg.label:'vs '+this.opp.name;
  if(!this.isMulti()){const r=this.rival,hp=r?Math.max(0,Math.ceil(r.hp)):150;
   $('boss').innerHTML='<div class="bb duelbar"><span>'+esc(this.opp.name)+'</span><div class="bar"><i style="width:'+(hp/150*100)+'%"></i></div><b class="bhp">'+hp+' / 150 HP</b></div>'}},
 bar(){const b=$('dbar');if(!b||(!this.opp&&!this.players.length))return;
  const cfg=this.mCfg();
  if(this.isMulti()&&cfg.ffa){
   b.classList.add('ffa');
   if(b.dataset.who!==this.id){b.dataset.who=this.id;
    const p=this.players;
    b.innerHTML='<div class="dside '+this.sideClass(p[0])+'" id="dbP0">'+chip(p[0].name,p[0].dev,this.sideClass(p[0]))+'<b class="sc" id="dbS0">0</b><div class="dhp"><i id="dbH0"></i></div></div>'
     +'<div class="dmid"><div class="tm" id="dbT">1:30</div><div class="rd" id="dbR"></div><div class="nt" id="dbN"></div></div>'
     +(p[1]?'<div class="dside '+this.sideClass(p[1])+'" id="dbP1"><b class="sc" id="dbS1">0</b>'+chip(p[1].name,p[1].dev,this.sideClass(p[1]))+'<div class="dhp"><i id="dbH1"></i></div></div>':'')
     +(p[2]?'<div class="dside '+this.sideClass(p[2])+'" id="dbP2"><b class="sc" id="dbS2">0</b>'+chip(p[2].name,p[2].dev,this.sideClass(p[2]))+'<div class="dhp"><i id="dbH2"></i></div></div>':'');
   }
   this.players.forEach((p,i)=>{const sc=$('dbS'+i),hb=$('dbH'+i),bx=$('dbP'+i);if(sc)sc.textContent=this.scores[i]||0;
    const hp=p.uid===AUTH.uid?(this.dead?0:Math.max(0,P.hp)):(p.alive?Math.max(0,p.hp):0);
    if(hb)hb.style.width=(hp/150*100)+'%';if(bx)bx.querySelector('.dchip').classList.toggle('dead',hp<=0)});
  }else if(this.isMulti()){
   b.classList.remove('ffa');
   const mine=this.players.filter(p=>p.team===this.myTeam),theirs=this.players.filter(p=>p.team!==this.myTeam);
   if(b.dataset.who!==this.id){b.dataset.who=this.id;
    b.innerHTML='<div class="dside me"><div class="dteam" id="dbTM">'+mine.map(p=>chip(p.name,p.dev,'me')).join('')+'</div><b class="sc" id="dbMy">0</b><div class="dhp"><i id="dbMyHp"></i></div></div>'
     +'<div class="dmid"><div class="tm" id="dbT">1:30</div><div class="rd" id="dbR"></div><div class="nt" id="dbN"></div></div>'
     +'<div class="dside op"><b class="sc" id="dbOp">0</b><div class="dteam" id="dbTO">'+theirs.map(p=>chip(p.name,p.dev,'op')).join('')+'</div><div class="dhp"><i id="dbOpHp"></i></div></div>'}
   $('dbMy').textContent=this.my;$('dbOp').textContent=this.their;
   const myHpSum=mine.reduce((a,p)=>a+(p.uid===AUTH.uid?(this.dead?0:Math.max(0,P.hp)):(p.alive?Math.max(0,p.hp):0)),0);
   const opHpSum=theirs.reduce((a,p)=>a+(p.alive?Math.max(0,p.hp):0),0);
   $('dbMyHp').style.width=(myHpSum/(Math.max(1,mine.length)*150)*100)+'%';
   $('dbOpHp').style.width=(opHpSum/(Math.max(1,theirs.length)*150)*100)+'%';
   const mChips=$('dbTM').querySelectorAll('.dchip'),oChips=$('dbTO').querySelectorAll('.dchip');
   mine.forEach((p,i)=>{if(mChips[i])mChips[i].classList.toggle('dead',p.uid===AUTH.uid?this.dead:!p.alive)});
   theirs.forEach((p,i)=>{if(oChips[i])oChips[i].classList.toggle('dead',!p.alive)});
  }else{
   b.classList.remove('ffa');
   if(b.dataset.who!==this.id){b.dataset.who=this.id;b.innerHTML='<div class="dside me">'+chip(AUTH.name,MY_DEV(),'me')+'<b class="sc" id="dbMy">0</b><div class="dhp"><i id="dbMyHp"></i></div></div><div class="dmid"><div class="tm" id="dbT">1:30</div><div class="rd" id="dbR"></div><div class="nt" id="dbN"></div></div><div class="dside op"><b class="sc" id="dbOp">0</b>'+chip(this.opp.name,this.opp.dev,'op')+'<div class="dhp"><i id="dbOpHp"></i></div></div>'}
   $('dbMy').textContent=this.my;$('dbOp').textContent=this.their;
   $('dbMyHp').style.width=Math.max(0,P.hp/P.maxHp*100)+'%';const rh=this.rival?Math.max(0,this.rival.hp):150;$('dbOpHp').style.width=(rh/150*100)+'%';
  }
  $('dbR').textContent=cfg.label+' · Round '+this.round+' · to '+DUEL_TO;
  const n=this.net,pg=Math.round(this.rtt||0),nt=$('dbN');if(nt){nt.textContent=n?(pg?'Ping '+pg+' ms':'Ping …')+' · '+({direct:'Direct',turn:'Relay',mixed:'Direct + server',server:'Server'}[n.via]||'Direct'):'';nt.className='nt '+(!pg?'':pg<90?'ok':pg<160?'mid':'bad')}
  const t=this.state==='fight'?Math.max(0,Math.ceil((this.roundEnd-performance.now())/1000)):this.state==='count'?DUEL_ROUND_TIME:0;$('dbT').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('dbT').classList.toggle('low',this.state==='fight'&&t<=10)}
};
/* player badge: initial letter, colour by side, PC or phone icon */
const DEV_SVG={pc:'<svg viewBox="0 0 16 16" aria-label="PC"><rect x="1.5" y="2.5" width="13" height="8.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 14h5M8 11v3" stroke="currentColor" stroke-width="1.6"/></svg>',
 mobile:'<svg viewBox="0 0 16 16" aria-label="Mobile"><rect x="4.2" y="1.2" width="7.6" height="13.6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="12.3" r=".9" fill="currentColor"/></svg>'};
const initial=n=>String(n||'?').trim().charAt(0).toUpperCase()||'?';
function chip(name,dev,side){return '<span class="dchip '+side+'"><span class="av">'+esc(initial(name))+'<i class="dev" title="'+(dev==='mobile'?'Playing on mobile':'Playing on PC')+'">'+(DEV_SVG[dev]||DEV_SVG.pc)+'</i></span><span class="nm">'+esc(String(name).slice(0,16))+'</span></span>'}
setInterval(()=>{if(DUEL.active&&(MODE.cur==='play'||MODE.cur==='pause'))DUEL.bar()},250);
/* end screen: the duel scoreboard only shows after a duel */
{const _es=endScreen;endScreen=function(...a){$('oDuel').hidden=true;$('over').classList.remove('dwin','dlose');return _es(...a)}}
const RPROJ=[];
/* soft dust puffs for the rival's slide (a small reused pool, nothing is created during the fight) */
const DUST=[];let dustI=0,DUST_T=null;
function slideDust(at){if(SETTINGS.gfx==='low')return;
 if(!DUST_T){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(215,200,175,.7)');r.addColorStop(.55,'rgba(200,185,160,.3)');r.addColorStop(1,'rgba(200,185,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64);DUST_T=new THREE.CanvasTexture(c)}
 if(!DUST.length)for(let i=0;i<16;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:DUST_T,transparent:true,depthWrite:false,opacity:0,color:0xd8cbb0}));sp.visible=false;sp.renderOrder=3;scene.add(sp);DUST.push({sp,t:0,life:1,v:new V3()})}
 const d=DUST[dustI];dustI=(dustI+1)%DUST.length;d.t=0;d.life=.55+Math.random()*.35;d.sp.position.set(at.x+rand(-.25,.25),.15,at.z+rand(-.25,.25));d.v.set(rand(-.4,.4),.45+Math.random()*.3,rand(-.4,.4));d.sp.material.rotation=Math.random()*6;d.sp.visible=true}
function tickDust(dt){for(const d of DUST){if(!d.sp.visible)continue;d.t+=dt;const f=d.t/d.life;if(f>=1){d.sp.visible=false;continue}
 d.sp.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-dt*2);d.sp.scale.setScalar(.35+f*1.1);d.sp.material.opacity=.5*(1-f)*Math.min(1,d.t*15)}}
function updateRemoteProj(dt){for(let i=RPROJ.length-1;i>=0;i--){const p=RPROJ[i],q=p.g.position;p.v.y-=p.grav*dt;q.addScaledVector(p.v,dt);p.t-=dt;p.g.lookAt(q.clone().add(p.v));
 if(p.k==='flare'&&Math.random()<dt*34)spark(q,Math.random()<.5?0xffc44a:0xff4e12,1);
 if(p.t<=0||q.y<=.05||pointInSolid(q)||Math.abs(q.x)>MAP.bx||Math.abs(q.z)>MAP.bz||q.distanceTo(new V3(P.pos.x,P.pos.y+.9,P.pos.z))<.7){
  if(p.k==='grenade'){SFX.boom();const s=glowSprite(0xff8a3a,1);s.position.copy(q).setY(Math.max(q.y,.6));scene.add(s);FX.push({o:s,t:.45,T:.45,r:10.8,grow:1,kill(){scene.remove(s);s.material.dispose()}});debris(q.clone().setY(.3),0x6a5a48,8);
   const pd=q.distanceTo(new V3(P.pos.x,P.pos.y+.9,P.pos.z));P.shake=Math.max(P.shake,clamp(1-pd/25,0,1)*.6)}
  else if(p.k==='flare'){fireZone(q.x,q.z,true)}
  else spark(q,0xe0e8f0,2);
  scene.remove(p.g);RPROJ.splice(i,1)}}}

/* ---------- hooks into the existing game (only change behaviour while a duel runs) ---------- */
AI.rival=(e,dt)=>DUEL.updRival(e,dt);
{const _dmg=damageEnemy;damageEnemy=function(e,d,head){if(e&&e.remote){if(e.alive&&!e.ally)DUEL.outHit(e,d,head);return false}return _dmg(e,d,head)}}
{const _so=shootOnce;shootOnce=function(w){DUEL._w=w.id;const ok=_so(w);DUEL._w=null;
  if(ok&&DUEL.active&&!w.proj){const cb=camBasis();DUEL.tx({t:'f',w:w.id,d:[+cb.f.x.toFixed(3),+cb.f.y.toFixed(3),+cb.f.z.toFixed(3)]})}return ok}}
{const _lp=launchProj;launchProj=function(w,cb,muzzle){_lp(w,cb,muzzle);if(DUEL.active){const p=PPROJ[PPROJ.length-1];if(p)DUEL.tx({t:'p',k:p.kind,o:[+p.g.position.x.toFixed(2),+p.g.position.y.toFixed(2),+p.g.position.z.toFixed(2)],v:[+p.v.x.toFixed(2),+p.v.y.toFixed(2),+p.v.z.toFixed(2)],g:p.grav},true)}}}
{const _ph=projHit;projHit=function(p,q,e){DUEL._w=p.w.id;const r=_ph(p,q,e);DUEL._w='flare';return r}}
{const _up=updatePlayerProjectiles;updatePlayerProjectiles=function(dt){DUEL._w='flare';_up(dt);DUEL._w=null;updateRemoteProj(dt);tickDust(dt)}}
{const _pd=playerDown;playerDown=function(){if(MATCH.mode==='duel'){DUEL.iDied(false);return}_pd()}}
{const _ht=hudTop;hudTop=function(){if(MATCH.mode==='duel'){DUEL.hud();return}_ht()}}
/* buyAmmo is allowed in duels so players can refill gun ammo and utility charges */
{const _ds=droneStrike;droneStrike=function(){if(MATCH.mode==='duel'){feed('Drone Strike is off in duels');return}_ds()}}
{const _us=updateStrike;updateStrike=function(dt){_us(dt);if(MATCH.mode==='duel'){$('hStrike').style.display='none';$('tStrike').style.display='none'}}}
{const _rp=renderPauseInfo;renderPauseInfo=function(){$('pAmmo').hidden=false;if(MATCH.mode!=='duel')return _rp();const lbl=DUEL.isMulti()?DUEL.mCfg().label:'Duel vs '+(DUEL.opp?DUEL.opp.name:'Rival');$('pInfo').textContent=lbl+', '+DUEL.my+' to '+DUEL.their+'. The match goes on while this is open.';$('pAmmo').textContent='Buy ammo and utility for '+money(AMMO_REFILL);$('pAmmo').disabled=cashAvail()<AMMO_REFILL}}
{const _q=MATCH.quit.bind(MATCH);MATCH.quit=function(){if(this.mode==='duel'||DUEL.active){DUEL.quit();return}_q()}}
/* keep me in place (and hold fire) during the countdown and while I am down */
{const _upd=updatePlayer;updatePlayer=function(dt){if(DUEL.active&&(DUEL.state!=='fight'||DUEL.dead)){mouseL=false;TOUCH.fire=false}_upd(dt);const L=DUEL.lockAt;if(DUEL.active&&L){P.pos.x=L[0];P.pos.z=L[1];P.vel.set(0,0,0);rig.position.x=L[0];rig.position.z=L[1]}
  if(DUEL.active&&DUEL.dead&&DUEL.state==='fight')DUEL.spectate(dt)}}
/* while paused the rivals keep moving on my screen */
setInterval(()=>{if(DUEL.active&&MODE.cur==='pause'){if(DUEL.isMulti()){for(const k in DUEL.rivals)DUEL.updRival(DUEL.rivals[k],.1)}else if(DUEL.rival)DUEL.updRival(DUEL.rival,.1)}},100);
addEventListener('pagehide',()=>DUEL.beacon());

/* end screen: "Duel again" goes back to the duel lobby */
{const _n=$('oNext').onclick;$('oNext').onclick=function(){if(DUEL.lastEnded){DUEL.lastEnded=false;clearActors();DUEL.open();return}_n()}}
{const _m=$('oMenu').onclick;$('oMenu').onclick=function(){DUEL.lastEnded=false;_m()}}

/* lobby buttons */
$('dModes').addEventListener('click',e=>{const b=e.target.closest('button[data-fmt]');if(b&&!b.disabled){SFX.click();DUEL.setFmt(b.dataset.fmt)}});
$('bDuel').onclick=()=>{initAudio();SFX.click();DUEL.open()};
$('dFind').onclick=()=>{initAudio();DUEL.findMatch()};
$('dHost').onclick=()=>{initAudio();DUEL.host()};
$('dJoin').onclick=()=>{initAudio();DUEL.join()};
$('dCode').addEventListener('keydown',e=>{if(e.key==='Enter')DUEL.join()});
$('dCancel').onclick=()=>DUEL.cancel();
$('dBack').onclick=()=>{DUEL.cancel();toMenu()};

/* ---------- Duels tab on the leaderboard ---------- */
{const _top=AUTH.topRows.bind(AUTH);AUTH.topRows=async function(by,n){if(by!=='duel')return _top(by,n);
  const r=await withTimeout(this.sb.from('duel_stats').select('id,name,wins,losses,kills,deaths').order('wins',{ascending:false}).order('kills',{ascending:false}).limit(n),10000,'The leaderboard is taking too long to load.');if(r.error)throw r.error;return r.data||[]}}
{const _w=AUTH.watchLeaderboard.bind(AUTH);AUTH.watchLeaderboard=function(cb,by){if(by==='duel'&&!this.online){cb(null,'Duels need the online game server.');return}return _w(cb,by)}}
const LB_HEAD=$('lbTable').tHead.innerHTML;
{const _rl=renderLB;renderLB=function(rows,err){
  const duel=LB_BY==='duel',head=$('lbTable').tHead;
  if(duel&&!head.dataset.duel){head.dataset.duel=1;head.innerHTML='<tr><th>#</th><th>Player</th><th class="hl">Duel wins</th><th>Losses</th><th>Kills</th><th>Deaths</th></tr>'}
  if(!duel&&head.dataset.duel){delete head.dataset.duel;head.innerHTML=LB_HEAD}
  if(!duel)return _rl(rows,err);
  const body=$('lbBody');if(!rows){$('lbNote').textContent=err||'Loading…';if(err)body.innerHTML='';return}
  $('lbNote').textContent='Live: top 10 duelists by wins. A duel counts when both players finish it, or when one of them quits.';
  if(!rows.length){body.innerHTML='<tr><td colspan="6">No duels yet. Win one to get on the board.</td></tr>';return}
  body.innerHTML=rows.map((r,i)=>'<tr'+(r.id===AUTH.uid?' class="me"':'')+'><td>'+(i+1)+'</td><td>'+esc(r.name||'Player')+'</td><td class="hl">'+(+r.wins||0)+'</td><td>'+(+r.losses||0)+'</td><td>'+(+r.kills||0)+'</td><td>'+(+r.deaths||0)+'</td></tr>').join('')}}

/* ---------- who is online + challenges ----------
   Every signed-in online player joins one presence channel. Presence only sends when someone joins,
   leaves or changes what they are doing, so it stays far inside the free Supabase limits.
   A challenge makes a private room and sends its code to that one player, who can accept or decline. */
const ONLINE={ch:null,uid:null,st:'',list:[],inv:null,invT:null,out:null,
 status(){return DUEL.active||DUEL.voting?'duel':(DUEL.lobby||DUEL.room)?'search':(MODE.cur==='play'||MODE.cur==='pause')?'play':'menu'},
 tick(){
  const want=AUTH.kind==='online'&&AUTH.sb&&AUTH.uid&&!AUTH.banned?AUTH.uid:null;
  if(this.uid!==want){this.leave();if(want)this.join(want)}
  if(this.ch&&this.ready){const st=this.status();if(st!==this.st){this.st=st;this.ch.track({uid:this.uid,name:AUTH.name,st,dev:MY_DEV(),t:this.t0})}}
 },
 join(uid){this.uid=uid;this.t0=Date.now();this.st='';this.ready=false;
  const ch=AUTH.sb.channel('ss-online',{config:{presence:{key:uid},broadcast:{self:false}}});this.ch=ch;
  ch.on('presence',{event:'sync'},()=>this.sync());
  ch.on('broadcast',{event:'inv'},({payload})=>this.onMsg(payload));
  ch.subscribe(s=>{if(s==='SUBSCRIBED'){this.ready=true;this.tick()}})},
 leave(){if(this.ch){const c=this.ch;this.ch=null;try{c.untrack()}catch(e){}try{AUTH.sb&&AUTH.sb.removeChannel(c)}catch(e){}}this.uid=null;this.ready=false;this.list=[];this.hideInv();this.render()},
 sync(){if(!this.ch)return;const st=this.ch.presenceState(),L=[];
  for(const k in st){const m=(st[k]||[]).find(x=>x&&x.uid===k);if(!m)continue;
   const busy=st[k].some(x=>x.st==='duel')?'duel':st[k].some(x=>x.st==='play')?'play':st[k].some(x=>x.st==='search')?'search':'menu';
   L.push({uid:k,name:String(m.name||'Player').slice(0,16),st:busy,dev:m.dev==='mobile'?'mobile':'pc'})}
  L.sort((a,b)=>(a.uid===this.uid?-1:b.uid===this.uid?1:a.name.localeCompare(b.name)));this.list=L;this.render()},
 label:{menu:'In the menus',play:'Playing waves',duel:'In a duel',search:'Looking for a duel'},
 render(){
  const n=this.list.length,el=$('mOnline');el.hidden=!n;el.textContent=n===1?'1 online':n+' online';
  $('dOnTag').textContent='Online now ('+n+')';
  const hostingMulti=!!(DUEL.mode==='code'&&DUEL.room&&DUEL.me&&DUEL.me.host&&DUEL.isMulti()&&!DUEL.active&&!DUEL.voting);
  const busy=hostingMulti?false:!!(DUEL.lobby||DUEL.room||DUEL.active);
  const others=this.list.filter(p=>p.uid!==this.uid).length;
  $('dOnline').innerHTML=(AUTH.kind!=='online'?'<p class="note">Sign in with an online account to see who is online.</p>':'')+this.list.map(p=>{const me=p.uid===this.uid,invSent=hostingMulti&&DUEL.invited&&DUEL.invited.has(p.uid);
   const btnLbl=invSent?'Invited':(hostingMulti?'Invite':'Challenge');
   return '<div class="w'+(me?' me':'')+'"><b class="pl-on">'+esc(p.name)+(me?' (you)':'')+' <i class="devi" title="'+(p.dev==='mobile'?'Mobile':'PC')+'">'+DEV_SVG[p.dev]+'</i></b><div class="act">'+(me?'':'<button class="btn sm'+(p.st==='duel'||busy||invSent?'':' pri')+'" data-ch="'+esc(p.uid)+'"'+(p.st==='duel'||busy||invSent||AUTH.kind!=='online'?' disabled':'')+'>'+btnLbl+'</button>')+'</div><span class="st">'+this.label[p.st]+'</span></div>'}).join('')+(this.uid&&!others?'<p class="note">No one else is online right now. When someone signs in, they show up here with a Challenge button.</p>':'');
  if($('lb').classList.contains('on'))markOnline();
 },
 send(m){if(this.ch)this.ch.send({type:'broadcast',event:'inv',payload:Object.assign({from:this.uid,name:AUTH.name},m)})},
 challenge(uid){const p=this.list.find(x=>x.uid===uid);if(!p||DUEL.active)return;
  const alreadyHosting=DUEL.mode==='code'&&DUEL.room&&DUEL.me&&DUEL.me.host&&DUEL.isMulti()&&!DUEL.active&&!DUEL.voting;
  if(!alreadyHosting)DUEL.host();
  if(DUEL.isMulti()){
   if(!DUEL.invited)DUEL.invited=new Set();
   DUEL.invited.add(uid);
   this.send({k:'inv',to:uid,code:DUEL.code,map:DUEL.me.map,fmt:DUEL.fmt});
   DUEL.status('Invited '+p.name+' to '+DUEL.fmt+' room '+DUEL.code+'. Invite more friends or share the code!');
   this.render();return;
  }
  this.out={to:uid,name:p.name,code:DUEL.code};this.send({k:'inv',to:uid,code:DUEL.code,map:DUEL.me.map,fmt:DUEL.fmt});
  DUEL.status('Challenge ('+DUEL.fmt+') sent to '+p.name+'. Waiting for them to accept…');this.render();
  DUEL.later(()=>{if(this.out&&this.out.code===DUEL.code&&!DUEL.opp&&!DUEL.players.length){this.send({k:'cancel',to:uid,code:DUEL.code});this.out=null;DUEL.cancel(true);DUEL.status(p.name+' did not answer.');this.render()}},30000)},
 onMsg(m){if(!m||m.to!==this.uid||m.from===this.uid)return;
  if(m.k==='inv'){if(DUEL.active||DUEL.voting){this.send({k:'busy',to:m.from,code:m.code});return}this.showInv(m)}
  if(m.k==='cancel'&&this.inv&&this.inv.code===m.code)this.hideInv();
  if((m.k==='dec'||m.k==='busy')&&this.out&&this.out.code===m.code){const nm=this.out.name;this.out=null;DUEL.cancel(true);DUEL.status(nm+(m.k==='busy'?' is in a duel right now.':' declined your challenge.'));this.render()}},
 showInv(m){this.inv=m;const map=MAPS.find(x=>x.id===m.map),inGame=MODE.cur==='play'||MODE.cur==='pause',fmt=DUEL_MODES[m.fmt]?m.fmt:'1v1';
  $('invT').textContent=String(m.name||'A player').slice(0,16)+' invites you to a '+fmt+' duel. First to 5.'+(inGame&&!SETTINGS.touch?' Press Y to accept or N to decline.':'');
  $('invYes').textContent=inGame&&!SETTINGS.touch?'Accept (Y)':'Accept';$('invNo').textContent=inGame&&!SETTINGS.touch?'Decline (N)':'Decline';
  $('inv').hidden=false;SFX.siren();
  clearTimeout(this.invT);this.invT=setTimeout(()=>this.hideInv(),30000)},
 hideInv(){this.inv=null;clearTimeout(this.invT);$('inv').hidden=true},
 accept(){const m=this.inv;if(!m)return;this.hideInv();initAudio();
  if(MODE.cur==='play'||MODE.cur==='pause'||MODE.cur==='over')toMenu();
  DUEL.open();if(AUTH.kind!=='online')return;if(m.fmt&&DUEL_MODES[m.fmt])DUEL.setFmt(m.fmt);$('dCode').value=m.code;DUEL.join()},
 decline(){const m=this.inv;if(!m)return;this.send({k:'dec',to:m.from,code:m.code});this.hideInv()}
};
setInterval(()=>{try{ONLINE.tick()}catch(e){console.warn(e)}},1500);
$('invYes').onclick=()=>ONLINE.accept();$('invNo').onclick=()=>ONLINE.decline();
$('mOnline').onclick=()=>{initAudio();SFX.click();DUEL.open()};
$('dOnline').addEventListener('click',e=>{const b=e.target.closest('button[data-ch]');if(b&&!b.disabled)ONLINE.challenge(b.dataset.ch)});
/* challenge buttons follow my own state */
{const _s=DUEL.searching.bind(DUEL);DUEL.searching=function(on){_s(on);if(!on)ONLINE.out=null;ONLINE.render()}}
addEventListener('keydown',e=>{if(!ONLINE.inv||e.repeat)return;if(e.code==='KeyY'){e.preventDefault();ONLINE.accept()}else if(e.code==='KeyN'){e.preventDefault();ONLINE.decline()}},true);
/* green dot next to online players on the leaderboard */
function markOnline(){const on=new Set(ONLINE.list.map(p=>p.uid));
 document.querySelectorAll('#lbBody tr').forEach((tr,i)=>{const r=(LB_ROWS||[])[i],td=tr.children[1];if(!td||!r)return;td.classList.toggle('pl-on',on.has(r.id))})}
{const _rl2=renderLB;renderLB=function(rows,err){_rl2(rows,err);markOnline()}}

$('vMaps').addEventListener('click',e=>{const b=e.target.closest('.vmap');if(b)DUEL.vote(b.dataset.m)});
$('vLeave').onclick=()=>{if(DUEL.voting)DUEL.voteAbort('You left the map vote.')};
SCREENS.push('dvote');
$('dpick').addEventListener('click',e=>{
 const sb=e.target.closest('button[data-slot]');if(sb){DUEL.setPickSlot(sb.dataset.slot);return}
 const rb=e.target.closest('button[data-rnd]');if(rb){DUEL.pickRandom();return}
 const wb=e.target.closest('button[data-w]');if(wb){DUEL.pickGun(wb.dataset.w);return}
 const bb=e.target.closest('button[data-buy]');if(bb){DUEL.buyInDuel(bb.dataset.buy);return}
});
$('dpReady').onclick=()=>DUEL.closeMenu();
/* a late pointer-unlock from opening the weapon menu must not pause the game right after it closes */
{const _pg=pauseGame;pauseGame=function(){if(DUEL.active&&DUEL.menuClosedAt&&performance.now()-DUEL.menuClosedAt<700&&!document.pointerLockElement&&MODE.cur==='play'&&DUEL.state!=='done')return;return _pg()}}
$('dWpn').onclick=()=>DUEL.openMenu();
/* M opens / closes the weapon menu before a round; Esc also closes it */
addEventListener('keydown',e=>{if(e.repeat||!DUEL.active)return;
 if(e.code==='KeyM'&&(DUEL.menuOpen||(MODE.cur==='play'&&DUEL.state==='count'&&DUEL.canSwap))){e.preventDefault();DUEL.toggleMenu()}
 else if(e.code==='Escape'&&DUEL.menuOpen)DUEL.closeMenu()});
SCREENS.push('dpick');

/* ---------- auto-shoot (touch screens): fires when the crosshair is on an enemy ---------- */
if(SETTINGS.autoShoot===undefined)SETTINGS.autoShoot=!!COARSE;
const AUTO_RC=new THREE.Raycaster();AUTO_RC.far=200;let autoT=0,autoOn=false,autoChk=0;
function autoTarget(){const cb=camBasis(),w=cw();AUTO_RC.set(cb.o,cb.f);let h=AUTO_RC.intersectObjects(hitTargets,false)[0];h=headAssist(cb.o,cb.f,h,w);
 const e=h&&h.object.userData.enemy;if(w.util||(e&&e.ally))return false;if(w.melee)return !!(e&&e.alive&&h.distance<w.reach+1.2);return !!(e&&e.alive&&h.distance<Math.max(60,(w.drop&&w.drop[1])||60))}
{const _u=updatePlayer;updatePlayer=function(dt){
  const use=SETTINGS.touch&&SETTINGS.autoShoot&&MODE.cur==='play'&&!(DUEL.active&&DUEL.state!=='fight');
  if(!use){autoT=0;autoOn=false;return _u(dt)}
  autoChk-=dt;if(autoChk<=0){autoChk=.05;autoOn=autoTarget()}autoT=autoOn?autoT+dt:0;
  const prev=TOUCH.fire;if(autoT>=.12&&P.cool<=0&&P.rl<=0&&P.sw<=0)TOUCH.fire=true;
  try{return _u(dt)}finally{TOUCH.fire=prev}}}
document.getElementById('sAuto').checked=!!SETTINGS.autoShoot;
$('sAuto').onchange=()=>{SETTINGS.autoShoot=$('sAuto').checked;saveSettings()};
{const _rs=renderSettings;renderSettings=function(){_rs();$('sAuto').checked=!!SETTINGS.autoShoot}}
