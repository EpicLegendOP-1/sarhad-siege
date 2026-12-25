/* Sarhad Siege · weapon system: 14 weapons, viewmodels, hitscan, explosives */
const WEAPONS=[
 {id:'ar',name:'Assault Rifle',type:'Assault rifle',slot:'pri',price:0,snd:'mid',dmg:12,head:1.25,cd:.1,mag:24,res:96,auto:1,spread:.014,reload:1.6,speed:1,kick:.012,drop:[50,150,.5],sight:{y:0.13,z:0.02},zoom:.75,info:'Full-auto all-rounder'},
 {id:'carbine',name:'Burst Rifle',type:'Burst rifle',slot:'pri',price:3000,snd:'mid',dmg:15,head:1.4,cd:.38,burst:3,burstGap:.07,mag:24,res:96,spread:.009,reload:1.7,speed:1,kick:.014,drop:[60,150,.6],sight:{y:0.137,z:0},zoom:.75,info:'3-round bursts, very accurate'},
 {id:'shotgun',name:'Shotgun',type:'Shotgun',slot:'pri',price:3500,snd:'shotgun',dmg:8,pellets:10,head:1.5,cd:.75,mag:6,res:30,spread:.07,reload:2.1,speed:1,kick:.05,drop:[10,25,.35],sight:{y:0.122,z:0.05},zoom:.75,info:'10 pellets, brutal up close'},
 {id:'crossbow',name:'Crossbow',type:'Precision bow',slot:'pri',price:6700,snd:'bow',dmg:37.5,head:2,cd:.25,mag:1,res:29,spread:.02,adsSpread:0,reload:.42,scopeSens:.8,speed:1,kick:.02,scope:1,scopeZoom:.5,adsRate:22,drop:[999,999,1],info:'Instant bolt, fast scope, big headshot zone'},
 {id:'sniper',name:'Sniper',type:'Sniper',slot:'pri',price:7500,snd:'sniper',dmg:50,head:3,cd:1.08,scopeSens:.667,mag:4,res:20,spread:.05,adsSpread:0,reload:3,speed:.8,kick:.06,scope:1,scopeZoom:.33,adsRate:11,drop:[999,999,1],info:'Quick scope, big headshot zone, 150 headshot, -20% speed'},
 {id:'wildcat',name:'Wildcat',type:'Compact SMG',slot:'pri',price:10000,snd:'wildcat',dmg:10,head:1.5,cd:.046,climb:.0035,mag:32,res:128,auto:1,spread:.026,adsSpread:.012,reload:1.55,speed:1.12,kick:.011,drop:[22,55,.6],sight:{y:0.137,z:0.01},zoom:.78,info:'Extremely fast fire, the aim climbs as you shoot · +12% speed'},
 {id:'gl',name:'Grenade Launcher',type:'Legendary launcher',rarity:'legendary',slot:'pri',price:45000,snd:'launcher',dmg:100,tiers:[100,50,30],radius:5,proj:'grenade',cd:.6,mag:6,res:30,spread:0,reload:2.4,speed:.95,kick:.05,blastJump:1,drop:[999,999,1],sight:{y:0.166,z:0.02},zoom:.75,info:'Legendary · 100 direct hit, 50 close, 30 at the edge · blast yourself into the air'},
 {id:'pistol',name:'Pistol',type:'Pistol',slot:'sec',price:0,snd:'light',dmg:16,head:1.5,cd:.2,mag:13,res:52,spread:.01,reload:1.2,speed:1,kick:.015,equip:.4,drop:[40,80,.6],sight:{y:0.1,z:-0.02},zoom:.75,info:'Quick to draw'},
 {id:'revolver',name:'Revolver',type:'Hand cannon',slot:'sec',price:5000,snd:'heavy',dmg:30,head:5/3,cd:.5,mag:6,res:30,spread:.012,reload:2,speed:1,kick:.05,equip:.5,drop:[40,90,.6],noAds:true,fan:{gap:.24,dmg:20,head:2,spread:.03,kick:.025},info:'Right click: fan the hammer, 6 fast shots'},
 {id:'smg',name:'SMG',type:'Machine pistol',slot:'sec',price:6700,snd:'light',dmg:8,head:1.41,cd:.065,mag:30,res:120,auto:1,spread:.035,reload:1.5,speed:1,kick:.009,equip:.45,drop:[20,50,.5],sight:{y:0.128,z:0},zoom:.75,info:'Very fast fire, wide spread'},
 {id:'spray',name:'Spray',type:'Burst sidearm',slot:'sec',price:1000,snd:'light',dmg:8,head:1.5,cd:.5,burst:3,burstGap:.06,mag:18,res:72,spread:.018,reload:1.4,speed:1.05,kick:.01,equip:.45,pierce:1,drop:[15,35,.5],sight:{y:0.105,z:-0.04},zoom:.75,info:'Armor-piercing bursts · +5% speed · fast equip'},
 {id:'flare',name:'Flare Gun',type:'Fire projectile',slot:'sec',price:3000,snd:'flare',dmg:45,proj:'flare',cd:.42,mag:1,res:3,fixedRes:1,spread:0,reload:.95,speed:1.1,kick:.03,equip:0,drop:[999,999,1],info:'1/3 fire launcher · 20/0.5 s in fire (30 s) + 2–3 s burn (1/0.1 s)'},
 {id:'daggers',name:'Daggers',type:'Throwing knives',slot:'sec',price:4500,snd:'throw',dmg:20,head:1.5,proj:'dagger',burst:2,burstGap:.09,cd:.45,mag:12,res:48,spread:0,reload:1.1,speed:1.1,kick:.01,equip:0,airJump:1,drop:[999,999,1],zoom:.8,info:'Throws 2 · double jump while held · +10% speed'},
 {id:'energy',name:'Energy Pistols',type:'Legendary twin pistols',rarity:'legendary',slot:'sec',price:40000,snd:'energy',dmg:15,head:1.6,cd:.1,mag:1,res:0,fixedRes:1,infinite:1,heat:.045,cool:.55,vent:1.3,auto:1,dual:1,adsDot:1,spread:.006,adsSpread:.002,reload:1.3,speed:1.1,kick:.007,equip:.35,beam:0x46e8ff,drop:[999,999,1],zoom:.82,info:'Legendary · instant light beams, never run out of ammo · overheats if you hold fire too long · red dot when aiming · +10% speed'},
 /* ---------- Melee (slot 3) and Utility (slot 4): no ammo, each has a left-click attack and a right-click ability.
    Distances are metres (the player is 1.75 m tall). Logic, models and effects live in js/arsenal.js. ---------- */
 {id:'fists',name:'Fists',type:'Melee',slot:'mel',melee:1,price:0,dmg:30,cd:.35,equip:.55,reach:2.2,speed:1.05,airJump:1,noAds:1,ability:'Double jump',info:'Fast punches · double jump while held · +5% speed'},
 {id:'knife',name:'Knife',type:'Melee',slot:'mel',melee:1,rarity:'rare',price:2500,dmg:40,crit:150,cd:.6,stanceT:2,stanceCd:0,bsReach:2.2,equip:0,reach:4,speed:1.1,noAds:1,ability:'Backstab',info:'4 m reach · 3x hitbox · right click or F: backstab guard for 2 s, knife in an enemy back = 150 (no cooldown); left click 40 · +10% speed'},
 {id:'chainsaw',name:'Chainsaw',type:'Melee',slot:'mel',melee:1,rarity:'rare',price:2000,dmg:60,cd:.6,equip:.6,reach:2.3,fuel:150,revDps:180,revSpeed:1.85,speed:.9,noAds:1,ability:'Rev & rush',info:'Hold right click: rev it, rush +85% faster and shred anything in front (180 damage a second) · -10% speed'},
 {id:'katana',name:'Katana',type:'Melee',slot:'mel',melee:1,rarity:'rare',price:6700,dmg:45,cd:.7,equip:0,reach:2.3,speed:1,deflect:1,deflectCd:10,deflectDur:2,quickDeflectDur:1.5,noAds:1,ability:'Deflect',info:'Instant draw · right click: 2 s bullet deflect (F quick melee: 1.5 s then swaps back) · 10 s recharge'},
 {id:'scythe',name:'Scythe',type:'Melee',slot:'mel',melee:1,rarity:'rare',price:5000,dmg:35,cd:.7,equip:0,reach:2.5,arc:1,speed:1,dashCd:4,noAds:1,ability:'Dash',info:'Instant draw · wide sweep · right click or F: instant dash where you look (4 s recharge)'},
 {id:'trowel',name:'Trowel',type:'Legendary melee',slot:'mel',melee:1,rarity:'legendary',price:20000,dmg:50,cd:.6,equip:.6,reach:2.2,speed:1.1,buildCd:4,buildRange:17,maxBricks:90,brickLife:20,noAds:1,ability:'Build wall',info:'Legendary · right click: build a giant colourful breakable block wall (20 s, collapses if rammed) · +10% speed'},
 {id:'grenade',name:'Grenade',type:'Utility',slot:'utl',util:1,price:0,dmg:75,radius:5.5,cd:3,fuse:2,equip:.4,speed:1,noAds:1,ability:'Cook & throw',info:'Hold to cook the 2 s fuse, let go to throw · right click: short lob · blast jumps cost a little health'},
 {id:'smoke',name:'Smoke Grenade',type:'Utility',slot:'utl',util:1,rarity:'rare',price:1500,dmg:0,radius:19.5,life:30,cd:.5,charges:3,recharge:0,equip:.4,speed:1,noAds:1,ability:'Smoke screen',info:'3 shots (refills per wave, duel round or buy ammo) · hold left click to aim landing spot · huge thick 30 s cloud'},
 {id:'flash',name:'Flashbang',type:'Utility',slot:'utl',util:1,rarity:'rare',price:2000,dmg:0,radius:32,fuse:1.5,blind:5,cd:.5,charges:2,recharge:0,equip:.4,speed:1,noAds:1,ability:'Flash blind',info:'2 shots (refills per wave, duel round or buy ammo) · hold left click to aim · huge radius, 5 s blind'},
 {id:'satchel',name:'Satchel',type:'Utility',slot:'utl',util:1,rarity:'rare',price:4000,dmg:50,crit:50,radius:4.6,life:90,cd:.45,charges:4,recharge:0,equip:0,speed:1,noAds:1,ability:'Remote detonate',info:'4 shots (refills per wave, duel round or buy ammo) · 50 dmg each up close (3 = 150) · no self-damage'},
 {id:'freeze',name:'Freeze Ray',type:'Utility',slot:'utl',util:1,rarity:'rare',price:5000,dmg:0,radius:4.5,freeze:3.75,slow:2.5,cd:.4,charges:2,recharge:0,equip:.45,speed:1,noAds:1,ability:'Cryo freeze',info:'2 shots (refills per wave, duel round or buy ammo) · freezes everyone in the burst for 3.75 s'},
 {id:'medkit',name:'Medkit',type:'Legendary utility',slot:'utl',util:1,rarity:'legendary',price:30000,dmg:0,quick:30,quickT:.45,long:100,longT:3.5,cd:60,equip:.9,speed:.9,noAds:1,ability:'Self heal',info:'Legendary · left click: quick heal +30 HP · right click: full heal +100 HP · 60 s cooldown · getting hit cancels it'},
];
/* rarity for every weapon: free starters are Common, other paid ones Rare unless set */
WEAPONS.forEach(w=>{if(!w.rarity)w.rarity=w.price>0?'rare':'common'});
WEAPONS.forEach(w=>{w.pellets=w.pellets||1;if(w.melee||w.util){w.mag=1;w.res=0;w.reload=1;w.drop=[999,999,1];w.snd='throw';w.spread=0;w.kick=0}});
const W=id=>WEAPONS.find(w=>w.id===id)||WEAPONS[0];

