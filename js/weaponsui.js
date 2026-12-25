/* Sarhad Siege · Weapons screen (3D showcase + owned/locked sidebar) & 3D procedural weapon thumbnails for Weapons + Duels.
   All weapon art is rendered in code directly from GUN.models (100% original procedural models, zero external assets). */
'use strict';
(function(){
const G=window.GUN;if(!G||!G.models)return;

const LOCK_SVG='<svg class="wlksvg" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.8" fill="currentColor"/><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const RAND_SVG='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>';

/* ---------- build a clean, centered 3D copy of any procedural weapon (no hands, sleeves or muzzle flash) ---------- */
const PROTO={};
/* melee and utility items stand up along +y: show their side, leaning like a hero pose */
const ITEM_VIEW={fists:[.2,.5,0,.15],knife:[0,-1.45,0,-.75],chainsaw:[.1,1.95,0,-.3],katana:[0,-1.5,0,-.8],scythe:[0,-1.5,0,-.5],trowel:[.35,-1.2,0,-.7],
 grenade:[.2,-.5,0,-.2],smoke:[.2,-.5,0,-.25],flash:[.2,-.5,0,-.25],satchel:[.25,-1.1,0,-.15],freeze:[.15,1.95,0,-.35],medkit:[.15,.35,0,-.1]};
function cleanGun(id){
 if(PROTO[id])return PROTO[id];
 const M=G.models[id];if(!M)return null;
 const raw=new THREE.Group();
 if(id==='daggers'&&M.parts.kR){
  /* extract one knife centered at origin, then cross two knives in a clean V/X */
  const one=new THREE.Group();
  M.parts.kR.userData.inner.traverse(c=>{if(c.isMesh){const m=new THREE.Mesh(c.geometry,(c.userData&&c.userData.hiMat)||c.material);one.add(m)}});
  const b0=new THREE.Box3().setFromObject(one),c0=b0.getCenter(new THREE.Vector3());
  for(const ch of one.children)ch.position.sub(c0);
  for(const s of[1,-1]){
   const k=one.clone(),piv=new THREE.Group();
   k.rotation.set(Math.PI/2,-1.18*s,0);
   piv.add(k);piv.rotation.z=s*.38;piv.position.set(s*.014,0,s*.014);
   raw.add(piv);
  }
 }else{
  const isHand=c=>{for(let a=c;a;a=a.parent)if(a===M.rh||a===M.lh||a===M.lh2)return true;return false};
  const copyFrom=o=>{o.updateMatrixWorld(true);o.traverse(c=>{if(c.isMesh&&!isHand(c)){
   const m=new THREE.Mesh(c.geometry,(c.userData&&c.userData.hiMat)||c.material);
   m.matrix.copy(c.matrixWorld);m.matrix.decompose(m.position,m.quaternion,m.scale);raw.add(m)}})};
  const root=M.root,saved=[root.position.clone(),root.quaternion.clone(),root.scale.clone(),root.parent];
  const pSaved=[];
  if(!M.custom)for(const k in M.parts){const p=M.parts[k];pSaved.push([p,p.position.clone(),p.quaternion.clone()]);
   p.position.copy(p.userData.home.p);p.rotation.copy(p.userData.home.r);
   if(id==='crossbow'&&(k==='limbR'||k==='limbL'))p.rotation.y+=(k==='limbR'?-.14:.14)}
  if(root.parent)root.parent.remove(root);
  root.position.set(0,0,0);root.quaternion.identity();root.scale.set(1,1,1);root.updateMatrixWorld(true);
  copyFrom(M.S);if(!M.custom)for(const k in M.parts)copyFrom(M.parts[k]);
  for(const[p,pos,quat]of pSaved){p.position.copy(pos);p.quaternion.copy(quat)}
  root.position.copy(saved[0]);root.quaternion.copy(saved[1]);root.scale.copy(saved[2]);if(saved[3])saved[3].add(root);
  if(id==='crossbow'&&G.MT&&G.MT.string){
   const nock=new THREE.Vector3(0,.052,-.065),up=new THREE.Vector3(0,1,0);
   for(const sx of[-1,1]){const tip=new THREE.Vector3(sx*.275,.042,-.285),d=nock.clone().sub(tip),len=d.length();
    const g=new THREE.CylinderGeometry(.003,.003,len,6);g.translate(0,len/2,0);
    const s=new THREE.Mesh(g,G.MT.string);s.position.copy(tip);s.quaternion.setFromUnitVectors(up,d.normalize());raw.add(s)}
  }
 }
 const box=new THREE.Box3().setFromObject(raw),ctr=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());
 const centered=new THREE.Group();
 for(const ch of raw.children.slice()){raw.remove(ch);ch.position.sub(ctr);centered.add(ch)}
 centered.userData.span=Math.max(sz.x,sz.y,sz.z,.25);
 return PROTO[id]=centered;
}
function cloneGun(id){
 const src=cleanGun(id);if(!src)return null;
 const g=src.clone(true);g.userData.span=src.userData.span;return g;
}

/* ---------- render crisp 256x256 transparent PNG thumbnails once per weapon ---------- */
const ICONS={};
let rt=null,iScene=null,iCam=null,iCnv=null,iPixels=null;
function icon(id){
 if(ICONS[id])return ICONS[id];
 const model=cloneGun(id);if(!model)return '';
 const S=256;
 if(!rt){
  rt=new THREE.WebGLRenderTarget(S,S,{format:THREE.RGBAFormat,depthBuffer:true});
  iScene=new THREE.Scene();
  iScene.add(new THREE.HemisphereLight(0xf5f9ff,0x3b332a,1.2));
  const k1=new THREE.DirectionalLight(0xfff5e4,1.65);k1.position.set(2.4,3.2,3.6);iScene.add(k1);
  const k2=new THREE.DirectionalLight(0x9ad4ff,.9);k2.position.set(-3,1.4,-1.8);iScene.add(k2);
  const k3=new THREE.DirectionalLight(0xffe0b2,.55);k3.position.set(0,-2.4,2.4);iScene.add(k3);
  iCam=new THREE.PerspectiveCamera(26,1,.02,20);
  iCnv=document.createElement('canvas');iCnv.width=iCnv.height=S;
  iPixels=new Uint8Array(S*S*4);
 }
 const tilt=new THREE.Group(),turn=new THREE.Group();
 turn.add(model);tilt.add(turn);
 if(id==='daggers'){turn.rotation.set(.08,.12,0);tilt.rotation.z=-.08}
 else if(id==='energy'){turn.rotation.set(.2,2.45,0);tilt.rotation.z=-.3}
 else if(ITEM_VIEW[id]){const v=ITEM_VIEW[id];turn.rotation.set(v[0],v[1],v[2]);tilt.rotation.z=v[3]}
 else{turn.rotation.set(.15,1.95,0);tilt.rotation.z=-.52}
 iScene.add(tilt);tilt.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(tilt),c=b.getCenter(new THREE.Vector3()),sz=b.getSize(new THREE.Vector3());
 const span=Math.max(sz.x,sz.y,.16),dist=(span*.5)/Math.tan(13*Math.PI/180)*1.04+sz.z*.55;
 iCam.position.set(c.x,c.y,c.z+dist);iCam.lookAt(c);iCam.updateMatrixWorld(true);

 const prevTarget=renderer.getRenderTarget(),prevCol=renderer.getClearColor(new THREE.Color()),prevAlpha=renderer.getClearAlpha();
 const prevShadow=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
 renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear(true,true,false);
 renderer.render(iScene,iCam);
 renderer.readRenderTargetPixels(rt,0,0,S,S,iPixels);
 renderer.setRenderTarget(prevTarget);renderer.setClearColor(prevCol,prevAlpha);renderer.shadowMap.autoUpdate=prevShadow;
 iScene.remove(tilt);

 const ctx=iCnv.getContext('2d'),img=ctx.createImageData(S,S),d=img.data;
 for(let y=0;y<S;y++){
  const srcRow=(S-1-y)*S*4,dstRow=y*S*4;
  for(let x=0;x<S;x++){
   const si=srcRow+x*4,di=dstRow+x*4,a=iPixels[si+3];
   d[di]=iPixels[si];d[di+1]=iPixels[si+1];d[di+2]=iPixels[si+2];d[di+3]=a>210?255:a;
  }
 }
 ctx.putImageData(img,0,0);
 return ICONS[id]=iCnv.toDataURL();
}

/* ---------- Weapons screen (#arm): left owned/locked list + big interactive 3D weapon preview on the right ---------- */
let curTab='pri',selId='ar';
let stageG=null,gunHolder=null,shownId='',spinY=0,spinX=0,floatT=0,drag=null;
const FXA={t:9,kind:'',burst:null}; /* unlock / equip animation on the 3D gun */
function ensureStage(){
 if(stageG)return;
 stageG=new THREE.Group();
 const pl=new THREE.PointLight(0xfff2dc,1.05,7);pl.position.set(.5,.8,1.3);stageG.add(pl);
 const rl=new THREE.PointLight(0x8fd0ff,.65,6);rl.position.set(-.9,.4,.6);stageG.add(rl);
 gunHolder=new THREE.Group();stageG.add(gunHolder);
 /* soft light burst behind the gun for the unlock / equip animation */
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 x.translate(64,64);for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(0,-3);x.lineTo(64,0);x.lineTo(0,3);x.fill()}
 FXA.burst=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));FXA.burst.visible=false;FXA.burst.position.z=-.25;stageG.add(FXA.burst);
}
function placeStage(){
 if(!stageG)return;
 const narrow=innerWidth<760,asp=camera.aspect||1,short=!narrow&&innerHeight<=520;
 /* short landscape phones: lift the weapon so the info card below never covers it */
 stageG.position.set(narrow?0:Math.min(.62,.28*asp),narrow?.22:short?.2:.06,short?-1.95:-1.75);
}
function show3DGun(id){
 ensureStage();
 if(!stageG.parent)camera.add(stageG);
 if(shownId===id)return;
 shownId=id;spinY=0;spinX=0;
 while(gunHolder.children.length)gunHolder.remove(gunHolder.children[0]);
 const m=cloneGun(id);if(!m)return;
 const tilt=new THREE.Group(),turn=new THREE.Group();
 const sc=(id==='daggers'?.82:id==='energy'?.6:1.12)/(m.userData.span||.6);
 m.scale.setScalar(sc);
 turn.add(m);tilt.add(turn);
 if(id==='daggers'){turn.rotation.set(.08,.12,0);tilt.rotation.z=-.06}
 else if(id==='energy'){turn.rotation.set(.18,2.4,0);tilt.rotation.z=-.25}
 else if(ITEM_VIEW[id]){const v=ITEM_VIEW[id];turn.rotation.set(v[0],v[1],v[2]);tilt.rotation.z=v[3]}
 else{turn.rotation.set(.13,1.96,0);tilt.rotation.z=-.42}
 gunHolder.add(tilt);
}
const RAR={legendary:{name:'Legendary',col:0xffb52e},rare:{name:'Rare',col:0x6fb8ff},common:{name:'Common',col:0x9fe8ff},standard:{name:'Standard',col:0x9fe8ff}};
const rar=w=>RAR[w.rarity]||RAR.standard;
/* "Legendary launcher", "Rare compact SMG", or just "Common" when the type only repeats the name */
const kindOf=w=>{const t=w.type.replace(/^Legendary /,''),r=w.rarity?rar(w).name:'';return t.toLowerCase()===w.name.toLowerCase()?r:(r?r+' '+t.charAt(0).toLowerCase()+t.slice(1):t)};
/* unlock: the gun spins in and pops, a burst of light, a banner and a short fanfare. equip: a hop, a twirl and a stamp */
function celebrate(w,kind){FXA.t=0;FXA.kind=kind;ensureStage();if(FXA.burst)FXA.burst.material.color.setHex(kind==='unlock'?rar(w).col:0x5cf09f);
 const st=$('wStage');let b=$('wCele');if(!b){b=document.createElement('div');b.id='wCele';st.appendChild(b)}
 const leg=w.rarity==='legendary';b.className='wcele '+kind+(leg?' leg':'');
 b.innerHTML=kind==='unlock'?'<small>'+(leg?'Legendary unlocked':'New weapon unlocked')+'</small><b>'+esc(w.name)+'</b><i class="wconf">'+Array.from({length:18},(_,i)=>'<em style="--a:'+(i*20)+'deg;--d:'+(60+(i*37)%70)+'px;--c:'+['#ffd24a','#5cf09f','#7fd8ff','#ff7a5c','#fff'][i%5]+'"></em>').join('')+'</i>':'<b>Equipped</b>';
 void b.offsetWidth;b.classList.add('go');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('go'),kind==='unlock'?2300:1100);
 const row=document.querySelector('.wrow[data-w="'+w.id+'"]');if(row){row.classList.remove('flash');void row.offsetWidth;row.classList.add('flash')}
 try{if(kind==='unlock'){const n=leg?[523,659,784,1047,1319]:[523,659,784,1047];n.forEach((f,i)=>setTimeout(()=>tone(f,.22,'triangle',.06,f*1.01),i*85));setTimeout(()=>tone(leg?1568:1319,.5,'sine',.05,leg?1570:1320),n.length*85);SFX.pick()}
  else{tone(880,.08,'square',.035,1200);setTimeout(()=>tone(1320,.12,'triangle',.04,1330),70)}}catch(e){}}
