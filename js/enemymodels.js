/* Sarhad Siege · enemy models (looks only). Every enemy type has its own design, built from code once and shared by
   every enemy of that type: Brawler, Shooter, Spray Spammer, Drone, Juggernaut and Titan.
   - Arms have elbows, legs have knees, and gunners hold their gun with both hands and aim it at you.
   - Colour, metal, glow, worn edges and soft contact shadows are stored in the corners of the shapes, so a whole
     limb is one draw and a pixel costs very little.
   - Each shape exists twice: full detail for near enemies and a light version for far ones (and for Low graphics).
   - The old block bodies stay as hidden hitboxes: aim, damage and enemy behaviour are unchanged. */
'use strict';
(function(){
const EM=window.EMODEL={},H=GUN.H,KIT=GUN.kit,PI=Math.PI;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/* ---------- shapes. x = side, y = up, z = forward. Q is 1 while the full model is built and 0 for the light one ---------- */
let Q=1;
const xf=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{if(rx||ry||rz)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')));return g.translate(x,y,z)};
const cs=n=>({cs:Q?n:1}),bv=b=>Q?b:0;
/* a block with cut corners and edges */
function B(w,h,d,x,y,z,c=.015,rx,ry,rz){const g=Q?H.sec(H.oct(w,h,c*1.5),-d/2,d/2,c):new THREE.BoxGeometry(w,h,d);return xf(g,x,y,z,rx,ry,rz)}
/* outline seen from the front [x,y,round], from z0 to z1 */
const F=(p,z0,z1,b=.012,holes)=>H.sec(p,-z1,-z0,bv(b),Object.assign({holes:Q?holes:null},cs(4)));
/* outline seen from the side [z,y,round], w wide, centred on x */
const S=(p,w,b=.012,x=0)=>H.bod(p.map(q=>[-q[0],q[1],q[2]]),w,bv(b),Object.assign({x},cs(4)));
/* outline seen from above [x,z,round], t high, standing on y */
const PL=(p,t,y,b=.012)=>H.plan(p.map(q=>[q[0],-q[1],q[2]]),t,y,bv(b),cs(4));
/* turned shape round an upright axis, [radius,y] */
function L(p,seg=18,sx=1,sz=1,x=0,y=0,z=0,rx,ry,rz){const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(Math.max(q[0],.0001),q[1])),Q?seg:Math.max(6,Math.round(seg*.42)));g.scale(sx,1,sz);return xf(g,x,y,z,rx,ry,rz)}
const cyl=(r0,r1,h,x,y,z,c=.008,seg=16,rx,ry,rz)=>L([[0,-h/2],[r0-c,-h/2],[r0,-h/2+c],[r1,h/2-c],[r1-c,h/2],[0,h/2]],seg,1,1,x,y,z,rx,ry,rz);
const ball=(r,x,y,z,sx=1,sy=1,sz=1,ws=14,hs=9)=>{const g=new THREE.SphereGeometry(r,Q?ws:7,Q?hs:4);g.scale(sx,sy,sz);return g.translate(x,y,z)};
const ring=(R,r,x,y,z,sx=1,sz=1,seg=20,rx=PI/2)=>{const g=new THREE.TorusGeometry(R,r,Q?6:3,Q?seg:8);g.rotateX(rx);g.scale(sx,1,sz);return g.translate(x,y,z)};
const hose=(pts,r,n=12)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),Q?n:4,r,Q?7:3);
/* a loop round the body with cut corners (vests, belts, collars) */
const loop=(w,d,c)=>[[-w/2+c,-d/2],[w/2-c,-d/2],[w/2,-d/2+c],[w/2,d/2-c],[w/2-c,d/2],[-w/2+c,d/2],[-w/2,d/2-c],[-w/2,-d/2+c]];

/* ---------- paint: metal, roughness, glow, pattern (1 = camo cloth) ---------- */
const FIN={cloth:[0,.86,0,0],camo:[0,.88,0,1],plate:[.12,.44,0,0],gear:[0,.78,0,0],skin:[0,.6,0,0],metal:[.8,.34,0,0],dark:[.25,.5,0,0],glow:[0,.5,1,0]};
const paint=(c,f)=>({c,f:FIN[f]});

/* ---------- turn a list of parts into one shape with colour, contact shadows and worn edges ---------- */
function finish(list,tone=[.8,1.06]){
 const gs=[],bx=new THREE.Box3();let n=0;
 for(const[g0,m,side]of list){const g=g0.index?g0.toNonIndexed():g0;if(side<0){const a=g.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t}for(let i=0;i<a.length;i+=3)a[i]*=-1}KIT.crease(g);g.computeBoundingBox();bx.union(g.boundingBox);n+=g.attributes.position.count;gs.push([g,m])}
 const T=KIT.field(gs.map(a=>a[0]),bx,Q?16000:5000,false),{d,nx,ny,nz,cell,mn}=T,off=1.7;
 const at=(x,y,z)=>{x=x<0?0:x>nx-1.001?nx-1.001:x;y=y<0?0:y>ny-1.001?ny-1.001:y;z=z<0?0:z>nz-1.001?nz-1.001:z;const i=x|0,j=y|0,k=z|0,u=x-i,v=y-j,w=z-k,o=(k*ny+j)*nx+i,s=nx*ny;
  const a=(d[o]*(1-u)+d[o+1]*u)*(1-v)+(d[o+nx]*(1-u)+d[o+nx+1]*u)*v,b=(d[o+s]*(1-u)+d[o+s+1]*u)*(1-v)+(d[o+s+nx]*(1-u)+d[o+s+nx+1]*u)*v;return(a*(1-w)+b*w)/255};
 const key=new Map(),pos=[],nor=[],aC=[],aM=[],ix=[],c=new THREE.Color(),y0=bx.min.y,yh=bx.max.y-bx.min.y||1;
 gs.forEach(([g,m],gi)=>{const p=g.attributes.position.array,q=g.attributes.normal.array,e=g.attributes.aE;c.setHex(m.c);const lit=m.f[2]>0;
  for(let i=0;i<p.length/3;i++){const j=i*3,X=p[j],Y=p[j+1],Z=p[j+2],a=q[j],b=q[j+1],w=q[j+2],E=e&&e.array[i]?1:0;
   const k=gi+'|'+Math.round(X*4e3)+'|'+Math.round(Y*4e3)+'|'+Math.round(Z*4e3)+'|'+Math.round(a*40)+'|'+Math.round(b*40)+'|'+Math.round(w*40)+'|'+E;let id=key.get(k);
   if(id===undefined){id=pos.length/3;key.set(k,id);pos.push(X,Y,Z);nor.push(a,b,w);
    let f=1;if(!lit){let s=at((X-mn.x)/cell-.5+a*off,(Y-mn.y)/cell-.5+b*off,(Z-mn.z)/cell-.5+w*off);s=Math.min(1,Math.max(0,(s-.08)/.62));f=(1-.68*s*s*(3-2*s))*(tone[0]+(tone[1]-tone[0])*(Y-y0)/yh)*(b<-.6?.86:1)}
    const wr=E&&!lit&&!m.f[3]?.32:0,put=v=>Math.max(0,Math.min(255,Math.round(((v*(1+wr))+wr*.12)*f*255)));aC.push(put(c.r),put(c.g),put(c.b),255);
    aM.push(m.f[0]*255,m.f[1]*255,m.f[2]*255,m.f[3]*255)}
   ix.push(id)}});
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));
 G.setAttribute('aC',new THREE.BufferAttribute(new Uint8Array(aC),4,true));G.setAttribute('aM',new THREE.BufferAttribute(new Uint8Array(aM),4,true));
 G.setIndex(new THREE.BufferAttribute(pos.length/3<65536?new Uint16Array(ix):new Uint32Array(ix),1));G.computeBoundingSphere();return G}

