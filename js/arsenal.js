/* Sarhad Siege · Melee (slot 3) and Utility (slot 4).
   Original models built in code (same gloved hands and sleeves as the guns), first-person animation, every attack and
   ability, the world effects they leave (bricks, smoke, sticky charges, ice) and how they sync in Duels.
   Stats live in WEAPONS (weapons.js). Distances are metres: the player is 1.75 m tall. */
'use strict';
const ARS=(function(){
const G=window.GUN;if(!G||!G.H)return{reset(){},onSwap(){},post(){},tick(){}};
const H=G.H,MT=H.MT,V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
const ss=t=>{t=cl(t,0,1);return t*t*(3-2*t)},bump=(k,a,b)=>{const t=(k-a)/(b-a);return t<=0||t>=1?0:Math.sin(Math.PI*t)};
const ITEMS=WEAPONS.filter(w=>w.melee||w.util);

/* ================= models ================= */
/* item space: the grip runs along +y through the hand centre (thumb at the top), fingers wrap the front (-z) */
const cyl=(r0,r1,y0,y1,x=0,z=0,seg=16)=>new THREE.CylinderGeometry(r1,r0,y1-y0,seg).translate(x,(y0+y1)/2,z);
const latheY=(pts,seg=22,x=0,z=0)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(Math.max(p[0],1e-4),p[1])),seg).translate(x,0,z);
const bx=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const rbx=(w,h,d,x,y,z,r)=>H.box(w,h,d,x,y,-z,r); /* rounded box (z is plain z here) */
const sph=(r,x=0,y=0,z=0,a=18,b=12)=>new THREE.SphereGeometry(r,a,b).translate(x,y,z);
const tor=(R,r,x,y,z,rx=0,ry=0,seg=24)=>{const g=new THREE.TorusGeometry(R,r,8,seg);g.rotateX(rx);g.rotateY(ry);return g.translate(x,y,z)};
/* blade/plate profile drawn as [forward, up] points, t thick across x */
const prof=(pts,t,x=0,b)=>H.ext(pts,t,{x,b:b===undefined?Math.min(.003,t*.3):b});
const A=(p,g,m)=>H.A(p,g,m);
const S_=(c,m,r,x,e)=>H.sm(c,m,r,x||{},e===undefined?1:e);
const MM={
 steel:S_(0xd3dbe2,1,.16,{},1.35),edge:S_(0xf4f8fb,1,.08,{},1.6),dsteel:S_(0x3b4149,.85,.32),gun:S_(0x2a2e34,.6,.4),
 gold:S_(0xffc640,1,.22,{},1.35),brass:S_(0xd9a441,1,.3),
 black:S_(0x1e2125,0,.5),rubber:S_(0x17181b,0,.92),white:S_(0xf1f4f7,0,.38),cream:S_(0xe9e0c8,0,.6),
 red:S_(0xe0332b,0,.42),orange:S_(0xff7d1c,0,.42),yellow:S_(0xffc823,0,.42),green:S_(0x58b947,0,.48),olive:S_(0x667a38,0,.55),
 teal:S_(0x19b9a9,0,.42),blue:S_(0x2f6fd8,0,.4),purple:S_(0x4b2a78,0,.42),grey:S_(0x8b939b,.2,.5),
 wood:MT.wood,woodD:MT.woodD,cord:MT.cord,glove:MT.glove,
 wrap:S_(0x2a1f3d,0,.8,{normalMap:MT.cord.normalMap}),
 brick:null,
 ice:S_(0xc6f2ff,.05,.06,{transparent:true,opacity:.62,depthWrite:false},1.8),
 glowC:new THREE.MeshBasicMaterial({color:0x76f4ff}),glowP:new THREE.MeshBasicMaterial({color:0xc77dff}),glowR:new THREE.MeshBasicMaterial({color:0xff3a24}),
 glowG:new THREE.MeshBasicMaterial({color:0x6dff97}),glowY:new THREE.MeshBasicMaterial({color:0xffd34a}),glowO:new THREE.MeshBasicMaterial({color:0xff8a2a}),
};
/* chainsaw chain: a scrolling stripe texture on a thin loop round the bar */
const CHAIN_T=canvasTex(64,(c,s)=>{c.fillStyle='#2a2d31';c.fillRect(0,0,s,s);for(let i=0;i<8;i++){c.fillStyle=i%2?'#c9d1d8':'#7d868e';c.fillRect(0,i*s/8,s,s/16)}});
CHAIN_T.wrapS=CHAIN_T.wrapT=THREE.RepeatWrapping;CHAIN_T.repeat.set(1,6);
MM.chain=S_(0xffffff,.9,.3,{map:CHAIN_T});
/* colourful building block texture: bright white base with clean bevel & stud highlights so instanceColor pops vibrantly */
const BRICK_T=canvasTex(128,(c,s)=>{c.fillStyle='#ffffff';c.fillRect(0,0,s,s);
 c.fillStyle='rgba(0,0,0,.22)';c.fillRect(0,0,s,s*.07);c.fillRect(0,s*.93,s,s*.07);c.fillRect(0,0,s*.05,s);c.fillRect(s*.95,0,s*.05,s);
 c.fillStyle='rgba(255,255,255,.32)';c.fillRect(s*.06,s*.08,s*.88,s*.09);
 c.fillStyle='rgba(0,0,0,.1)';c.fillRect(s*.06,s*.83,s*.88,s*.09);
 c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=3;c.strokeRect(s*.14,s*.22,s*.72,s*.56)});
MM.brick=S_(0xffffff,0,.55,{map:BRICK_T});
/* katana grip: diamond wrap pattern */
const WRAP_T=canvasTex(64,(c,s)=>{c.fillStyle='#d9a441';c.fillRect(0,0,s,s);c.fillStyle='#1d1a24';for(let k=-1;k<3;k++){c.beginPath();c.moveTo(s/2,k*s/2);c.lineTo(s,k*s/2+s/4);c.lineTo(s/2,k*s/2+s/2);c.lineTo(0,k*s/2+s/4);c.fill()}});
WRAP_T.wrapS=WRAP_T.wrapT=THREE.RepeatWrapping;WRAP_T.repeat.set(3,5);
MM.tsuka=S_(0xffffff,0,.7,{map:WRAP_T});
/* medkit and smoke labels */
const CROSS_T=canvasTex(128,(c,s)=>{c.fillStyle='#f3f5f7';c.fillRect(0,0,s,s);c.fillStyle='#e0332b';c.fillRect(s*.38,s*.14,s*.24,s*.72);c.fillRect(s*.14,s*.38,s*.72,s*.24);c.strokeStyle='#ffc640';c.lineWidth=s*.06;c.strokeRect(s*.04,s*.04,s*.92,s*.92)});
MM.cross=S_(0xffffff,0,.4,{map:CROSS_T});

function newItem(id){const root=new THREE.Group(),S=new THREE.Group();root.add(S);return{id,root,S,parts:{},hands:[],arms:[],custom:1,trig:[0,0,0]}}
function addHand(M,kind,s,at,rot,trig){const h=H.hand(kind,s,trig||null);h.position.copy(at);if(rot)h.rotation.set(rot[0],rot[1],rot[2]);M.root.add(h);M.hands.push(h);return h}
const B={};
/* ---- Fists: taped knuckles and a bright cuff band ---- */
B.fists=M=>{for(const s of[1,-1]){const f=new THREE.Group();M.root.add(f);M.parts[s>0?'fR':'fL']=f;
  const h=H.hand('knife',s);f.add(h);M.hands.push(h);
  A(f,cyl(.027,.027,-.058,.035,0,-.004,14),MT.glove);
  /* item copy for the menu icon: two taped fists */
  {const g=new THREE.Group(),mk=(geo,m)=>g.add(new THREE.Mesh(geo,m));
   mk(rbx(.075,.07,.055,0,0,0,.016),MT.glove);
   for(let i=0;i<4;i++){const x=-.028+i*.0187;mk(rbx(.017,.026,.03,x,.044,.01,.007),MM.white);mk(rbx(.016,.022,.024,x,.03,.036,.007),MT.glove)}
   mk(rbx(.02,.05,.022,s*.045,.01,.03,.009),MT.glove);
   mk(cyl(.031,.031,-.085,-.03,0,0,16),MM.white);mk(cyl(.033,.033,-.068,-.058,0,0,16),MM.red||MM.white);
   g.position.set(s*.05,0,0);g.rotation.set(-.25,s*.25,s*-.12);M.S.add(g)}}
 M.S.visible=false;M.fist=1};
/* ---- Knife: sleek classic combat knife — contoured black grip with steel pins, dark crossguard & gleaming clip-point blade ---- */
B.knife=M=>{const S=M.S;
 /* ergonomic contoured black grip + steel pommel cap & side rivets */
 A(S,rbx(.026,.145,.04,0,-.012,-.002,.011),MM.black);
 for(let i=0;i<3;i++)A(S,rbx(.028,.012,.043,0,-.054+i*.036,-.003,.005),MM.rubber);
 for(const y of[-.048,.024])A(S,cyl(.0045,.0045,-.014,.014,0,0,10).rotateZ(Math.PI/2).translate(0,y,-.002),MM.steel);
 A(S,rbx(.028,.02,.044,0,-.092,-.002,.007),MM.dsteel);
 A(S,tor(.014,.0035,0,-.108,-.002,0,Math.PI/2,18),MM.dsteel);
 /* swept tactical crossguard */
 A(S,rbx(.034,.018,.098,0,.068,-.005,.006),MM.dsteel);
 A(S,rbx(.028,.012,.052,0,.079,-.002,.004),MM.black);
 /* bold clip-point combat blade: satin steel body, razor bevel edge, spine clip & dark fuller groove */
 A(S,prof([[-.02,.082],[.022,.082],[.028,.17],[.025,.255],[.01,.325],[-.008,.355],[-.018,.29],[-.02,.22]],.0075),MM.steel);
 A(S,prof([[.012,.085],[.023,.085],[.029,.17],[.026,.255],[.011,.325],[-.007,.353],[-.002,.32],[.015,.25],[.018,.17]],.008,0,.0008),MM.edge);
 A(S,prof([[-.014,.105],[-.005,.105],[-.005,.255],[-.014,.255]],.0084,0,.0005),MM.dsteel);
 for(let i=0;i<3;i++)A(S,rbx(.0082,.007,.008,0,.095+i*.015,.02,.002),MM.dsteel);
 addHand(M,'knife',1,V(0,-.006,0))};
/* ---- Chainsaw: orange body, rear grip (right hand) and top handle (left hand), long bar with a running chain ---- */
B.chainsaw=M=>{const S=M.S;
 A(S,rbx(.05,.13,.05,0,0,.01,.012),MM.black);                       /* rear grip */
 A(S,rbx(.06,.04,.2,0,.09,-.06,.012),MM.black);                      /* grip top rail */
 A(S,rbx(.13,.17,.26,0,.16,-.2,.03),MM.orange);                      /* engine body */
 A(S,rbx(.135,.05,.2,0,.075,-.2,.015),MM.black);
 for(let i=0;i<5;i++)A(S,bx(.136,.012,.012,0,.2,-.13-i*.032),MM.dsteel); /* cooling fins */
 A(S,cyl(.045,.045,.07,.12,.075,-.24,18).rotateZ(Math.PI/2).translate(.0,.0,0),MM.dsteel);
 A(S,latheY([[0,0],[.035,0],[.038,.02],[0,.02]],18).rotateZ(-Math.PI/2).translate(.07,.17,-.22),MM.black); /* starter cover */
 A(S,rbx(.02,.02,.05,.085,.17,-.22,.006),MM.yellow);
 const top=new THREE.Group();S.add(top);
 for(const[a,b]of[[V(-.06,.24,-.12),V(-.06,.33,-.2)],[V(-.06,.33,-.2),V(.06,.33,-.2)],[V(.06,.33,-.2),V(.06,.2,-.32)]])H.rod(top,a,b,.014,MM.black,10);
 A(S,rbx(.06,.06,.06,0,.15,-.36,.01),MM.dsteel);                   /* clutch housing */
 const bar=new THREE.Group();S.add(bar);
 A(bar,rbx(.014,.075,.62,0,.13,-.66,.03),MM.steel);
 A(bar,rbx(.018,.088,.64,0,.13,-.66,.04),MM.chain);M.chainMat=MM.chain;
 A(S,rbx(.016,.03,.04,0,.13,-.99,.012),MM.steel);
 A(S,bx(.002,.04,.5,.0105,.13,-.66),MM.yellow);
 A(S,cyl(.012,.012,-.02,.02,0,0,10).rotateX(Math.PI/2).translate(-.07,.21,-.12),MM.red);
 M.exhaust=V(-.08,.22,-.3);
 addHand(M,'grip',1,V(0,0,.01),null,V(0,.045,-.05));
 addHand(M,'knife',-1,V(-.045,.33,-.2),[0,0,Math.PI/2]);M.elL=[-.24,-.16,.1]};
/* ---- Katana: long curved blade with a pale edge line, round gold guard, wrapped grip, two hands ---- */
B.katana=M=>{const S=M.S;
 A(S,cyl(.019,.017,-.2,.08,0,0,16),MM.tsuka);
 A(S,latheY([[0,-.225],[.02,-.225],[.022,-.2],[0,-.2]]),MM.gold);
 A(S,cyl(.024,.024,.08,.098,0,0,20),MM.gold);
 A(S,cyl(.052,.052,.098,.108,0,0,28),MM.black);A(S,tor(.052,.004,0,.103,0,Math.PI/2,0,32),MM.gold);
 A(S,cyl(.02,.018,.108,.128,0,0,16),MM.gold);
 const pts=[],edge=[];for(let i=0;i<=12;i++){const t=i/12,y=.12+t*.72,c=.05*t*t;pts.push([-.012+c,y]);edge.push([.016+c-.004*t,y])}
 const tip=[[.006+.05,.86],[-.006+.05,.845]];
 A(S,prof(pts.concat(tip,edge.slice().reverse()),.006),MM.steel);
 A(S,prof(edge.map(([u,y],i)=>[u-.008,y]).concat([[.05,.85]],edge.slice().reverse().map(([u,y])=>[u+.0015,y])),.0064,0,.0006),MM.edge);
 addHand(M,'knife',1,V(0,.02,0));addHand(M,'knife',-1,V(0,-.13,0))};
/* ---- Scythe: dark wood shaft, steel collar, big crescent blade with a violet glowing edge ---- */
B.scythe=M=>{const S=M.S;
 A(S,cyl(.019,.017,-.42,.95,0,0,14),MM.woodD);
 for(const y of[-.43,.4,.9])A(S,cyl(.024,.024,y-.02,y+.02,0,0,16),MM.dsteel);
 A(S,cyl(.026,.026,.2,.26,0,0,16),MM.wrap);A(S,cyl(.026,.026,-.04,.08,0,0,16),MM.wrap);
 A(S,rbx(.05,.08,.07,0,.95,-.01,.012),MM.dsteel);
 const spine=[],edge=[],N=16;for(let i=0;i<=N;i++){const t=i/N,u=.02+.62*t,y=.99+.05*Math.sin(t*Math.PI*.8)-.2*t*t,w=.13*Math.pow(1-t,.75)+.004;spine.push([u,y]);edge.push([u+.03*t*(1-t),y-w])}
 A(S,prof(spine.concat(edge.slice().reverse()),.009),MM.steel);
 A(S,prof(edge.map(([u,y])=>[u,y+.012]).concat(edge.slice().reverse().map(([u,y])=>[u,y-.002])),.0096,0,.0008),MM.glowP);
 A(S,prof(spine.slice(0,N-3).map(([u,y])=>[u,y+.004]).concat(spine.slice(0,N-3).reverse().map(([u,y])=>[u,y-.022])),.0098,0,.0006),MM.purple);
 addHand(M,'knife',1,V(0,.02,0));addHand(M,'knife',-1,V(0,.23,0))};