function hideStage(){if(stageG&&stageG.parent)camera.remove(stageG);drag=null}

const stageEl=$('wStage');
stageEl.addEventListener('pointerdown',e=>{
 if(e.target.closest('#wCard'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,sy:spinY,sx:spinX};
 try{stageEl.setPointerCapture(e.pointerId)}catch(_){}
});
stageEl.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 spinY=drag.sy+(e.clientX-drag.x)*.011;
 spinX=clamp(drag.sx+(e.clientY-drag.y)*.008,-.65,.65);
});
const endDrag=e=>{if(drag&&(!e||drag.id===e.pointerId))drag=null};
stageEl.addEventListener('pointerup',endDrag);stageEl.addEventListener('pointercancel',endDrag);

(function tickStage(){
 requestAnimationFrame(tickStage);
 if(!stageG||!stageG.parent)return;
 if(MODE.cur!=='arm'||curTab==='gear'){hideStage();return}
 floatT+=.018;placeStage();
 if(!drag)spinY+=.0035;
 let py=Math.sin(floatT)*.018,sc=1,extra=0,rz=0;
 if(FXA.t<2){FXA.t+=.016;const t=FXA.t,ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  if(FXA.kind==='unlock'){sc=t<.18?.35+.9*ss(t/.18):1.25-.25*ss((t-.18)/.5);extra=(1-ss(t/1.1))*Math.PI*4;py+=Math.sin(Math.min(1,t/.9)*Math.PI)*.12}
  else{const h=Math.sin(Math.min(1,t/.45)*Math.PI);py+=h*.08;sc=1+h*.1;extra=(1-ss(t/.6))*Math.PI*2;rz=Math.sin(Math.min(1,t/.5)*Math.PI*2)*.12}
  if(FXA.burst){const b=FXA.burst,k=Math.min(1,t/.9);b.scale.setScalar(.2+k*(FXA.kind==='unlock'?3.2:1.8));b.material.opacity=(1-k)*.9;b.visible=k<1}}
 gunHolder.position.y=py;gunHolder.scale.setScalar(sc);
 gunHolder.rotation.set(spinX,spinY-extra,rz);
})();