/* ---------- one paint for all enemies; a second copy glows white for the hit flash ---------- */
const MATS={};
function mats(){const k=SETTINGS.gfx;return MATS[k]||(MATS[k]=[mk(0),mk(1)])}
function mk(hit){const q=gq(),low=!q.pbr,env=!!q.env,m=low?new THREE.MeshLambertMaterial({color:0xffffff}):new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:1});
 m.onBeforeCompile=sh=>{sh.uniforms.uHit={value:hit};
  if(low){
   sh.vertexShader='attribute vec4 aC;attribute vec4 aM;varying vec3 vC;varying float vG;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC.rgb;vG=aM.z;');
   sh.fragmentShader='varying vec3 vC;varying float vG;uniform float uHit;\n'+sh.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vC;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vC*vG+vec3(uHit*.55);');return}
  sh.uniforms.gT={value:KIT.PATT};
  sh.vertexShader='attribute vec4 aC;attribute vec4 aM;varying vec3 vC;varying vec4 vM;varying vec3 vP;varying vec3 vN0;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC.rgb;vM=aM;vP=position;vN0=normal;');
  let f='varying vec3 vC;varying vec4 vM;varying vec3 vP;varying vec3 vN0;uniform float uHit;uniform sampler2D gT;\n'+sh.fragmentShader;
  /* one lookup: faint smudges on everything, large blotches on camo cloth */
  f=f.replace('#include <color_fragment>','vec3 gab=abs(vN0);vec2 guv=gab.x>.6?vP.zy:gab.y>.6?vP.zx:vP.xy;float gCm=step(.5,vM.w);vec4 gt1=texture2D(gT,guv*(gCm>.5?.62:.9));\n vec3 gc=vC*(.9+.2*gt1.r);if(gCm>.5)gc=vC*(gt1.r>.56?vec3(.58,.6,.5):gt1.r<.42?vec3(1.32,1.24,1.02):vec3(1.));\n diffuseColor.rgb*=gc;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vM.y+(gt1.r-.5)*.22,.1,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.x;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vC*vM.z*1.15+vec3(uHit*.55);')
   .replace('#include <tonemapping_fragment>',SOFT_GLSL);
  if(env){sh.uniforms.uUp=SKYL.up;sh.uniforms.uHor=SKYL.hor;sh.uniforms.uGnd=SKYL.gnd;
   /* sky light like the walls, plus a thin bright rim so enemies stand out from the background */
   f=f.replace('#include <common>','#include <common>\nuniform vec3 uUp,uHor,uGnd;').replace('#include <lights_fragment_maps>',SKYL_GLSL+'float gr=1.-clamp(dot(normal,geometry.viewDir),0.,1.);reflectedLight.indirectSpecular+=(uHor+uUp)*(gr*gr*gr*.3*(.35+.65*clamp(wn.y+.4,0.,1.)))*(.35+vC);')}
  sh.fragmentShader=f};
 m.customProgramCacheKey=()=>'ssenemy'+(low?'L':env?'E':'M');return m}

/* ====================================================================================================
   THE DESIGNS. Each returns lists of parts: body, thigh, shin, uarm / farm (or uarmL...), gun.
   Joints: hip (0,0,0) to knee (0,-.42,0), knee to sole (0,-.43,0); shoulder to elbow (0,-.31,0), elbow to fist (0,-.33,0).
   ==================================================================================================== */
/* a boot with a proper sole, heel and toe cap; origin at the knee */
function boot(o,c,sole,cap){const s=[[-.085,-.43],[.17,-.43],[.19,-.41,.02],[.185,-.36,.04],[.09,-.315,.04],[.07,-.23],[-.075,-.23],[-.085,-.33,.03]];
 o.push([S(s,.15,.022),c],[S([[-.1,-.43],[.2,-.43],[.205,-.4],[-.1,-.395]],.168,.008),sole]);if(cap)o.push([S([[.115,-.4],[.198,-.4],[.194,-.35,.035],[.13,-.332,.02]],.16,.014),cap])
 if(Q)o.push([B(.158,.022,.035,0,-.3,.045,.005,-.5),sole],[B(.158,.022,.035,0,-.262,.034,.005,-.4),sole])}
/* a closed fist; origin at the elbow, knuckles forward and down */
function fist(o,x,c,pad,k=1){const y=-.325;o.push([B(.098*k,.1*k,.1*k,0,y,0,.022),c]);
 if(Q)for(let i=0;i<4;i++)o.push([B(.024*k,.05*k,.045*k,(-.037+i*.0245)*k,y-.035*k,.045*k,.008),c]);
 o.push([B(.034*k,.07*k,.04*k,-x*.055*k,y,.035*k,.01,.3),c]);if(pad)o.push([B(.088*k,.04*k,.022,0,y+.012*k,.06*k,.007),pad])}
/* a curved pane or band in front of the face: from angle -a to a, radius r, height h */
function band(r,h,a,t,sz=1){const p=[],n=Q?10:4;for(let i=0;i<=n;i++){const u=-a+2*a*i/n;p.push([Math.sin(u)*r,Math.cos(u)*r*sz])}for(let i=n;i>=0;i--){const u=-a+2*a*i/n;p.push([Math.sin(u)*(r-t),Math.cos(u)*(r-t)*sz])}return PL(p,h,-h/2,.006)}

const D={};
/* ---------- Brawler: hunched street fighter in scrap armour with two huge power fists ---------- */
D.brawler=()=>{const su=paint(0x3a4049,'cloth'),s2=paint(0x2a2f36,'cloth'),ar=paint(0xf0761c,'plate'),a2=paint(0xb54e10,'plate'),ge=paint(0x23262b,'gear'),dk=paint(0x17191d,'dark'),st=paint(0xb4bcc4,'metal'),rd=paint(0xc7302a,'cloth'),gl=paint(0xffb040,'glow'),wh=paint(0xf1ece0,'plate');
 const b=[];
 b.push([L([[0,.72],[.12,.725],[.185,.8],[.215,.93],[.195,1.0],[.215,1.12],[.265,1.28],[.285,1.4],[.25,1.5],[.16,1.56],[0,1.58]],18,1,.7),su]);
 b.push([PL(loop(.45,.33,.09),.075,.9,.014),ge],[F([[-.055,.895],[.055,.895],[.055,.985],[-.055,.985]].map(q=>[...q,.012]),.155,.185,.008),st]);
 /* chest plate: two big pecs, a split centre and rib plates */
 b.push([PL(loop(.5,.4,.12),.12,1.09,.02),dk]);
 for(const s of[-1,1]){b.push([xf(F([[s*.015,1.2],[s*.19,1.19],[s*.235,1.3],[s*.2,1.45],[s*.06,1.48],[s*.015,1.43]],0,.07,.02),0,0,.155,0,s*.16),ar]);
  b.push([xf(F([[s*.02,1.02],[s*.15,1.03],[s*.18,1.1],[s*.15,1.17],[s*.02,1.165]],0,.05,.014),0,0,.16,0,s*.12),a2]);
  b.push([B(.09,.05,.36,s*.17,1.515,0,.016,0,0,-s*.2),ge]);if(Q)b.push([cyl(.013,.013,.02,s*.17,1.4,.225,.004,10,PI/2),st],[cyl(.013,.013,.02,s*.055,1.23,.23,.004,10,PI/2),st])}
 b.push([F([[-.2,1.12],[.2,1.12],[.235,1.35],[.15,1.5],[-.15,1.5],[-.235,1.35]],-.25,-.17,.025),ar],[B(.05,.34,.05,0,1.3,-.255,.012),dk]);
 if(Q)for(const y of[1.2,1.29,1.38])b.push([B(.2,.022,.03,0,y,-.258,.006),a2]);
 /* scarf */
 b.push([ring(.125,.05,0,1.575,.01,1.12,1),rd],[xf(S([[0,0],[.045,0],[.03,-.34],[-.035,-.3]],.11,.01),.08,1.55,-.17,-.18,0,.12),rd]);
 /* head: round helmet with a jaw guard, a crest and a white grin */
 b.push([ball(.165,0,1.79,0,1,1.02,1.05),dk]);
 b.push([L([[.178,-.02],[.188,.01],[.186,.07],[.158,.145],[.1,.19],[0,.205]],20,1,1.1,0,1.805,-.012),ar],[ring(.182,.014,0,1.79,-.012,1,1.1),a2]);
 b.push([S([[-.19,1.86],[-.15,1.985,.05],[.02,2.045,.06],[.15,1.985,.05],[.185,1.9],[.12,1.95,.05],[0,1.985,.06],[-.13,1.93,.05]],.05,.012),wh]);
 b.push([PL([[-.15,-.02],[-.17,.08],[-.1,.2,.03],[.1,.2,.03],[.17,.08],[.15,-.02],[.13,.06],[.075,.15,.02],[-.075,.15,.02],[-.13,.06]],.11,1.645,.012),a2]);
 if(Q)for(let i=0;i<5;i++)b.push([B(.026,.04,.012,-.064+i*.032,1.695,.2,.004),wh]);
 b.push([xf(band(.188,.105,1.0,.03,1.08),0,1.8,0),dk]);
 for(const s of[-1,1])b.push([cyl(.05,.05,.04,s*.18,1.775,-.01,.01,14,0,0,PI/2),st]);
 const th=[],sh=[],u=[],f=[];
 th.push([L([[0,-.44],[.075,-.44],[.09,-.36],[.115,-.14],[.118,-.02],[.08,.05],[0,.06]],14),su],[B(.055,.24,.15,.1,-.17,.01,.018),ar],[ring(.107,.014,0,-.27,0),ge]);
 sh.push([L([[0,-.26],[.075,-.26],[.088,-.12],[.078,0],[0,.03]],12),s2],[S([[.05,.05,.02],[.1,.055,.02],[.118,0,.03],[.098,-.07,.02],[.05,-.06]],.135,.018),ar],[S([[.06,-.08],[.105,-.085],[.108,-.24,.02],[.075,-.25]],.12,.014),a2]);boot(sh,s2,dk,st);
 u.push([ball(.1,0,0,0),su],[L([[0,-.33],[.062,-.33],[.075,-.2],[.088,-.05],[0,.03]],12),su]);
 /* layered shoulder plate with a spike */
 u.push([L([[.12,-.1],[.15,-.09],[.152,-.03],[.12,.07],[.06,.115],[0,.125]],16,1,1.1,.015,.005),ar],[ring(.146,.013,.015,-.075,0,1,1.1),dk],[L([[.034,0],[.026,.03],[0,.1]],10,1,1,.055,.105,0,0,0,-.35),st]);
 /* the fist: a sleeve, a piston cuff and a big square gauntlet with steel knuckles */
 f.push([L([[0,-.2],[.066,-.2],[.07,-.05],[.06,.02],[0,.05]],12),s2],[cyl(.1,.088,.09,0,-.13,0,.014,16),dk]);
 f.push([B(.25,.23,.25,0,-.3,.01,.042),ar],[B(.262,.055,.262,0,-.235,.01,.016),a2],[B(.2,.06,.2,0,-.425,.01,.018),dk]);
 for(const x of[-.075,0,.075])f.push([cyl(.032,.026,.06,x,-.35,.15,.008,10,PI/2),st],[cyl(.03,.024,.055,x,-.455,.05,.008,10,PI),st]);
 f.push([B(.09,.05,.02,0,-.265,.137,.006),gl]);
 if(Q)for(const s of[-1,1])f.push([cyl(.014,.014,.15,s*.085,-.13,-.06,.004,8),st],[cyl(.02,.02,.02,s*.127,-.3,-.05,.005,10,0,0,PI/2),st]);
 return{body:b,thigh:th,shin:sh,uarm:u,farm:f,visor:band(.196,.055,.82,.02,1.08)}};