/* ---------- viewmodels: original designs built from primitives ---------- */
const VM={};
function vp(g,geo,c,kind,sx,sy,sz,x,y,z,rx=0){const m=new THREE.Mesh(geo,c==='glow'?mat(0x3ddc84,1):c==='red'?mat(0xff4030,1):gmat(c,kind));m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.rotation.x=rx;g.add(m);return m}
const B=BOXG,C=CYL;
function barrel(g,r,len,x,y,z,c=0x1b1e22){const m=vp(g,C,c,'metal',r,len,r,x,y,z-len/2);m.rotation.x=Math.PI/2;return m}
/* compact holo sight: open frame, tinted glass and a red dot you line up when aiming */
const SIGHT_GLASS=new THREE.MeshBasicMaterial({color:0x8fd8ff,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide});
function holoSight(g,cy,z){const D=0x1a1d21,base=cy-.06;
 vp(g,B,D,'metal',.05,.022,.09,0,base+.011,z);vp(g,B,D,'metal',.07,.012,.05,0,base+.028,z);
 vp(g,B,D,'metal',.012,.07,.03,-.048,cy,z);vp(g,B,D,'metal',.012,.07,.03,.048,cy,z);vp(g,B,D,'metal',.108,.012,.03,0,cy+.035,z);vp(g,B,D,'metal',.108,.012,.03,0,cy-.035,z);
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(.084,.058),SIGHT_GLASS);gl.position.set(0,cy,z-.005);g.add(gl);
 vp(g,B,'red','',.007,.007,.002,0,cy,z-.006)}
