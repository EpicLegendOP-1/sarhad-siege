/* Sarhad Siege · real-looking vehicles. Trucks get a cab-over cab with glass, grille, lights, mirrors and a painted
   crown panel, a ribbed trailer with rails, doors and landing legs, and proper wheels (rounded tyres, steel rims,
   hubs, twin tyres at the back). Train cars get bogies, wheels, couplers, doors and ladders.
   Collision stays exactly the same boxes as before (now invisible); the speed code joins the new parts into a few draws. */
'use strict';
(function(){
const HIDE=new THREE.MeshBasicMaterial({visible:false});
const hideSolid=m=>{m.material=HIDE;m.userData.gfxSkip=1;m.castShadow=m.receiveShadow=false};
/* shared shapes, built once */
const tyre=pts=>{const g=new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(a[0],a[1])),16);g.rotateX(Math.PI/2);return g};
const TYRE=tyre([[.3,-.15],[.45,-.155],[.495,-.11],[.5,0],[.495,.11],[.45,.155],[.3,.15]]);
/* twin rear tyres as one shape with the gap between them */
const TWIN=tyre([[.3,-.15],[.45,-.155],[.495,-.11],[.5,.12],[.47,.145],[.47,.165],[.5,.19],[.495,.41],[.45,.455],[.3,.45]]);
const RIM=new THREE.CylinderGeometry(.27,.27,.03,16).rotateX(Math.PI/2),HUB=new THREE.CylinderGeometry(.1,.13,.09,10).rotateX(Math.PI/2);
/* cab-over cab side profile (x forward, y up), pushed out to the cab width */
const CAB=(()=>{const s=new THREE.Shape();s.moveTo(-1.2,.85);s.lineTo(1.12,.85);s.quadraticCurveTo(1.25,.85,1.25,1);s.lineTo(1.25,1.75);s.lineTo(1.12,2.7);s.quadraticCurveTo(1.08,2.95,.9,2.95);s.lineTo(-1.15,2.95);s.quadraticCurveTo(-1.2,2.95,-1.2,2.9);s.lineTo(-1.2,.85);
 const g=new THREE.ExtrudeGeometry(s,{depth:2.36,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:2,curveSegments:5});g.translate(0,0,-1.18);return g})();