/* ---------- Shooter: field soldier in camo with a plate carrier, goggles, a big pack and a rifle ---------- */
D.shooter=()=>{const su=paint(0x606b42,'camo'),s2=paint(0x4d5635,'camo'),ar=paint(0x9c8a5f,'plate'),a2=paint(0x6d6040,'gear'),ge=paint(0x3d3a2c,'gear'),dk=paint(0x1b1d1c,'dark'),st=paint(0x9aa3a8,'metal'),bo=paint(0x4a3826,'gear'),sk=paint(0x2c2f2a,'cloth'),gl=paint(0xff4a36,'glow');
 const b=[];
 b.push([L([[0,.72],[.12,.725],[.185,.8],[.205,.93],[.18,1.02],[.195,1.14],[.24,1.3],[.255,1.41],[.225,1.5],[.13,1.56],[0,1.57]],18,1,.7),su]);
 b.push([PL(loop(.44,.32,.09),.06,.915,.012),ge],[B(.07,.05,.025,0,.945,.163,.008),st]);
 for(const s of[-1,1])b.push([B(.1,.13,.09,s*.21,.88,.07,.02),a2],[B(.106,.04,.096,s*.21,.94,.07,.01),ge]);
 /* plate carrier with magazine pouches and a radio */
 b.push([PL(loop(.47,.37,.1),.33,1.08,.024),a2],[F([[-.13,1.2],[.13,1.2],[.15,1.3],[.12,1.46],[-.12,1.46],[-.15,1.3]],.16,.215,.018),ar]);
 for(const x of[-.13,0,.13])b.push([B(.112,.15,.06,x,1.145,.205,.014),ar],[B(.118,.045,.068,x,1.205,.207,.01),a2]);
 b.push([B(.075,.12,.05,-.15,1.38,.2,.012),dk],[cyl(.008,.006,.2,-.17,1.52,.2,.002,8),dk]);if(Q)b.push([B(.09,.035,.02,.06,1.42,.222,.006),ge],[cyl(.02,.02,.09,.17,1.36,.19,.006,10),dk],[B(.022,.022,.012,-.135,1.42,.227,.004),gl]);
 for(const s of[-1,1])b.push([S([[-.19,1.4],[-.15,1.545,.05],[.1,1.55,.05],[.18,1.42],[.14,1.42],[.08,1.515,.04],[-.13,1.51,.04],[-.15,1.4]],.075,.01,s*.15),a2]);
 /* pack with a bedroll, side pockets and an antenna */
 b.push([S([[-.17,1.08,.02],[-.17,1.5,.03],[-.3,1.52,.05],[-.36,1.4,.05],[-.36,1.12,.05]],.36,.028),ar],[B(.24,.16,.06,0,1.2,-.375,.02),a2],[cyl(.07,.07,.4,0,1.585,-.25,.016,14,0,0,PI/2),ge]);
 for(const s of[-1,1])b.push([B(.07,.2,.14,s*.2,1.2,-.27,.02),a2],[cyl(.074,.074,.03,s*.12,1.585,-.25,.004,14,0,0,PI/2),dk]);
 b.push([cyl(.009,.004,.62,.15,1.85,-.32,.002,7,-.08),dk],[ball(.017,.15,2.155,-.345,1,1,1,8,6),gl]);
 b.push([cyl(.078,.07,.12,0,1.6,0,.01),sk],[ring(.118,.046,0,1.585,.012,1.12,1),a2],[S([[.1,1.6],[.16,1.6],[.215,1.45],[.18,1.44]],.2,.014),a2]);
 /* head: balaclava, goggles with a strap, helmet with a cover, rails and a lamp */
 b.push([ball(.15,0,1.775,.008,1,1.1,1.06),sk],[B(.1,.05,.05,0,1.7,.135,.018),sk]);
 b.push([L([[.17,-.005],[.192,-.01],[.196,.03],[.188,.1],[.15,.17],[.085,.208],[0,.215]],20,1,1.12,0,1.815,-.01),su],[ring(.19,.012,0,1.808,-.01,1,1.13),ge]);
 b.push([S([[.12,1.83],[.235,1.822,.01],[.215,1.85,.01],[.13,1.875]],.26,.01),s2],[xf(band(.186,.045,2.7,.02,1.07),0,1.8,0),ge],[xf(band(.194,.1,.86,.04,1.02),0,1.795,.004),dk]);
 for(const s of[-1,1])b.push([B(.026,.05,.15,s*.196,1.86,-.02,.008),dk],[S([[-.05,1.83],[.05,1.83],[.045,1.72,.03],[-.045,1.72,.03]],.035,.01,s*.168),ge]);
 b.push([cyl(.02,.02,.09,-.222,1.88,.03,.005,10,PI/2),dk],[ball(.016,-.222,1.88,.077,1,1,.6,8,6),paint(0xfff2c8,'glow')]);if(Q)b.push([B(.06,.055,.03,0,1.93,.192,.01,-.35),dk],[hose([[-.17,1.73,.04],[-.15,1.69,.13],[-.05,1.685,.17]],.007),dk],[B(.09,.05,.05,0,1.88,-.218,.014),ge]);
 const th=[],sh=[],u=[],f=[];
 th.push([L([[0,-.44],[.074,-.44],[.09,-.34],[.11,-.14],[.112,-.02],[.08,.05],[0,.06]],14),su],[B(.05,.16,.14,.1,-.2,.01,.016),s2],[ring(.103,.012,0,-.13,0),ge]);if(Q)th.push([B(.055,.05,.146,.101,-.145,.01,.012),ge]);
 sh.push([L([[0,-.26],[.07,-.26],[.086,-.13],[.077,0],[0,.03]],12),su],[S([[.045,.05,.02],[.092,.055,.03],[.108,0,.03],[.09,-.065,.03],[.045,-.06]],.13,.018),a2]);boot(sh,bo,dk);
 u.push([ball(.092,0,-.005,0),su],[L([[0,-.33],[.06,-.33],[.07,-.2],[.084,-.05],[0,.03]],12),su],[B(.03,.09,.09,.078,-.11,0,.01),ar]);
 f.push([L([[0,-.28],[.052,-.28],[.064,-.12],[.062,0],[0,.045]],12),su],[B(.09,.09,.045,0,-.005,-.052,.014),a2],[cyl(.056,.06,.05,0,-.255,0,.01,14),ge]);fist(f,1,ge,dk);
 return{body:b,thigh:th,shin:sh,uarm:u,farm:f,gun:rifle(),visor:band(.198,.07,.74,.02,1.02),hold:{at:[.09,1.385,.13],r:[0,-.085,.06],l:[-.005,-.02,.36],muz:[0,.012,.86]}}};