function buildVM(id){
 const g=new THREE.Group(),D=0x1d2024,M=0x3a4048,L=0x59626b,S=0x8a7a5a,T=0x6b4a2b,O=0x4f5640;let mz=-.7;
 if(id==='ar'){vp(g,B,M,'metal',.09,.12,.5,0,0,0);vp(g,B,D,'poly',.08,.09,.26,0,-.01,.34);vp(g,B,D,'poly',.06,.2,.08,0,-.15,-.08,.25);vp(g,B,D,'poly',.06,.14,.08,0,-.12,.14,-.3);
  vp(g,B,L,'metal',.1,.1,.26,0,.005,-.34);barrel(g,.018,.3,0,.02,-.47);vp(g,B,D,'metal',.03,.03,.5,0,.075,-.08);vp(g,B,D,'metal',.05,.06,.1,0,.11,0);vp(g,B,'glow','',.012,.012,.01,0,.12,-.05);mz=-.8}
 if(id==='carbine'){vp(g,B,O,'poly',.09,.13,.46,0,0,0);vp(g,B,D,'poly',.07,.1,.2,0,0,.32);vp(g,B,D,'poly',.06,.18,.09,0,-.15,-.06,.1);vp(g,B,D,'poly',.06,.13,.07,0,-.12,.13,-.3);
  vp(g,B,O,'poly',.1,.09,.24,0,0,-.33);barrel(g,.02,.22,0,.02,-.45);vp(g,B,D,'metal',.07,.07,.14,0,.11,-.02);vp(g,B,'red','',.012,.012,.01,0,.11,-.1);mz=-.68}
 if(id==='shotgun'){vp(g,B,T,'wood',.1,.13,.32,0,-.03,.3);vp(g,B,M,'metal',.1,.12,.3,0,0,0);barrel(g,.03,.62,0,.04,-.15);barrel(g,.026,.5,0,-.03,-.15,0x2a2e33);
  vp(g,B,T,'wood',.09,.08,.2,0,-.04,-.36);vp(g,B,D,'poly',.06,.16,.08,0,-.13,.12,-.3);vp(g,B,'glow','',.01,.01,.01,0,.08,-.75);mz=-.8}
 if(id==='sniper'){vp(g,B,M,'metal',.08,.12,.6,0,0,0);barrel(g,.02,.6,0,.02,-.3);vp(g,B,T,'wood',.07,.15,.28,0,-.04,.4);vp(g,B,D,'poly',.06,.16,.07,0,-.13,.06,-.2);
  barrel(g,.045,.36,0,.13,.17,D);vp(g,C,L,'metal',.055,.03,.055,0,.13,-.2,Math.PI/2);vp(g,C,L,'metal',.05,.03,.05,0,.13,.18,Math.PI/2);vp(g,B,D,'metal',.02,.16,.02,.05,-.08,-.5,.4);vp(g,B,D,'metal',.02,.16,.02,-.05,-.08,-.5,.4);mz=-.92}
 if(id==='crossbow'){vp(g,B,T,'wood',.07,.1,.6,0,-.01,.02);vp(g,B,D,'metal',.04,.03,.5,0,.05,-.05);vp(g,B,L,'metal',.62,.035,.05,0,.05,-.34);
  vp(g,B,D,'metal',.03,.03,.03,.3,.05,-.32);vp(g,B,D,'metal',.03,.03,.03,-.3,.05,-.32);vp(g,B,0xd8d2c0,'poly',.6,.006,.006,0,.06,-.22);vp(g,B,D,'poly',.06,.16,.07,0,-.12,.12,-.3);
  barrel(g,.035,.2,0,.12,.08,D);vp(g,B,0xb0b6bc,'metal',.012,.012,.3,0,.075,-.2);vp(g,B,'red','',.01,.01,.01,0,.12,-.03);mz=-.5}
 if(id==='gl'){vp(g,B,O,'poly',.12,.12,.36,0,0,.04);barrel(g,.06,.42,0,.03,-.12,0x2f3539);vp(g,C,M,'metal',.09,.16,.09,0,-.01,-.02,Math.PI/2);vp(g,B,D,'poly',.06,.17,.08,0,-.14,.12,-.3);
  vp(g,B,D,'poly',.06,.12,.06,0,-.1,-.26);vp(g,B,'red','',.02,.02,.01,.0,.1,-.1);vp(g,B,D,'metal',.04,.07,.08,0,.1,-.05);mz=-.58}
 if(id==='pistol'){vp(g,B,M,'metal',.07,.08,.26,0,0,-.03);vp(g,B,D,'poly',.06,.17,.09,0,-.12,.06,-.2);vp(g,B,D,'metal',.02,.02,.04,0,.055,-.14);vp(g,B,'glow','',.008,.008,.01,0,.05,.08);mz=-.2}
 if(id==='revolver'){vp(g,B,L,'metal',.07,.08,.2,0,0,0);barrel(g,.022,.22,0,.015,-.1);vp(g,C,M,'metal',.05,.09,.05,0,-.01,0,Math.PI/2);vp(g,B,T,'wood',.06,.18,.09,0,-.12,.08,-.3);mz=-.34}
 if(id==='smg'){vp(g,B,D,'poly',.08,.11,.3,0,0,-.02);barrel(g,.018,.14,0,.02,-.17);vp(g,B,M,'metal',.06,.24,.07,0,-.17,-.06);vp(g,B,D,'poly',.06,.15,.07,0,-.12,.1,-.2);
  vp(g,B,L,'metal',.04,.06,.1,0,.085,0);vp(g,B,'glow','',.008,.008,.01,0,.12,0);mz=-.32}
 if(id==='spray'){vp(g,B,0x5a4632,'poly',.075,.09,.26,0,0,-.03);vp(g,B,D,'metal',.05,.05,.12,0,.01,-.2);for(const z of[-.15,-.19,-.23])vp(g,B,0x111111,'metal',.052,.02,.012,0,.04,z);vp(g,B,D,'poly',.06,.26,.08,0,-.17,.05,-.15);vp(g,B,'glow','',.008,.008,.01,0,.05,.06);mz=-.3}
 if(id==='flare'){vp(g,B,0xe0661a,'poly',.09,.1,.24,0,0,-.02);barrel(g,.045,.18,0,.01,-.12,0xc2541a);vp(g,B,0xe0661a,'poly',.07,.18,.09,0,-.13,.07,-.2);vp(g,B,D,'metal',.03,.04,.05,0,.06,.06);mz=-.32}
 if(id==='daggers'){for(const sx of[-1,1]){const k=new THREE.Group();k.position.set(sx*.14,0,0);k.rotation.z=sx*.25;g.add(k);vp(k,B,0x2a2420,'poly',.045,.04,.14,0,0,.05);vp(k,B,0x8a7a5a,'metal',.09,.025,.02,0,0,-.03);vp(k,B,0xd5dbe0,'metal',.035,.012,.24,0,0,-.16);vp(k,B,0xaab2ba,'metal',.012,.014,.24,0,.008,-.16)}g.position.x=-.1;mz=-.3}
 {const w=WEAPONS.find(x=>x.id===id);if(w&&w.sight)holoSight(g,w.sight.y,w.sight.z)}
 const fl=glowSprite(0xffd27a,.25);fl.position.set(0,.02,mz);fl.visible=false;g.add(fl);g.userData.flash=fl;
 g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false}});
 g.scale.setScalar(.62);g.visible=false;camera.add(g);VM[id]=g;
}
WEAPONS.forEach(w=>{if(!w.melee&&!w.util)buildVM(w.id)});
const vmLight=new THREE.PointLight(0xffd890,0,8);vmLight.position.set(.2,-.1,-1);camera.add(vmLight);