function updateGear(s){
 const l=s.ammoLvl||0;
 $('aUpInfo').textContent='Level '+l+' of '+AMMO_UP.length+' · spare ammo +'+(l*50)+'%'+(l<AMMO_UP.length?' → +'+((l+1)*50)+'%':' (max)');
 $('aUp').textContent=l<AMMO_UP.length?money(AMMO_UP[l]):'Maxed';
 $('aUp').disabled=l>=AMMO_UP.length||s.cash<AMMO_UP[l];
 $('aUp').classList.toggle('pri',!$('aUp').disabled);
 const sl=s.strike||0,cost=sl===0?STRIKE_PRICE:sl===1?STRIKE_UP:0;
 $('aStrikeInfo').textContent=sl===0?'Calls a drone onto your crosshair: 120 damage, 30 s cooldown':sl===1?'Owned · upgrade: 1.5x faster (20 s cooldown), 1.5x damage (180) and 1.5x blast size':'Upgraded · 180 damage, 20 s cooldown, big blast';
 $('aStrike').textContent=cost?money(cost):'Maxed';
 $('aStrike').disabled=!cost||s.cash<cost;
 $('aStrike').classList.toggle('pri',!$('aStrike').disabled);
 $('aNote').textContent=AUTH.rec&&AUTH.rec.admin?'Admin test account: everything is unlocked. Admin scores stay off the leaderboard.':'Bosses wear armor: they take 25% less from bullets, except Spray, explosives, fire and Sniper or Crossbow headshots.';
}