function rifle(){const g=[],bk=paint(0x202328,'dark'),gm=paint(0x4b525b,'metal'),tn=paint(0x8d7b52,'plate'),t2=paint(0x5f5338,'gear'),gl=paint(0xff4a36,'glow');
 g.push([S([[-.12,-.045],[.2,-.045],[.22,.0],[.22,.05],[-.12,.05]],.058,.009),bk],[S([[-.37,.03,.01],[-.13,.035],[-.13,-.03],[-.25,-.035,.02],[-.35,-.12,.02],[-.375,-.115,.01]],.05,.01),tn],[B(.054,.15,.025,0,-.04,-.375,.008),bk]);
 g.push([S([[.2,-.035],[.52,-.022],[.52,.04],[.2,.046]],.064,.012),tn],[S([[.03,-.04],[.095,-.04],[.12,-.19,.02],[.065,-.215,.012]],.042,.008),t2],[S([[-.075,-.04],[-.02,-.04],[-.045,-.155,.012],[-.1,-.145,.012]],.044,.01),bk]);
 g.push([cyl(.015,.015,.26,0,.012,.64,.002,10,PI/2),gm],[cyl(.025,.023,.075,0,.012,.82,.005,12,PI/2),bk],[S([[.3,-.02],[.36,-.02],[.345,-.115,.012],[.3,-.115,.012]],.038,.01),bk]);
 g.push([B(.03,.018,.42,0,.06,.2,.004),bk],[B(.05,.055,.12,0,.095,.06,.012),bk],[cyl(.02,.02,.008,0,.1,.121,.002,12,PI/2),gl],[B(.026,.04,.018,0,.085,.48,.005),bk]);
 if(Q){for(let i=0;i<4;i++)for(const s of[-1,1])g.push([B(.006,.022,.045,s*.032,.012,.25+i*.066,.002),t2]);g.push([B(.02,.016,.05,.036,.03,.0,.004),gm],[B(.014,.008,.05,0,-.062,-.0,.002),bk])}
 return g}

/* ---------- Spray Spammer: hooded chemical trooper with a gas mask, a tank on the back and a drum gun ---------- */
D.spammer=()=>{const su=paint(0x33323c,'cloth'),s2=paint(0x24232b,'cloth'),ar=paint(0xd12f35,'plate'),a2=paint(0x8f1d24,'plate'),ge=paint(0x1d1d22,'gear'),dk=paint(0x131317,'dark'),st=paint(0x9ba1a8,'metal'),ye=paint(0xffd22e,'plate'),gl=paint(0xffe03a,'glow'),ta=paint(0xf0c528,'plate');
 const b=[];
 b.push([L([[0,.72],[.12,.725],[.18,.8],[.2,.92],[.175,1.0],[.19,1.12],[.235,1.28],[.25,1.4],[.215,1.5],[.12,1.55],[0,1.56]],18,1,.7),su]);
 /* coat skirt in four flaps */
 for(const s of[-1,1]){b.push([xf(F([[-.09,-.24],[.1,-.22],[.085,0],[-.085,0]],0,.022,.006),s*.105,.95,.135,-.13,s*.25),s2],[xf(F([[-.09,-.3],[.1,-.27],[.09,0],[-.09,0]],0,.022,.006),s*.105,.95,-.16,.13,-s*.25),s2])}
 b.push([PL(loop(.43,.31,.085),.055,.93,.012),ye],[B(.07,.065,.025,0,.955,.16,.008),dk]);
 b.push([PL(loop(.46,.36,.1),.3,1.1,.024),ar],[F([[-.15,1.13],[.15,1.13],[.175,1.27],[.13,1.38],[-.13,1.38],[-.175,1.27]],.15,.205,.016),a2]);
 /* glowing charge bars on the chest */
 for(const y of[1.18,1.25,1.32])b.push([B(.19-Math.abs(y-1.25)*.6,.028,.02,0,y,.208,.006),gl]);
 for(const s of[-1,1])b.push([S([[-.18,1.38],[-.14,1.535,.05],[.09,1.54,.05],[.17,1.38],[.13,1.38],[.07,1.5,.04],[-.12,1.495,.04],[-.14,1.38]],.07,.01,s*.15),ge]);
 /* two pressure tanks, a frame and hoses to the gun arm */
 for(const s of[-1,1])b.push([L([[0,-.24],[.05,-.235],[.088,-.19],[.092,.15],[.07,.215],[.03,.235],[.03,.27],[0,.27]],16,1,1,s*.1,1.26,-.275),ta],[ring(.093,.012,s*.1,1.36,-.275),dk],[ring(.093,.012,s*.1,1.15,-.275),dk],[cyl(.028,.028,.04,s*.1,1.535,-.275,.006,10),st]);
 b.push([B(.09,.36,.05,0,1.25,-.2,.012),dk],[hose([[.1,1.55,-.275],[.2,1.62,-.2],[.31,1.52,-.12],[.32,1.4,.02]],.019,14),dk],[hose([[-.1,1.55,-.275],[0,1.6,-.3],[.1,1.55,-.275]],.014,10),dk]);
 if(Q)b.push([cyl(.032,.032,.016,0,1.4,-.225,.004,14,PI/2),st],[B(.05,.05,.01,-.1,1.26,-.368,.003,0,0,.785),dk],[B(.05,.05,.01,.1,1.26,-.368,.003,0,0,.785),dk]);
 /* hood and gas mask */
 b.push([L([[.215,-.02],[.19,.05],[.135,.09],[0,.1]],18,1,.95,0,1.5,-.01),s2]);
 b.push([ball(.145,0,1.775,0,1,1.08,1),dk],[S([[-.21,1.62,.05],[.03,1.6],[.075,1.68],[.105,1.84,.05],[.115,1.965,.04],[-.02,2.02,.1],[-.17,1.96,.1],[-.235,1.8,.08]],.3,.03),su],[S([[-.18,1.64,.05],[.03,1.62],[.09,1.86,.05],[.08,1.94,.04],[-.03,1.985,.1],[-.15,1.93,.1],[-.2,1.8,.08]],.352,.03),su],[S([[.05,1.62],[.095,1.68],[.13,1.84,.04],[.15,1.975,.03],[.11,1.985,.03],[.09,1.85],[.04,1.7]],.32,.03),ar]);
 b.push([F([[-.12,1.7],[-.055,1.625,.03],[.055,1.625,.03],[.12,1.7],[.125,1.86,.03],[-.125,1.86,.03]],.08,.172,.024),ge],[cyl(.045,.04,.07,0,1.69,.195,.01,14,PI/2),dk]);
 for(const s of[-1,1])b.push([cyl(.05,.046,.075,s*.105,1.675,.15,.01,14,PI/2,s*.75),ar],[cyl(.036,.036,.014,s*.13,1.675,.178,.003,12,PI/2,s*.75),dk],[cyl(.052,.052,.03,s*.062,1.8,.172,.008,16,PI/2,s*.12),dk]);
 const th=[],sh=[],u=[],f=[];
 th.push([L([[0,-.44],[.07,-.44],[.088,-.33],[.106,-.14],[.108,-.02],[.08,.05],[0,.06]],14),su],[B(.05,.17,.13,.095,-.2,.01,.016),ge],[B(.054,.03,.134,.096,-.17,.01,.008),ye]);
 sh.push([L([[0,-.26],[.07,-.26],[.084,-.13],[.075,0],[0,.03]],12),s2],[S([[.045,.05,.02],[.095,.06,.02],[.118,0,.02],[.092,-.07,.02],[.045,-.06]],.128,.016),ar],[S([[.055,-.085],[.1,-.09],[.1,-.24,.02],[.07,-.25]],.105,.012),a2]);boot(sh,ge,dk,ar);
 /* jump jet on the calf */
 sh.push([cyl(.05,.038,.15,0,-.16,-.105,.01,12),st],[cyl(.036,.036,.012,0,-.236,-.105,.002,12),gl]);
 u.push([ball(.09,0,-.005,0),su],[L([[0,-.33],[.058,-.33],[.068,-.2],[.082,-.05],[0,.03]],12),su],[S([[-.115,-.06,.02],[-.09,.075,.05],[.09,.075,.05],[.115,-.06,.02]],.075,.02,.045),ar],[S([[-.1,-.13,.02],[-.1,-.05],[.1,-.05],[.1,-.13,.02]],.035,.01,.08),a2]);
 f.push([L([[0,-.28],[.052,-.28],[.064,-.12],[.06,0],[0,.045]],12),s2],[S([[-.055,-.24],[-.065,-.05,.03],[.065,-.05,.03],[.055,-.24]],.035,.01,.058),ar],[cyl(.058,.062,.05,0,-.255,0,.01,14),ge]);fist(f,1,ge,a2);
 return{body:b,thigh:th,shin:sh,uarm:u,farm:f,gun:sprayGun(),visor:'eyes',hold:{at:[.1,1.29,.17],r:[0,-.08,-.02],l:[-.02,-.055,.27],muz:[0,.01,.6]}}};
function sprayGun(){const g=[],bk=paint(0x1c1c21,'dark'),rd=paint(0xd12f35,'plate'),st=paint(0xa7adb4,'metal'),ye=paint(0xffd22e,'plate'),gl=paint(0xffe03a,'glow');
 g.push([S([[-.17,-.04,.02],[.2,-.045],[.22,-.02],[.22,.05,.01],[-.13,.06,.02],[-.19,.02,.02]],.08,.014),rd],[S([[-.05,-.04],[.005,-.04],[-.02,-.155,.012],[-.075,-.145,.012]],.048,.01),bk],[S([[-.32,.025,.01],[-.17,.03],[-.17,-.005],[-.29,-.01],[-.3,-.1,.01],[-.335,-.1,.01]],.036,.008),bk]);
 g.push([cyl(.1,.1,.085,0,-.12,.11,.014,20,0,0,PI/2),bk],[cyl(.072,.072,.1,0,-.12,.11,.006,20,0,0,PI/2),ye],[cyl(.028,.028,.11,0,-.12,.11,.006,12,0,0,PI/2),bk]);
 for(let i=0;i<3;i++){const a=i*PI*2/3+PI/2;g.push([cyl(.017,.017,.34,Math.cos(a)*.028,.01+Math.sin(a)*.028,.38,.002,9,PI/2),st])}
 g.push([cyl(.058,.058,.035,0,.01,.28,.008,16,PI/2),bk],[cyl(.058,.058,.03,0,.01,.44,.008,16,PI/2),bk],[cyl(.052,.056,.04,0,.01,.54,.008,16,PI/2),rd],[S([[.23,-.03],[.31,-.03],[.295,-.09,.015],[.235,-.09,.015]],.036,.01),bk],[B(.03,.03,.16,0,.075,.02,.008),bk],[B(.084,.018,.1,0,.03,.06,.004),gl]);
 return g}