/* ---- Trowel (Legendary): polished pointed blade on a cranked shank, gold ferrule and bands, a brick in the other hand ---- */
B.trowel=M=>{const S=M.S;
 A(S,latheY([[0,-.09],[.021,-.09],[.025,-.07],[.024,-.02],[.026,.03],[.022,.07],[.0,.07]]),MM.wood);
 for(const y of[-.07,.0])A(S,cyl(.0262,.0262,y-.006,y+.006,0,0,18),MM.gold);
 A(S,latheY([[0,.066],[.02,.066],[.016,.1],[.008,.11],[0,.11]]),MM.gold);
 H.rod(S,V(0,.105,0),V(0,.13,-.05),.007,MM.steel,8);H.rod(S,V(0,.13,-.05),V(0,.15,-.09),.007,MM.steel,8);
 const bl=new THREE.Shape();bl.moveTo(-.075,0);bl.lineTo(.075,0);bl.quadraticCurveTo(.06,.12,0,.27);bl.quadraticCurveTo(-.06,.12,-.075,0);
 const g=new THREE.ExtrudeGeometry(bl,{depth:.004,bevelEnabled:true,bevelThickness:.0012,bevelSize:.0012,bevelSegments:1});g.translate(0,.13,-.092);
 A(S,g,MM.steel);
 const gl=new THREE.Shape();gl.moveTo(-.006,0);gl.lineTo(.006,0);gl.lineTo(.0015,.23);gl.lineTo(-.0015,.23);const g2=new THREE.ShapeGeometry(gl);g2.translate(0,.135,-.0865);A(S,g2,MM.gold);
 const g3=g2.clone();g3.rotateY(Math.PI);g3.translate(0,0,-.0115);A(S,g3,MM.gold);
 /* colourful building block stack in the left hand */
 const br=new THREE.Group();M.root.add(br);M.parts.brick=br;
 A(br,rbx(.11,.034,.22,0,-.016,0,.007),MM.red);
 A(br,rbx(.11,.034,.22,0,.018,0,.007),MM.blue);
 A(br,rbx(.05,.022,.05,-.025,.042,-.05,.006),MM.yellow);A(br,rbx(.05,.022,.05,.025,.042,.05,.006),MM.green);
 const lh=H.hand('support',-1);lh.position.set(.0,-.06,.02);lh.rotation.set(.0,0,-.2);br.add(lh);M.hands.push(lh);
 addHand(M,'knife',1,V(0,0,0))};
/* ---- Grenade: chunky pineapple shell, gold spoon and a pull ring ---- */
B.grenade=M=>{const S=M.S;
 A(S,latheY([[0,-.052],[.03,-.05],[.045,-.03],[.05,0],[.046,.03],[.032,.05],[.02,.056],[0,.056]],24),MM.green);
 for(let i=0;i<3;i++)A(S,tor(.049-Math.abs(i-1)*.004,.0035,0,-.022+i*.022,0,Math.PI/2,0,28),MM.olive);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;A(S,bx(.004,.09,.006,Math.cos(a)*.048,0,Math.sin(a)*.048).rotateY(0),MM.olive)}
 A(S,cyl(.017,.015,.052,.082,0,0,16),MM.dsteel);
 A(S,prof([[-.01,.074],[.008,.074],[.012,.083],[-.08,.04],[-.088,-.01],[-.08,-.012],[-.072,.03]],.016,0),MM.gold);
 const pin=new THREE.Group();S.add(pin);M.parts.pin=pin;A(pin,tor(.016,.0028,.024,.075,.0,0,Math.PI/2,20),MM.steel);
 addHand(M,'grip',1,V(0,-.005,0))};
/* ---- Smoke grenade: grey can with a teal band and vents ---- */
B.smoke=M=>{const S=M.S;
 A(S,cyl(.033,.033,-.075,.075,0,0,22),MM.grey);
 for(const y of[-.075,.075])A(S,tor(.033,.004,0,y,0,Math.PI/2,0,24),MM.dsteel);
 A(S,cyl(.0335,.0335,-.02,.02,0,0,22),MM.teal);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;A(S,cyl(.006,.006,.077,.081,Math.cos(a)*.02,Math.sin(a)*.02,8),MM.black)}
 A(S,cyl(.014,.012,.075,.1,0,0,14),MM.dsteel);
 A(S,prof([[-.006,.094],[.01,.094],[.012,.1],[-.044,.05],[-.044,-.06],[-.036,-.06],[-.036,.046]],.014),MM.teal);
 A(S,tor(.014,.0026,.02,.095,0,0,Math.PI/2,18),MM.steel);
 addHand(M,'knife',1,V(0,-.01,0))};
/* ---- Flashbang: perforated white can with yellow bands ---- */
B.flash=M=>{const S=M.S;
 A(S,cyl(.03,.03,-.07,.07,0,0,22),MM.white);
 for(const y of[-.048,.048])A(S,cyl(.0305,.0305,y-.008,y+.008,0,0,22),MM.yellow);
 for(let r=0;r<2;r++)for(let i=0;i<8;i++){const a=(i+r*.5)/8*Math.PI*2;A(S,cyl(.006,.006,-.006,.006,0,0,8).rotateZ(Math.PI/2).rotateY(-a).translate(Math.cos(a)*.0285,-.012+r*.024,Math.sin(a)*.0285),MM.black)}
 A(S,cyl(.013,.012,.07,.094,0,0,14),MM.dsteel);
 A(S,prof([[-.006,.088],[.01,.088],[.012,.094],[-.04,.05],[-.04,-.06],[-.033,-.06],[-.033,.046]],.014),MM.yellow);
 A(S,tor(.014,.0026,.02,.09,0,0,Math.PI/2,18),MM.steel);
 addHand(M,'knife',1,V(0,-.01,0))};
/* ---- Satchel: 3-bar tactical charge pack with yellow caution band, blinking LED & glowing clicker ---- */
B.satchel=M=>{const S=M.S;
 A(S,rbx(.054,.125,.175,.0,.0,-.09,.012),MM.olive);M.ledAt=V(0,.088,-.09);
 A(S,bx(.058,.024,.178,0,-.022,-.09),MM.yellow);
 for(const z of[-.035,-.09,-.145])A(S,bx(.056,.128,.014,0,0,z),MM.black);
 A(S,rbx(.058,.032,.064,0,.068,-.09,.007),MM.black);
 for(const[a,b]of[[V(.01,.08,-.07),V(.02,.06,-.01)],[V(-.01,.08,-.07),V(-.015,.05,-.012)]])H.rod(S,a,b,.003,a.x>0?MM.red:MM.blue,6);
 addHand(M,'knife',1,V(0,0,.005));
 const det=new THREE.Group();M.root.add(det);M.parts.det=det;
 A(det,rbx(.042,.115,.034,0,0,0,.008),MM.black);A(det,rbx(.045,.02,.036,0,-.03,0,.004),MM.yellow);
 A(det,cyl(.014,.014,.055,.074,0,0,14),MM.glowR);A(det,cyl(.003,.003,.055,.15,.012,.0,6),MM.dsteel);
 const dl=H.hand('knife',-1);dl.position.set(0,-.01,.0);det.add(dl);M.hands.push(dl)};
/* ---- Freeze Ray: white pistol-grip blaster with a frosty glowing coil and a coolant tank ---- */
B.freeze=M=>{const S=M.S;
 A(S,rbx(.034,.12,.05,0,0,.0,.012),MM.white);
 A(S,rbx(.05,.075,.26,0,.085,-.09,.02),MM.white);
 A(S,rbx(.052,.02,.24,0,.05,-.09,.008),MM.blue);
 A(S,H.tube(.032,.036,.2,.36,.09,0,22).rotateY(0),MM.dsteel);
 for(let i=0;i<5;i++)A(S,tor(.036,.006,0,.09,-.24-i*.025,0,0,22),MM.glowC);
 A(S,H.lathe([[.036,.36],[.046,.37],[.05,.4],[.03,.41],[0,.41]],22,.09),MM.white);
 A(S,H.disc(.028,0,.09,.405,false,22),MM.glowC);
 A(S,H.tube(.026,.026,-.02,.16,.155,0,18),MM.ice);
 A(S,H.tube(.015,.015,-.01,.15,.155,0,14),MM.glowC);
 A(S,H.box(.03,.012,.03,0,.18,.0),MM.dsteel);A(S,H.box(.03,.012,.03,0,.18,.14),MM.dsteel);
 A(S,prof([[.01,.045],[.06,.045],[.06,.03],[.02,-.01],[.005,-.01]],.012),MM.white);
 A(S,rbx(.008,.026,.012,0,.03,-.045,.003),MM.dsteel);
 M.muz=V(0,.09,-.42);
 addHand(M,'grip',1,V(0,0,0),null,V(0,.035,-.045))};
/* ---- Medkit (Legendary): white case with a red cross, gold trim and a carry handle ---- */
B.medkit=M=>{const S=M.S;
 A(S,rbx(.18,.13,.065,-.11,-.02,0,.016),MM.white);
 A(S,rbx(.184,.016,.069,-.11,.03,0,.007),MM.gold);
 const f=new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),MM.cross);f.position.set(-.11,-.035,.0465);const aft=M.after=[f];
 const b=f.clone();b.rotation.y=Math.PI;b.position.z=-.0465;aft.push(b);
 const c=f.clone();c.scale.setScalar(.6);c.rotation.y=-Math.PI/2;c.position.set(-.2035,-.02,0);aft.push(c);
 const t=f.clone();t.scale.setScalar(.6);t.rotation.x=-Math.PI/2;t.position.set(-.065,.0595,0);const t2=t.clone();t2.position.x=-.155;aft.push(t,t2);
 for(const x of[-.196,-.024])A(S,rbx(.012,.14,.072,x,-.02,0,.004),MM.gold);
 A(S,rbx(.14,.012,.074,-.11,.048,0,.004),MM.glowG); /* glowing medical status strip */
 A(S,cyl(.016,.016,-.06,.06,0,0,14),MM.black);
 H.rod(S,V(0,.06,0),V(-.025,.06,0),.01,MM.dsteel,8);H.rod(S,V(0,-.06,0),V(-.025,-.06,0),.01,MM.dsteel,8);
 const lid=new THREE.Group();S.add(lid);M.parts.lid=lid;
 addHand(M,'knife',1,V(0,0,0))};

/* build, paint for Low, and register beside the guns */
const ITEMSET={};
function build(w){const M=newItem(w.id);B[w.id](M);
 H.bake(M.S);if(M.after)for(const o of M.after)M.S.add(o);for(const k in M.parts)if(k==='brick'||k==='det')H.bake(M.parts[k]);
 if(M.ledAt){const l=new THREE.Mesh(sph(.008,0,0,0,10,8),MM.glowR);l.position.copy(M.ledAt);M.root.add(l);M.led=l}
 /* sleeves: one per hand, from the wrist back to an elbow below the screen */
 M.hands.forEach((h,i)=>{const fa=H.forearm();M.root.add(fa);M.arms.push({hand:h,fa,el:i===0?(M.elR||[.1,-.24,.12]):(M.elL||[-.1,-.24,.12])})});
 M.root.traverse(o=>{o.castShadow=o.receiveShadow=false;o.frustumCulled=false});
 M.root.scale.setScalar(.62);M.root.visible=false;
 const fl=new THREE.Object3D();fl.visible=false;M.root.add(fl);M.root.userData.flash=fl;
 G.space.add(M.root);VM[w.id]=M.root;G.models[w.id]=M;ITEMSET[w.id]=M}
for(const w of ITEMS){try{build(w)}catch(e){console.error('item model',w.id,e)}}
try{const lo=SETTINGS.gfx==='low';G.low=!lo;G.setLow(lo)}catch(e){}

/* ================= first-person poses and animation ================= */
/* hip pose per item: position in the view [x,y,z] and turn [pitch,yaw,roll] */
const POSE={fists:[0,-.13,-.5,0,0,0],knife:[.18,-.11,-.43,-.7,.34,-.22],chainsaw:[.25,-.3,-.6,-.05,.15,.05],katana:[.17,-.2,-.42,-.75,.25,-.55],
 scythe:[.2,-.36,-.55,-.18,.42,-.12],trowel:[.15,-.17,-.4,-.95,.2,-.3],grenade:[.16,-.17,-.38,.15,-.2,-.1],smoke:[.16,-.17,-.38,.12,-.2,-.1],
 flash:[.16,-.17,-.38,.12,-.2,-.1],satchel:[.17,-.17,-.38,.1,-.25,0],freeze:[.15,-.15,-.42,0,.04,0],medkit:[.2,-.16,-.48,.18,-.5,.1]};
/* fists: knuckles forward, back of the hand up (the grip bar runs across, thumb inward) */
const FQR=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,.74,-.67),V(-1,0,0),V(0,.67,.74)));
const FQL=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,-.74,.67),V(1,0,0),V(0,.67,.74)));
const tE=new THREE.Euler();
const FR=[.35,.25,.1,-.35,-.25,0];
const AN={t:9,kind:'',dur:.3,side:0,draw:9,drawD:.5,id:null,hold:0,ld:0,shake:0,rev:0};
function startAnim(kind,dur,side){AN.t=0;AN.kind=kind;AN.dur=dur;if(side!==undefined)AN.side=side}
const tmpV=V(0,0,0),wv=V(0,0,0),ev=V(0,0,0),UP=V(0,1,0),m4=new THREE.Matrix4();
/* blade trail: a fading ribbon that follows the knife edge during swings (additive, 12 samples, one draw) */
const TR={n:12,a:0,pts:[],mesh:null,id:null};
const TRC={knife:[[0,.35,.004],[0,.14,.004]],katana:[[.04,.84,0],[0,.3,0]]};
function trail(dt,M,active,gold){if(!TR.mesh){const n=TR.n,g=new THREE.BufferGeometry(),pos=new Float32Array(n*2*3),col=new Float32Array(n*2*3),idx=[];
  for(let i=0;i<n-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(idx);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  TR.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));TR.mesh.frustumCulled=false;TR.mesh.renderOrder=9;G.space.add(TR.mesh)}
 if(!M.trT){const c=TRC[M.id];M.trT=new THREE.Object3D();M.trT.position.fromArray(c[0]);M.trB=new THREE.Object3D();M.trB.position.fromArray(c[1]);M.S.add(M.trT,M.trB)}
 if(TR.id!==M.id){TR.id=M.id;TR.pts.length=0}
 TR.a=active?1:Math.max(0,TR.a-dt*7);TR.mesh.visible=TR.a>.01&&M.root.visible;if(!TR.mesh.visible){TR.pts.length=0;return}
 const t=V(0,0,0),b=V(0,0,0);M.trT.getWorldPosition(t);M.trB.getWorldPosition(b);G.space.worldToLocal(t);G.space.worldToLocal(b);
 const now=performance.now();TR.pts.unshift([t,b,now]);if(TR.pts.length>TR.n)TR.pts.length=TR.n;
 while(TR.pts.length>2&&now-TR.pts[TR.pts.length-1][2]>110)TR.pts.pop(); /* short in time, so low frame rates don't draw a huge fan */
 const P_=TR.mesh.geometry.attributes.position,C=TR.mesh.geometry.attributes.color,cA=gold?[1,.78,.3]:[.75,.85,1];
 for(let i=0;i<TR.n;i++){const q=TR.pts[Math.min(i,TR.pts.length-1)],f=(1-Math.min(i,TR.pts.length-1)/Math.max(1,TR.pts.length-1))*TR.a*.42,m=q[0];
  P_.setXYZ(i*2,m.x,m.y,m.z);P_.setXYZ(i*2+1,q[1].x,q[1].y,q[1].z);
  C.setXYZ(i*2,cA[0]*f,cA[1]*f,cA[2]*f);C.setXYZ(i*2+1,cA[0]*f*.15,cA[1]*f*.15,cA[2]*f*.15)}
 P_.needsUpdate=true;C.needsUpdate=true}