const B=BOXG,C=CYL;
function part(grp,geo,c,x,y,z,sx=1,sy=1,sz=1,sh=true){const m=new THREE.Mesh(geo,typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=sh;
 m.userData.kind=geo===B&&sx>=7.9&&sy>2.4?'ribbed':'paint';grp.add(m);return m}
/* a wheel on the outer side (side = +1 right, -1 left): tyre with a dished steel rim facing out */
function wheel(grp,x,z,side,twin){const t=part(grp,twin?TWIN:TYRE,0x17191b,x,.5,z);if(side<0)t.rotation.y=Math.PI;
 const zo=z+side*(twin?.44:.14);part(grp,RIM,0x7d848a,x,.5,zo);part(grp,HUB,0xa9b0b6,x,.5,zo+side*.04)}
/* a truck along +x in its own space: trailer centred at 0, cab at +5.4 (same boxes as before) */
function buildTruck(c){const g=new THREE.Group(),W=1.25;
 /* trailer: ribbed box with rails, corner posts, rear doors, underrun guard, landing legs, lights */
 part(g,B,c,0,2.02,0,8,2.56,2.5);
 part(g,B,0x2b2e31,0,.66,0,8.04,.16,2.54);part(g,B,0x2b2e31,0,3.33,0,8.04,.1,2.54);
 for(const x of[-4,4])for(const z of[-W,W])part(g,B,0x3a3e42,x,2,z,.12,2.7,.12);
 part(g,B,0x3a3e42,-4.03,2,0,.04,2.5,.04,false);for(const z of[-.62,.62])for(const d of[-.12,.12])part(g,C,0x6a7075,-4.06,2,z+d,.025,2.4,.025,false);
 for(const z of[-1.1,1.1])for(const y of[1.3,2.7])part(g,B,0x55595e,-4.05,y,z,.05,.18,.08,false);
 for(const z of[-1.05,1.05]){part(g,B,0xc0221a,-4.06,.86,z,.04,.12,.22,false);part(g,B,0xd89a1a,-4.06,.86,z*.72,.04,.1,.1,false)}
 for(const z of[-W+.05,W-.05]){part(g,B,0x8a9095,-.2,.55,z,4.4,.06,.05,false);part(g,B,0x8a9095,-.2,.36,z,4.4,.06,.05,false)}
 for(const z of[-.8,.8]){part(g,B,0x2b2e31,1.6,.35,z,.12,.62,.12);part(g,B,0x2b2e31,1.6,.04,z,.3,.06,.3)}
 for(const z of[-.45,.45])part(g,B,0x24272a,0,.5,z,8,.22,.14);
 for(const x of[-3.1,-1.7])for(const z of[-1,1])wheel(g,x,z*.8,z,true);
 for(const z of[-1,1]){part(g,B,0x1a1c1e,-3.95,.32,z*.95,.03,.5,.45,false);part(g,B,0x1a1c1e,-1.0,.32,z*.95,.03,.5,.45,false)}
 /* painted band along the trailer bottom */
 for(const z of[-1,1])for(let i=0;i<8;i++)part(g,B,[0xd8a21e,0xc0392b,0x2e86c1,0x27ae60][i%4],-3.5+i,.83,z*(W+.005),.9,.12,.02,false);
 /* cab */
 const cab=new THREE.Group();cab.position.set(5.4,0,0);g.add(cab);
 part(cab,CAB,c,0,0,0);
 part(cab,B,0x9fd0ff,1.19,2.22,0,.04,.9,2.1,false).rotation.z=-.14;
 for(const z of[-1,1])part(cab,B,0x9fd0ff,.35,2.3,z*1.215,1.1,.75,.04,false);
 part(cab,B,0x22262a,1.27,1.3,0,.06,.62,1.5);for(let i=0;i<5;i++)part(cab,B,0x8a9095,1.3,1.06+i*.12,0,.03,.03,1.46,false);
 for(const z of[-.95,.95]){part(cab,B,0xfff2c0,1.28,1.25,z,.04,.2,.28,false);part(cab,B,0xd89a1a,1.28,1.02,z,.04,.08,.16,false)}
 part(cab,B,0x2b2e31,1.3,.86,0,.22,.24,2.5);
 /* heavy steel bullbar & twin windscreen wipers */
 for(const z of[-.55,.55])part(cab,C,0x2a2d31,1.42,1.25,z,.03,.66,.03,false);
 for(const y of[1.04,1.42])part(cab,C,0x2a2d31,1.42,y,0,.028,1.5,.028,false).rotation.x=Math.PI/2;
 for(const z of[-.45,.45]){const wp=part(cab,B,0x141618,1.24,1.88,z,.02,.42,.03,false);wp.rotation.x=.38}
 for(const z of[-1,1]){part(cab,B,0x22262a,.05,1.55,z*1.215,.03,1.2,.03,false);part(cab,B,0x22262a,.62,1.55,z*1.215,.03,1.2,.03,false);part(cab,B,0x8a9095,.45,1.45,z*1.22,.18,.04,.03,false);
  part(cab,C,0x3a3e42,1.05,2.3,z*1.45,.015,.5,.015,false).rotation.x=Math.PI/2;part(cab,B,0x1c1e20,1.05,2.2,z*1.68,.08,.42,.16);
  part(cab,B,0x3a3e42,.8,.62,z*1.2,.5,.05,.2,false);part(cab,B,0x3a3e42,.8,.38,z*1.2,.5,.05,.2,false)}
 /* painted crown panel over the windscreen, roof marker lights, sun visor */
 part(cab,B,0xd8a21e,1.0,3.12,0,.08,.36,2.3);for(let i=0;i<6;i++)part(cab,B,[0xc0392b,0x2e86c1,0x27ae60][i%3],1.05,3.12,-.95+i*.38,.02,.22,.2,false);
 for(let i=0;i<5;i++)part(cab,B,0xffb43a,.95,3.33,-.8+i*.4,.08,.06,.1,false);
 part(cab,B,0x22262a,1.18,2.84,0,.25,.05,2.3);
 /* fuel tanks, exhaust stack, chassis, wheels */
 for(const z of[-1,1])part(cab,C,0xc5ccd2,-.55,.62,z*1.0,.26,.9,.26).rotation.z=Math.PI/2;
 part(cab,C,0x8a9095,-1.3,2.4,1.05,.07,2.4,.07);part(cab,C,0x2b2e31,-1.3,3.62,1.05,.08,.1,.08,false);
 for(const z of[-.45,.45])part(cab,B,0x24272a,-.6,.5,z,3.4,.22,.14);
 for(const z of[-1,1]){wheel(cab,.55,z*1.02,z,false);wheel(cab,-1.9,z*.8,z,true)}
 return g}
truck=function(x,z,rotZ,c){
 /* same collision boxes as before, now invisible */
 if(rotZ){hideSolid(solidBox(x,0,z,2.6,3.3,8,c));hideSolid(solidBox(x,0,z+5.4,2.5,2.7,2.4,0x2e3a46))}
 else{hideSolid(solidBox(x,0,z,8,3.3,2.6,c));hideSolid(solidBox(x+5.4,0,z,2.4,2.7,2.5,0x2e3a46))}
 const g=buildTruck(c);g.position.set(x,0,z);if(rotZ)g.rotation.y=-Math.PI/2;world.add(g);g.updateMatrixWorld(true);
 for(const o of g.children.slice()){if(o.isGroup){for(const k of o.children.slice())world.attach(k);g.remove(o)}else world.attach(o)}world.remove(g)};

/* a parked patrol car along +x in its own space: pressed body with real wheel arches, sloped glass, flared trim,
   bumpers, lamps, mirrors, a loaded roof rack and a spare wheel. The cabin leans in, so it never sticks out of its boxes much. */
const CAR=(()=>{const ex=(pts,d,b,n=1,cs=6)=>{const s=new THREE.Shape();let first=1;for(const q of pts){if(q.length===5){s.absarc(q[0],q[1],q[2],q[3],q[4],true);continue} /* wheel arch */
   first?s.moveTo(q[0],q[1]):q.length===4?s.quadraticCurveTo(q[0],q[1],q[2],q[3]):s.lineTo(q[0],q[1]);first=0}s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:n,curveSegments:cs});return g.translate(0,0,-(d-2*b)/2)};
 const PI=Math.PI,slab=(w,h,d,b=.03)=>ex([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],d,b);
 const flare=(()=>{const s=new THREE.Shape();s.absarc(0,0,.53,-.18,PI+.18,false);s.absarc(0,0,.445,PI+.18,-.18,true);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false,curveSegments:8})})();
 return{body:ex([[-2.08,.5],[-1.78,.44],[-1.32,.38,.45,PI,0],[.87,.4],[1.32,.38,.45,PI,0],[1.8,.44],[2.06,.5],[2.1,.86],[2.09,.98,1.96,1.0],[.98,1.08],[-1.98,1.08],[-2.1,1.07,-2.1,.95]],1.9,.07,2),
  cabin:ex([[-1.46,1.04],[1.0,1.04],[.5,1.62],[.44,1.69,.34,1.69],[-1.12,1.69],[-1.22,1.69,-1.26,1.62]],1.66,.09,2,4),
  side:ex([[-1.24,1.13],[.76,1.13],[.4,1.55],[-1.1,1.55]],.03,.006),flare,bump:slab(.22,.24,1.98,.05),screen:slab(.04,.6,1.4,.012),rear:slab(.04,.5,1.36,.012),
  mirror:slab(.1,.15,.22,.03),lamp:slab(.06,.17,.36,.02),tlamp:slab(.06,.26,.16,.02),box:slab(.7,.26,.62,.04),box2:slab(.5,.2,.9,.04)}})();