/* ---------- Juggernaut: walking tank. Tiny sunken head, huge round shoulders, a crusher fist and an arm cannon ---------- */
D.jugg=()=>{const su=paint(0x3e444c,'gear'),pl=paint(0x6b737d,'plate'),p2=paint(0x4a515a,'plate'),ye=paint(0xf5b71e,'plate'),y2=paint(0xb9820f,'plate'),dk=paint(0x16181b,'dark'),st=paint(0xa9b1b9,'metal'),gl=paint(0xff7a1a,'glow'),bk=paint(0x202327,'gear');
 const b=[];
 b.push([L([[0,.76],[.16,.76],[.24,.82],[.25,.92],[.21,1.0],[.24,1.12],[.33,1.26],[.36,1.4],[.3,1.52],[.16,1.6],[0,1.6]],20,1,.74),su]);
 /* hips: armoured skirt */
 b.push([PL(loop(.54,.42,.12),.1,.87,.022),p2],[F([[-.075,.72],[.075,.72],[.1,.88],[.085,.97],[-.085,.97],[-.1,.88]],.19,.245,.016),ye]);
 for(const s of[-1,1])b.push([S([[-.13,.74,.03],[.13,.74,.03],[.15,.93,.02],[-.15,.93,.02]],.05,.016,s*.285),pl],[S([[-.1,.8,.02],[.1,.8,.02],[.11,.83],[-.11,.83]],.056,.006,s*.287),ye]);
 /* belly bands */
 for(let i=0;i<3;i++)b.push([PL(loop(.46+i*.035,.36+i*.02,.1),.055,.985+i*.066,.014),i%2?p2:dk]);
 /* chest: one big rounded hull with a hatch, vents and hazard bars */
 b.push([PL(loop(.72,.5,.16),.3,1.2,.045),pl],[F([[-.27,1.24],[.27,1.24],[.33,1.36],[.26,1.53,.04],[-.26,1.53,.04],[-.33,1.36]],.2,.31,.035),ye],[F([[-.12,1.27],[.12,1.27],[.14,1.38],[.1,1.44],[-.1,1.44],[-.14,1.38]],.29,.335,.014),dk]);
 for(let i=0;i<3;i++)b.push([B(.17-i*.012,.02,.015,0,1.305+i*.042,.338,.004),gl]);
 for(const s of[-1,1]){b.push([xf(F([[-.05,-.06],[.05,-.06],[.05,.06],[-.05,.06]],0,.03,.008),s*.225,1.38,.285,0,s*.1),y2]);if(Q){for(let i=0;i<3;i++)b.push([B(.075,.013,.012,s*.226,1.35+i*.03,.316,.003),dk]);b.push([cyl(.018,.018,.02,s*.28,1.27,.3,.005,10,PI/2),st],[cyl(.018,.018,.02,s*.24,1.49,.305,.005,10,PI/2),st])}}
 /* collar and head: a slit helmet sunk between the shoulders */
 b.push([L([[.2,-.03],[.225,.0],[.215,.1],[.18,.12],[.165,.03]],20,1.15,1,0,1.56,.0),p2]);
 b.push([S([[-.15,1.64],[.12,1.64],[.185,1.7,.02],[.2,1.79,.02],[.16,1.92,.05],[.02,1.985,.08],[-.12,1.95,.08],[-.175,1.82,.05]],.25,.022),pl],[S([[-.12,1.65],[.1,1.65],[.155,1.72,.02],[.165,1.8,.02],[.13,1.89,.05],[.01,1.945,.08],[-.1,1.915,.08],[-.14,1.82,.05]],.3,.024),pl],[S([[.13,1.835],[.215,1.83,.01],[.18,1.93,.03],[.03,2.005,.06],[-.13,1.965,.05],[-.13,1.945],[.03,1.965,.06],[.13,1.915]],.11,.014),ye]);
 b.push([S([[.14,1.65],[.205,1.68,.02],[.215,1.755,.01],[.15,1.76]],.2,.02),p2],[xf(band(.2,.085,.85,.05,1.02),0,1.8,.005),dk]);if(Q)for(let i=0;i<4;i++)b.push([B(.016,.055,.012,-.048+i*.032,1.71,.215,.003),dk]);
 for(const s of[-1,1])b.push([cyl(.05,.045,.05,s*.155,1.8,-.03,.01,14,0,0,PI/2),dk]);
 /* engine on the back with two hot exhausts */
 b.push([S([[-.2,1.05,.03],[-.2,1.55,.03],[-.36,1.56,.05],[-.44,1.42,.05],[-.44,1.14,.05],[-.36,1.05,.04]],.5,.035),p2]);
 for(const s of[-1,1])b.push([cyl(.066,.066,.58,s*.15,1.46,-.46,.012,16),dk],[ring(.068,.012,s*.15,1.6,-.46),st],[ring(.068,.012,s*.15,1.35,-.46),st],[cyl(.05,.05,.012,s*.15,1.752,-.46,.003,14),gl]);
 if(Q)for(let i=0;i<4;i++)b.push([B(.16,.024,.02,0,1.16+i*.055,-.445,.005),dk]);b.push([B(.3,.06,.03,0,1.44,-.44,.01),ye]);
 const th=[],sh=[],u=[],fl=[],fr=[];
 th.push([L([[0,-.44],[.09,-.44],[.11,-.33],[.14,-.12],[.13,0],[.08,.05],[0,.06]],16),su],[S([[.02,-.03,.02],[.13,-.04,.03],[.15,-.2,.03],[.115,-.34,.02],[.02,-.34]],.21,.026),pl],[S([[.09,-.12],[.155,-.12,.02],[.15,-.2,.02],[.09,-.2]],.12,.01),ye]);
 if(Q)th.push([cyl(.024,.024,.3,0,-.2,-.125,.006,10),st],[cyl(.034,.034,.13,0,-.13,-.125,.006,12),dk]);
 sh.push([L([[0,-.3],[.1,-.3],[.11,-.12],[.095,0],[0,.03]],14),su],[S([[.05,.07,.03],[.125,.07,.03],[.15,0,.03],[.125,-.07,.03],[.05,-.06]],.19,.026),ye],[S([[-.09,-.1,.02],[.1,-.1],[.14,-.13,.02],[.145,-.31,.02],[-.1,-.31,.02]],.225,.026),pl]);
 sh.push([S([[-.14,-.43],[.21,-.43],[.225,-.38,.03],[.12,-.29,.04],[-.1,-.29,.03],[-.15,-.36,.03]],.25,.03),p2],[S([[-.155,-.43],[.235,-.43],[.235,-.4],[-.155,-.4]],.27,.008),dk],[S([[.14,-.4],[.235,-.4],[.225,-.35,.03],[.15,-.32,.02]],.26,.014),ye]);
 /* shoulders: big layered domes */
 const shoulder=o=>{o.push([L([[0,-.1],[.17,-.15],[.215,-.135],[.225,-.04],[.19,.08],[.115,.155],[0,.18]],22,1,1.12,.03,0),ye],[ring(.213,.02,.03,-.13,0,1,1.12,24),dk],[L([[.1,.155],[.11,.17],[.06,.205],[0,.212]],18,1,1.12,.03,0),y2]);
  if(Q)for(let i=0;i<6;i++){const a=i*PI/3+.5;o.push([ball(.018,.03+Math.cos(a)*.222,-.035,Math.sin(a)*.248,1,1,1,8,5),st])}};
 u.push([ball(.12,0,0,0),su],[L([[0,-.33],[.08,-.33],[.1,-.18],[.11,-.05],[0,.03]],14),su]);
 for(const s of[-1,1]){const o=[];shoulder(o);for(const[g,c]of o)b.push([xf(g,.425,1.475,0),c,s])} /* they stay on the body, so a raised arm never shows the inside */
 /* left: crusher fist */
 fl.push([L([[0,-.2],[.09,-.2],[.095,-.05],[.08,.03],[0,.05]],14),su],[B(.25,.17,.25,0,-.12,0,.04),pl],[B(.262,.04,.262,0,-.12,0,.012),ye],[B(.27,.17,.25,0,-.3,.01,.045),p2]);
 for(let i=0;i<3;i++)fl.push([B(.078,.13,.1,-.09+i*.09,-.385,.085,.02,.25),dk],[B(.07,.05,.06,-.09+i*.09,-.33,.14,.014),st]);fl.push([B(.07,.14,.1,-.14,-.34,.03,.02,0,0,.25),dk]);
 /* right: rotary cannon in place of the forearm */
 fr.push([L([[0,-.12],[.1,-.12],[.1,-.03],[.08,.03],[0,.05]],14),su],[cyl(.15,.15,.24,0,-.2,0,.03,20),pl],[ring(.151,.016,0,-.14,0),ye],[ring(.151,.016,0,-.26,0),ye],[B(.12,.2,.12,0,-.2,-.16,.025),p2],[B(.07,.1,.05,0,-.2,.155,.014),gl]);
 for(let i=0;i<6;i++){const a=i*PI/3;fr.push([cyl(.026,.026,.42,Math.cos(a)*.078,-.52,Math.sin(a)*.078,.004,10),st])}
 fr.push([cyl(.028,.028,.38,0,-.5,0,.004,8),dk],[cyl(.118,.118,.04,0,-.42,0,.01,18),dk],[cyl(.118,.118,.05,0,-.68,0,.01,18),dk]);
 return{body:b,thigh:th,shin:sh,uarm:u,farmL:fl,farm:fr,visor:band(.212,.036,.72,.02,1.02),wide:.07,arm:.05,cannon:.74}};