function animate(dt,w){const M=ITEMSET[w.id];if(!M)return;const r=M.root,p=POSE[w.id]||[.15,-.17,-.4,0,0,0];
 if(AN.id!==w.id){const keep=AN.t<.05;if(w.id==='knife'&&!keep)sfx.kdraw();AN.id=w.id;AN.draw=keep?9:0;AN.drawD=Math.max(.25,w.equip||.3);if(!keep)AN.t=9}
 AN.t+=dt;AN.draw+=dt;
 const k=AN.t/AN.dur,on=k<1,hs=Math.hypot(P.vel.x,P.vel.z),bk=Math.min(1,hs/5.5)*(P.ground?1:0);
 let x=p[0]+Math.sin(P.bob)*.012*bk,y=p[1]-Math.abs(Math.cos(P.bob))*.014*bk+Math.sin(performance.now()*.0017)*.002,z=p[2],rx=p[3],ry=p[4],rz=p[5]+Math.sin(P.bob)*.02*bk;
 const spr=P.ground&&hs>7&&!on?1:0;AN.spr=mix(AN.spr||0,spr,Math.min(1,dt*8));x-=.03*AN.spr;y-=.04*AN.spr;rx+=.25*AN.spr*(w.melee?1:.4);
 if(P.slide>0){rz+=.25;y-=.03}
 const kind=on?AN.kind:'',id=w.id;
 /* equip: snappy item-specific draw animations */
 if(AN.draw<AN.drawD){const e=1-ss(AN.draw/AN.drawD);
  if(id==='knife'){y-=.24*e;rx-=.8*e;rz+=Math.PI*2*e}
  else if(id==='katana'){x+=.2*e;y-=.22*e;ry-=.9*e;rz+=.85*e}
  else if(id==='scythe'){y-=.36*e;rx-=.7*e;ry+=.6*e}
  else if(id==='chainsaw'){y-=.3*e;rx+=.35*e;x+=(Math.random()-.5)*.01*e}
  else{y-=.28*e;rx-=.6*e;rz+=.4*e}}
 /* attacks */
 if(kind==='slash'){const sd=id==='katana'&&AN.side?-1:1,a=ss(k/.3),b=ss((k-.3)/.7);x+=sd*mix(.14*a,-.28,b)*(1-ss((k-.75)/.25));y+=.12*a-.15*b*(1-ss((k-.8)/.2));rz+=sd*(-1.25*a+2.2*b*(1-ss((k-.8)/.2)));ry+=sd*(.55*a-1.15*b*(1-ss((k-.8)/.2)));rx+=.45*a-.35*b*(1-ss((k-.8)/.2))}
 if(kind==='thrust'){const back=bump(k,0,.42),fw=bump(k,.32,.92);z+=.1*back-.38*fw;y+=.04*back;rx+=.28*back+.62*fw;x-=.12*fw}
 if(kind==='sweep'){const a=ss(k/.28),b=ss((k-.24)/.62),c=ss((k-.8)/.2);x+=.24*a-.58*b*(1-c);ry+=.7*a-1.85*b*(1-c);rz+=-.35*a+.65*b*(1-c);y+=.05*a}
 if(kind==='bash'){const a=ss(k/.28),b=bump(k,.24,.88);y+=.15*a*(1-b)-.06*b;rx+=-1.05*a*(1-b)+.72*b;z-=.15*b}
 if(kind==='saw'){const b=bump(k,0,1);z-=.16*b;rx+=.14*b;x+=(Math.random()-.5)*.016*b;y+=(Math.random()-.5)*.01*b}
 if(kind==='throw'){const a=ss(k/.32),b=bump(k,.28,.88);x+=.07*a*(1-b);y+=.12*a-.06*b;z+=.1*a-.38*b;rx+=-.58*a+1.05*b;rz-=.25*a}
 if(kind==='lob'){const b=bump(k,0,1);y-=.1*b;z-=.24*b;rx+=.72*b}
 if(kind==='build'){const a=ss(k/.3),b=bump(k,.25,.9);y+=.1*a-.06*b;z+=.06*a-.26*b;rx+=-.5*a+.75*b;rz-=.2*b}
 if(kind==='deflect'){x-=.1;y+=.05;rz+=1.35;ry-=.5;rx+=.25}
 if(kind==='fire'){const b=bump(k,0,1);z+=.08*b;rx+=.18*b}
 if(kind==='det'){const b=bump(k,0,1);y+=.03*b;rz-=.12*b}
 /* knife (Rivals-style snappy feel, all original): alternating slashes, a twirl into the backstab stance, a plunge, an inspect flip */
 if(kind==='kslash'){const s=AN.side?1:-1,a=ss(k/.2),b=ss((k-.16)/.4),c=ss((k-.6)/.4),wd=a*(1-b),ct=b*(1-c);
  if(s>0){x+=.12*wd-.3*ct;y+=.09*wd-.07*ct;z+=.04*wd-.15*ct;ry+=.55*wd-1.2*ct;rz+=-.7*wd+1.1*ct;rx+=.2*wd+.32*ct}
  else{x+=-.22*wd+.06*ct;y+=-.06*wd+.08*ct;z+=.03*wd-.14*ct;ry+=-.55*wd+.85*ct;rz+=1*wd-.6*ct;rx+=.12*wd+.38*ct}}
 if(kind==='kstab'){const bk=bump(k,0,.3),f=bump(k,.22,.85);z+=.07*bk-.34*f;y+=.03*bk;x+=.02*bk-.1*f;rx+=.15*bk-.95*f;rz+=.3*f}
 if(id==='knife'){const want=S.bsT>0?1:0;AN.bs=mix(AN.bs||0,want,Math.min(1,dt*(want?16:10)));AN.bsIn=(AN.bsIn||0)+dt;const b=AN.bs;
  if(b>.001){const tr=Math.sin(performance.now()*.011)*.006*b;
   x-=.1*b;y+=.06*b+tr*.4;z-=.14*b;rx-=1.25*b;ry+=.35*b;rz+=1.2*b;
   if(want&&AN.bsIn<.32){const t=1-ss(AN.bsIn/.32);rz-=Math.PI*2*t;y-=.05*t}}}
 if(kind==='bstab'){const f=bump(k,0,.55),tw=bump(k,.2,1);x-=.09*f;z-=.3*f;y+=.02*f;rx-=.85*f;rz+=.45*f+.35*tw}
 if(kind==='kinsp'){const t1=ss(k/.42),up=bump(k,0,.42),v=bump(k,.45,1);ry+=Math.PI*2*t1;y+=.05*up;x-=.04*up;rz+=.2*up;ry-=1.05*v;rx+=.35*v;x-=.08*v;z+=.04*v}
 /* hold states */
 if(id==='grenade'&&AN.hold>0){x+=.05;y+=.06;z+=.1;rx-=.4}
 if(id==='chainsaw'&&AN.rev>0){x+=(Math.random()-.5)*.008;y+=(Math.random()-.5)*.008;rx+=.12;z-=.06}
 if(id==='medkit'&&AN.hold>0){const h=AN.hold,kH=ss(h*4.5);x-=.15*kH;y+=.09*kH+Math.sin(performance.now()*.016)*.007*kH;z-=.06*kH;rx+=.35*kH;ry+=.42*kH}
 if(id==='katana'&&S.deflectT>0&&kind!=='deflect'){x-=.1;y+=.05;rz+=1.35;ry-=.5;rx+=.25}
 /* camera kick */
 x+=AN.shake*(Math.random()-.5)*.02;y+=AN.shake*(Math.random()-.5)*.02;AN.shake=Math.max(0,AN.shake-dt*6);
 G.fitSpace();r.position.set(x,y,z);r.rotation.set(rx,ry,rz);r.scale.setScalar(.62);
 /* fists: each hand punches on its own */
 if(M.fist){const fr=M.parts.fR,fL=M.parts.fL;
  for(const[f,s]of[[fr,1],[fL,-1]]){const mine=on&&kind==='punch'&&AN.side===(s>0?0:1),b=mine?bump(k,0,1):0,g=mine?ss(k/.25)*(1-ss((k-.5)/.5)):0;
   const air=!P.ground?.03:0;f.position.set(s*(.17-.1*b),-.02+air-.03*g+.04*b+Math.sin(performance.now()*.003+s)*.004,-.02-.42*b+.05*g);
   tE.set(FR[0]+FR[3]*b,s*(FR[1]+FR[4]*b),s*(FR[2]+FR[5]*b));f.quaternion.setFromEuler(tE).multiply(s>0?FQR:FQL)}r.rotation.set(0,0,rz-p[5]);}
 if(M.parts.brick){const b=M.parts.brick,cd=S.buildCd>0?1:0;b.position.set(-.33,-.06-.25*ss(Math.min(1,S.buildCd*1.5))*cd,-.06);b.rotation.set(.3,.5,-.25);b.visible=true}
 if(M.parts.det){const d=M.parts.det,pr=kind==='det'?bump(k,0,1):0;d.position.set(-.32,-.02-.02*pr,.02);d.rotation.set(.5,.3,-.2+.15*pr)}
 if(M.led)M.led.visible=((performance.now()/250|0)%2===0);
 if(M.chainMat){CHAIN_T.offset.y-=dt*(AN.rev>0?14:on&&kind==='saw'?8:.4)}
 /* sleeves */
 r.updateMatrixWorld(true);m4.copy(r.matrix).invert();
 for(const arm of M.arms){const e=arm.el;arm.hand.userData.wrist.getWorldPosition(wv);G.space.worldToLocal(ev.copy(wv));ev.x+=e[0];ev.y+=e[1];ev.z+=e[2];ev.applyMatrix4(m4);
  r.worldToLocal(wv);
  const d=ev.sub(wv),len=d.length();arm.fa.position.copy(wv);arm.fa.quaternion.setFromUnitVectors(UP,d.normalize());arm.fa.userData.sleeve.scale.y=len}
 if(TR.mesh&&!TRC[id])TR.mesh.visible=false;
 if(id==='katana')trail(dt,M,on&&kind==='slash'&&k>.25&&k<.8,S.deflectT>0);
 if(id==='knife')trail(dt,M,on&&(kind==='kslash'||kind==='kstab'||kind==='bstab'||kind==='kinsp'&&k<.42)||AN.bsIn<.32&&S.bsT>0,kind==='bstab'||S.bsT>0);
}

/* ================= sounds (made in code) ================= */
const SND={};
function nz(d,v,f0,f1,type='bandpass',q=1.2,delay=0){if(!AC)return;const t=AC.currentTime+delay,n=Math.max(1,Math.floor(AC.sampleRate*d)),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1);
 const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(MG);s.start(t);s.stop(t+d+.02)}
function tn(f,d,type,v,f2,delay=0){if(!AC)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.02)}
/* metal ring: a few inharmonic partials that die away (sounds like struck steel) */
function kring(f,d,v,delay=0){const r=[[1,1],[2.76,.5],[5.4,.25],[8.93,.12]];for(const[m,a]of r)tn(f*m,d/Math.sqrt(m),'sine',v*a,f*m*.995,delay)}
const sfx={
 whoosh(h){nz(.2,.18,h?1600:900,h?500:300,'bandpass',.9)},
 punch(){nz(.05,.4,2600,700,'bandpass',1.2);nz(.1,.4,520,110,'lowpass',1);tn(110,.13,'sine',.4,45)},
 jab(side){nz(.09,.1,side?700:600,side?1900:1600,'bandpass',1.3)},
 bswish(side){const a=side?1:.9;nz(.14,.17,600*a,2400*a,'bandpass',1.5);nz(.2,.14,2600*a,600*a,'bandpass',1.2,.09);kring(2900*a,.25,.014,.1)},
 heavySwish(){nz(.22,.2,300,1200,'bandpass',1.2);nz(.24,.16,1300,260,'bandpass',1,.12);tn(140,.25,'sine',.06,70,.05)},
 slash(){nz(.05,.2,3000,900,'bandpass',1.5);nz(.16,.22,4200,1500,'bandpass',2);tn(2600,.2,'sine',.035,2400)},
 stab(){nz(.12,.3,700,150,'lowpass',1);tn(140,.12,'triangle',.2,60)},
 crit(){tn(1400,.25,'triangle',.12,700);tn(2100,.3,'sine',.08,1900,.03);nz(.2,.3,900,200,'lowpass',1)},
 clang(){tn(1850,.5,'triangle',.11,1800);tn(2770,.4,'sine',.07,2700);nz(.05,.25,6000,3000,'highpass',.7)},
 thud(){nz(.12,.4,300,80,'lowpass',.8);tn(70,.15,'sine',.3,40)},
 brick(i){nz(.07,.25,900+i*40,300,'bandpass',1.5);tn(180+i*8,.08,'square',.04,120)},
 crumble(){nz(.3,.25,1200,200,'bandpass',.8)},
 pin(){tn(2400,.05,'square',.04,2000);tn(1800,.12,'triangle',.05,1700,.05)},
 bounce(){tn(600,.06,'triangle',.06,400)},
 hiss(){nz(1.6,.22,3000,900,'highpass',.5)},
 flashBang(){nz(.4,.5,4000,800,'bandpass',.6);tn(60,.4,'sine',.3,30)},
 ring(){tn(3600,3.4,'sine',.05,3500)},
 beep(){tn(2200,.06,'square',.03,2200)},
 click(){tn(1200,.03,'square',.05,900)},
 cryo(){nz(.5,.25,7000,2000,'highpass',.8);tn(2600,.4,'sine',.06,4200);tn(3900,.5,'sine',.04,5200,.05)},
 shatter(){nz(.35,.35,6000,1500,'highpass',.9);for(let i=0;i<4;i++)tn(3000+i*900,.15,'triangle',.04,2000,i*.03)},
 heal(){tn(660,.18,'sine',.08,660);tn(990,.3,'sine',.07,990,.12);tn(1320,.4,'sine',.05,1320,.24)},
 zip(){nz(.25,.18,1500,4000,'bandpass',2)},
 cancel(){tn(300,.15,'square',.04,150)},
 dash(){nz(.3,.3,500,2500,'bandpass',1.2);tn(300,.25,'sawtooth',.05,900)},
 /* knife sounds: air swish (rises then falls, pitch per side) with a thin blade shimmer, a poke, a meaty cut on hit,
    a steel scrape + ring when the stance comes up, a slide back down, a draw ring, and a big layered backstab with an echo tail */
 kswish(side){const a=side?1:.85;nz(.1,.15,700*a,2900*a,'bandpass',1.6);nz(.15,.13,3200*a,700*a,'bandpass',1.3,.07);nz(.06,.04,8000,5000,'highpass',.8,.06);kring(4300*a,.14,.012,.07)},
 kpoke(){nz(.08,.18,900,3600,'bandpass',1.8);nz(.06,.06,7000,4500,'highpass',.8,.03);kring(3900,.12,.012,.04)},
 kcut(){nz(.07,.32,2800,700,'bandpass',1.6);nz(.13,.34,600,90,'lowpass',1.1,.01);tn(170,.09,'sine',.22,70,.005)},
 unsheath(){nz(.3,.14,1600,8500,'bandpass',4.5);nz(.18,.07,500,1700,'bandpass',1.1,.05);kring(3100,.8,.05,.22);kring(4650,.6,.025,.24)},
 sheath(){nz(.22,.09,6000,1500,'bandpass',3);tn(950,.05,'square',.018,700,.19)},
 kdraw(){nz(.22,.1,2000,7000,'bandpass',4);kring(3400,.5,.03,.16)},
 backstab(){tn(120,.32,'sine',.6,32);tn(60,.4,'sine',.35,30,.02);nz(.16,.5,900,120,'lowpass',1.2);nz(.1,.3,3400,800,'bandpass',1.6,.01);nz(.22,.16,1400,300,'bandpass',.9,.05);
  kring(1760,1,.09,.05);kring(2640,.9,.06,.08);for(let i=1;i<=3;i++){kring(1760,.5,.03/i,.05+i*.16);kring(2640,.45,.02/i,.08+i*.16)}},
 ready(){tn(1000,.06,'sine',.05,1000);tn(1500,.08,'sine',.05,1500,.06)},
};
/* chainsaw engine: one looping oscillator pair that follows the revs */
const ENG={o:null};
function engine(on,rev){if(!AC)return;if(on&&!ENG.o){const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain(),lfo=AC.createOscillator(),lg=AC.createGain();
  o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=900;g.gain.value=0;lfo.frequency.value=31;lg.gain.value=12;lfo.connect(lg);lg.connect(o.frequency);
  o.connect(f);o2.connect(f);f.connect(g);g.connect(MG);o.start();o2.start();lfo.start();Object.assign(ENG,{o,o2,f,g,lfo})}
 if(!ENG.o)return;const t=AC.currentTime,base=rev?140:62;ENG.o.frequency.setTargetAtTime(base,t,.08);ENG.o2.frequency.setTargetAtTime(base*1.5,t,.08);ENG.f.frequency.setTargetAtTime(rev?2400:700,t,.1);
 ENG.g.gain.setTargetAtTime(on?(rev?.07:.03):0,t,.05);
 if(!on){const e=ENG;setTimeout(()=>{if(ENG===e&&e.g.gain.value<.002){try{e.o.stop();e.o2.stop();e.lfo.stop()}catch(_){}ENG.o=null}},400)}}