/* ---------- firing ---------- */
const RC=new THREE.Raycaster();RC.far=250;
let hitTargets=[];
function rebuildTargets(){hitTargets=[];for(const e of ENEMIES)for(const h of e.hits)hitTargets.push(h);hitTargets.push(...solidMeshes);if(ground)hitTargets.push(ground)}
const PPROJ=[];
function camBasis(){camera.updateMatrixWorld();const q=camera.getWorldQuaternion(new THREE.Quaternion());return{o:new V3().setFromMatrixPosition(camera.matrixWorld),f:new V3(0,0,-1).applyQuaternion(q),r:new V3(1,0,0).applyQuaternion(q),u:new V3(0,1,0).applyQuaternion(q)}}
function shootOnce(w){
 const st=P.ammo[w.id];if(st.mag<=0)return false;
 if(w.infinite){if(P.vent>0)return false;P.heat=Math.min(1,(P.heat||0)+w.heat);if(P.heat>=1){P.vent=w.vent;P.burstLeft=0;SFX.empty()}}else st.mag--;
 if(w.dual){P.dualSide=P.dualSide?0:1;const fl=VM[w.id].userData.flash;if(fl.userData.x===undefined)fl.userData.x=Math.abs(fl.position.x)||.16;fl.position.x=(P.dualSide?-1:1)*fl.userData.x}
 P.recoil=Math.min(1.4,P.recoil+(w.kick*25));
 if(w.climb)pitchO.rotation.x=Math.min(1.5,pitchO.rotation.x+w.climb*(P.adsK>.5?.75:1)); /* the aim climbs a little with each shot */P.kick+=w.kick*(P.adsK>.5?.6:1);P.kickYaw+=rand(-1,1)*w.kick*.35;
 SFX.gun(w.snd);VM[w.id].userData.flash.visible=true;P.flashT=0;vmLight.intensity=2.5;
 const cb=camBasis(),muzzle=new V3().setFromMatrixPosition(VM[w.id].userData.flash.matrixWorld);
 if(w.proj){launchProj(w,cb,muzzle);return true}
 let spread=w.spread*(P.ground?1:1.4);if(P.adsK>.5)spread=w.adsSpread!==undefined?w.adsSpread:w.spread*.45;if(w.id==='shotgun')spread=w.spread*(P.adsK>.5?.75:1);
 let hitAny=false,head=false,killed=false;
 for(let i=0;i<w.pellets;i++){
  const d=cb.f.clone().addScaledVector(cb.r,rand(-1,1)*spread).addScaledVector(cb.u,rand(-1,1)*spread).normalize();
  RC.set(cb.o,d);let h=RC.intersectObjects(hitTargets,false)[0];h=headAssist(cb.o,d,h,w);const end=h?h.point:cb.o.clone().addScaledVector(d,120);
  if(i<3){if(w.beam)beam(muzzle,end,w.beam);else tracer(muzzle,end)}if(!h)continue;
  const e=h.object.userData.enemy;
  if(e&&e.alive){let dmg=w.dmg;const dist=h.distance;if(dist>w.drop[0])dmg*=lerp(1,w.drop[2],clamp((dist-w.drop[0])/(w.drop[1]-w.drop[0]),0,1));
   const isHead=!!h.object.userData.head;if(isHead)dmg*=w.head;if(e.boss&&!w.pierce&&!(isHead&&w.scope))dmg*=.75;hitAny=true;head=head||isHead;if(damageEnemy(e,dmg,isHead))killed=true;spark(h.point,0xff6a4a,2)}
  else{const oh=h.object.userData.onHit;if(oh)oh(w.dmg,h.point);spark(h.point,0xffe08a,1)}
 }
 if(hitAny){hitmark(head,killed);head?SFX.head():SFX.hit()}
 return true;
}
/* energy beam: a bright core line plus a soft glow line, gone in a blink */
function beam(a,b,c){const g=new THREE.BufferGeometry().setFromPoints([a,b]);const m1=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:1}),m2=new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.75,blending:THREE.AdditiveBlending});
 const l1=new THREE.Line(g,m1),l2=new THREE.Line(g,m2);l2.scale.setScalar(1);scene.add(l1,l2);spark(b,c,1);
 FX.push({o:l1,t:.07,kill(){scene.remove(l1);scene.remove(l2);g.dispose();m1.dispose();m2.dispose()}})}