/* ---------- Titan: horned war machine with a burning core, a torn cape, wings of steel and a great sword ---------- */
D.titan=()=>{const su=paint(0x262a31,'gear'),pl=paint(0x3b414b,'plate'),p2=paint(0x23272e,'plate'),rd=paint(0xb3202a,'plate'),r2=paint(0x741219,'plate'),dk=paint(0x101216,'dark'),st=paint(0xa3abb5,'metal'),go=paint(0xd6a544,'metal'),gl=paint(0xff3a2a,'glow'),cl=paint(0x8c1820,'cloth');
 const b=[];
 b.push([L([[0,.72],[.12,.725],[.19,.8],[.21,.92],[.17,1.0],[.185,1.1],[.26,1.26],[.3,1.4],[.26,1.51],[.14,1.57],[0,1.58]],20,1,.72),su]);
 b.push([PL(loop(.46,.35,.1),.06,.9,.014),go],[F([[-.05,.86],[0,.82],[.05,.86],[.06,.96],[-.06,.96]],.16,.2,.01),rd]);
 for(const s of[-1,1])for(let i=0;i<2;i++)b.push([xf(F([[-.075,-.26+i*.03],[0,-.3+i*.03],[.075,-.26+i*.03],[.085,0],[-.085,0]],0,.028,.01),s*(.12+i*.1),.94,.15-i*.12,-.16,s*(.2+i*.85)),i?p2:pl]);
 for(let i=0;i<3;i++)b.push([PL(loop(.38+i*.03,.3+i*.02,.08),.05,.97+i*.06,.012),i%2?dk:p2]);
 /* breastplate: a deep V round the core */
 b.push([PL(loop(.6,.42,.14),.24,1.2,.035),p2]);
 for(const s of[-1,1])b.push([xf(F([[s*.075,1.17],[s*.2,1.2],[s*.29,1.34],[s*.25,1.5],[s*.1,1.53],[s*.12,1.36]],0,.09,.024),0,0,.17,0,s*.12),rd],[xf(F([[s*.05,1.12],[s*.09,1.13],[s*.145,1.36],[s*.115,1.53],[s*.085,1.52],[s*.105,1.36]],0,.1,.01),0,0,.18,0,s*.08),go]);
 b.push([cyl(.085,.085,.07,0,1.34,.2,.016,20,PI/2),dk],[ring(.082,.014,0,0,0,1,1,20,0).translate(0,1.34,.236),go],[ball(.062,0,1.34,.225,1,1,.6),gl]);
 if(Q)for(let i=0;i<3;i++)b.push([B(.05-i*.012,.014,.02,0,1.225-i*.035,.222,.004),gl]);
 /* head: narrow helm with a face guard, two swept horns and a crest */
 b.push([cyl(.085,.075,.1,0,1.6,0,.01),su],[L([[.17,-.05],[.19,-.02],[.16,.05],[.12,.05]],18,1.2,1,0,1.56,0),pl]);
 b.push([S([[-.13,1.66],[.09,1.63],[.15,1.7,.02],[.185,1.82,.02],[.15,1.94,.05],[.02,2.0,.08],[-.12,1.96,.08],[-.17,1.83,.05]],.215,.022),pl],[S([[-.1,1.68],[.08,1.65],[.125,1.71,.02],[.15,1.82,.02],[.115,1.91,.05],[.01,1.955,.08],[-.095,1.92,.08],[-.135,1.83,.05]],.268,.024),pl],[F([[-.07,1.66],[0,1.6],[.07,1.66],[.095,1.76],[.03,1.78],[0,1.74],[-.03,1.78],[-.095,1.76]],.13,.2,.014),rd],[S([[.15,1.85],[.2,1.9],[.1,2.03,.05],[-.08,2.06,.08],[-.2,1.93,.05],[-.17,1.92],[-.06,2.0,.08],[.08,1.98,.05]],.035,.008),go]);
 b.push([xf(band(.19,.08,.8,.05,1),0,1.805,.002),dk]);
 for(const s of[-1,1])b.push([horn(s),go],[cyl(.046,.04,.04,s*.135,1.8,-.02,.008,14,0,0,PI/2),dk]);
 /* cape: five torn strips */
 for(let i=-2;i<=2;i++)b.push([xf(F([[-.062,-.78-(i&1?.1:0)],[.01,-.7],[.06,-.82],[.066,0],[-.066,0]],0,.016,.004),i*.112,1.42,-.29+Math.abs(i)*.018,.13,-i*.12),cl]);
 b.push([S([[-.17,1.12,.03],[-.17,1.5,.04],[-.27,1.53,.04],[-.33,1.4,.05],[-.3,1.14,.04]],.34,.03),p2]);
 /* jet pack nozzles and steel fins */
 for(const s of[-1,1]){b.push([L([[.03,.1],[.055,.08],[.055,-.02],[.085,-.12],[.07,-.12],[.04,-.02]],16,1,1,s*.15,1.07,-.33),st],[cyl(.05,.05,.01,s*.15,1.01,-.33,.002,12),gl]);
  for(let i=0;i<3;i++)b.push([xf(F([[-.03,0],[.03,0],[.035,.2-i*.03],[0,.36-i*.06],[-.028,.2-i*.03]],-.012,.012,.008),s*(.13+i*.035),1.46-i*.1,-.32,-.25,0,-s*(.42+i*.42)),i%2?r2:rd])}
 const th=[],sh=[],u=[],f=[];
 th.push([L([[0,-.44],[.078,-.44],[.095,-.33],[.12,-.13],[.115,0],[.08,.05],[0,.06]],16),su],[S([[.02,-.03,.02],[.115,-.04,.03],[.135,-.18,.03],[.1,-.33,.02],[.02,-.33]],.175,.022),pl],[S([[.09,-.07],[.135,-.09],[.142,-.19],[.105,-.3]],.05,.008),rd]);
 sh.push([L([[0,-.27],[.078,-.27],[.094,-.13],[.08,0],[0,.03]],14),su],[S([[.045,.05,.01],[.09,.12,.01],[.135,.01,.02],[.105,-.07,.02],[.045,-.06]],.13,.018),go],[S([[-.06,-.08,.02],[.085,-.08],[.12,-.12,.02],[.105,-.29,.02],[-.07,-.29,.02]],.165,.022),pl],[S([[.09,-.1],[.132,-.13],[.118,-.27],[.08,-.27]],.05,.008),rd]);
 sh.push([S([[-.12,-.43],[.24,-.43],[.225,-.39,.02],[.1,-.29,.04],[-.08,-.27,.03],[-.12,-.34,.02]],.17,.024),p2],[S([[-.13,-.43],[.255,-.43],[.25,-.405],[-.13,-.4]],.185,.006),dk],[S([[.13,-.4],[.25,-.405],[.19,-.35,.02],[.13,-.32]],.178,.012),go]);
 u.push([ball(.1,0,0,0),su],[L([[0,-.33],[.066,-.33],[.08,-.2],[.09,-.05],[0,.03]],14),su]);
 /* swept shoulder blades in three layers */
 for(const s of[-1,1]){const o=[];for(let i=0;i<3;i++)o.push([xf(S([[-.17+i*.02,-.06],[-.14+i*.02,.07,.05],[.0,.13,.08],[.14-i*.02,.07,.05],[.17-i*.02,-.06],[0,-.11,.1]],.05,.016),.06+i*.045,.075-i*.075,0,0,0,-.75-i*.12),[rd,pl,r2][i]]);
 for(const z of[-.085,0,.085])o.push([L([[.03,0],[.022,.05],[0,.17-Math.abs(z)*.5]],10,1,1,.045,.13,z,-z*2.2,0,-.3),go]);for(const[g,c]of o)b.push([xf(g,.405,1.475,0),c,s])}
 f.push([L([[0,-.28],[.058,-.28],[.072,-.12],[.066,0],[0,.045]],14),su],[S([[-.075,-.26,.01],[-.085,-.05,.03],[-.12,.05,.01],[.07,-.02,.03],[.078,-.26,.01]],.13,.02),pl],[S([[-.05,-.23],[-.055,-.06],[.045,-.06],[.045,-.23]],.142,.008),rd]);fist(f,1,dk,go,1.25);
 return{body:b,thigh:th,shin:sh,uarm:u,farm:f,gun:sword(),visor:band(.2,.034,.72,.02,1),wide:.02,arm:.03}};