/* ================= shared helpers ================= */
const S={cd:0,bsT:0,bsCd:0,abCd:{},fuel:150,revT:0,deflectT:0,dashCd:0,buildCd:0,charges:[],uses:{},recharge:{},hold:0,heal:null,healCd:0,cook:-1,lastHp:150};
const camB=()=>camBasis();
const eye=()=>new V3(P.pos.x,P.pos.y+P.eye,P.pos.z);
const inDuel=()=>typeof DUEL!=='undefined'&&DUEL.active;
const tx=(m,rel)=>{if(inDuel()&&DUEL.state!=='done')DUEL.tx(m,rel!==false)};
const fightOn=()=>!inDuel()||DUEL.state==='fight';
/* hit something with my weapon (bots and the duel rival go through the same function); remembers which item did it */
function hitE(e,d,head,id){if(!e||!e.alive||!(d>0))return false;const was=typeof DUEL!=='undefined'?DUEL._w:null;if(typeof DUEL!=='undefined')DUEL._w=id;let k=false;try{k=damageEnemy(e,d,head)}finally{if(typeof DUEL!=='undefined')DUEL._w=was}return k}
/* enemies in front of me within reach (single closest, or everyone for a sweep); hMul widens hitbox without extending reach */
function meleeTargets(reach,cone,all,hMul=1,noDrone=false){const o=eye(),cb=camB(),f=V(cb.f.x,0,cb.f.z).normalize(),out=[];
 for(const e of ENEMIES){if(!e.alive)continue;if(e.type==='drone'&&(noDrone||e.g.position.y>P.pos.y+3.2*hMul))continue;if(e.remote&&!e.g.visible)continue;
  const c=e.g.position,dx=c.x-o.x,dz=c.z-o.z,hd=Math.hypot(dx,dz),d=hd-e.radius;if(d>reach)continue;
  const top=c.y+e.height,bot=c.y;if(o.y<bot-1.2*hMul||o.y>top+1.4*hMul)continue;
  const ang=hd<.05?0:Math.acos(cl((dx*f.x+dz*f.z)/hd,-1,1)),hitAng=hMul>1?Math.atan2(e.radius*(hMul-1),Math.max(.2,hd)):0;
  if(ang>cone+hitAng&&d>.35*hMul)continue;
  const ty=cl(o.y,bot+.3,top-.2);if(!rawLOS(o,V(c.x,ty,c.z)))continue;
  out.push({e,d,ang})}
 out.sort((a,b)=>a.d+a.ang-b.d-b.ang);return all?out:out.slice(0,1)}
const _LR=new THREE.Raycaster();
function rawLOS(a,b){const d=b.clone().sub(a),l=d.length();if(l<.05)return true;_LR.set(a,d.normalize());_LR.far=Math.max(.05,l-.3);return _LR.intersectObjects(solidMeshes,false).length===0}
function isBehind(e){const fx=Math.sin(e.yaw||0),fz=Math.cos(e.yaw||0),dx=P.pos.x-e.g.position.x,dz=P.pos.z-e.g.position.z,l=Math.hypot(dx,dz)||1;return (fx*dx+fz*dz)/l< -.45}
function feedback(killed,head,crit){hitmark(head||crit,killed);if(crit)sfx.crit();else head?SFX.head():SFX.hit()}
function hitFx(e,col){const p=e.g.position.clone();p.y+=Math.min(e.height*.6,1.3);spark(p,col||0xff6a4a,3)}

/* ================= world effects ================= */
/* --- colourful breakable block wall (Trowel): ~5.1 m tall x 5.25 m wide (between Juggernaut and Titan) --- */
const BRICK={w:1.05,h:.85,d:.52,hp:60};
const BLOCK_COLS=[0xff4545,0x3b8bff,0xffd22b,0x34d058,0xff8524,0xa855f7,0x1cd4d4,0xff5ca8];
const BR_IM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),MM.brick,160);BR_IM.count=0;BR_IM.castShadow=true;BR_IM.receiveShadow=true;BR_IM.frustumCulled=false;
const HIDE=new THREE.MeshBasicMaterial({visible:false});
const BRICKS=[];let brickSeq=0;
const _bm=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_bs=V(1,1,1),_bc=new THREE.Color();
function brickColor(b){return _bc.setHex(b.col||BLOCK_COLS[0])}
function addBrick(b){/* b: {id,wid,owner,x,y,z,ax (0: long side along x, 1: along z),fly:[x,y,z]} */
 b.hp=BRICK.hp;b.t=0;b.life=(W('trowel').brickLife||20);b.land=b.fly?.18+b.k*.018:0;b.from=b.fly?V(b.fly[0],b.fly[1],b.fly[2]):null;b.solid=null;
 b.wid=b.wid||String(b.id||'').replace(/\d+$/,'');
 b.col=b.col||BLOCK_COLS[Math.abs(((b.k||0)*3+Math.round(b.x*2+b.y*3+b.z*2)))%BLOCK_COLS.length];
 const sx=b.ax?BRICK.d:BRICK.w,sz=b.ax?BRICK.w:BRICK.d;b.sx=sx;b.sz=sz;
 const m=new THREE.Mesh(BOXG,HIDE);m.scale.set(sx,BRICK.h,sz);m.position.set(b.x,b.y+BRICK.h/2,b.z);m.userData.onHit=(d)=>damageBrick(b,d,true);m.userData.brick=b;m.updateMatrixWorld(true);b.m=m;
 BRICKS.push(b);if(!b.land)solidify(b);
 const mine=BRICKS.filter(x=>x.owner===b.owner);if(mine.length>(W('trowel').maxBricks||90))removeBrick(mine[0],false)}
function solidify(b){if(b.solid||b.dead)return;
 /* never close a brick on top of someone: skip it if a body stands there */
 const s={x0:b.x-b.sx/2,x1:b.x+b.sx/2,y0:b.y,y1:b.y+BRICK.h,z0:b.z-b.sz/2,z1:b.z+b.sz/2,m:b.m,cover:false,brick:b};
 const body=(x,z,y)=>x>s.x0-.42&&x<s.x1+.42&&z>s.z0-.42&&z<s.z1+.42&&y<s.y1&&y+1.75>s.y0;
 if(body(P.pos.x,P.pos.z,P.pos.y)){b.wait=(b.wait||0)+1;if(b.wait>60){removeBrick(b,false)}return}
 for(const e of ENEMIES)if(e.alive&&e.type!=='drone'&&body(e.g.position.x,e.g.position.z,e.g.position.y)){b.wait=(b.wait||0)+1;if(b.wait>60)removeBrick(b,false);return}
 b.solid=s;solids.push(s);solidMeshes.push(b.m);rebuildTargets();if((b.k||0)%3===0)sfx.brick(b.k||0)}
function removeBrick(b,fx){if(b.dead)return;b.dead=true;const i=BRICKS.indexOf(b);if(i>=0)BRICKS.splice(i,1);
 if(b.solid){const j=solids.indexOf(b.solid);if(j>=0)solids.splice(j,1);const k=solidMeshes.indexOf(b.m);if(k>=0)solidMeshes.splice(k,1);rebuildTargets()}
 if(fx){debris(V(b.x,b.y+BRICK.h*.5,b.z),b.col||0xff4545,6);sfx.crumble()}}
function damageBrick(b,d,mine){if(b.dead||!b.solid)return;b.hp-=d;if(b.hp<=0){removeBrick(b,true);if(inDuel())tx({t:'u',k:'bd',id:b.id})}}
function brickAt(q,d){for(const b of BRICKS){const s=b.solid;if(s&&q.x>s.x0-.08&&q.x<s.x1+.08&&q.z>s.z0-.08&&q.z<s.z1+.08&&q.y>s.y0-.08&&q.y<s.y1+.08){damageBrick(b,d);return true}}return false}
function bricksBlast(p,r,d){for(const b of BRICKS.slice()){const dd=Math.hypot(b.x-p.x,b.y+BRICK.h*.5-p.y,b.z-p.z);if(dd<r)damageBrick(b,d*(1-dd/r*.5))}}
function clearBricks(){for(const b of BRICKS.slice())removeBrick(b,false);BRICKS.length=0}
function toppleWall(wid,fx,fz){let hit=0;
 for(const b of BRICKS){if(b.dead||b.fall||b.wid!==wid)continue;
  if(b.solid){const j=solids.indexOf(b.solid);if(j>=0)solids.splice(j,1);const k=solidMeshes.indexOf(b.m);if(k>=0)solidMeshes.splice(k,1);b.solid=null}
  const dx=b.x-fx,dz=b.z-fz,l=Math.hypot(dx,dz)||1;
  b.fall={t:0,vx:dx/l*(2.5+Math.random()*2.5)+rand(-.8,.8),vy:1.2+Math.random()*2,vz:dz/l*(2.5+Math.random()*2.5)+rand(-.8,.8),rx:rand(-5,5),rz:rand(-5,5),px:b.x,py:b.y+BRICK.h/2,pz:b.z};
  hit++}
 if(hit){rebuildTargets();sfx.crumble()}}
function tickBricks(dt){let n=0;const pSpd=Math.hypot(P.vel.x,P.vel.z);
 for(const b of BRICKS.slice()){b.t+=dt;
  if(b.fall){const f=b.fall;f.t+=dt;f.vy-=16*dt;f.px+=f.vx*dt;f.py=Math.max(BRICK.h*.35,f.py+f.vy*dt);f.pz+=f.vz*dt;
   if(f.t>.55){removeBrick(b,true);continue}
   const sc=Math.max(.1,1-f.t/.65);tmpV.set(f.px,f.py,f.pz);_bs.set(b.sx*sc,BRICK.h*sc,b.sz*sc);
   _bq.setFromEuler(new THREE.Euler(f.rx*f.t,0,f.rz*f.t));_bm.compose(tmpV,_bq,_bs);BR_IM.setMatrixAt(n,_bm);
   brickColor(b);BR_IM.setColorAt(n,_bc);n++;continue}
  if(b.land&&b.t<b.land&&b.from){const k=ss(b.t/b.land);tmpV.set(mix(b.from.x,b.x,k),mix(b.from.y,b.y+BRICK.h/2,k)+Math.sin(k*Math.PI)*1.4,mix(b.from.z,b.z,k));}
  else{tmpV.set(b.x,b.y+BRICK.h/2,b.z);if(!b.solid)solidify(b)}
  if(b.t>b.life){removeBrick(b,true);continue}
  /* if player or any ground entity runs into a settled wall, the whole wall topples down */
  if(b.solid&&b.t>b.land+.3){const s=b.solid,pad=.58;
   if(pSpd>1.2&&P.pos.x>s.x0-pad&&P.pos.x<s.x1+pad&&P.pos.z>s.z0-pad&&P.pos.z<s.z1+pad&&P.pos.y<s.y1&&P.pos.y+1.75>s.y0){toppleWall(b.wid,P.pos.x,P.pos.z);continue}
   let rammed=0;for(const e of ENEMIES){if(!e.alive||e.type==='drone')continue;const ep=e.g.position,r=e.radius+.22;
    if(ep.x>s.x0-r&&ep.x<s.x1+r&&ep.z>s.z0-r&&ep.z<s.z1+r&&ep.y<s.y1&&ep.y+e.height>s.y0){toppleWall(b.wid,ep.x,ep.z);rammed=1;break}}
   if(rammed)continue}
  const sink=b.t>b.life-.6?(b.t-(b.life-.6))/.6:0,sc=1-sink*.6;
  _bs.set(b.sx*sc,BRICK.h*sc,b.sz*sc);_bq.identity();if(b.land&&b.t<b.land)_bq.setFromEuler(new THREE.Euler(b.t*9,b.t*5,0));
  _bm.compose(tmpV,_bq,_bs);BR_IM.setMatrixAt(n,_bm);
  const dmgTint=.55+.45*cl(b.hp/BRICK.hp,0,1);brickColor(b).multiplyScalar(dmgTint);BR_IM.setColorAt(n,_bc);
  n++}
 BR_IM.count=n;if(n){BR_IM.instanceMatrix.needsUpdate=true;if(BR_IM.instanceColor)BR_IM.instanceColor.needsUpdate=true}
 if(!BR_IM.parent)scene.add(BR_IM)}
/* lay out a giant colourful wall: 5 blocks wide x 6 rows high (~5.25 m wide x 5.1 m tall — bigger than Juggernaut, almost Titan size) */
function planWall(at,face){const ax=Math.abs(face.x)>Math.abs(face.z)?1:0,out=[];
 let gy=0;for(const s of solids)if(!s.brick&&at.x>s.x0&&at.x<s.x1&&at.z>s.z0&&at.z<s.z1&&s.y1<=at.y+.6&&s.y1>gy)gy=s.y1;
 for(let row=0;row<6;row++){const n=5;
  for(let i=0;i<n;i++){const o=(i-(n-1)/2)*BRICK.w;const x=ax?at.x:at.x+o,z=ax?at.z+o:at.z;out.push({x:+x.toFixed(2),y:+(gy+row*BRICK.h).toFixed(2),z:+z.toFixed(2),ax,k:out.length})}}
 return out}

/* --- smoke clouds --- */
const SMOKE_T=canvasTex(128,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(235,238,240,.95)');g.addColorStop(.45,'rgba(220,224,228,.7)');g.addColorStop(.8,'rgba(210,214,218,.22)');g.addColorStop(1,'rgba(210,214,218,0)');c.fillStyle=g;c.fillRect(0,0,s,s);
 const r=gRand(19);for(let i=0;i<40;i++){c.fillStyle='rgba(180,186,192,'+(.05+r()*.08)+')';c.beginPath();c.arc(s*(.25+r()*.5),s*(.25+r()*.5),s*(.05+r()*.12),0,7);c.fill()}});