function renderWeapons(){
 const s=AUTH.save;if(!s)return;
 $('aCash').textContent=money(s.cash);
 document.querySelectorAll('#wTabs button').forEach(b=>b.classList.toggle('on',b.dataset.wt===curTab));
 const isGear=curTab==='gear';
 $('wPaneGuns').hidden=isGear;$('wPaneGear').hidden=!isGear;$('wStage').hidden=isGear;
 updateGear(s);
 if(isGear){hideStage();return}

 const list=WEAPONS.filter(w=>w.slot===curTab);
 if(!list.some(w=>w.id===selId))selId=s[curTab]||list[0].id;
 const owned=list.filter(w=>s.owned.includes(w.id)),locked=list.filter(w=>!s.owned.includes(w.id));

 $('wOwned').innerHTML=owned.map(w=>{
  const eq=s[curTab]===w.id,sel=w.id===selId;
  return '<button type="button" class="wrow'+(sel?' sel':'')+(eq?' eq':'')+(w.rarity?' '+w.rarity:'')+'" data-w="'+w.id+'">'+
   '<img class="wico" alt="" src="'+icon(w.id)+'">'+
   '<span class="wnm">'+esc(w.name)+'</span>'+(eq?'<span class="wbadge">Equipped</span>':'')+'</button>';
 }).join('');

 $('wLockBox').hidden=!locked.length;
 $('wLocked').innerHTML=locked.map(w=>{
  const sel=w.id===selId,can=s.cash>=w.price;
  return '<button type="button" class="wrow lk'+(sel?' sel':'')+(can?' can':'')+(w.rarity?' '+w.rarity:'')+'" data-w="'+w.id+'">'+
   '<img class="wico" alt="" src="'+icon(w.id)+'">'+
   '<span class="wnm">'+esc(w.name)+'</span><span class="wprice">'+LOCK_SVG+money(w.price)+'</span></button>';
 }).join('');

 const w=W(selId),own=s.owned.includes(w.id),eq=s[w.slot]===w.id,can=s.cash>=w.price;
 $('wType').textContent=kindOf(w);$('wCard').classList.toggle('leg',w.rarity==='legendary');
 $('wName').textContent=w.name;
 $('wInfo').textContent=typeof touchText==='function'?touchText(w.info):w.info;
 if(w.melee||w.util){$('wCard').classList.toggle('rare',w.rarity==='rare');const st=(a,b)=>'<div class="wstat"><small>'+a+'</small><b>'+b+'</b></div>';
  $('wStats').innerHTML=w.melee?st('Damage',w.dmg+(w.crit?' / '+w.crit:''))+st('Swing',w.cd+'s')+st('Reach',w.reach+' m')+st('Skill',w.ability)
   :st(w.dmg?'Damage':'Effect',w.dmg?w.dmg+(w.crit?' / '+w.crit:''):w.id==='medkit'?'+25 / +70':w.id==='smoke'?'30 s cloud':w.id==='flash'?'Blind 4 s':'Freeze 3.75 s')+st(w.charges?'Charges':'Cooldown',w.charges?w.charges+' · '+w.recharge+'s':w.cd+'s')+st('Radius',w.radius?w.radius+' m':'Self')+st('Skill',w.ability);
  const act=$('wAct');act.classList.remove('pri','unlock');
  if(own&&eq){act.textContent='Equipped';act.disabled=true}else if(own){act.textContent='Equip';act.disabled=false;act.classList.add('pri')}else if(can){act.textContent='Unlock for '+money(w.price);act.disabled=false;act.classList.add('unlock')}else{act.textContent='You need '+money(w.price);act.disabled=true}
  show3DGun(w.id);return}
 $('wCard').classList.toggle('rare',w.rarity==='rare');
 const dmgTxt=w.dmg+(w.pellets>1?'×'+w.pellets:'')+(w.burst?'×'+w.burst:'');
 const headTxt=w.tiers?w.tiers.join(' / '):w.head?(Math.round(w.dmg*w.head*10)/10)+' ('+Math.round(w.head*100)/100+'×)':'Splash';
 $('wStats').innerHTML=
  '<div class="wstat"><small>Damage</small><b>'+dmgTxt+'</b></div>'+
  '<div class="wstat"><small>'+(w.tiers?'Hit / near / far':'Headshot')+'</small><b>'+headTxt+'</b></div>'+
  '<div class="wstat"><small>Magazine</small><b>'+(w.infinite?'\u221e':w.mag+' / '+resMax(w))+'</b></div>'+
  '<div class="wstat"><small>'+(w.infinite?'Cool down':'Reload')+'</small><b>'+(w.infinite?w.vent:w.reload)+'s</b></div>';
 const act=$('wAct');
 act.classList.remove('pri','unlock');
 if(own&&eq){act.textContent='Equipped';act.disabled=true}
 else if(own){act.textContent='Equip';act.disabled=false;act.classList.add('pri')}
 else if(can){act.textContent='Unlock for '+money(w.price);act.disabled=false;act.classList.add('unlock')}
 else{act.textContent='You need '+money(w.price);act.disabled=true}
 show3DGun(w.id);
}