function horn(s){const n=Q?10:4,m=Q?8:5,c=new THREE.CatmullRomCurve3([V(s*.1,1.88,.02),V(s*.21,1.93,.03),V(s*.275,2.04,.02),V(s*.25,2.2,-.02)]),g=new THREE.TubeGeometry(c,n,.036,m),p=g.attributes.position,q=V(0,0,0);
 for(let i=0;i<=n;i++){c.getPointAt(i/n,q);const k=1-.97*i/n;for(let j=0;j<=m;j++){const a=i*(m+1)+j;p.setXYZ(a,q.x+(p.getX(a)-q.x)*k,q.y+(p.getY(a)-q.y)*k,q.z+(p.getZ(a)-q.z)*k)}}return g}
/* the sword hangs from the fist, blade down the arm; its glowing edge is a separate piece (the game lights it up) */
function sword(){const g=[],st=paint(0xb9c2cc,'metal'),dk=paint(0x14161a,'dark'),go=paint(0xd6a544,'metal'),rd=paint(0x8f1a22,'plate'),gl=paint(0xff3a2a,'glow');
 g.push([S([[-.075,-.1],[.085,-.1],[.1,-1.1],[.02,-1.42],[-.07,-1.14]],.05,.021),st],[S([[-.03,-.12],[.02,-.12],[.025,-1.0],[0,-1.08],[-.03,-1.0]],.056,.004),dk]);
 g.push([S([[-.2,-.075],[-.17,-.02,.02],[.17,-.02,.02],[.23,-.09],[.16,-.105,.03],[-.14,-.105,.03]],.085,.014),go],[cyl(.028,.028,.3,0,.1,0,.006,12),rd],[ball(.045,0,.27,0),go],[cyl(.035,.035,.095,0,-.06,0,.008,14,0,0,PI/2),gl]);
 if(Q)for(let i=0;i<4;i++)g.push([S([[-.012,-.3-i*.18],[.012,-.3-i*.18],[.012,-.4-i*.18],[-.012,-.4-i*.18]],.06,.003),gl]);return g}

/* ---------- Drone: four ducted fans round an armoured hull, a big eye and a gun under the nose ---------- */
D.drone=()=>{const pl=paint(0x55606b,'plate'),p2=paint(0x343b43,'plate'),dk=paint(0x15181b,'dark'),st=paint(0x9aa3ab,'metal'),or=paint(0xf2851f,'plate'),gl=paint(0x50e0ff,'glow'),rd=paint(0xff3a2a,'glow'),gr=paint(0x3ddc84,'glow'),b=[];
 b.push([PL([[-.17,-.36,.04],[.17,-.36,.04],[.25,-.1,.05],[.22,.24,.05],[.1,.4,.04],[-.1,.4,.04],[-.22,.24,.05],[-.25,-.1,.05]],.2,-.12,.06),pl],[PL([[-.11,-.3,.04],[.11,-.3,.04],[.16,.0,.05],[.1,.24,.04],[-.1,.24,.04],[-.16,.0,.05]],.1,.07,.035),or],[PL([[-.2,-.3,.04],[.2,-.3,.04],[.2,.28,.05],[-.2,.28,.05]],.08,-.18,.02),p2]);
 for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*.52,z=sz*.46;
  b.push([xf(B(.09,.055,.34,0,0,0,.016),sx*.29,.02,sz*.25,0,sx*sz*.85),p2],[H.pipe(.232,.268,-.06,.06,0,0,.012,Q?26:12).rotateX(PI/2).translate(x,.05,z),sz>0?or:pl],[cyl(.045,.04,.1,x,.05,z,.01,12),dk]);
  for(const a of[0,1,2]){const r=a*PI*2/3+.5;b.push([xf(B(.018,.05,.2,0,0,.135,.004),x,.02,z,0,r),dk])}
  b.push([ball(.022,x+sx*.262,.05,z,1,1,1,8,6),sx<0?rd:gr])}
 /* face: eye socket and sensor brow */
 b.push([cyl(.125,.14,.1,0,-.04,.385,.018,20,PI/2),dk],[ring(.118,.016,0,0,0,1,1,24,0).translate(0,-.04,.438),st],[S([[.3,.06],[.47,.045,.01],[.44,.085,.015],[.3,.115]],.27,.012),or]);
 b.push([S([[-.36,.05],[-.3,.05],[-.42,.24,.02],[-.47,.24,.02]],.03,.008,0),or],[cyl(.008,.004,.26,.12,.26,-.2,.002,6,-.15),dk]);
 for(const s of[-1,1])b.push([cyl(.028,.028,.3,s*.075,-.215,.2,.006,12,PI/2),st],[cyl(.036,.036,.05,s*.075,-.215,.34,.008,12,PI/2),dk],[S([[-.22,-.17],[-.12,-.17],[-.1,-.32,.02],[.06,-.34,.015],[.06,-.36],[-.24,-.36],[-.24,-.34,.015],[-.15,-.32,.02]],.028,.006,s*.19),p2]);
 b.push([B(.22,.09,.2,0,-.2,.07,.02),p2]);if(Q){for(let i=0;i<4;i++)b.push([B(.2,.016,.02,0,.045-i*.03,-.352,.004),dk]);b.push([B(.05,.02,.05,0,.175,.1,.006),gl])}
 return{body:b}};

/* ---------- build a type once (full and light) and keep it ---------- */
const BUILT={};
const VS=[.3,.08,.05]; /* the game blinks the visor by scaling this box, so visor shapes are stored for that size */
function set(type){if(BUILT[type])return BUILT[type];const out={g:[{},{}]};
 for(let q=0;q<2;q++){Q=q;const m=D[type]();for(const k of['body','thigh','shin','uarm','farm','farmL','gun'])if(m[k])out.g[q][k]=finish(m[k],k==='body'?[.78,1.07]:[.86,1.03]);
  if(!q){out.m={};for(const k of['hold','wide','arm','cannon'])out.m[k]=m[k]}
  if(q&&m.visor){let g;if(m.visor==='eyes'){const parts=[-1,1].map(s=>cyl(.04,.04,.02,s*.064,0,.182,.004,16,PI/2,s*.12)),a=new Float32Array(parts.reduce((n,p)=>n+p.toNonIndexed().attributes.position.count*3,0));let o=0;for(const p of parts){const r=p.toNonIndexed().attributes.position.array;a.set(r,o);o+=r.length}g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3))}else g=m.visor;
   for(const k in g.attributes)if(k!=='position')g.deleteAttribute(k);g.translate(0,0,-.18);g.scale(1/VS[0],1/VS[1],1/VS[2]);out.visor=g}}
 Q=1;
 /* arms are drawn on both sides: the left one is the mirror image */
 for(const g of out.g)for(const k of['uarm','farm','thigh','shin'])if(g[k]&&!g[k+'L'])g[k+'L']=mirror(g[k]);
 return BUILT[type]=out}
function mirror(g){const o=g.clone(),p=o.attributes.position.array,n=o.attributes.normal.array,i=o.index.array;for(let k=0;k<p.length;k+=3){p[k]*=-1;n[k]*=-1}for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}o.computeBoundingSphere();return o}
EM.set=set;