const SMOKES=[];
function smokeCloud(p,r,life,col){col=col||0xd9dde2;const g=new THREE.Group();g.position.copy(p);const n=SETTINGS.gfx==='low'?16:28,puffs=[];
 for(let i=0;i<n;i++){const m=new THREE.SpriteMaterial({map:SMOKE_T,color:col,transparent:true,depthWrite:false,opacity:0,fog:true});const sp=new THREE.Sprite(m);
  const a=i/n*Math.PI*2+rand(-.3,.3),d=Math.sqrt(Math.random())*r*.68;sp.userData={x:Math.cos(a)*d,y:rand(.5,r*.52),z:Math.sin(a)*d,s:rand(r*.9,r*1.38),ph:rand(0,6),rot:rand(-.15,.15)};sp.position.set(sp.userData.x,sp.userData.y,sp.userData.z);sp.renderOrder=4;g.add(sp);puffs.push(sp)}
 scene.add(g);const s={g,p:p.clone(),r,t:0,life,puffs};SMOKES.push(s);
 /* puts out fire under it */
 for(let i=FIRES.length-1;i>=0;i--){const f=FIRES[i];if(Math.hypot(f.x-p.x,f.z-p.z)<r+f.r*.5){f.t=Math.min(f.t,.6)}}
 return s}
function tickSmokes(dt){let inside=0;const e=eye();
 for(let i=SMOKES.length-1;i>=0;i--){const s=SMOKES[i];s.t+=dt;const k=s.t/s.life,grow=ss(s.t/1.1),fade=1-ss((s.t-(s.life-3))/3);
  for(const sp of s.puffs){const u=sp.userData;sp.scale.setScalar(u.s*(.35+.65*grow)*(1+.08*Math.sin(s.t*.6+u.ph)));sp.position.set(u.x+Math.sin(s.t*.3+u.ph)*.4,u.y+s.t*.02,u.z+Math.cos(s.t*.25+u.ph)*.4);sp.material.rotation+=u.rot*dt;
   const dc=sp.position.clone().add(s.g.position).distanceTo(e),near=cl((dc-1)/3,0,1);sp.material.opacity=.99*grow*fade*(.45+.55*near)}
  const d=e.distanceTo(V(s.p.x,Math.min(e.y,s.p.y+s.r*.55),s.p.z));if(d<s.r*.92)inside=Math.max(inside,(1-d/(s.r*.92))*fade*grow);
  if(s.t>=s.life){scene.remove(s.g);s.puffs.forEach(sp=>sp.material.dispose());SMOKES.splice(i,1)}}
 const fx=$('smokeFx');if(fx)fx.style.opacity=Math.min(.98,inside*2.4).toFixed(2)}
/* does a line pass through smoke? (bots cannot see through it; neither can aim assist) */
function smokeBlocks(a,b){for(const s of SMOKES){if(s.t<.6||s.t>s.life-1.5)continue;const c=V(s.p.x,s.p.y+s.r*.35,s.p.z),ab=b.clone().sub(a),l=ab.length();if(!l)continue;ab.divideScalar(l);
  const t=cl(c.clone().sub(a).dot(ab),0,l),q=a.clone().addScaledVector(ab,t);if(q.distanceTo(c)<s.r*.8)return true}return false}
function inSmoke(p){for(const s of SMOKES)if(s.t>.6&&s.t<s.life-1.5&&Math.hypot(p.x-s.p.x,p.z-s.p.z)<s.r*.8&&p.y<s.p.y+s.r)return true;return false}

/* --- thrown things: grenades, smoke, flash, satchels, cryo shots --- */
const THROWN=[];let thrSeq=0;
function itemMesh(kind){const M=ITEMSET[kind==='frag'?'grenade':kind==='cryo'?'freeze':kind];const g=new THREE.Group();
 if(kind==='cryo'){g.add(new THREE.Mesh(sph(.12,0,0,0,14,10),MM.ice));g.add(new THREE.Mesh(sph(.06,0,0,0,10,8),MM.glowC));g.add(glowSprite(0x7ff3ff,.9));return g}
 if(M){M.S.traverse(o=>{if(o.isMesh){const m=new THREE.Mesh(o.geometry,o.material);o.updateMatrix();m.applyMatrix4(o.matrix);g.add(m)}})}
 if(kind==='satchel'){const l=new THREE.Mesh(sph(.012,0,.1,-.09,8,6),MM.glowR);g.add(l);g.userData.led=l}
 g.scale.setScalar(kind==='satchel'?1.6:1.5);return g}
function throwItem(kind,o,v,opt={}){const g=itemMesh(kind);g.position.copy(o);scene.add(g);
 const t={id:opt.id||('t'+(++thrSeq)+(AUTH.uid?AUTH.uid.slice(0,4):'')),kind,g,v:v.clone(),t:0,fuse:opt.fuse||0,mine:!opt.remote,remote:!!opt.remote,stuck:null,spin:V(rand(-8,8),rand(-8,8),rand(-8,8)),life:opt.life||0,grav:opt.grav||14};
 if(kind==='cryo'){t.grav=6}
 THROWN.push(t);
 if(t.mine&&inDuel())tx({t:'u',k:'th',id:t.id,kind,o:[+o.x.toFixed(2),+o.y.toFixed(2),+o.z.toFixed(2)],v:[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)],f:opt.fuse||0});
 if(kind==='satchel'&&t.mine){t.hit=new THREE.Mesh(BOXG,HIDE);t.hit.scale.set(.5,.4,.5);t.hit.userData.onHit=()=>popSatchel(t);scene.add(t.hit)}
 return t}
function popSatchel(t){if(t.dead)return;if(t.mine)detonate(t);else tx({t:'u',k:'pop',id:t.id})}
function removeThrown(t){t.dead=true;scene.remove(t.g);if(t.hit)scene.remove(t.hit);const i=THROWN.indexOf(t);if(i>=0)THROWN.splice(i,1);S.charges=S.charges.filter(x=>x!==t)}
function tickThrown(dt){
 for(const t of THROWN.slice()){if(t.dead)continue;t.t+=dt;const q=t.g.position;
  if(t.stuck){if(t.stuck.e){const e=t.stuck.e;if(e.alive&&(e.g.visible||!e.remote))q.copy(e.g.position).add(t.stuck.o);else{t.stuck={surface:1}}}
   if(t.g.userData.led)t.g.userData.led.visible=((performance.now()/300|0)%2)===0;
   if(t.hit)t.hit.position.copy(q);if(t.kind==='satchel'&&t.mine&&t.t>W('satchel').life){detonate(t)}continue}
  const prev=q.clone();t.v.y-=t.grav*dt;q.addScaledVector(t.v,dt);t.g.rotation.x+=t.spin.x*dt;t.g.rotation.y+=t.spin.y*dt;t.g.rotation.z+=t.spin.z*dt;
  if(t.hit)t.hit.position.copy(q);
  if(Math.abs(q.x)>MAP.bx-.1){q.x=cl(q.x,-MAP.bx+.1,MAP.bx-.1);t.v.x*=-.4}if(Math.abs(q.z)>MAP.bz-.1){q.z=cl(q.z,-MAP.bz+.1,MAP.bz-.1);t.v.z*=-.4}
  /* contact with a body */
  let he=null;if(t.mine||t.kind==='cryo')for(const e of ENEMIES){if(!e.alive||e.remote&&!e.g.visible)continue;const c=e.g.position;if(Math.hypot(q.x-c.x,q.z-c.z)<e.radius+.18&&q.y>c.y-.1&&q.y<c.y+e.height){he=e;break}}
  /* contact with the floor or a wall */
  const inS=pointInSolid(q),floor=q.y<=.06;
  if(t.kind==='satchel'&&(he||inS||floor)){q.copy(inS?prev:q);if(floor)q.y=.06;t.stuck=he?{e:he,o:q.clone().sub(he.g.position)}:{surface:1};t.v.set(0,0,0);sfx.click();
   if(t.mine&&inDuel())tx({t:'u',k:'st',id:t.id,p:[+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2)],e:he&&he.remote?1:0});continue}
  if(t.kind==='cryo'&&(he||inS||floor)){if(inS)q.copy(prev);if(t.mine)burst(t);else{spawnBurstFx('cryo',q);removeThrown(t)}continue}
  if(inS||floor){/* bounce */if(floor){q.y=.06;if(Math.abs(t.v.y)>1.5)sfx.bounce();t.v.y=Math.abs(t.v.y)*.35;t.v.x*=.7;t.v.z*=.7}else{q.copy(prev);const sx=pointInSolid(V(q.x+t.v.x*dt*2,q.y,q.z)),sz=pointInSolid(V(q.x,q.y,q.z+t.v.z*dt*2));if(sx)t.v.x*=-.45;if(sz)t.v.z*=-.45;if(!sx&&!sz){t.v.y=Math.abs(t.v.y)*.3}if(t.v.length()>2)sfx.bounce()}
   if(t.v.length()<.6&&floor)t.v.set(0,0,0)}
  if(he&&t.kind!=='satchel'&&t.kind!=='cryo'){t.v.x*=-.3;t.v.z*=-.3}
  if(t.fuse&&t.t>=t.fuse&&t.mine)burst(t);
  if(t.remote&&t.t>8)removeThrown(t)}
}
/* utility bursts: my own decide damage and effects, then tell the rival what to show */
function burst(t){const q=t.g.position.clone();removeThrown(t);
 if(t.kind==='frag')fragBoom(q,true);
 else if(t.kind==='smoke'){smokeCloud(q,W('smoke').radius,W('smoke').life);sfx.hiss()}
 else if(t.kind==='flash')flashAt(q,true);
 else if(t.kind==='cryo')cryoAt(q,true);
 if(inDuel())tx({t:'u',k:'bx',id:t.id,kind:t.kind,p:[+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2)]})}
function spawnBurstFx(kind,q){if(kind==='frag'||kind==='satchel')boomFx(q,kind==='satchel'?W('satchel').radius:W('grenade').radius);else if(kind==='smoke'){smokeCloud(q,W('smoke').radius,W('smoke').life);sfx.hiss()}else if(kind==='flash')flashAt(q,false);else if(kind==='cryo')cryoAt(q,false)}
function boomFx(q,r){SFX.boom();const s=glowSprite(0xff8a3a,1);s.position.copy(q).setY(Math.max(q.y,.5));scene.add(s);FX.push({o:s,t:.45,T:.45,r:r*2.2,grow:1,kill(){scene.remove(s);s.material.dispose()}});debris(q.clone().setY(Math.max(.3,q.y)),0x6a5a48,8);
 const pd=q.distanceTo(eye());P.shake=Math.max(P.shake,cl(1-pd/25,0,1)*.6);ringMark(q.x,q.z,r,0xffa040,.35)}
/* blast push on me (grenade jumps): away from the blast, mostly up */
function knock(q,r,power){const bx=P.pos.x-q.x,by=P.pos.y+.6-q.y,bz=P.pos.z-q.z,bd=Math.hypot(bx,by,bz);if(bd>=r)return 0;const f=1-bd/r*.6,h=Math.hypot(bx,bz)||1;
 P.vy=Math.max(P.vy,(5+8*f)*power);P.ground=false;P.vel.x+=bx/h*8*f*power;P.vel.z+=bz/h*8*f*power;P.slide=0;return f}
function fragBoom(q,mine){const w=W('grenade'),r=w.radius;boomFx(q,r);bricksBlast(q,r,60);
 if(!mine)return;let k=0;
 for(const e of ENEMIES.slice()){if(!e.alive)continue;const c=e.g.position,d=Math.hypot(q.x-c.x,q.z-c.z)-e.radius,dy=Math.abs(q.y-(c.y+e.height/2));if(d<r&&dy<r){const dmg=w.dmg*(1-cl(d,0,r)/r*.67);if(hitE(e,dmg,false,'grenade'))k++;hitmark(false,k>0)}}
 const f=knock(q,r,1);if(f>0)selfHurt(w.dmg*.4*f,q);
 for(const t of THROWN.slice())if(t.mine&&t.kind==='satchel'&&t.g.position.distanceTo(q)<r*.8)detonate(t)}
function selfHurt(d,src){if(d<=0)return;if(inDuel()){P.hp=Math.max(1,P.hp-d);SFX.hurt();hudHp()}else hurtPlayer(d,src)}
/* flashbang: everyone looking at it is blinded (me included) */
function flashAt(q,mine){const w=W('flash');sfx.flashBang();const s=glowSprite(0xffffff,1);s.position.copy(q).setY(Math.max(q.y,.4));scene.add(s);FX.push({o:s,t:.3,T:.3,r:9,grow:1,kill(){scene.remove(s);s.material.dispose()}});
 const e=eye(),d=e.distanceTo(q);
 if(d<w.radius*1.6&&rawLOS(e,q)&&!smokeBlocks(e,q)){const cb=camB(),dir=q.clone().sub(e).normalize(),face=cb.f.dot(dir),near=cl(1-d/(w.radius*1.6),0,1);
  const dur=face>.25?mix(2.6,w.blind,near)*(.6+.4*face):face>-.3?1.2*near+.3:.45*near;if(dur>.2)blind(dur)}
 if(mine)for(const en of ENEMIES)if(en.alive&&!en.remote&&en.g.position.distanceTo(q)<w.radius&&(rawLOS(q.clone().setY(q.y+.3),en.g.position.clone().setY(en.g.position.y+en.height*.8))||rawLOS(q.clone().setY(q.y+1.2),en.g.position.clone().setY(en.g.position.y+en.height*.85)))){en.stun=Math.max(en.stun||0,3);stunFx(en)}}
let blindT=0,blindD=1;
function blind(d){blindT=Math.max(blindT,d);blindD=Math.max(blindT,1);sfx.ring();P.shake=Math.max(P.shake,.25)}
function tickBlind(dt){const fx=$('flashFx');if(!fx)return;if(blindT>0){blindT-=dt;const k=blindT/blindD;fx.style.opacity=(k>.55?1:k/.55).toFixed(2)}else if(fx.style.opacity!=='0')fx.style.opacity='0'}
function stunFx(e){const p=e.g.position.clone();p.y+=e.height+.2;spark(p,0xffffaa,4)}
/* freeze ray: everyone in the burst is frozen in ice (me too, if I was too close) */
function cryoAt(q,mine){const w=W('freeze');sfx.cryo();spark(q,0xbff4ff,10);const s=glowSprite(0x8ff4ff,1);s.position.copy(q).setY(Math.max(q.y,.4));scene.add(s);FX.push({o:s,t:.4,T:.4,r:w.radius*2,grow:1,kill(){scene.remove(s);s.material.dispose()}});ringMark(q.x,q.z,w.radius,0x9ff0ff,.5);
 const me=V(P.pos.x,P.pos.y+.9,P.pos.z);if(me.distanceTo(q)<w.radius+.3)freezeMe(w.freeze);
 if(mine)for(const e of ENEMIES)if(e.alive&&!e.remote){const c=e.g.position;if(Math.hypot(c.x-q.x,c.z-q.z)-e.radius<w.radius&&Math.abs(c.y+e.height/2-q.y)<w.radius+e.height/2)freezeE(e,w.freeze)}}
const ICE_G=new THREE.BoxGeometry(1,1,1);
function iceOn(e,on){if(on&&!e._ice){const m=new THREE.Mesh(ICE_G,MM.ice);m.renderOrder=3;m.scale.set(e.radius*2.4,e.height*1.08,e.radius*2.4);m.position.y=e.type==='drone'?0:e.height*.52/(e.g.scale.y||1);e.g.add(m);e._ice=m}
 if(!on&&e._ice){e.g.remove(e._ice);e._ice=null}}