const FIRES=[];
const FLAME_TEX=canvasTex(64,(c,s)=>{
 const g=c.createRadialGradient(s*.5,s*.72,1,s*.5,s*.52,s*.46);
 g.addColorStop(0,'rgba(255,210,110,.9)');g.addColorStop(.38,'rgba(255,115,28,.55)');g.addColorStop(.72,'rgba(220,45,8,.22)');g.addColorStop(1,'rgba(180,20,0,0)');
 c.fillStyle=g;c.beginPath();c.moveTo(s*.5,s*.04);c.bezierCurveTo(s*.82,s*.36,s*.86,s*.78,s*.5,s*.96);c.bezierCurveTo(s*.14,s*.78,s*.18,s*.36,s*.5,s*.04);c.fill();
});
const EMBER_TEX=canvasTex(32,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,235,170,.95)');g.addColorStop(.45,'rgba(255,120,24,.55)');g.addColorStop(1,'rgba(255,40,0,0)');c.fillStyle=g;c.fillRect(0,0,s,s)});
const FIRE_POOL_TEX=canvasTex(128,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,105,22,.32)');g.addColorStop(.5,'rgba(170,45,10,.14)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,s,s)});
const FIRE_POOL_G=new THREE.PlaneGeometry(1,1);FIRE_POOL_G.rotateX(-Math.PI/2);
const FLARE_DUR=30,FLARE_RAD=4.2,FLARE_TICK_DMG=20,FLARE_TICK_MS=.5,FLARE_BURN_SHORT=2,FLARE_BURN_LONG=3,FLARE_BURN_DMG=1,FLARE_BURN_STEP=.1;
function launchProj(w,cb,muzzle){
 const d=cb.f.clone();const g=new THREE.Group();let speed=30,grav=14;
 if(w.proj==='grenade'){d.addScaledVector(cb.u,.06).normalize();g.add(mesh(SPH,0x2f3539,.09,.09,.13,false));g.add(glowSprite(0xff5a2a,.5))}
 if(w.proj==='dagger'){speed=48;grav=5;const b=new THREE.Mesh(BOXG,gmat(0xd5dbe0,'metal'));b.scale.set(.03,.012,.32);g.add(b);const h=new THREE.Mesh(BOXG,gmat(0x2a2420,'poly'));h.scale.set(.04,.04,.12);h.position.z=.2;g.add(h);g.add(glowSprite(0xcfe8ff,.25));
  if(P.burstLeft>0)d.applyAxisAngle(cb.u,.012)}
 if(w.proj==='flare'){speed=36;grav=8.5;g.add(mesh(SPH,mat(0xfff0b0,1),.08,.08,.08,false));const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:FLAME_TEX,color:0xff7a20,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.65}));fl.scale.setScalar(1.4);g.add(fl)}
 g.position.copy(w.proj==='dagger'?cb.o.clone().addScaledVector(cb.f,.4).addScaledVector(cb.u,-.12):muzzle);g.lookAt(g.position.clone().add(d));scene.add(g);
 PPROJ.push({g,v:d.multiplyScalar(speed),t:4,kind:w.proj,grav,w});
}
function projHit(p,q,e){
 if(p.kind==='grenade'){explode(q.clone(),p.w.radius,p.w.dmg,true,{direct:e,tiers:p.w.tiers,jump:p.w.blastJump});return}
 if(p.kind==='flare'){if(e){damageEnemy(e,p.w.dmg,false);e.burn=Math.max(e.burn||0,FLARE_BURN_LONG);hitmark(false,!e.alive)}fireZone(q.x,q.z);return}
 if(p.kind==='dagger'){if(e){const head=q.y>e.g.position.y+e.height*.76;const killed=damageEnemy(e,p.w.dmg*(head?p.w.head:1),head);hitmark(head,killed);head?SFX.head():SFX.hit();spark(q,0xff6a4a,2)}else spark(q,0xe0e8f0,2)}
}
function fireZone(x,z,visualOnly){
 x=clamp(x,-MAP.bx+.5,MAP.bx-.5);z=clamp(z,-MAP.bz+.5,MAP.bz-.5);
 const r=FLARE_RAD,g=new THREE.Group();g.position.set(x,0,z);
 const poolM=new THREE.MeshBasicMaterial({map:FIRE_POOL_TEX,transparent:true,opacity:.35,depthWrite:false});
 const pool=new THREE.Mesh(FIRE_POOL_G,poolM);pool.position.y=.04;pool.scale.setScalar(r*2.05);g.add(pool);
 const flames=[],embers=[],cols=[0xff9a28,0xff6818,0xff4810,0xffb84a];
 const fCount=SETTINGS.gfx==='low'?10:16,eCount=SETTINGS.gfx==='low'?5:10;
 for(let i=0;i<fCount;i++){
  const ang=i/fCount*Math.PI*2+rand(-.3,.3),dist=Math.sqrt(Math.random())*r*.85;
  const bx=Math.cos(ang)*dist,bz=Math.sin(ang)*dist,sc=rand(1.1,1.9),maxH=rand(2.2,3.4);
  const m=new THREE.SpriteMaterial({map:FLAME_TEX,color:cols[i%cols.length],blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.22});
  const sp=new THREE.Sprite(m);sp.position.set(bx,rand(.15,maxH),bz);sp.scale.set(sc*.65,sc,1);g.add(sp);
  flames.push({sp,bx,bz,s:sc,vy:rand(1.3,2.2),maxH,ph:rand(0,6.28)});
 }
 for(let i=0;i<eCount;i++){
  const m=new THREE.SpriteMaterial({map:EMBER_TEX,color:i%2?0xffcc5a:0xff6a18,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.45});
  const sp=new THREE.Sprite(m);const bx=rand(-r,r)*.78,bz=rand(-r,r)*.78,sc=rand(.1,.22);
  sp.position.set(bx,rand(.2,3.2),bz);sp.scale.setScalar(sc);g.add(sp);
  embers.push({sp,bx,bz,vy:rand(1.1,2.2),ph:rand(0,6.28),s:sc});
 }
 let light=null;
 if(SETTINGS.gfx!=='low'&&FIRES.filter(f=>f.light).length<3){light=new THREE.PointLight(0xff6818,1.1,r*2.8);light.position.set(0,1.2,0);g.add(light)}
 spark(new V3(x,.5,z),0xff9428,5);
 scene.add(g);FIRES.push({g,x,z,r,t:FLARE_DUR,T:FLARE_DUR,flames,embers,pool,light,visual:!!visualOnly});SFX.boom();
}
function disposeFire(f){
 scene.remove(f.g);
 f.g.traverse(o=>{if(o.material&&o.material.dispose)o.material.dispose()});
}
function updatePlayerProjectiles(dt){
 const now=performance.now()*.001;
 for(let i=PPROJ.length-1;i>=0;i--){const p=PPROJ[i],q=p.g.position;p.v.y-=p.grav*dt;q.addScaledVector(p.v,dt);p.t-=dt;p.g.lookAt(q.clone().add(p.v));
  if(p.kind==='flare'&&Math.random()<dt*34)spark(q,Math.random()<.5?0xffc44a:0xff4e12,1);
  let hit=p.t<=0||q.y<=.05||pointInSolid(q)||Math.abs(q.x)>MAP.bx||Math.abs(q.z)>MAP.bz,he=null;
  if(!hit)for(const e of ENEMIES){const c=e.g.position,r=e.radius+.25;if(Math.hypot(q.x-c.x,q.z-c.z)<r&&q.y>c.y-.2&&q.y<c.y+e.height){hit=true;he=e;break}}
  if(hit){projHit(p,q.clone().setY(Math.max(q.y,.05)),he);scene.remove(p.g);PPROJ.splice(i,1)}}
 const inFireSet=new Set();
 for(let i=FIRES.length-1;i>=0;i--){const f=FIRES[i];f.t-=dt;
  const fade=clamp(f.t/2.5,0,1),pulse=.86+.14*Math.sin(now*7+f.x);
  if(f.pool)f.pool.material.opacity=.32*fade*pulse;
  if(f.light)f.light.intensity=(.95+.35*Math.sin(now*14+f.x*3))*fade;
  if(f.flames)for(const fl of f.flames){
   fl.sp.position.y+=fl.vy*dt;
   if(fl.sp.position.y>fl.maxH)fl.sp.position.y=.12;
   const k=clamp(fl.sp.position.y/fl.maxH,0,1);
   const env=Math.sin(k*Math.PI); /* soft fade-in at bottom, rises upward, fades almost invisible at top */
   const w=fl.s*(.55+.35*(1-k)),h=fl.s*(.85+.75*k);
   fl.sp.scale.set(w,h,1);
   fl.sp.position.x=fl.bx+Math.sin(now*4+fl.ph+fl.sp.position.y*1.4)*.24;
   fl.sp.position.z=fl.bz+Math.cos(now*3.6+fl.ph+fl.sp.position.y*1.4)*.24;
   fl.sp.material.opacity=.24*env*fade;
  }
  if(f.embers)for(const em of f.embers){
   em.sp.position.y+=em.vy*dt;if(em.sp.position.y>3.4)em.sp.position.y=.18;
   const life=1-em.sp.position.y/3.4;
   em.sp.position.x=em.bx+Math.sin(now*3.2+em.ph+em.sp.position.y)*.32;
   em.sp.position.z=em.bz+Math.cos(now*2.8+em.ph+em.sp.position.y)*.32;
   em.sp.material.opacity=.48*Math.min(1,life*1.6)*fade;
  }
  if(!f.visual)for(const e of ENEMIES.slice()){const c=e.g.position;if(c.y<2.4&&Math.hypot(c.x-f.x,c.z-f.z)<f.r+e.radius)inFireSet.add(e)}
  if(f.t<=0){disposeFire(f);FIRES.splice(i,1)}}
 /* fire damage: 20 dmg every 500 ms while inside fire; stepping out burns 2 s (<500 ms in fire) or 3 s (>=500 ms) at 1 dmg every 100 ms */
 for(const e of ENEMIES.slice()){
  if(inFireSet.has(e)){
   e.inFireT=(e.inFireT||0)+dt;
   e.fireTick=(e.fireTick||0)+dt;
   e.burn=Math.max(e.burn||0,e.inFireT>=FLARE_TICK_MS?FLARE_BURN_LONG:FLARE_BURN_SHORT);
   e.burnTick=0;
   while(e.fireTick>=FLARE_TICK_MS){e.fireTick-=FLARE_TICK_MS;if(e.alive)damageEnemy(e,FLARE_TICK_DMG,false)}
   if(Math.random()<dt*10)spark(e.g.position.clone().setY(e.g.position.y+rand(.3,e.height)),0xffa830,1);
  }else{
   e.inFireT=0;e.fireTick=0;
   if(e.burn>0){
    e.burn=Math.max(0,e.burn-dt);
    e.burnTick=(e.burnTick||0)+dt;
    while(e.burnTick>=FLARE_BURN_STEP){e.burnTick-=FLARE_BURN_STEP;if(e.alive)damageEnemy(e,FLARE_BURN_DMG,false)}
    if(Math.random()<dt*8)spark(e.g.position.clone().setY(e.g.position.y+rand(.3,e.height)),Math.random()<.5?0xffb830:0xff5510,1);
   }else e.burnTick=0;
  }
 }
}
function explode(p,r,dmg,fromPlayer,o){
 SFX.boom();const s=glowSprite(0xff8a3a,1);s.position.copy(p).setY(Math.max(p.y,.6));scene.add(s);FX.push({o:s,t:.45,T:.45,r:r*2.4,grow:1,kill(){scene.remove(s);s.material.dispose()}});
 debris(p.clone().setY(.3),0x6a5a48,8);
 const pd=Math.hypot(p.x-P.pos.x,p.y-(P.pos.y+.9),p.z-P.pos.z);P.shake=Math.max(P.shake,clamp(1-pd/25,0,1)*.6);
 if(fromPlayer){let k=0;const T=o&&o.tiers;for(const e of ENEMIES.slice()){const c=e.g.position,d=Math.hypot(p.x-c.x,p.z-c.z)-e.radius;if(e===(o&&o.direct)||d<r&&Math.abs(p.y-(c.y+e.height/2))<r+e.height/2){
   /* tiered launcher damage: direct hit, close, edge of the blast */
   const dd=T?(e===o.direct?T[0]:d<r*.45?T[1]:T[2]):dmg*(1-clamp(d,0,r)/r*.6);dnRed=!!(T&&e===o.direct);const kd=damageEnemy(e,dd,false);dnRed=false;if(kd)k++;hitmark(false,k>0)}}
  /* blast jump: your own launcher blast throws you away from it (no self damage) */
  if(o&&o.jump){const bx=P.pos.x-p.x,by=P.pos.y+.6-p.y,bz=P.pos.z-p.z,bd=Math.hypot(bx,by,bz),R=r*1.05;
   if(bd<R){const f=1-bd/R*.55,h=Math.hypot(bx,bz)||1,side=Math.min(1,h/R*1.6);P.vy=Math.max(P.vy,(7+9*f)*BLAST_K);P.ground=false;P.vel.x+=bx/h*9*f*side;P.vel.z+=bz/h*9*f*side;P.slide=0;P.shake=Math.max(P.shake,.5)}}}
 else if(pd<r)hurtPlayer(dmg*(1-pd/r*.6),p);
}
/* generous headshot zone: a sphere around each head, bigger for Sniper and Crossbow */
const _hc=new V3();
function headAssist(o,d,h,w){
 let best=null,bt=h?h.distance+.3:1e9;const R=w.headR||(w.scope?.7:.55); /* Sniper and Crossbow share one head zone */
 for(const e of ENEMIES){if(!e.headBox||!e.alive)continue;e.headBox.getWorldPosition(_hc);const t=_hc.clone().sub(o).dot(d);if(t<=0||t>=bt)continue;
  const cp=o.clone().addScaledVector(d,t);const hx=_hc.x-o.x,hz=_hc.z-o.z,dh=d.x*d.x+d.z*d.z,yAt=o.y+d.y*((hx*d.x+hz*d.z)/(dh||1e-6));if(cp.distanceTo(_hc)<R*e.T.scale&&yAt>e.g.position.y+1.56*e.T.scale){ /* never down on the chest band */bt=t;best={object:e.headBox,point:cp,distance:t}}}
 return best||h;
}
/* spare ammo: upgrade levels raise the reserve cap; a refill can be bought mid-match */
const AMMO_REFILL=670,AMMO_UP=[2000,4000];
const resMax=w=>w.fixedRes?w.res:Math.round(w.res*(1+.5*((AUTH.save&&AUTH.save.ammoLvl)||0)));
function cashAvail(){return AUTH.save.cash+(MATCH.state!=='done'?MATCH.cash:0)}
function spend(n){if(cashAvail()<n)return false;const fromMatch=Math.min(MATCH.cash,n);MATCH.cash-=fromMatch;AUTH.save.cash-=n-fromMatch;AUTH.persist();return true}
function buyAmmo(){
 if(MODE.cur!=='play'&&MODE.cur!=='pause')return;
 const ammoFull=Object.keys(P.ammo).every(id=>{const w=W(id);return w.melee||w.util||w.infinite||P.ammo[id].res>=resMax(w)});
 const utilNeed=typeof ARS!=='undefined'&&ARS.S&&Object.keys(ARS.S.uses).some(k=>(ARS.S.uses[k]||0)>0);
 if(ammoFull&&!utilNeed){feed('Ammo and utility are already full');return}
 if(!spend(AMMO_REFILL)){feed('Need $'+AMMO_REFILL+' for ammo refill');SFX.empty();return}
 for(const id in P.ammo){const w=W(id);if(!w.melee&&!w.util&&!w.infinite)P.ammo[id].res=resMax(w)}
 if(typeof ARS!=='undefined'&&ARS.refillAll)ARS.refillAll();
 SFX.pick();feed('Ammo & utility refilled -$'+AMMO_REFILL);hudAmmo();hudTop();if(MODE.cur==='pause')renderPauseInfo();
}
/* Drone Strike ability: buy $2000, upgrade $4000 = 1.5x faster and 1.5x damage */
const STRIKE_PRICE=2000,STRIKE_UP=4000;
const STRIKE={cd:0,active:null};
const strikeLvl=()=>(AUTH.save&&AUTH.save.strike)||0;
const strikeStats=()=>strikeLvl()>=2?{cd:20,dmg:180,r:9,fly:.67}:{cd:30,dmg:120,r:6,fly:1};
function droneStrike(){
 if(MODE.cur!=='play'||!strikeLvl())return;
 if(STRIKE.cd>0||STRIKE.active){feed('Drone strike recharging');SFX.empty();return}
 const st=strikeStats(),cb=camBasis();RC.set(cb.o,cb.f);
 const h=RC.intersectObjects(hitTargets,false)[0];let p=h?h.point.clone():cb.o.clone().addScaledVector(cb.f,25);
 const e=h&&h.object.userData.enemy;if(e)p=e.g.position.clone();
 p.x=clamp(p.x,-MAP.bx+1,MAP.bx-1);p.z=clamp(p.z,-MAP.bz+1,MAP.bz-1);p.y=0;
 const ring=ringMark(p.x,p.z,st.r,0x3ddc84,st.fly+.3);
 const g=new THREE.Group();const body=mesh(BOXG,0x2b3a2e,.5,.25,1.2,false);g.add(body);const wing=mesh(BOXG,0x3a4a3c,1.8,.05,.35,false);g.add(wing);g.add(glowSprite(0x3dff8a,1));
 const from=new V3(p.x-18,30,p.z-18);g.position.copy(from);g.lookAt(p);scene.add(g);
 STRIKE.active={g,from,to:p,t:0,T:st.fly,st,ring,target:e||null};STRIKE.cd=st.cd;SFX.siren();feed('Drone strike inbound');
}
function updateStrike(dt){
 if(STRIKE.cd>0)STRIKE.cd-=dt;
 const a=STRIKE.active;
 if(a){a.t+=dt;if(a.target&&a.target.alive){a.to.x=a.target.g.position.x;a.to.z=a.target.g.position.z;a.ring.o.position.x=a.to.x;a.ring.o.position.z=a.to.z}
  const k=Math.min(1,a.t/a.T);a.g.position.lerpVectors(a.from,a.to,k);a.g.lookAt(a.to);
  if(k>=1){explode(a.to.clone().setY(.5),a.st.r,a.st.dmg,true);P.shake=Math.max(P.shake,.5);scene.remove(a.g);a.ring.t=0;STRIKE.active=null}}
 const el=$('hStrike');if(!el)return;const l=strikeLvl();el.style.display=l?'':'none';$('tStrike').style.display=l?'':'none';
 if(l){const r=STRIKE.cd>0?Math.ceil(STRIKE.cd)+'s':'ready',dk=typeof keyName==='function'&&BINDS.strike?keyName(BINDS.strike):'E';el.textContent='Drone strike'+(l>=2?' II':'')+' ['+dk+'] · '+r;el.classList.toggle('ready',STRIKE.cd<=0&&!STRIKE.active);$('tStrike').classList.toggle('dn',STRIKE.cd>0)}
}
let hmT=0;
function hitmark(head,kill){const h=$('hm');h.style.color=kill?'#ff4d3d':head?'#ffd24a':'#fff';h.style.opacity=1;hmT=.12}