/* fan blur for the drones: one shared picture that spins */
let FAN=null;
function fan(){if(FAN)return FAN;const t=canvasTex(128,(c,s)=>{c.clearRect(0,0,s,s);const h=s/2;for(let i=0;i<3;i++){const a=i*PI*2/3,g=c.createConicGradient?c.createConicGradient(a,h,h):null;if(g){g.addColorStop(0,'rgba(210,222,232,.75)');g.addColorStop(.2,'rgba(150,165,178,.12)');g.addColorStop(.3,'rgba(150,165,178,0)');g.addColorStop(1,'rgba(150,165,178,0)');c.fillStyle=g}else c.fillStyle='rgba(180,195,205,.12)';c.beginPath();c.arc(h,h,h,0,7);c.fill()}});
 t.center.set(.5,.5);const pos=[],uv=[],g=new THREE.BufferGeometry();for(const x of[-.52,.52])for(const z of[-.46,.46])for(const[a,b]of[[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){pos.push(x+a*.23,.085,z+b*.23);uv.push(a*.5+.5,b*.5+.5)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 return FAN={t,g,m:new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide})}}

/* ---------- dress one enemy ---------- */
const HIP=.85,KNEE=.42,UP=.31,FORE=.33,SHX=.375,SHY=1.475;
function dress(e){const S=set(e.type);if(!S)return;
 e.g.traverse(o=>{if(o.isMesh&&o.material.visible!==false)o.visible=false}); /* the blocks keep taking the hits */
 const R=e._rig={S,all:[],near:-1,hit:-1,mt:null},root=e.body||e.g,M=mats();
 const put=(k,parent=root)=>{const m=new THREE.Mesh(S.g[1][k],M[0]);m.castShadow=true;m.receiveShadow=true;parent.add(m);R.all.push([m,k]);return m};
 R.body=put('body');
 if(e.type==='drone'){const f=fan(),m=new THREE.Mesh(f.g,f.m);root.add(m);e.eye.visible=true;e.eye.geometry=ballGeo();e.eye.scale.set(.092,.092,.05);e.eye.position.set(0,-.04,.43);e.eyeGlow.position.set(0,-.04,.5);e.eyeGlow.material.opacity=.5;return}
 R.th=[put('thighL'),put('thigh')];R.sh=[put('shinL'),put('shin')];R.ua=[put('uarmL'),put('uarm')];R.fa=[put('farmL'),put('farm')];
 if(S.g[1].gun)R.gun=put('gun',e.type==='titan'?R.fa[1]:root);
 /* visor: same box the game blinks and recolours, new shape */
 e.visor.visible=true;e.visor.geometry=S.visor;e.visor.scale.set(...VS);e.visor.castShadow=false;
 if(e.type==='titan'){R.gun.position.set(0,-FORE,.0);e.edge.visible=true;R.fa[1].add(e.edge);e.edge.geometry=edgeGeo();e.edge.scale.set(1,1,1);e.edge.position.set(0,-FORE,0);e.edge.castShadow=false}
 /* shots start at the end of the new barrel */
 if(e.gun){const k=MUZ[e.type]*e.gun.scale.z;if(S.m.hold){R.gun.add(e.gun);const m=S.m.hold.muz;e.gun.rotation.set(0,0,0);e.gun.position.set(m[0],m[1],m[2]-k)}
  else{R.fa[1].add(e.gun);e.gun.rotation.set(PI/2,0,0);e.gun.position.set(0,-S.m.cannon+k,0)}}
 pose(e,0)}
EM.dress=dress;
const MUZ={shooter:.7,spammer:.55,jugg:1}; /* where each type's shots start along its gun (from enemies.js) */
let _bg=null,_eg=null;const ballGeo=()=>_bg||(_bg=new THREE.SphereGeometry(1,20,14)),edgeGeo=()=>{if(!_eg){Q=1;_eg=S([[.083,-.13],[.1,-.13],[.118,-1.1],[.02,-1.47],[.018,-1.41],[.097,-1.09]],.03,.006)}return _eg};

/* ---------- posing: knees, elbows, and both hands on the gun ---------- */
const X=V(0,0,0),Y=V(0,0,0),Z=V(0,0,0),A0=V(0,0,0),A1=V(0,0,0),A2=V(0,0,0),MT=new THREE.Matrix4(),QT=new THREE.Quaternion(),EU=new THREE.Euler();
/* point a limb (built hanging down) from a to b, with its front turned toward f */
function aim(m,a,b,f){Y.copy(a).sub(b).normalize();X.crossVectors(Y,f).normalize();Z.crossVectors(X,Y);MT.makeBasis(X,Y,Z);m.position.copy(a);m.quaternion.setFromRotationMatrix(MT)}
/* two-bone reach: shoulder at s, hand wanted at h, elbow pushed toward p */
function reach(u,f,s,h,p){A0.copy(h).sub(s);let d=A0.length();const mx=UP+FORE-.004;if(d>mx){A0.multiplyScalar(mx/d);d=mx}const k=(UP*UP-FORE*FORE+d*d)/(2*d),r=Math.sqrt(Math.max(0,UP*UP-k*k));A0.divideScalar(d);
 A1.copy(p).addScaledVector(A0,-p.dot(A0)).normalize();const el=A2.copy(s).addScaledVector(A0,k).addScaledVector(A1,r),ha=H0.copy(s).addScaledVector(A0,d);A1.negate();aim(u,s,el,A1);aim(f,el,ha,A1)}
const XA=V(1,0,0),H0=V(0,0,0),S0=V(0,0,0),HT=V(0,0,0),PO=V(0,0,0);
function pose(e,dt){const R=e._rig;if(!R||!R.th)return;const T=R.S.m,r=e._run||0,w=T.wide||0,air=e.air||e.fly>0;
 /* legs: the knee folds while the leg swings forward */
 for(let i=0;i<2;i++){const hx=e.legs[i].rotation.x,sg=i?1:-1,fw=Math.max(0,-Math.cos(e.phase)*(i?-1:1)),bend=air?(i?.5:1.15):.3+Math.min(1,r)*(.15+1.05*fw),lift=air?.1:.15+Math.min(1,r)*.32*fw;
  const t=R.th[i],s=R.sh[i];t.position.set(sg*(.115+w),HIP,0);t.rotation.set(hx-lift,sg*.1,sg*(.05+w*.6),'YXZ');A0.set(0,-KNEE,0).applyQuaternion(t.quaternion);s.position.copy(t.position).add(A0);s.quaternion.copy(t.quaternion).multiply(QT.setFromAxisAngle(XA,bend))}
 const ho=T.hold;
 if(ho){/* gun at the shoulder, aimed at the player; it stays level while the body leans and turns */
  const g=R.gun,k=e.shotKick||0,b=e.body,tired=e.state==='fire'||e.state==='aim'||e.state==='spray'||e.state==='peek'||e.los?0:.38;
  R.dn=R.dn===undefined?tired:R.dn+(tired-R.dn)*Math.min(1,dt*7);
  const dy=(P.pos.y+1.2)-(e.g.position.y+1.4),dx=Math.hypot(P.pos.x-e.g.position.x,P.pos.z-e.g.position.z)||1;
  g.position.set(ho.at[0],ho.at[1]-R.dn*.16,ho.at[2]-k*.055);g.rotation.set(-b.rotation.x-Math.max(-.6,Math.min(.6,Math.atan2(dy,dx)))*(1-R.dn)+R.dn-k*.07,-b.rotation.y-R.dn*.9,-b.rotation.z,'YXZ');g.updateMatrix();
  S0.set(SHX,SHY,0);HT.set(...ho.r).applyMatrix4(g.matrix);reach(R.ua[1],R.fa[1],S0,HT,PO.set(.75,-1,-.35));
  S0.set(-SHX,SHY,0);HT.set(...ho.l).applyMatrix4(g.matrix);reach(R.ua[0],R.fa[0],S0,HT,PO.set(-.55,-1,.1));return}
 /* free arms follow the game's arm swings, with a bent elbow */
 for(let i=0;i<2;i++){const a=e.arms[i].rotation,sg=i?1:-1,up=Math.max(0,-a.x),can=T.cannon&&i,u=R.ua[i],f=R.fa[i];
  const bend=can?.12:e.type==='titan'&&i?.25+(up>2?.3:0):e.type==='brawler'?(up>2?.5:1.05-.3*Math.min(1,Math.abs(a.x))):.45+Math.min(.5,Math.abs(a.x)*.4);
  u.position.set(sg*(SHX+(T.arm||.03)),SHY,0);EU.set(a.x+(can?.1:up>2?0:e.type==='brawler'?-.12:.12),0,sg*(up>1?.12:.2)+a.z*.4,'XYZ');u.quaternion.setFromEuler(EU);A0.set(0,-UP,0).applyQuaternion(u.quaternion);f.position.copy(u.position).add(A0);f.quaternion.copy(u.quaternion).multiply(QT.setFromAxisAngle(XA,-bend))}}

/* ---------- near / far switch and hit flash ---------- */
const LODR={low:0,medium:24,high:34,epic:48,ultra:64};
function setLod(e,near){const R=e._rig;if(!R)return;R.near=near?1:0;for(const[m,k]of R.all)m.geometry=R.S.g[R.near][k]}
EM.setLod=setLod;
function refresh(e,cx,cz){const R=e._rig,q=LODR[SETTINGS.gfx]??34,d=Math.hypot(e.g.position.x-cx,e.g.position.z-cz)/Math.max(1,(e.T.scale||1)*.8),near=q>0&&d<(R.near===1?q+3:q)?1:0;if(near!==R.near)setLod(e,near);
 const mt=mats()[e.hurt>0?1:0];if(mt!==R.mt){R.mt=mt;for(const[m]of R.all)m.material=mt}}
const _me=makeEnemy;
makeEnemy=function(type,x,z){const e=_me(type,x,z);if(D[type]){dress(e);refresh(e,rig.position.x,rig.position.z)}return e};
const _ue=updateEnemies;
updateEnemies=function(dt){_ue(dt);if(FAN)FAN.t.rotation=(FAN.t.rotation+dt*19)%(PI*2);
 for(const e of ENEMIES)if(e._rig){pose(e,dt);refresh(e,rig.position.x,rig.position.z)}};
})();