function freezeE(e,d){e.frozen=d;iceOn(e,true)}
function shatter(at){sfx.shatter();spark(at,0xd8f8ff,10);debris(at,0xbfefff,6)}
function freezeMe(d){if(P.hp<=0)return;P.frozen=d;mouseL=mouseR=false;TOUCH.fire=false;cancelHeal(true);P.vel.x*=.2;P.vel.z*=.2;$('iceFx')&&$('iceFx').classList.add('on');feed('Frozen!')}
function thawMe(broke){P.frozen=0;P.slowT=W('freeze').slow;const f=$('iceFx');if(f)f.classList.remove('on');if(broke)shatter(eye().addScaledVector(camB().f,.6))}

/* ================= my attacks and abilities ================= */
let M1=false,M2=false,M1p=false,M2p=false;
function swing(w){S.cd=w.cd;const id=w.id;
 if(id==='katana')S.deflectT=0; /* left-click slash never reflects shots */
 if(id==='fists'){AN.side^=1;startAnim('punch',.3)}else if(id==='scythe')startAnim('sweep',.5);else if(id==='trowel')startAnim('bash',.42);else if(id==='chainsaw')startAnim('saw',.45);else if(id==='knife'){const now=performance.now();AN.combo=now-(AN.lastSw||0)<900?(AN.combo||0)+1:0;AN.lastSw=now;const n=AN.combo%3;
  if(n===2)startAnim('kstab',.32);else{AN.side=n===0?1:0;startAnim('kslash',.36)}camera.rotation.z+=n===2?0:(n===0?.035:-.035);P.fovKick=Math.max(P.fovKick||0,n===2?3:1.5)}else{if(id==='katana'){AN.side^=1;camera.rotation.z+=AN.side?-.03:.03}startAnim('slash',id==='katana'?.45:.38)}
 if(id==='knife')AN.kind==='kstab'?sfx.kpoke():sfx.kswish(AN.side);else if(id==='katana')sfx.bswish(AN.side);else if(id==='scythe')sfx.heavySwish();else if(id==='fists')sfx.jab(AN.side);else sfx.whoosh(false);tx({t:'u',k:'sw',w:id});
 const delay=id==='fists'?.07:id==='scythe'?.17:id==='knife'?.09:.12;
 setTimeout(()=>{if(MODE.cur!=='play'||cw().id!==id)return;const tg=meleeTargets(w.reach,id==='knife'?1.65:id==='scythe'?1.2:.75,!!w.arc,id==='knife'?3:1,id==='katana');let k=false;
  /* backstab stance: a slash on someone from behind is the 150 backstab */
  
  for(const{e}of tg){const kd=hitE(e,w.dmg,false,id);k=k||kd;hitFx(e);if(id==='knife')sfx.kcut();else if(id==='fists')sfx.punch();else if(id==='trowel'||id==='chainsaw')sfx.thud();else sfx.slash()}
  if(tg.length){feedback(k,false,false);AN.shake=.6}else{const cb=camB();RC.set(cb.o,cb.f);RC.far=w.reach+.4;const h=RC.intersectObjects(hitTargets,false)[0];RC.far=250;if(h&&!h.object.userData.enemy){spark(h.point,0xffe0a0,2);if(h.object.userData.onHit)h.object.userData.onHit(w.dmg,h.point);sfx.thud()}}},delay*1000)}
/* knife right click: backstab guard. The knife is held out in one fixed spot for 2 s (left click ends it early).
   When the blade reaches an enemy's BACK (slide past them, or turn round onto their back) it kills instantly for 150,
   once each per guard. Touching them from the front does nothing. Left click is a plain 40 from any side. No cooldown. */
function knifeStance(w){if(S.bsT>0)return false;if(S.bsCd>0)return false;
 S.bsT=w.stanceT||2;S.bsHit=new Set();S.cd=Math.max(S.cd,.12);AN.bsIn=0;sfx.unsheath();tx({t:'u',k:'bs'});hudAbil();return true}
function endStance(){if(S.bsT<=0)return;S.bsT=0;S.bsCd=W('knife').stanceCd||0;sfx.sheath();hudAbil()}
/* who is touching the knife right now */
function guardTargets(w){const o=eye(),cb=camB(),f=V(cb.f.x,0,cb.f.z).normalize(),out=[],hit=S.bsHit||new Set();
 for(const e of ENEMIES){if(!e.alive||e.type==='drone'||hit.has(e))continue;if(e.remote&&!e.g.visible)continue;
  const c=e.g.position;if(o.y<c.y-1||o.y>c.y+e.height+1.2)continue;
  const dx=c.x-o.x,dz=c.z-o.z,hd=Math.hypot(dx,dz),d=hd-e.radius,dot=hd<.05?1:(dx*f.x+dz*f.z)/hd;
  /* only their back counts: the held-out knife must reach them AND I must be behind them (front touches do nothing) */
  const inBlade=d<=(w.bsReach||2.2)&&dot>Math.cos(.75);if(!inBlade||!isBehind(e))continue;
  if(!rawLOS(o,V(c.x,cl(o.y,c.y+.3,c.y+e.height-.2),c.z)))continue;out.push(e)}
 return out}
function backstab(w,e){(S.bsHit||(S.bsHit=new Set())).add(e);S.cd=Math.max(S.cd,.2);startAnim('bstab',.42);camera.rotation.z-=.05;
 const k=hitE(e,w.crit,true,'knife');const p=e.g.position.clone();p.y+=Math.min(e.height*.6,1.3);spark(p,0xffd24a,10);spark(p,0xff3a2a,6);
 feed('Backstab! 150');feedback(k,false,true);sfx.backstab();AN.shake=1.6;P.fovKick=Math.max(P.fovKick||0,8);bsFlash();tx({t:'u',k:'sw',w:'knife'});hudAbil()}
let bsEl=null;
function bsFx(on){if(!bsEl){bsEl=document.createElement('div');bsEl.id='bsFx';const h=$('iceFx');(h&&h.parentNode||document.body).appendChild(bsEl)}bsEl.classList.toggle('on',!!on)}
function bsFlash(){if(!bsEl)return;bsEl.classList.remove('hit');void bsEl.offsetWidth;bsEl.classList.add('hit')}
function tickStance(dt,w){if(S.bsT<=0)return;S.bsT-=dt;
 bsFx(true);
 for(const e of guardTargets(w))backstab(w,e);
 if(S.bsT<=0){S.bsT=1e-9;endStance();bsFx(false)}}
function deflect(w,isQuick){if(S.deflectT>0||S.abCd.katana>0){denied(S.deflectT>0?'Deflect active ('+S.deflectT.toFixed(1)+' s)':'Deflect in '+Math.ceil(S.abCd.katana)+' s');return false}
 const dur=isQuick?(w.quickDeflectDur||1.5):(w.deflectDur||2);S.deflectT=dur;S.abCd.katana=dur+(w.deflectCd||10);startAnim('deflect',dur);sfx.clang();tx({t:'u',k:'df'});feed('Deflect! ('+dur+' s)');return true}
function dash(w){if(S.dashCd>0){denied('Dash in '+Math.ceil(S.dashCd)+' s');return false}
 S.dashCd=w.dashCd||4;const cb=camB(),f=cb.f.clone();
 const hz=Math.hypot(f.x,f.z)||1,sp=19;P.vel.x=f.x/hz*sp*Math.min(1,hz*1.3);P.vel.z=f.z/hz*sp*Math.min(1,hz*1.3);P.vy=Math.max(3.8,f.y*15);P.ground=false;P.slide=0;
 sfx.dash();startAnim('sweep',.38);P.fovKick=14;for(let i=0;i<6;i++)setTimeout(()=>{if(MODE.cur==='play')spark(V(P.pos.x,P.pos.y+1,P.pos.z),0xc77dff,1)},i*40);tx({t:'u',k:'da'});return true}
function buildWall(w){if(S.buildCd>0){denied('Trowel recharging');return}
 const cb=camB();RC.set(cb.o,cb.f);RC.far=w.buildRange;const hs=RC.intersectObjects(hitTargets,false);RC.far=250;
 const h=hs.find(x=>!x.object.userData.enemy);let at;
 if(h){at=h.point.clone();if(h.face){const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(n.y<.6)at.addScaledVector(n,.3)}}
 else at=cb.o.clone().addScaledVector(cb.f,w.buildRange);
 const hz=V(cb.f.x,0,cb.f.z);if(hz.lengthSq()<.01)hz.set(0,0,-1);hz.normalize();
 if(Math.hypot(at.x-P.pos.x,at.z-P.pos.z)<1.4)at.set(P.pos.x+hz.x*1.6,at.y,P.pos.z+hz.z*1.6);
 at.x=cl(at.x,-MAP.bx+1.4,MAP.bx-1.4);at.z=cl(at.z,-MAP.bz+1.4,MAP.bz-1.4);at.y=Math.max(0,Math.min(at.y,P.pos.y+6));
 const plan=planWall(at,hz),id0='b'+(++brickSeq)+(AUTH.uid?AUTH.uid.slice(0,4):'')+'_',from=eye().addScaledVector(cb.r,-.3);
 for(const b of plan)addBrick(Object.assign({id:id0+b.k,owner:'me',fly:[from.x,from.y,from.z]},b));
 S.buildCd=w.buildCd;startAnim('build',.4);sfx.zip();
 tx({t:'u',k:'bw',id:id0,f:[+from.x.toFixed(2),+from.y.toFixed(2),+from.z.toFixed(2)],b:plan.map(b=>[b.x,b.y,b.z,b.ax])})}
function denied(msg){if(S._dn>0)return;S._dn=.6;feed(msg);SFX.empty()}
/* utility */
function canUse(w){if(!w.charges)return true;return (S.uses[w.id]||0)<w.charges}
function useCharge(w){if(!w.charges)return;S.uses[w.id]=(S.uses[w.id]||0)+1;if(w.recharge>0)S.recharge[w.id]=S.recharge[w.id]>0?S.recharge[w.id]:w.recharge}
function throwVel(power){const cb=camB(),d=cb.f.clone().addScaledVector(cb.u,.12).normalize();const v=d.multiplyScalar(power);v.x+=P.vel.x*.4;v.z+=P.vel.z*.4;return{o:eye().addScaledVector(cb.f,.5).addScaledVector(cb.r,.18).addScaledVector(cb.u,-.1),v}}
function throwGrenade(w,lob){const left=Math.max(.05,w.fuse-(S.cook>=0?S.cook:0));S.cook=-1;AN.hold=0;const{o,v}=throwVel(lob?8:19);throwItem('frag',o,v,{fuse:left});S.abCd.grenade=w.cd;startAnim(lob?'lob':'throw',.4);sfx.whoosh()}
/* trajectory aim preview for Smoke Grenade & Flashbang (hold left click to aim, release to throw) */
const AIM_PV=(()=>{const g=new THREE.Group(),dots=[];g.visible=false;
 const dm=new THREE.MeshBasicMaterial({color:0x68f4ff,transparent:true,opacity:.85,depthWrite:false});
 const dg=new THREE.SphereGeometry(.09,8,6);
 for(let i=0;i<14;i++){const d=new THREE.Mesh(dg,dm);d.renderOrder=6;g.add(d);dots.push(d)}
 const rm=new THREE.MeshBasicMaterial({color:0x68f4ff,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false});
 const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.82,28),rm);ring.rotation.x=-Math.PI/2;ring.renderOrder=6;g.add(ring);
 const dot=new THREE.Mesh(new THREE.CircleGeometry(.22,16),rm);dot.rotation.x=-Math.PI/2;dot.renderOrder=6;g.add(dot);
 return{g,dots,ring,dot,dm,rm}})();
function hideAimPreview(){AIM_PV.g.visible=false;S.aimUtil=null}
function updateAimPreview(id){
 if(!AIM_PV.g.parent)scene.add(AIM_PV.g);
 const col=id==='flash'?0xffe45c:0x4de6d8;AIM_PV.dm.color.setHex(col);AIM_PV.rm.color.setHex(col);
 const fuse=id==='flash'?W('flash').fuse:1.1,{o,v}=throwVel(17),q=o.clone(),vel=v.clone(),pts=[];
 const dt=.025,steps=Math.ceil(fuse/dt),stride=Math.max(1,Math.floor(steps/AIM_PV.dots.length));
 for(let i=0;i<steps;i++){const prev=q.clone();vel.y-=14*dt;q.addScaledVector(vel,dt);
  if(MAP){if(Math.abs(q.x)>MAP.bx-.1){q.x=cl(q.x,-MAP.bx+.1,MAP.bx-.1);vel.x*=-.4}if(Math.abs(q.z)>MAP.bz-.1){q.z=cl(q.z,-MAP.bz+.1,MAP.bz-.1);vel.z*=-.4}}
  const inS=pointInSolid(q),floor=q.y<=.06;
  if(inS||floor){if(floor){q.y=.06;vel.y=Math.abs(vel.y)*.35;vel.x*=.7;vel.z*=.7}
   else{q.copy(prev);const sx=pointInSolid(V(q.x+vel.x*dt*2,q.y,q.z)),sz=pointInSolid(V(q.x,q.y,q.z+vel.z*dt*2));if(sx)vel.x*=-.45;if(sz)vel.z*=-.45;if(!sx&&!sz)vel.y=Math.abs(vel.y)*.3}
   if(vel.length()<.6&&floor)vel.set(0,0,0)}
  if(i%stride===0&&pts.length<AIM_PV.dots.length)pts.push(q.clone())}
 for(let i=0;i<AIM_PV.dots.length;i++){const d=AIM_PV.dots[i];
  if(i<pts.length){d.visible=true;d.position.copy(pts[i])}else d.visible=false}
 const hy=Math.max(.08,q.y);AIM_PV.ring.position.set(q.x,hy,q.z);AIM_PV.dot.position.set(q.x,hy,q.z);
 AIM_PV.g.visible=true}
function useUtil(w,alt){const id=w.id;
 if(id==='smoke'||id==='flash'){if(!canUse(w)){denied('No '+w.name+' left · next wave or buy ammo');return}if(S.cd>0)return;S.cd=w.cd;useCharge(w);const{o,v}=throwVel(alt?9:17);throwItem(id,o,v,{fuse:id==='flash'?w.fuse:1.1});startAnim(alt?'lob':'throw',.4);sfx.pin();sfx.whoosh();return}
 if(id==='satchel'){if(alt){detonateAll();return}if(S.cd>0)return;if(!canUse(w)){denied('No satchels left · next wave or buy ammo');return}S.cd=w.cd;useCharge(w);const{o,v}=throwVel(15);const t=throwItem('satchel',o,v,{});S.charges.push(t);startAnim('throw',.35);sfx.whoosh();return}
 if(id==='freeze'){if(S.cd>0)return;if(!canUse(w)){denied('No Freeze Ray shots left · next wave or buy ammo');return}S.cd=w.cd;useCharge(w);const cb=camB(),M=ITEMSET.freeze;M.root.updateMatrixWorld(true);const o=M.muz.clone().applyMatrix4(M.root.matrixWorld);const v=cb.f.clone().addScaledVector(cb.u,.05).normalize().multiplyScalar(28);throwItem('cryo',o,v,{});startAnim('fire',.3);sfx.cryo();return}}