function buildCar(c){const g=new THREE.Group(),dk=0x24272b,K=0x17191b,GL=0x9fd0ff,steel=0x9aa2aa;
 part(g,CAR.body,c,0,0,0);part(g,CAR.cabin,c,0,0,0);part(g,B,K,0,.42,0,3.6,.2,1.5,false);
 for(const s of[-1,1]){part(g,CAR.side,GL,0,0,s*.826,1,1,1,false);for(const x of[-.42])part(g,B,c,x,1.34,s*.838,.09,.46,.03,false);
  for(const x of[-1.32,1.32]){const f=part(g,CAR.flare,dk,x,.38,s*.93,1,1,1,false);if(s<0)f.rotation.y=Math.PI;
   const t=part(g,TYRE,K,x,.37,s*.82,.74,.74,.78);if(s<0)t.rotation.y=Math.PI;part(g,RIM,steel,x,.37,s*.905,.78,.78,1,false);part(g,HUB,0x4a4f55,x,.37,s*.93,1.1,1.1,.7,false)}
  part(g,B,dk,0,.46,s*.955,1.6,.1,.06,false); /* sill */
  for(const x of[.62,-.42])part(g,B,0x1c1e21,x,.8,s*.952,.022,.5,.012,false);for(const x of[.42,-.6])part(g,B,steel,x-.1,.92,s*.965,.2,.035,.03,false);
  part(g,CAR.mirror,dk,.72,1.2,s*1.0,1,1,1,false);
  part(g,CAR.lamp,0xfff6d8,2.07,.83,s*.7,1,1,1,false);part(g,B,0xffa030,2.08,.68,s*.72,.05,.06,.26,false);part(g,CAR.tlamp,0xe0301f,-2.08,.84,s*.82,1,1,1,false);
  part(g,B,dk,-.4,1.78,s*.62,1.5,.045,.05);for(const x of[-1,-.4,.2])part(g,B,dk,x,1.73,s*.62,.05,.1,.05,false)}
 const w=part(g,CAR.screen,GL,.775,1.34,0,1,1,1,false);w.rotation.z=.71;const r=part(g,CAR.rear,GL,-1.385,1.36,0,1,1,1,false);r.rotation.z=-.33;
 /* front: grille with bars, bumper with a winch plate; back: spare wheel, step, number plates */
 part(g,B,K,2.07,.82,0,.06,.24,.96,false);for(let i=0;i<4;i++)part(g,B,steel,2.105,.74+i*.055,0,.02,.02,.94,false);
 part(g,CAR.bump,dk,2.12,.52,0);part(g,CAR.bump,dk,-2.12,.52,0);part(g,B,0xe9e4d2,2.245,.53,0,.02,.12,.44,false);part(g,B,0xe9e4d2,-2.245,.53,.5,.02,.12,.44,false);
 for(const s of[-.42,.42])part(g,C,steel,2.2,.7,s,.022,.36,.022,false);
 const sp=part(g,TYRE,K,-2.2,.92,-.12,.66,.66,.7);sp.rotation.y=Math.PI/2;const sr=part(g,RIM,steel,-2.3,.92,-.12,.7,.7,1,false);sr.rotation.y=Math.PI/2;
 for(const y of[-.45,.45])part(g,B,0x1c1e21,1.5,1.055,y,.8,.02,.03,false);part(g,B,dk,.98,1.085,0,.1,.03,1.3,false);
 /* roof rack load */
 for(const x of[-1.05,-.62,-.18,.25])part(g,B,dk,x,1.77,0,.04,.03,1.24,false);part(g,CAR.box,0x6b7440,-.78,1.84,-.2,1,.42,1);part(g,CAR.box2,0x8a7752,-.08,1.84,.05,1,.5,1); /* flat, so what you see stays inside the boxes that stop bullets */
 return g}