/* override Armory hooks cleanly */
window.renderArmory=renderWeapons;
$('bArm').onclick=()=>{initAudio();curTab='pri';selId=(AUTH.save&&AUTH.save.pri)||'ar';MODE.cur='arm';renderWeapons();show('arm')};
$('aBack').onclick=()=>{hideStage();MODE.cur='menu';renderMenu();show('menu')};
$('wTabs').addEventListener('click',e=>{
 const b=e.target.closest('button[data-wt]');if(!b)return;
 curTab=b.dataset.wt;if(curTab!=='gear')selId=(AUTH.save&&AUTH.save[curTab])||WEAPONS.find(w=>w.slot===curTab).id;
 renderWeapons();
});
$('wPaneGuns').addEventListener('click',e=>{
 const b=e.target.closest('button[data-w]');if(!b)return;
 const w=W(b.dataset.w),s=AUTH.save;if(!w||!s)return;
 const wasSel=selId===w.id;selId=w.id;
 let fx='';
 if(s.owned.includes(w.id)){
  if(s[w.slot]!==w.id){s[w.slot]=w.id;loadout[w.slot]=w.id;AUTH.persist();fx='equip'}
 }else if(wasSel&&s.cash>=w.price){
  s.cash-=w.price;s.owned.push(w.id);s[w.slot]=w.id;loadout[w.slot]=w.id;AUTH.persist();fx='unlock';
 }
 renderWeapons();if(fx)celebrate(w,fx);
});
$('wAct').onclick=()=>{
 const w=W(selId),s=AUTH.save;if(!w||!s)return;
 let fx='';
 if(s.owned.includes(w.id)){if(s[w.slot]!==w.id)fx='equip';s[w.slot]=w.id;loadout[w.slot]=w.id;AUTH.persist()}
 else if(s.cash>=w.price){s.cash-=w.price;s.owned.push(w.id);s[w.slot]=w.id;loadout[w.slot]=w.id;AUTH.persist();fx='unlock'}
 renderWeapons();if(fx)celebrate(w,fx);
};

window.GUNUI={icon,LOCK_SVG,RAND_SVG,hideStage,celebrate};
})();