function detonate(t){if(t.dead)return;const q=t.g.position.clone(),w=W('satchel'),r=w.radius,dmg=w.dmg;removeThrown(t);boomFx(q,r);bricksBlast(q,r,70);
 let k=0;for(const e of ENEMIES.slice()){if(!e.alive)continue;const c=e.g.position,d=Math.hypot(q.x-c.x,q.z-c.z)-e.radius;if(d<r&&Math.abs(q.y-(c.y+e.height/2))<r){const close=d<=r*.55,dd=close?dmg:dmg*(1-((d-r*.55)/(r*.45))*.5);if(hitE(e,dd,close&&t.stuck&&t.stuck.e===e,'satchel'))k++;hitmark(false,k>0)}}
 knock(q,r,1.35); /* satchel blast jump deals 0 self-damage to the thrower */
 if(inDuel())tx({t:'u',k:'bx',id:t.id,kind:'satchel',p:[+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2)]});
 /* chain: nearby charges go off too */
 for(const o of THROWN.slice())if(o.mine&&o.kind==='satchel'&&!o.dead&&o.g.position.distanceTo(q)<r*.9)setTimeout(()=>detonate(o),90)}
function detonateAll(){const list=S.charges.slice();if(!list.length){denied('No satchels out');return}startAnim('det',.28);sfx.click();list.forEach((t,i)=>setTimeout(()=>detonate(t),60+i*80))}
/* medkit: left click = quick heal (+30 HP), right click = full heal (+100 HP); both trigger 60 s cooldown; getting hit or switching away cancels it */
function startHeal(w,mode){if(S.healCd>0){denied('Medkit recharging · '+Math.ceil(S.healCd)+' s');return}if(P.hp>=P.maxHp){denied('Already at full health');return}S.heal={t:0,mode:mode==='long'?'long':'quick'};S.lastHp=P.hp;sfx.zip();hudAbil()}
function cancelHeal(silent){if(!S.heal)return;const h=S.heal;S.heal=null;AN.hold=0;if(!silent){sfx.cancel();feed('Heal cancelled')}S.healCd=Math.max(S.healCd,h.mode==='long'?5:2);hudAbil()}
function tickHeal(dt,w){const h=S.heal;if(!h)return;h.t+=dt;AN.hold+=dt;
 if(P.hp<S.lastHp-.01){cancelHeal();return}S.lastHp=P.hp;
 const T=h.mode==='quick'?w.quickT:w.longT;
 if(h.t>=T){const n=h.mode==='quick'?w.quick:w.long;S.heal=null;AN.hold=0;healPlayer(n);S.lastHp=P.hp;S.healCd=w.cd;sfx.heal();spark(V(P.pos.x,P.pos.y+1.2,P.pos.z),0x6dff97,10);hudAbil()}}

/* ================= per frame ================= */
let lastId=null;
/* V on the knife: inspect flip */
addEventListener('keydown',e=>{if(MODE.cur!=='play'||e.repeat||e.code!==BINDS.inspect)return;const w=cw();
 if(!w||w.id!=='knife'||S.bsT>0||AN.t<AN.dur||AN.draw<AN.drawD)return;startAnim('kinsp',1.2);sfx.kswish(1);setTimeout(()=>{if(cw().id==='knife'&&AN.kind==='kinsp')sfx.sheath()},560)});
/* quick taps/clicks that start and end between two frames still count as one press */
let PU1=0,PU2=0;
addEventListener('mousedown',e=>{if(e.button===0)PU1=1;else if(e.button===2)PU2=1},true);
addEventListener('touchstart',e=>{for(const t of e.changedTouches){const el=t.target&&t.target.closest&&t.target.closest('#tFire,#tAlt');if(el)el.id==='tFire'?PU1=1:PU2=1}},{capture:true,passive:true});
function post(dt){const w=cw();if(!w)return;const item=!!(w.melee||w.util);let p1=PU1,p2=PU2;PU1=PU2=0;quickTick(dt);
 tickTimers(dt);
 P.spdMul=1;if(P.slowT>0)P.spdMul*=.6;
 /* my frozen state */
 if(P.frozen>0){P.frozen-=dt;P.vel.x*=Math.max(0,1-dt*10);P.vel.z*=Math.max(0,1-dt*10);if(P.frozen<=0)thawMe(false)}
 if(!item){if(TR.mesh)TR.mesh.visible=false;if(lastId&&ITEMSET[lastId])ITEMSET[lastId].root.visible=false;lastId=null;hideAimPreview();engine(false);document.body.classList.remove('holdItem');return}
 lastId=w.id;if(!document.body.classList.contains('holdItem'))document.body.classList.add('holdItem');
 const frozen=P.frozen>0,ready=P.sw<=0&&!frozen&&fightOn()&&MODE.cur==='play';
 if(QK&&QK.slot===P.cur&&ready&&!QK.fired){if(QK.alt)p2=1;else p1=1;QK.fired=1}
 M1=(mouseL||TOUCH.fire||p1)&&ready;M2=(mouseR||TOUCH.alt||p2)&&ready;const m1d=M1&&!M1p,m2d=M2&&!M2p,m1u=!M1&&M1p;M1p=M1;M2p=M2;
 /* melee */
 if(w.melee){
  if(w.id==='katana'&&M1)S.deflectT=0;
  if(w.id==='knife'&&m1d&&S.bsT>0){endStance();bsFx(false);S.cd=0}
  if(M1&&S.cd<=0&&!(w.id==='chainsaw'&&S.revT>0))swing(w);
  if(w.id==='knife'){if(m2d)knifeStance(w);tickStance(dt,w)}
  if(w.id==='katana'&&m2d)deflect(w);
  if(w.id==='scythe'&&m2d)dash(w);
  if(w.id==='trowel'&&m2d)buildWall(w);
  if(w.id==='chainsaw'){const rev=M2&&S.fuel>0;if(rev){S.revT+=dt;S.fuel=Math.max(0,S.fuel-dt*40);P.spdMul*=w.revSpeed/w.speed;AN.rev=1;S.saw=(S.saw||0)-dt;
    if(S.saw<=0){S.saw=.1;const tg=meleeTargets(w.reach,.8,true);for(const{e}of tg){const k=hitE(e,w.revDps/10,false,'chainsaw');hitFx(e,0xff3a2a);if(k)feedback(true,false,false)}if(tg.length){hitmark(false,false);AN.shake=.5}}
    if(S.fuel<=0)feed('Out of fuel')}
   else{AN.rev=0;S.revT=0;S.fuel=Math.min(w.fuel,S.fuel+dt*(S.cd>0?15:30))}
   engine(true,rev);
   /* exhaust puffs while revving */
   if(rev&&Math.random()<dt*14){const M=ITEMSET.chainsaw;M.root.updateMatrixWorld(true);spark(M.exhaust.clone().applyMatrix4(M.root.matrixWorld),0x9a9a9a,1)}}
  else engine(false);
 }else engine(false);
 /* utility */
 if(w.util){
  if(w.id==='grenade'){if(m1d&&!(S.abCd.grenade>0)&&S.cook<0){S.cook=0;sfx.pin();AN.hold=1}
   if(S.cook>=0){S.cook+=dt;if(S.cook>=w.fuse){/* held too long: it goes off in my hand */S.cook=-1;AN.hold=0;S.abCd.grenade=w.cd;const p=eye().addScaledVector(camB().f,.4);fragBoom(p,true);if(inDuel())tx({t:'u',k:'bx',id:'c'+Date.now(),kind:'frag',p:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)]})}
    else if(m1u)throwGrenade(w,false);else if(m2d)throwGrenade(w,true)}
   else if(m2d&&!(S.abCd.grenade>0)){S.cook=0;throwGrenade(w,true)}
   else if(m1d&&S.abCd.grenade>0)denied('Grenade ready in '+Math.ceil(S.abCd.grenade)+' s')}
  else if(w.id==='medkit'){hideAimPreview();if(m1d&&!S.heal)startHeal(w,'quick');if(m2d&&!S.heal)startHeal(w,'long');tickHeal(dt,w)}
  else if(w.id==='smoke'||w.id==='flash'){
   if(m1d&&!canUse(w)){denied('No '+w.name+' left · next wave or buy ammo');hideAimPreview()}
   else if(M1&&canUse(w)&&S.cd<=0){S.aimUtil=w.id;AN.hold=1;updateAimPreview(w.id)}
   else if(m1u&&S.aimUtil===w.id){hideAimPreview();AN.hold=0;useUtil(w,false)}
   else if(!M1&&S.aimUtil===w.id){hideAimPreview();AN.hold=0}
   if(m2d){hideAimPreview();AN.hold=0;useUtil(w,true)}
  }
  else{hideAimPreview();if(m1d)useUtil(w,false);if(m2d)useUtil(w,true)}
 }else hideAimPreview();
 animate(dt,w);
 if(Math.random()<.2||m1d||m2d)hudAbil();
}
function tickTimers(dt){S.cd-=dt;S.bsCd=Math.max(0,(S.bsCd||0)-dt);S._dn=(S._dn||0)-dt;S.dashCd=Math.max(0,S.dashCd-dt);S.buildCd=Math.max(0,S.buildCd-dt);S.healCd=Math.max(0,S.healCd-dt);P.slowT=Math.max(0,(P.slowT||0)-dt);
 if(S.deflectT>0)S.deflectT-=dt;
 for(const k in S.abCd)if(S.abCd[k]>0){S.abCd[k]-=dt;if(S.abCd[k]<=0&&k==='katana')sfx.ready()}
 for(const id in S.recharge)if(S.recharge[id]>0){S.recharge[id]-=dt;if(S.recharge[id]<=0){S.uses[id]=Math.max(0,(S.uses[id]||0)-1);if(S.uses[id]>0)S.recharge[id]=W(id).recharge;if(cw().id===id)sfx.ready()}}
 if(cw().id!=='chainsaw'){S.fuel=Math.min(150,S.fuel+dt*30)}}
/* world tick: runs every frame in a match (also while holding a gun) */
function tick(dt){tickBricks(dt);tickSmokes(dt);tickThrown(dt);tickBlind(dt);
 for(const e of ENEMIES){if(e.frozen>0){e.frozen-=dt;if(e.frozen<=0){e.frozen=0;iceOn(e,false);e.slow=W('freeze').slow;if(!e.remote){const p=e.g.position.clone();p.y+=1;spark(p,0xd8f8ff,5)}}}if(e.stun>0)e.stun-=dt;if(e.slow>0)e.slow-=dt}}

/* ================= HUD ================= */
function hudAbil(){const w=cw();if(!w||!(w.melee||w.util))return;let a='',r='';
 if(w.id==='fists')r='Double jump while held';
 if(w.id==='knife')r=S.bsT>0?'Backstab ready! Put the knife in their back = 150 · '+S.bsT.toFixed(1)+' s':(SETTINGS.touch?'STAB':'Right click')+' / F: backstab guard 2 s (150 from behind)';
 if(w.id==='chainsaw'){a=Math.round(S.fuel)+'';r='Fuel · hold '+(SETTINGS.touch?'SKILL':'right click')+' to rev and rush'}
 if(w.id==='katana')r=S.deflectT>0?'Deflecting! '+S.deflectT.toFixed(1)+' s':S.abCd.katana>0?'Deflect in '+Math.ceil(S.abCd.katana)+' s':'Deflect ready (2 s · '+(SETTINGS.touch?'SKILL':'right click')+' / 1.5 s F)';
 if(w.id==='scythe')r=S.dashCd>0?'Dash in '+Math.ceil(S.dashCd)+' s':'Dash ready ('+(SETTINGS.touch?'SKILL':'right click')+' / F)';
 if(w.id==='trowel'){const n=BRICKS.filter(b=>b.owner==='me').length;a=n+'';r='Bricks up · '+(S.buildCd>0?'build in '+Math.ceil(S.buildCd)+' s':'build ready ('+(SETTINGS.touch?'SKILL':'right click')+')')}
 if(w.id==='grenade')r=S.cook>=0?'Cooking… '+Math.max(0,w.fuse-S.cook).toFixed(1)+' s':S.abCd.grenade>0?'Next grenade in '+Math.ceil(S.abCd.grenade)+' s':'Hold to cook, let go to throw';
 if(w.charges&&w.id!=='satchel'){const left=w.charges-(S.uses[w.id]||0);a=left+'';r=left<=0?'Empty · next wave or buy ammo':w.id==='smoke'||w.id==='flash'?(SETTINGS.touch?'Hold FIRE to aim, release to throw':'Hold left click to aim, release to throw'):w.ability}
 if(w.id==='satchel'){const left=w.charges-(S.uses[w.id]||0);a=left+'';r=S.charges.length+' out · '+(SETTINGS.touch?'SKILL':'right click')+' to blow'}
 if(w.id==='medkit'){r=S.heal?(S.heal.mode==='quick'?'Quick heal +30…':'Full heal +100 · '+Math.ceil(w.longT-S.heal.t)+' s'):S.healCd>0?'Ready in '+Math.ceil(S.healCd)+' s':(SETTINGS.touch?'FIRE +30 · HEAL +100 (60 s cd)':'Left click +30 · right click +100 (60 s cd)')}
 $('hWep').textContent=w.name;$('hAmmo').textContent=a||'';$('hRes').textContent='';$('hRl').textContent=r;
 const ab=$('abar');if(ab){let k=-1;if(S.heal)k=S.heal.t/(S.heal.mode==='quick'?w.quickT:w.longT);else if(w.id==='grenade'&&S.cook>=0)k=S.cook/w.fuse;else if(w.id==='knife'&&S.bsT>0)k=S.bsT/(w.stanceT||2);ab.style.display=k>=0?'block':'none';if(k>=0)ab.firstElementChild.style.width=(cl(k,0,1)*100)+'%';ab.classList.toggle('heal',!!S.heal);ab.classList.toggle('bs',w.id==='knife'&&S.bsT>0)}
 const ta=$('tAlt');if(ta){ta.textContent={knife:'STAB',chainsaw:'REV',katana:'GUARD',scythe:'DASH',trowel:'BUILD',grenade:'LOB',smoke:'LOB',flash:'LOB',satchel:'BOOM',medkit:'HEAL'}[w.id]||'SKILL'}}

/* ================= hooks into the rest of the game ================= */
/* reset at the start of a match and each duel round */
function refillAll(){S.uses={};S.recharge={};hudAmmo()}
function reset(){QK=null;hideAimPreview();S.cd=0;S.bsT=0;S.bsCd=0;S.abCd={};S.fuel=150;S.revT=0;S.deflectT=0;S.dashCd=0;S.buildCd=0;S.uses={};S.recharge={};S.cook=-1;S.heal=null;S.healCd=0;AN.hold=0;AN.rev=0;
 for(const t of THROWN.slice())removeThrown(t);THROWN.length=0;S.charges=[];clearBricks();
 for(const s of SMOKES){scene.remove(s.g)}SMOKES.length=0;blindT=0;P.frozen=0;P.slowT=0;const f=$('iceFx');if(f)f.classList.remove('on');engine(false);
 bsFx(false);const sf=$('smokeFx');if(sf)sf.style.opacity=0;const ff=$('flashFx');if(ff)ff.style.opacity=0}
/* quick melee / quick utility (PC keys F and G): pull it out fast, use it once, then go back */
let QK=null;
function quick(slot){if(MODE.cur!=='play'||P.hp<=0||P.frozen>0||!loadout[slot]||!fightOn())return;
 const id=loadout[slot],altQuick=slot==='mel'&&(id==='katana'||id==='scythe'||id==='knife');
 if(altQuick){
  if(id==='scythe'&&S.dashCd>0){denied('Dash in '+Math.ceil(S.dashCd)+' s');return}
  if(id==='katana'&&(S.deflectT>0||S.abCd.katana>0)){denied(S.deflectT>0?'Deflect active ('+Math.ceil(S.deflectT)+' s)':'Deflect in '+Math.ceil(S.abCd.katana)+' s');return}
  if(id==='knife'&&S.bsT>0)return;
 }
 if(P.cur===slot){if(!QK){if(altQuick)PU2=1;else PU1=1}return}
 if(QK)return;
 const back=P.cur;QK={slot,back:null,t:0,fired:0,alt:altQuick};swapTo(slot);if(P.cur!==slot){QK=null;return}
 QK.back=back;P.sw=altQuick?0:Math.min(P.sw,.12);
 if(altQuick){const w=W(id);AN.id=id;AN.draw=9;AN.drawD=.3;
  if(id==='scythe')dash(w);else if(id==='katana')deflect(w,true);else if(id==='knife')knifeStance(w);
  QK.fired=1;hudAbil()}}