window.placeCar=function(x,z,rotZ,c,solidsM){for(const m of solidsM)hideSolid(m);const g=buildCar(c);g.position.set(x,0,z);if(rotZ)g.rotation.y=-Math.PI/2;world.add(g);g.updateMatrixWorld(true);for(const o of g.children.slice())world.attach(o);world.remove(g)};

/* train cars (they float 0.3 m up): bogies with wheels, couplers, sliding doors and end ladders */
const WH=new THREE.CylinderGeometry(.42,.42,.12,16).rotateX(Math.PI/2);
for(const id of['khokhrapar']){const base=BUILD[id];BUILD[id]=function(){base();
 for(const s of solids.slice()){if(Math.abs(s.y0-.3)>.01||Math.abs(s.y1-s.y0-3.1)>.01)continue;const L=s.x1-s.x0,cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,hz=(s.z1-s.z0)/2;
  for(const k of[-1,1]){const bx=cx+k*(L/2-1.6);part(world,B,0x24272a,bx,.42,cz,2.2,.2,2.2);for(const d of[-.65,.65])for(const zz of[-1,1])part(world,WH,0x2b2e31,bx+d,.42,cz+zz*1.05)
   part(world,B,0x1c1e20,cx+k*(L/2+.2),.95,cz,.4,.16,.2);part(world,B,0x3a3e42,cx+k*(L/2+.03),1.9,cz+.9,.06,2.6,.06,false);for(let r=0;r<6;r++)part(world,B,0x3a3e42,cx+k*(L/2+.06),.9+r*.4,cz+.7,.04,.04,.42,false)}
  for(const zz of[-1,1]){part(world,B,0x2b2e31,cx,1.85,cz+zz*(hz+.02),2.2,2.3,.04,false);part(world,B,0x8a9095,cx,3.05,cz+zz*(hz+.06),3.2,.06,.06,false);part(world,B,0x8a9095,cx,.7,cz+zz*(hz+.06),3.2,.06,.06,false)}}}}
})();
