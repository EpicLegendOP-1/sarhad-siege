/* Sarhad Siege · bigger maps. Each arena grows by about half, and the new ground gets its own places to fight in:
   customs halls, container yards, guard towers, a rail station, a fuel stop and more trucks and cover.
   The old middle of every map stays exactly where it was. Built from the same boxes as before, so the
   graphics levels texture them and the speed code joins them into a few draws. */
'use strict';
(function(){
const SIZE={wagah:[34,56],khokhrapar:[50,50],torkham:[22,62],taftan:[48,48]};
for(const m of MAPS){const s=SIZE[m.id];if(!s)continue;const k=Math.sqrt((s[0]*s[1])/(m.bx*m.bz));
 m.area0=m.bx*m.bz;m.old=[m.bx,m.bz];m.bx=s[0];m.bz=s[1];m.fog=[m.fog[0],m.fog[1]*Math.min(k,1.3),m.fog[2]*Math.min(k,1.35)]}

/* ---------- building blocks ---------- */
const GLASSC=0x8cc8f2,DOOR=0x2e3a46,ROOF=0x6e6a64,TRIM=0x3f444a,SILL=0xaba59a;
/* a detailed building with recessed framed windows, stone sills, door awning, corner pilasters, roof coping & AC/vents */
function building(x,z,w,d,h,c,o={}){
 const dk=new THREE.Color(c).multiplyScalar(.82).getHex();
 solidBox(x,0,z,w,h,d,c);
 /* base plinth & corner pilasters for crisp architectural silhouette */
 deco(BOXG,dk,x,.22,z,w+.16,.44,d+.16,false);
 for(const a of[-1,1])for(const b of[-1,1])deco(BOXG,dk,x+a*(w/2-.04),h/2,z+b*(d/2-.04),.34,h+.1,.34,false);
 /* roof slab, parapet walls & dark coping cap */
 deco(BOXG,o.roof||ROOF,x,h+.15,z,w+.5,.3,d+.5);
 deco(BOXG,c,x,h+.55,z-d/2-.05,w+.5,.5,.25);deco(BOXG,c,x,h+.55,z+d/2+.05,w+.5,.5,.25);deco(BOXG,c,x-w/2-.05,h+.55,z,.25,.5,d+.5);deco(BOXG,c,x+w/2+.05,h+.55,z,.25,.5,d+.5);
 deco(BOXG,TRIM,x,h+.84,z-d/2-.05,w+.58,.08,.32,false);deco(BOXG,TRIM,x,h+.84,z+d/2+.05,w+.58,.08,.32,false);deco(BOXG,TRIM,x-w/2-.05,h+.84,z,.32,.08,d+.58,false);deco(BOXG,TRIM,x+w/2+.05,h+.84,z,.32,.08,d+.58,false);
 /* windows with dark frame, center mullion and protruding sill */
 const win=(fx,fz,along,len,sgn)=>{const n=Math.max(1,Math.floor(len/3.2));for(let i=0;i<n;i++){const t=(i+.5)/n-.5;
  for(const y of h>5.5?[1.8,4.6]:[1.9]){
   if(along==='x'){const wx=fx+t*len;deco(BOXG,TRIM,wx,y,fz,1.76,1.26,.08,false);deco(BOXG,GLASSC,wx,y,fz+sgn*.03,1.56,1.06,.05,false);deco(BOXG,TRIM,wx,y,fz+sgn*.05,.06,1.08,.04,false);deco(BOXG,SILL,wx,y-.68,fz+sgn*.12,1.88,.12,.22,false)}
   else{const wz=fz+t*len;deco(BOXG,TRIM,fx,y,wz,.08,1.26,1.76,false);deco(BOXG,GLASSC,fx+sgn*.03,y,wz,.05,1.06,1.56,false);deco(BOXG,TRIM,fx+sgn*.05,y,wz,.04,1.08,.06,false);deco(BOXG,SILL,fx+sgn*.12,y-.68,wz,.22,.12,1.88,false)}}}};
 for(const f of o.faces||['n','s']){if(f==='n')win(x,z+d/2+.03,'x',w-2,1);if(f==='s')win(x,z-d/2-.03,'x',w-2,-1);if(f==='e')win(x+w/2+.03,z,'z',d-2,1);if(f==='w')win(x-w/2-.03,z,'z',d-2,-1)}
 /* framed door with metal awning canopy & handle */
 if(o.door){const[f,off]=o.door,sgn=(f==='n'||f==='e')?1:-1;
  if(f==='n'||f==='s'){const dz=z+sgn*(d/2+.05);deco(BOXG,TRIM,x+off,1.2,dz,1.86,2.45,.12,false);deco(BOXG,DOOR,x+off,1.15,dz+sgn*.03,1.56,2.28,.08,false);deco(BOXG,TRIM,x+off,2.52,dz+sgn*.45,2.2,.12,.95,false);deco(BOXG,0xc5cbd1,x+off+.55,1.12,dz+sgn*.09,.08,.24,.06,false)}
  else{const dx=x+sgn*(w/2+.05);deco(BOXG,TRIM,dx,1.2,z+off,.12,2.45,1.86,false);deco(BOXG,DOOR,dx+sgn*.03,1.15,z+off,.08,2.28,1.56,false);deco(BOXG,TRIM,dx+sgn*.45,2.52,z+off,.95,.12,2.2,false);deco(BOXG,0xc5cbd1,dx+sgn*.09,1.12,z+off+.55,.06,.24,.08,false)}}
 if(o.ac)for(const[ax,az]of o.ac){deco(BOXG,0x9aa0a6,x+ax,h+.75,z+az,1.2,.9,1);deco(BOXG,0x2a2e33,x+ax,h+.75,z+az+.52,.7,.6,.04,false)}
 deco(CYL,0x7d838a,x-w*.28,h+.95,z-d*.22,.16,1.1,.16,false)}
/* a shipping box, 8 m long, ribbed by the graphics code; two high when stack. Each one gets corner posts and
   castings, top and bottom rails, and doors with lock bars on one end (decoration, joined into the map's few draws) */
const STEEL='paint';
function kd(m,k){m.userData.kind=k;return m}
function boxTrim(x,y0,z,w,d,c){const dk=new THREE.Color(c).multiplyScalar(.72).getHex(),alongZ=d>w,h=2.7;
 for(const a of[-1,1])for(const b of[-1,1]){kd(deco(BOXG,dk,x+a*(w/2-.06),y0+h/2,z+b*(d/2-.06),.16,h,.16,false),STEEL);
  for(const y of[.09,h-.09])kd(deco(BOXG,0x3a3c3e,x+a*(w/2-.07),y0+y,z+b*(d/2-.07),.2,.18,.2,false),STEEL)}
 for(const y of[.06,h-.06])for(const a of[-1,1]){if(alongZ)kd(deco(BOXG,dk,x+a*(w/2-.02),y0+y,z,.1,.12,d-.2,false),STEEL);else kd(deco(BOXG,dk,x,y0+y,z+a*(d/2-.02),w-.2,.12,.1,false),STEEL)}
 /* doors at one end: a seam and four lock bars with handles */
 const ex=alongZ?x:x+w/2+.03,ez=alongZ?z+d/2+.03:z,span=alongZ?w:d;
 kd(deco(BOXG,dk,ex,y0+h/2,ez,alongZ?.04:.06,h-.3,alongZ?.06:.04,false),STEEL);
 for(const t of[-.36,-.14,.14,.36]){const o=t*span;kd(deco(CYL,0x8d9298,alongZ?ex+o:ex,y0+h/2,alongZ?ez:ez+o,.025,h-.35,.025,false),STEEL);
  kd(deco(BOXG,0x8d9298,alongZ?ex+o+.06:ex,y0+1.2,alongZ?ez+.02:ez+o+.06,alongZ?.14:.04,.05,alongZ?.04:.14,false),STEEL)}}
function container(x,z,alongZ,c,stack){const[w,d]=alongZ?[2.6,8]:[8,2.6];solidBox(x,0,z,w,2.7,d,c);boxTrim(x,0,z,w,d,c);if(stack){solidBox(x,2.7,z,w,2.7,d,stack);boxTrim(x,2.7,z,w,d,stack)}}
/* a gantry crane over a container yard: steel legs on wheel trucks with rails, braced frames, twin top girders,
   a trolley with a cab, hoist ropes and a spreader. Only the four legs block (thin, like posts); the rest is overhead.
   x0..x1 is the span, z the middle, dep the gap between the two leg frames. */
function crane(x0,x1,z,dep,c=0xd9a521){const H=10.5,xm=(x0+x1)/2,span=Math.abs(x1-x0),dk=0x2a2c2e;
 for(const x of[x0,x1]){
  kd(deco(BOXG,0x55585c,x,.06,z,.35,.12,dep+6,false),STEEL); /* rail */
  for(const zz of[z-dep/2,z+dep/2]){solidBox(x,.55,zz,.5,H-.55,.5,c).userData.kind=STEEL;
   kd(deco(BOXG,0x3d4146,x,.3,zz,.7,.6,1.3),STEEL);for(const w of[-.4,.4])kd(deco(CYL,dk,x,.28,zz+w,.26,.18,.26,false),STEEL).rotation.z=Math.PI/2;
   for(let i=0;i<4;i++)kd(deco(BOXG,i%2?dk:0xf2c230,x,.9+i*.32,zz,.54,.32,.54,false),STEEL)} /* warning stripes */
  /* X bracing between the two legs of this side, and a sill beam */
  const lz=dep,ly=H-1.4,ang=Math.atan2(ly-1.6,lz);
  for(const sgn of[-1,1]){const b=kd(deco(BOXG,c,x,(1.6+ly)/2,z,.14,.16,Math.hypot(lz,ly-1.6)),STEEL);b.rotation.x=sgn*ang}
  kd(deco(BOXG,c,x,1.6,z,.3,.3,dep),STEEL);kd(deco(BOXG,c,x,H-.2,z,.6,.6,dep+.6),STEEL);
  /* ladder up the first leg */
  if(x===x0){const lx=x+(x1>x0?.32:-.32);for(const o of[-.2,.2])kd(deco(BOXG,dk,lx,H/2,z-dep/2+o,.04,H-1,.04,false),STEEL);for(let y=1.2;y<H-.5;y+=.35)kd(deco(BOXG,dk,lx,y,z-dep/2,.04,.03,.42,false),STEEL)}}
 /* two box girders across the top with a walkway rail */
 for(const zz of[z-dep/2,z+dep/2]){kd(deco(BOXG,c,xm,H+.45,zz,span+1.2,.9,.55),STEEL);kd(deco(BOXG,dk,xm,H+1.15,zz+(zz<z?-.3:.3),span+1,.05,.05,false),STEEL);
  for(let i=0;i<=Math.floor(span/1.5);i++)kd(deco(BOXG,dk,Math.min(x0,x1)-.5+i*1.5,H+1,zz+(zz<z?-.3:.3),.04,.3,.04,false),STEEL)}
 /* trolley, cab and hoist */
 const tx=xm+span*.12;kd(deco(BOXG,0x4a4e54,tx,H+1.2,z,2.2,.6,dep+.7),STEEL);kd(deco(BOXG,c,tx,H+1.75,z,1.8,.5,1.4),STEEL);
 const cx=x0+(x1>x0?1.6:-1.6);kd(deco(BOXG,0xe6e2d8,cx,H-.6,z-dep/2-.5,1.5,1.5,1.3),STEEL);deco(BOXG,0x9fd0ff,cx,H-.45,z-dep/2-1.16,1.2,.7,.04,false);
 for(const a of[-1,1])for(const b of[-1,1])kd(deco(CYL,0x1d1f21,tx+a*.6,H-1.9,z+b*.5,.025,5,.025,false),STEEL);
 kd(deco(BOXG,c,tx,H-4.45,z,1.7,.28,dep-.4),STEEL);kd(deco(BOXG,dk,tx,H-4.25,z,.7,.25,.7),STEEL);
 for(const b of[-1,1])kd(deco(BOXG,0xf2c230,tx,H-4.45,z+b*(dep/2-.25),1.8,.32,.12,false),STEEL);}
/* a detailed guard watch tower: concrete footings, X-braced steel legs, ladder, armored parapet walkway, barred windows, overhang roof, beacon & dual antennas */
function tower(x,z,c){
 for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){deco(CYL,0x4a4f55,x+a*1.1,2.6,z+b*1.1,.13,5.2,.13);deco(BOXG,0x7b7870,x+a*1.1,.22,z+b*1.1,.5,.44,.5,false)}
 const ang=Math.atan2(4.2,2.2),L=Math.hypot(4.2,2.2);
 for(const s of[-1,1])for(const t of[-1,1]){kd(deco(BOXG,0x4a4f55,x+s*1.1,3,z,.05,.07,L,false),STEEL).rotation.x=t*ang;kd(deco(BOXG,0x4a4f55,x,3,z+s*1.1,L,.07,.05,false),STEEL).rotation.z=t*ang}
 for(const s of[-1,1]){kd(deco(BOXG,0x4a4f55,x+s*1.1,.9,z,.06,.06,2.2,false),STEEL);kd(deco(BOXG,0x4a4f55,x,.9,z+s*1.1,2.2,.06,.06,false),STEEL)}
 for(const o of[-.22,.22])kd(deco(BOXG,0x2f3236,x+o,2.6,z-1.25,.04,5.2,.04,false),STEEL);for(let y=.4;y<5.1;y+=.33)kd(deco(BOXG,0x2f3236,x,y,z-1.25,.46,.03,.04,false),STEEL);
 /* steel catwalk deck + waist-high armored skirt & top rails */
 kd(deco(BOXG,0x55595e,x,5.12,z,4.0,.14,4.0),STEEL);
 for(const s of[-1,1]){
  kd(deco(BOXG,0x464b50,x+s*1.94,5.48,z,.06,.56,3.92,false),STEEL);kd(deco(BOXG,0x464b50,x,5.48,z+s*1.94,3.92,.56,.06,false),STEEL);
  kd(deco(BOXG,0x2f3236,x+s*1.94,6.12,z,.05,.05,3.94,false),STEEL);kd(deco(BOXG,0x2f3236,x,6.12,z+s*1.94,3.94,.05,.05,false),STEEL);
  for(const t of[-1.94,0,1.94]){kd(deco(BOXG,0x2f3236,x+s*1.94,5.64,z+t,.05,.96,.05,false),STEEL);kd(deco(BOXG,0x2f3236,x+t,5.64,z+s*1.94,.05,.96,.05,false),STEEL)}}
 /* twin antennas, red aviation beacon & searchlight */
 kd(deco(CYL,0x2f3236,x+1.1,8.7,z+1.1,.022,2.2,.022,false),STEEL);
 kd(deco(CYL,0x2f3236,x+.75,8.45,z+1.1,.018,1.7,.018,false),STEEL);
 deco(BOXG,0xff3a2f,x+1.1,9.85,z+1.1,.14,.14,.14,false);
 kd(deco(CYL,0x3a3f45,x-1.3,7.55,z+1.3,.16,.26,.16,false),STEEL).rotation.x=1.1;deco(BOXG,0xfff2c0,x-1.3,7.5,z+1.43,.2,.2,.02,false);
 /* cabin with overhanging sloped fascia roof & framed barred windows */
 solidBox(x,0,z,1.2,1,1.2,0x6b6f74);solidBox(x,5.2,z,3,2.2,3,c);
 deco(BOXG,ROOF,x,7.52,z,4.1,.24,4.1);deco(BOXG,TRIM,x,7.7,z,3.3,.16,3.3,false);
 for(const b of[-1,1]){deco(BOXG,TRIM,x,6.5,z+b*1.52,2.38,.94,.07,false);deco(BOXG,GLASSC,x,6.5,z+b*1.55,2.2,.78,.04,false);
  for(const o of[-.55,0,.55])deco(BOXG,TRIM,x+o,6.5,z+b*1.57,.04,.8,.03,false)}
 for(const a of[-1,1]){deco(BOXG,TRIM,x+a*1.52,6.5,z,.07,.94,2.38,false);deco(BOXG,GLASSC,x+a*1.55,6.5,z,.04,.78,2.2,false);
  for(const o of[-.55,0,.55])deco(BOXG,TRIM,x+a*1.57,6.5,z+o,.03,.8,.04,false)}}
/* parked tactical SUV / patrol car: solid climbable lower hull & cabin, wheels with steel rims, tinted glass, grille, lights & roof rack */
function parkedCar(x,z,rotZ,c=0x2f6b8a){
 const alongZ=!!rotZ,pt=(l,w)=>alongZ?[x+w,z+l]:[x+l,z+w],sz=(l,w)=>alongZ?[w,l]:[l,w];
 const box=(l,w,y0,dl,h,dw,col,solid=false)=>{const[px,pz]=pt(l,w),[sx,sz2]=sz(dl,dw);
  const m=solid?solidBox(px,y0,pz,sx,h,sz2,col):deco(BOXG,col,px,y0+h/2,pz,sx,h,sz2,false);return kd(m,STEEL)};
 /* main body & upper cabin (solid boxes so players get cover & can vault onto hood/roof) */
 box(0,0,.36,4.2,.68,1.92,c,true);
 box(-.22,0,1.04,2.2,.64,1.76,c,true);
 /* dark bumpers, fender trim & door seam lines */
 box(2.12,0,.44,.16,.28,1.96,0x25282c);box(-2.12,0,.44,.16,.28,1.96,0x25282c);
 for(const s of[-1,1])box(0,s*.96,.38,2.5,.12,.06,0x25282c);
 /* tinted windshield, rear glass & side windows */
 box(.89,0,1.08,.06,.52,1.56,0x263544);box(-1.33,0,1.08,.06,.5,1.52,0x263544);
 for(const s of[-1,1])box(-.22,s*.89,1.1,1.9,.46,.04,0x263544);
 /* front grille, warm headlights & crimson taillights */
 box(2.13,0,.64,.06,.26,1.1,0x1d2024);
 for(const s of[-1,1]){box(2.14,s*.72,.72,.05,.18,.34,0xfff3c4);box(-2.14,s*.74,.74,.05,.18,.32,0xd93025)}
 /* roof rack rails */
 for(const s of[-1,1])box(-.22,s*.7,1.72,1.9,.07,.07,0x2b2f34);
 /* 4 rubber tires with steel rims */
 for(const fl of[-1.32,1.32])for(const s of[-1,1]){const[wx,wz]=pt(fl,s*.92);
  const t=kd(deco(CYL,0x16181a,wx,.36,wz,.36,.24,.36,false),STEEL);t.rotation[alongZ?'z':'x']=Math.PI/2;
  const[rx,rz]=pt(fl,s*1.04);const r=kd(deco(CYL,0x9aa2aa,rx,.36,rz,.21,.05,.21,false),STEEL);r.rotation[alongZ?'z':'x']=Math.PI/2}}
/* sandbag wall: a solid row with bags drawn on top */
function sandbags(x,z,len,alongZ,c=0xa89a78){solidBox(x,0,z,alongZ?1:len,1.05,alongZ?len:1,c);const n=Math.max(2,Math.round(len/.7));
 for(let i=0;i<n;i++){const t=(i+.5)/n-.5,ox=alongZ?0:t*len,oz=alongZ?t*len:0;deco(SPH,c,x+ox,1.08,z+oz,alongZ?.42:.38,.14,alongZ?.38:.42,false)}}
function barrier(x,z,alongZ){solidBox(x,0,z,alongZ?.7:3,1.1,alongZ?3:.7,0xbfbab0)}
function lamp(x,z){deco(CYL,0x5a5f66,x,3,z,.09,6,.09);deco(BOXG,0x3a3f45,x,6.05,z,.9,.15,.35);deco(BOXG,0xfff2c0,x,5.95,z,.6,.04,.22,false);
 kd(deco(CYL,0x4a4f55,x,.25,z,.17,.5,.17),STEEL);kd(deco(BOXG,0x4a4f55,x,1.2,z+.1,.16,.3,.08,false),STEEL);kd(deco(BOXG,0x3a3f45,x,6.17,z,.7,.06,.28,false),STEEL)}
function crates(x,z){solidBox(x,0,z,1.3,1.3,1.3,0x7b6a4e);solidBox(x+1.4,0,z+.2,1.2,1.2,1.2,0x8a7752);solidBox(x+.6,1.3,z+.1,1.1,1.1,1.1,0x7b6a4e)}
/* steps up to a flat roof, so players can take the high ground (enemies stay below) */
function stairsTo(x,z,h,dir,w=2){const n=Math.ceil(h/.5);for(let i=0;i<n;i++){const y=(i+1)*h/n,o=i*.75;
 if(dir==='x+')solidBox(x+o+.375,0,z,.75,y,w,0x9a958c);if(dir==='x-')solidBox(x-o-.375,0,z,.75,y,w,0x9a958c);if(dir==='z+')solidBox(x,0,z+o+.375,w,y,.75,0x9a958c);if(dir==='z-')solidBox(x,0,z-o-.375,w,y,.75,0x9a958c)}}

/* ---------- new ground for each map ---------- */
const EXTRA={
 wagah(){
  /* customs halls at the north end with a road between them */
  building(-16,49,16,8,5,0xd8d2c4,{faces:['s'],door:['s',-3],ac:[[-4,0],[3,1]]});building(16,49,16,8,5,0xd8d2c4,{faces:['s'],door:['s',3],ac:[[2,0]]});
  for(const x of[-6,6])solidBox(x,0,46,.9,3.4,.9,0xbfbab0);deco(BOXG,0xb33a2e,0,3.6,46,13,.5,.9);
  /* bus park at the south end, behind the spawn */
  truck(-24,-48,0,0xc8b04a);truck(16,-48,0,0x2f6b8a);
  for(const x of[-12,-4,4,12])barrier(x,-42,0);sandbags(-20,-36,5,0);sandbags(20,-36,5,0);
  /* container yards on both sides, some stacked two high */
  for(const s of[-1,1]){container(s*28,-30,1,s<0?0x8e3b2a:0x3f5a6b,s<0?0x3f5a6b:null);container(s*28,-12,1,0x7a6a4a);container(s*29,8,1,0x3f5a6b,0x8e3b2a);container(s*27,26,1,0x8e3b2a);
   crane(s*24.7,s*31.3,-21,3.2);
   tower(s*30.5,-46,0xcfc9bb);tower(s*30.5,40,0xcfc9bb);crates(s*25,-2);crates(s*24,36);for(const z of[-24,-4,16,34])lamp(s*23,z)}
  /* a flat-roofed guard post you can climb + 2 big jump-off stairs + patrol cars */
  solidBox(-28,0,44,6,3,5,0xcdd5cf);stairsTo(-24.6,44,3,'x+');deco(BOXG,ROOF,-28,3.1,44,6.4,.2,5.4);
  jumpStairs(12.5,-39,'z+',4.0,3.2);jumpStairs(-12.5,39,'z-',4.0,3.2);
  parkedCar(-6,-46,0,0xc94238);parkedCar(8,39,1,0x2f7ec4);
 },
 khokhrapar(){
  /* the big dune in front of the old north fence would poke through the new station platform: move it aside */
  for(const o of world.children)if(o.geometry===SPH&&Math.abs(o.position.x)<1&&Math.abs(o.position.z-38)<1){o.position.set(24,o.position.y*.75,44);o.scale.multiplyScalar(.75)}
  /* rail station with a low platform and canopy */
  building(0,45,26,7,5.5,0xc9a777,{faces:['s'],door:['s',0],ac:[[-8,0],[8,0]]});
  solidBox(0,0,39,30,.5,3.4,0xa8885e);for(let x=-13;x<=13;x+=6.5)deco(CYL,0x5a4a3a,x,2.4,39,.12,4.8,.12);deco(BOXG,0x7a4a30,0,4.9,39,31,.25,4);
  /* outer track with more cars */
  deco(BOXG,0x4a3b2c,0,.06,-43.7,98,.12,.12,false);deco(BOXG,0x4a3b2c,0,.06,-42.3,98,.12,.12,false);for(let x=-48;x<49;x+=1.6)deco(BOXG,0x5a4632,x,.03,-43,.3,.06,2,false);
  for(const[x,l,c]of[[-30,10,0x8e3b2a],[-12,9,0x3f5a6b],[16,10,0x7a6a4a],[34,9,0x8e3b2a]]){solidBox(x,.3,-43,l,3.1,2.8,c);deco(BOXG,0x2a2420,x,3.5,-43,l,.15,2.9)}
  /* warehouses and a water tank */
  building(-42,-12,10,18,6.5,0xb89a6e,{faces:['e'],door:['e',2]});building(42,18,10,16,6,0xb89a6e,{faces:['w'],door:['w',-3]});
  for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])deco(CYL,0x5a4a3a,40+a*1.5,3.5,-40+b*1.5,.18,7,.18);solidBox(40,7,-40,4.6,3.6,4.6,0x6d7a80);
  for(const[x,z]of[[-40,10],[40,-8],[-24,40],[26,30],[-44,30],[44,42]])crates(x,z);
  sandbags(-30,-30,6,0,0xc9a777);sandbags(30,-26,6,1,0xc9a777);sandbags(-36,22,5,1,0xc9a777);
  for(const z of[-30,-10,10,30])lamp(-47,z);
  jumpStairs(-26,-24,'z+',4.2,3.2);jumpStairs(26,24,'z-',4.2,3.2);
  parkedCar(-15,32,0,0x3b8c5a);parkedCar(18,-32,0,0xd8962a);
 },
 torkham(){
  /* more trucks and a checkpoint on the longer road */
  truck(6,-40,1,0x2f6b8a);truck(-6,38,1,0x9a4a2e);truck(5,52,1,0xc29a3a);truck(-4.5,-54,1,0x6b7a3a);
  for(const s of[-1,1])for(const z of[-58,-47,47,58])deco(ICO,0x6a6158,s*(MAP.bx+14),7+Math.abs(z)%5,z,10,16,9);
  building(-11,-46,6,7,4.5,0x8a7f70,{faces:['e'],door:['e',1]});building(11,48,6,7,4.5,0x8a7f70,{faces:['w'],door:['w',-1]});
  solidBox(0,0,44,.8,4,.8,0x8a7f70);deco(BOXG,0xb33a2e,4,4.2,44,8.6,.35,.5);deco(BOXG,0xe8e0c8,4,3.6,44,8,.12,.3);
  for(const[x,z]of[[-4,-32],[3,30],[-10,56],[10,-50]])barrier(x,z,0);
  sandbags(-12,26,5,1,0x8c7a5e);sandbags(12,-28,5,1,0x8c7a5e);sandbags(0,-46,6,0,0x8c7a5e);
  for(const[x,z,s]of[[-12,8,2.2],[12,-6,2],[-11,-22,1.8],[11.5,20,2.2],[-12,40,2],[12,-38,1.8]])solidBox(x,0,z,s*1.3,s,s*1.2,0x7a6f60);
  tower(-11,58,0x8a7f70);tower(11,-58,0x8a7f70);
  jumpStairs(-10.5,-34,'z+',3.8,3.0);jumpStairs(10.5,34,'z-',3.8,3.0);
  parkedCar(10.5,-42,1,0x3b6e8c);parkedCar(-10.5,48,1,0xc94a38);
 },
 taftan(){
  /* the highway runs on through the new ground */
  for(const s of[-1,1]){deco(BOXG,0x55504a,0,.015,s*41,10,.03,14,false);for(let z=36;z<48;z+=6)deco(BOXG,0xe8e0c8,0,.035,s*z,.25,.03,3,false)}
  /* customs warehouse, a fuel stop with a canopy, a container yard */
  building(-40,12,12,20,7,0xd2c2a2,{faces:['e'],door:['e',-4],ac:[[0,-5],[0,5]]});
  solidBox(36,0,-34,8,4,6,0xd9d6cf);for(const[x,z]of[[30,-26],[42,-26],[30,-18],[42,-18]])deco(CYL,0xd9d6cf,x,2.6,z,.2,5.2,.2);deco(BOXG,0xc23a2a,36,5.35,-22,14,.5,10);deco(BOXG,0xe9e2d2,36,5.05,-22,13.6,.2,9.6);
  for(const x of[33,39])solidBox(x,0,-22,1,1.6,.7,0x3f6f8f);
  container(38,28,0,0x3f5a6b,0x8e3b2a);container(38,34,0,0x7a6a4a);container(30,40,1,0x8e3b2a);crane(33,44.5,31,1.8,0xc9a227);
  truck(-26,-40,0,0xc8c2b4);truck(14,42,0,0x2f6b8a);
  for(const[x,z]of[[-30,30],[24,6],[-44,-30],[44,8],[-20,44]])crates(x,z);
  sandbags(-36,-12,6,1,0xa89a78);sandbags(28,-6,5,0,0xa89a78);for(const x of[-8,8])barrier(x,-40,0);
  tower(-45,-45,0xd9d6cf);tower(45,45,0xd9d6cf);for(const z of[-36,36])for(const s of[-1,1])lamp(s*6.5,z);
  jumpStairs(-20,-31,'z+',4.0,3.2);jumpStairs(20,31,'z-',4.0,3.2);
  parkedCar(36,-20,0,0xd64545);parkedCar(-16,30,0,0x2f7ec4);
 },
};
for(const id in EXTRA){const base=BUILD[id];BUILD[id]=function(){base();try{EXTRA[id]()}catch(e){console.warn('map extra',id,e)}}}

/* ---------- keep fights close on the bigger ground: enemies arrive 22 to 50 m away when possible ---------- */
const _sp=MATCH.spawnPoint.bind(MATCH);
MATCH.spawnPoint=function(type){const min=type==='titan'?26:22,max=type==='titan'?56:48;
 for(let i=0;i<60;i++){const a=Math.random()*Math.PI*2,r=min+Math.random()*(max-min),x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r;
  if(Math.abs(x)>MAP.bx-3||Math.abs(z)>MAP.bz-3)continue;if(type!=='drone'&&inSolid(x,z,ETYPE[type].radius+.6))continue;return[x,z]}
 return _sp(type)};
})();