function quickTick(dt){if(!QK)return;QK.t+=dt;if(P.cur!==QK.slot){QK=null;return}
 const busy=S.heal||S.cook>=0||AN.t<AN.dur||AN.hold>0||S.revT>0||(QK.slot==='mel'&&loadout.mel==='katana'&&S.deflectT>0)||(QK.slot==='mel'&&loadout.mel==='knife'&&S.bsT>0);
 if(QK.fired&&QK.t>.22&&!busy||QK.t>8){const b=QK.back;QK=null;if(b&&b!==P.cur){swapTo(b);P.sw=0}}}
function onSwap(prev,slot){if(QK&&slot!==QK.slot)QK=null;if(prev==='mel'&&S.bsT>0)endStance();bsFx(false);if(prev==='mel'&&S.deflectT>0)S.deflectT=0;hideAimPreview();if(S.heal)cancelHeal();if(S.cook>=0){/* switching while cooking drops a short throw */const w=W('grenade');throwGrenade(w,true)}
 AN.id=null;AN.rev=0;AN.hold=0;if(slot==='mel'||slot==='utl')tx({t:'u',k:'eq'})}
const _up=updatePlayer;updatePlayer=function(dt){_up(dt);try{post(dt)}catch(e){console.error('arsenal',e)}};
const _upp=updatePlayerProjectiles;updatePlayerProjectiles=function(dt){_upp(dt);try{tick(dt)}catch(e){console.error('arsenal world',e)}};
const _ha=hudAmmo;hudAmmo=function(){const w=cw();if(w&&(w.melee||w.util)){hudAbil();return}_ha();const ab=$('abar');if(ab)ab.style.display='none'};
const _ca=clearActors;clearActors=function(){_ca();try{reset()}catch(e){}};
const _rt=rebuildTargets;rebuildTargets=function(){_rt();for(const t of THROWN)if(t.hit)hitTargets.push(t.hit)};
/* smoke blocks sight lines (bots, aim assist) */
const _los=hasLOS;hasLOS=function(a,b){if(!_los(a,b))return false;return !(SMOKES.length&&smokeBlocks(a,b))};
/* bots: frozen and stunned ones stand still, slowed ones move at half speed */
for(const k in AI){if(k==='rival')continue;const f=AI[k];AI[k]=function(e,dt,...r){if(e.frozen>0){e.vel&&e.vel.set(0,0,0);e.walk=0;return}if(e.stun>0){e.walk=0;if(e.vel)e.vel.multiplyScalar(.8);return}return f(e,e.slow>0?dt*.5:dt,...r)}}
/* the first hit on a frozen target breaks the ice at half damage */
const _de=damageEnemy;damageEnemy=function(e,d,head){if(e&&e.frozen>0&&!e.remote){d*=.5;e.frozen=0;iceOn(e,false);e.slow=W('freeze').slow;shatter(e.g.position.clone().setY(e.g.position.y+e.height*.5))}return _de(e,d,head)};
/* my own damage in wave matches: ice halves the breaking hit; a hit cancels the medkit */
const _hp=hurtPlayer;hurtPlayer=function(d,src){if(P.frozen>0&&d>0){d*=.5;thawMe(true)}return _hp(d,src)};
/* bot shots: the katana guard sends ground shots back (never left-click, never drones); bricks soak them up */
const _us=updateShots;updateShots=function(dt){
 const slashing=AN.t<AN.dur&&AN.kind==='slash';
 if(S.deflectT>0&&cw().id==='katana'&&!slashing){const e=eye(),cb=camB();
  for(let i=SHOTS.length-1;i>=0;i--){const s=SHOTS[i];if(s.blast)continue;
   if(s.src&&s.src.y>P.pos.y+4.2)continue; /* ignore high drone shots */
   const q=s.g.position,d=q.distanceTo(e);if(d>2.2)continue;const to=q.clone().sub(e).normalize();if(cb.f.dot(to)<-.2)continue;
   /* check shooter: never deflect drone shots or reflect to drones */
   let nearE=null,nd=1e9;for(const en of ENEMIES){if(!en.alive||en.remote)continue;const dd=en.g.position.distanceTo(s.src);if(dd<nd){nd=dd;nearE=en}}
   if(nearE&&nearE.type==='drone')continue;
   SHOTS.splice(i,1);scene.remove(s.g);reflectAt(q.clone(),s.dmg,s.src)}}
 for(const s of SHOTS){const q=s.g.position,n=q.clone().addScaledVector(s.v,dt);if(BRICKS.length&&pointInSolid(n))brickAt(n,s.dmg)}
 _us(dt)};
/* a deflected bot shot flies back at whoever fired it (ground enemies only, never drones) */
function reflectAt(from,dmg,src){let best=null,bd=1e9;for(const e of ENEMIES){if(!e.alive||e.remote||e.type==='drone')continue;const d=e.g.position.distanceTo(src);if(d<bd){bd=d;best=e}}
 sfx.clang();spark(from,0xfff0a0,5);AN.shake=.8;
 if(best){const to=best.g.position.clone();to.y+=best.height*.6;tracer(from,to,0xffe07a);const k=hitE(best,dmg,false,'katana');feedback(k,false,false)}else tracer(from,src,0xffe07a)}
/* bullets and explosions also wear down bricks */
const _ex=explode;explode=function(p,r,dmg,fromPlayer,o){_ex(p,r,dmg,fromPlayer,o);if(BRICKS.length)bricksBlast(p,r,dmg)};

/* ================= Duels: both players see the same things ================= */
function rxU(m){if(!m||typeof m!=='object')return;const D=DUEL,r=D.isMulti&&D.isMulti()?(m.from&&D.rivals[m.from])||null:D.rival;const p3=a=>Array.isArray(a)&&a.length===3&&a.every(n=>typeof n==='number'&&isFinite(n))?V(a[0],a[1],a[2]):null;
 switch(m.k){
  case'sw':if(r){r._swing=0;const d=r.g.position.distanceTo(P.pos);if(d<30){const v=MG?MG.gain.value:0;if(MG)MG.gain.value=v*cl(1.2-d/30,.2,1);sfx.whoosh(m.w==='knife'||m.w==='katana');if(MG)MG.gain.value=v}}break;
  case'th':{const o=p3(m.o),v=p3(m.v);if(!o||!v||!['frag','smoke','flash','satchel','cryo'].includes(m.kind))return;const t=throwItem(m.kind,o,v,{remote:1,id:String(m.id).slice(0,40)});
   if(m.kind==='satchel'){t.hit=new THREE.Mesh(BOXG,HIDE);t.hit.scale.set(.5,.4,.5);t.hit.userData.onHit=()=>popSatchel(t);scene.add(t.hit);rebuildTargets()}break}
  case'st':{const t=THROWN.find(x=>x.id===m.id),p=p3(m.p);if(t&&p){t.g.position.copy(p);t.v.set(0,0,0);t.stuck=m.e?{e:null,surface:1}:{surface:1};if(m.e){t.stuck={surface:1};t.onMe=1}}break}
  case'bx':{const p=p3(m.p);const t=THROWN.find(x=>x.id===m.id);if(t)removeThrown(t);if(!p)return;
   if(m.kind==='frag'||m.kind==='satchel'){boomFx(p,m.kind==='satchel'?W('satchel').radius:W('grenade').radius);bricksBlast(p,W('grenade').radius,0)}
   else if(m.kind==='smoke'){smokeCloud(p,W('smoke').radius,W('smoke').life);sfx.hiss()}
   else if(m.kind==='flash')flashAt(p,false);
   else if(m.kind==='cryo')cryoAt(p,false);break}
  case'pop':{const t=THROWN.find(x=>x.id===m.id&&x.mine);if(t)detonate(t);break}
  case'bw':{const f=p3(m.f);if(!Array.isArray(m.b))return;for(const[i,b]of m.b.slice(0,36).entries()){if(!Array.isArray(b))continue;addBrick({id:String(m.id).slice(0,30)+i,owner:'op',x:+b[0],y:+b[1],z:+b[2],ax:b[3]?1:0,k:i,fly:f?[f.x,f.y,f.z]:null})}if(r)r._swing=0;break}
  case'bd':{const b=BRICKS.find(x=>x.id===m.id);if(b)removeBrick(b,true);break}
  case'df':if(r){r._guard=1}break;
  case'bs':{if(r){const d=r.g.position.distanceTo(P.pos);if(d<25){const v=MG?MG.gain.value:0;if(MG)MG.gain.value=v*cl(1.2-d/25,.2,1);sfx.unsheath();if(MG)MG.gain.value=v}}break}
  case'da':if(r)for(let i=0;i<5;i++)setTimeout(()=>{if(r.g.visible)spark(r.g.position.clone().setY(1),0xc77dff,1)},i*40);break;
 }}
function duelHooks(){if(typeof DUEL==='undefined')return;const D=DUEL;
 const _rx=D.rx.bind(D);D.rx=function(m){if(m&&m.t==='u'){if(D.isMulti&&D.isMulti()&&m.from===AUTH.uid)return;this.lastRx=performance.now();try{rxU(m)}catch(e){console.warn(e)}return}return _rx(m)};
 /* my loadout includes melee and utility from the Weapons screen */
 const _ml=D.myLoadout.bind(D);D.myLoadout=function(){const L=_ml(),s=AUTH.save;L.mel=s.owned.includes(s.mel)&&W(s.mel).slot==='mel'?s.mel:'fists';L.utl=s.owned.includes(s.utl)&&W(s.utl).slot==='utl'?s.utl:'grenade';return L};
 /* hits on me: the katana guard sends bullets back; ice halves the breaking hit; medkit cancels */
 const _ih=D.inHit.bind(D);D.inHit=function(m,p){if(!m||this.state!=='fight'||this.dead||m.r!==this.round||!(m.d>0))return _ih(m,p);
  if(this.isMulti()&&(!p||this.isAlly(p)||(m.to&&m.to!==AUTH.uid)))return;
  const w=W(m.w||'ar'),bullet=!w.melee&&!w.util&&!w.proj||w.id==='daggers',slashing=AN.t<AN.dur&&AN.kind==='slash';
  if(S.deflectT>0&&cw().id==='katana'&&!slashing&&bullet&&m.x!==undefined){const to=V(m.x-P.pos.x,0,m.z-P.pos.z).normalize(),cb=camB();if(V(cb.f.x,0,cb.f.z).normalize().dot(to)>-.2){
    sfx.clang();AN.shake=.8;const r=p?p.rival:this.rival;if(r&&r.alive&&!r.ally){const a=eye().addScaledVector(cb.f,.5),b=r.g.position.clone().setY(r.g.position.y+1.2);tracer(a,b,0xffe07a);hitE(r,Math.min(m.d,200),false,'katana');hitmark(false,false)}return}}
  if(P.frozen>0){m=Object.assign({},m,{d:m.d*.5});thawMe(true)}
  return _ih(m,p)};
 /* the state I send says if I am frozen or guarding */
 const _tx=D.tx.bind(D);D.tx=function(m,rel){if(m&&m.t==='s'){m.lm=loadout.mel;m.lu=loadout.utl;if(P.frozen>0)m.fz=1;if(S.deflectT>0)m.dg=1;if(S.bsT>0)m.kb=1;if(AN.rev>0)m.rv=1}return _tx(m,rel)};
 const _os=D.onState.bind(D);D.onState=function(m,p){const o=this.isMulti()?p:this.opp;if(o){if(m.lm&&WEAPONS.some(w=>w.id===m.lm&&w.slot==='mel'))o.mel=m.lm;if(m.lu&&WEAPONS.some(w=>w.id===m.lu&&w.slot==='utl'))o.utl=m.lu}return _os(m,p)};
 /* the rival: ice block, guard glint, swing arm, smoke hides their name */
 const _ur=D.updRival.bind(D);D.updRival=function(e,dt){_ur(e,dt);const s=(e&&e._rs)||this.rs;if(!s)return;
  iceOn(e,!!s.fz&&e.g.visible);e.frozen=s.fz?1:0;
  if(e._swing!==undefined){e._swing+=dt;const b=bump(e._swing,0,.35);e.arms[1].rotation.x-=1.2*b;e.arms[1].rotation.z-=.6*b;if(e._swing>.4)e._swing=undefined}
  if(s.dg&&Math.random()<dt*10)spark(e.g.position.clone().setY(1.3),0xfff0a0,1);
  if(s.kb&&Math.random()<dt*8)spark(e.g.position.clone().setY(e.g.position.y+1.1),0xffd24a,1);
  if(!e._tag)e.g.traverse(o=>{if(o.isSprite&&o.renderOrder===5)e._tag=o});if(e._tag)e._tag.visible=!inSmoke(e.g.position.clone().setY(1.4))||e.g.position.distanceTo(P.pos)<2.5};
 /* rounds start clean */
 const _sr=D.startRound.bind(D);D.startRound=function(...a){reset();return _sr(...a)};
 const _td=D.teardown.bind(D);D.teardown=function(){reset();return _td()};
}
duelHooks();

/* ================= main menu: Weapon Update announcement ================= */
const WU_KEY='ss_wu_melee1';
function fillUpdate(){const ic=id=>{try{return window.GUNUI?GUNUI.icon(id):''}catch(e){return ''}};
 const li=w=>'<li class="'+(w.rarity||'')+'"><img alt="" src="'+ic(w.id)+'"><b>'+esc(w.name)+(w.rarity&&w.rarity!=='common'?'<i>'+(w.rarity==='legendary'?'Legendary':'Rare')+'</i>':'')+'</b><small>'+(w.price?money(w.price)+'. ':'Free. ')+esc(w.info.replace(/^Legendary · /,''))+'</small></li>';
 $('wuMel').innerHTML=WEAPONS.filter(w=>w.slot==='mel').map(li).join('');$('wuUtl').innerHTML=WEAPONS.filter(w=>w.slot==='utl').map(li).join('')}
function openUpdate(){fillUpdate();$('wuPop').hidden=false;try{localStorage.setItem(WU_KEY,'1')}catch(e){}}
$('wUpd').onclick=()=>{initAudio();openUpdate()};
$('wuClose').onclick=()=>{$('wuPop').hidden=true};
$('wuPop').addEventListener('click',e=>{if(e.target.id==='wuPop')$('wuPop').hidden=true});
$('wuGo').onclick=()=>{$('wuPop').hidden=true;$('bArm').click();const b=document.querySelector('#wTabs [data-wt="mel"]');if(b)b.click()};
{const _rm=renderMenu;renderMenu=function(){_rm();let seen=false;try{seen=!!localStorage.getItem(WU_KEY)}catch(e){}if(!seen&&MODE.cur==='menu'&&$('wuPop').hidden)setTimeout(()=>{if(MODE.cur==='menu')openUpdate()},700)}}
{const _sh=show;show=function(id){_sh(id);if(id!=='menu'&&!$('wuPop').hidden)$('wuPop').hidden=true}}

return{AN,quick,refillAll,POSE,FR,reset,onSwap,post,tick,S,ITEMSET,BRICKS,SMOKES,THROWN,freezeE,freezeMe,blind,hudAbil,sfx,engine,brickAt,inSmoke};
})();
