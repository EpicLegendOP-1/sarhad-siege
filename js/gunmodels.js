/* Sarhad Siege · first-person gun models with gloved hands. Original designs built in code (no downloaded art).
   Looks only: damage, fire rate, ammo and reload times stay in weapons.js. Each model keeps the old frame
   (barrel along -z, same sight height), so aiming down sights lines up exactly as before.
   Units: u = distance forward along the barrel (z = -u), y = up, x = right. */
'use strict';
(function(){
const G=window.GUN=window.GUN||{};
const D2R=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z);

/* ---------- reflections: a small soft "studio" so metal reads well on every map and level ---------- */
function studioEnv(){
 const s=new THREE.Scene(),geo=new THREE.SphereGeometry(20,32,16),p=geo.attributes.position,col=[];
 const top=new THREE.Color(0xdde4ec),hor=new THREE.Color(0xb3a28c),bot=new THREE.Color(0x26211d),c=new THREE.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i)/20;if(y>0)c.copy(hor).lerp(top,Math.pow(y,.6));else c.copy(hor).lerp(bot,Math.min(1,-y*3));col.push(c.r,c.g,c.b)}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 s.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const L=(w,h,x,y,z,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k,k*.97),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 L(18,5,-5,14,5,2.8);L(5,14,15,5,-3,2.1);L(12,3,2,5,-16,1.7);L(7,3,-14,4,-8,1.35);L(14,4,0,-12,-6,.6);
 const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromScene(s,.015);pm.dispose();geo.dispose();return rt.texture}
const ENV=studioEnv();G.ENV=ENV;

/* ---------- small textures ---------- */
const nrm=(N,base,oct,seed,str,rep)=>{const t=normalTex(N,fbm(N,base,oct,seed),str);t.repeat.set(rep,rep);return t};
const polyN=nrm(128,48,2,301,1.35,16),gripN=nrm(128,48,2,302,3.4,14),fabN=nrm(128,40,3,303,2.3,6);
/* carbon-weave & brushed-metal normal maps for crisp stylized-tactical weapon surfaces */
const carbN=(()=>{const N=64,h=new Float32Array(N*N),W=N/8;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const cx=(x/W|0),cy=(y/W|0),u=(x%W)/W,v=(y%W)/W;h[y*N+x]=((cx+cy)%2?Math.sin(u*Math.PI):Math.sin(v*Math.PI))*.75}const t=normalTex(N,h,2.2);t.repeat.set(14,14);return t})();
const metalN=(()=>{const N=64,f=fbm(N,32,2,308),h=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=f[(y%N)*N+((x>>2)%N)]*.55;const t=normalTex(N,h,1.6);t.repeat.set(8,8);return t})();
const woodT=(()=>{const N=256,f=fbm(N,4,4,304),g=fbm(N,32,2,305),a=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,r=.5+.5*Math.sin((y/N*26+f[i]*7)*Math.PI);a[i]=.72+r*.2+(g[i]-.5)*.12}
 const t=albedoTex(N,a);t.repeat.set(3,3);return t})();
const camoT=canvasTex(256,(c,s)=>{c.fillStyle='#8b7d5e';c.fillRect(0,0,s,s);const r=gRand(77);
 for(const[col,n,sz]of[['#6c6247',26,30],['#5b5c40',22,26],['#a08f6b',18,20],['#3f3a2c',14,16]]){c.fillStyle=col;
  for(let i=0;i<n;i++){const x=r()*s,y=r()*s,w=sz*(.6+r()),h=sz*(.4+r()*.7);c.beginPath();for(let k=0;k<7;k++){const a=k/7*6.283,q=.7+r()*.5;const px=x+Math.cos(a)*w*q,py=y+Math.sin(a)*h*q;k?c.lineTo(px,py):c.moveTo(px,py)}c.fill();
   for(const dx of[-s,s])for(const dy of[-s,0,s]){c.save();c.translate(dx,dy);c.beginPath();for(let k=0;k<7;k++){const a=k/7*6.283;c.lineTo(x+Math.cos(a)*w*.8,y+Math.sin(a)*h*.8)}c.fill();c.restore()}}}},2);

/* ---------- materials ---------- */
const sm=(color,metal,rough,x={},ei=1)=>new THREE.MeshStandardMaterial(Object.assign({color,metalness:metal,roughness:rough,envMap:ENV,envMapIntensity:ei},x));
const MT=G.MT={
 blk:sm(0x2a2d31,.8,.38),alu:sm(0x33363b,.7,.44),poly:sm(0x222427,0,.66,{normalMap:polyN}),grip:sm(0x1e2022,0,.8,{normalMap:gripN}),
 tan:sm(0x8e7b5b,0,.66,{normalMap:polyN}),tanG:sm(0x86745a,0,.82,{normalMap:gripN}),od:sm(0x535a43,0,.64,{normalMap:polyN}),brown:sm(0x5d4834,0,.62,{normalMap:polyN}),orange:sm(0xe0661c,0,.48,{normalMap:polyN}),
 steel:sm(0xa3abb3,.95,.26),chrome:sm(0xc5ccd2,1,.17),dark:sm(0x0c0d0f,.2,.85),brass:sm(0xd2a54c,1,.28),red:sm(0xa8261c,0,.42),
 wood:sm(0x5a3520,0,.5,{map:woodT}),woodD:sm(0x3a1d10,0,.45,{map:woodT}),rubber:sm(0x18191a,0,.92),
 lens:sm(0x17394c,.3,.06,{},2.6),blade:sm(0xc9d0d6,1,.2,{},1.2),cord:sm(0x2c2a26,0,.9,{normalMap:fabN}),
 glove:sm(0x6d604b,0,.86,{normalMap:fabN}),pad:sm(0x2a2b2c,.1,.55),sleeve:sm(0xa39f8c,0,.9,{map:camoT,normalMap:fabN}),cuff:sm(0x3a382f,0,.85,{normalMap:fabN}),
 string:sm(0x1c1c1c,0,.6),fletch:sm(0xc83a2a,0,.55),boltP:sm(0xffffff,.15,.42,{vertexColors:true}),glow:new THREE.MeshBasicMaterial({color:0x5dff8a}),
 dot:new THREE.MeshBasicMaterial({color:0xff2414}),glass:new THREE.MeshStandardMaterial({color:0x9ad4ff,transparent:true,opacity:.16,roughness:.05,metalness:.2,envMap:ENV,depthWrite:false,side:THREE.DoubleSide}),
};

for(const k of['poly','tan','od','brown','orange'])MT[k].normalScale.set(.25,.25);MT.grip.normalScale.set(.6,.6);MT.tanG.normalScale.set(.6,.6);MT.glove.normalScale.set(.8,.8);MT.sleeve.normalScale.set(.45,.45);MT.cuff.normalScale.set(.5,.5);
/* ---------- bright stylized look: every gun gets its own clean, saturated colours (smooth satin plastics,
   soft metal), so guns read as chunky toy-like shapes. Detail stays; only the paint changes. ---------- */
MT.yel=sm(0xf6b51e,0,.5);MT.white=sm(0xf2f5f8,0,.4);MT.eglow=new THREE.MeshBasicMaterial({color:0x46e8ff});MT.teal=new THREE.MeshBasicMaterial({color:0x17d6bf});
const MTK=new Map();for(const k in MT)MTK.set(MT[k],k);
const SHINY={steel:1,chrome:1,brass:1,blade:1,lens:1};
const TOYC=new Map();
function toy(k,c){const key=k+c;if(TOYC.has(key))return TOYC.get(key);const o=MT[k];let m;
 if(SHINY[k]){m=sm(c,Math.max(.85,o.metalness),Math.max(.12,o.roughness*.78),{normalMap:k==='lens'?null:metalN},1.5);if(m.normalScale)m.normalScale.set(.25,.25)}
 else if(k==='wood'||k==='woodD'){m=sm(c,0,.44,{map:woodT,normalMap:polyN},.85);m.normalScale.set(.2,.2)}
 else if(k==='blk'||k==='alu'){m=sm(c,.38,.34,{normalMap:carbN},1.15);m.normalScale.set(.32,.32)}
 else if(k==='grip'||k==='rubber'||k==='tanG'||k==='cord'){m=sm(c,.04,.74,{normalMap:gripN},.65);m.normalScale.set(.7,.7)}
 else{m=sm(c,.08,.36,{normalMap:polyN},.95);m.normalScale.set(.3,.3)}
 TOYC.set(key,m);return m}
/* ---------- shape helpers ---------- */
function shape(pts,holes){
 const mk=(P,path)=>{const n=P.length;for(let i=0;i<n;i++){const[x,y,r=0]=P[i];if(!r){i?path.lineTo(x,y):path.moveTo(x,y);continue}
  const p=P[(i+n-1)%n],q=P[(i+1)%n],d1=Math.hypot(p[0]-x,p[1]-y),d2=Math.hypot(q[0]-x,q[1]-y),r1=Math.min(r,d1/2),r2=Math.min(r,d2/2);
  const ax=x+(p[0]-x)/d1*r1,ay=y+(p[1]-y)/d1*r1,bx=x+(q[0]-x)/d2*r2,by=y+(q[1]-y)/d2*r2;i?path.lineTo(ax,ay):path.moveTo(ax,ay);path.quadraticCurveTo(x,y,bx,by)}path.closePath();return path};
 const s=mk(pts,new THREE.Shape());if(holes)for(const h of holes)s.holes.push(mk(h,new THREE.Path()));return s}
/* side profile (u forward, y up) pushed out to thickness t, centred on x (or o.x) */
function ext(pts,t,o={}){const b=o.b!==undefined?o.b:Math.min(.005,t*.22),d=Math.max(.0004,t-2*b);
 const g=new THREE.ExtrudeGeometry(shape(pts,o.holes),{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b*.8,bevelSegments:o.bs||2,curveSegments:o.cs||6});
 g.translate(0,0,-d/2);g.rotateY(Math.PI/2);if(o.x)g.translate(o.x,0,0);return g}
function tube(r0,r1,u0,u1,y=0,x=0,seg=18,open=false){const g=new THREE.CylinderGeometry(r1,r0,u1-u0,seg,1,open);g.rotateX(-Math.PI/2);g.translate(x,y,-(u0+u1)/2);return g}
function lathe(pts,seg=20,y=0,x=0){const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(Math.max(p[0],.0001),p[1])),seg);g.rotateX(-Math.PI/2);g.translate(x,y,0);return g}
function box(w,h,d,x,y,u,r=0){if(r>0)return ext([[u-d/2,y-h/2,r],[u+d/2,y-h/2,r],[u+d/2,y+h/2,r],[u-d/2,y+h/2,r]],w,{x,b:Math.min(r,w*.25)});const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,-u);return g}
function disc(r,x,y,u,back,seg=20){const g=new THREE.CircleGeometry(r,seg);if(!back)g.rotateY(Math.PI);g.translate(x,y,-u);return g} /* faces forward, or back toward the player */
function ring(r0,r1,x,y,u,seg=24){const g=new THREE.RingGeometry(r0,r1,seg);g.translate(x,y,-u);return g}
function A(p,g,m,o){const me=new THREE.Mesh(g,m);if(o)Object.assign(me.rotation,o);p.add(me);return me}
/* a rod between two points */
function rod(p,a,b,r,m,seg=8){const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),seg);g.translate(0,d.length()/2,0);const me=new THREE.Mesh(g,m);me.position.copy(a);me.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());p.add(me);return me}

/* merge every mesh under a group into one mesh per material (fewer draws, same picture) */
function bake(grp){
 grp.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(grp.matrixWorld).invert(),by=new Map(),m4=new THREE.Matrix4();
 grp.traverse(o=>{if(o.isMesh){if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)}});
 const out=[];
 for(const[mat,list]of by){let n=0;const ex=mat.userData.fin?{aC:[],aM:[],aP:[]}:null,gs=list.map(o=>{if(ex)for(const a in ex)ex[a].push((o.geometry.index?o.geometry.toNonIndexed():o.geometry).attributes[a].array);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(m4.multiplyMatrices(inv,o.matrixWorld));n+=g.attributes.position.count;return g});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=mat.vertexColors?new Float32Array(n*3).fill(1):null;let k=0;
  for(const g of gs){const c=g.attributes.position.count;pos.set(g.attributes.position.array,k*3);nor.set(g.attributes.normal.array,k*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,k*2);if(col&&g.attributes.color)col.set(g.attributes.color.array,k*3);k+=c;g.dispose()}
  const G2=new THREE.BufferGeometry();G2.setAttribute('position',new THREE.BufferAttribute(pos,3));G2.setAttribute('normal',new THREE.BufferAttribute(nor,3));G2.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)G2.setAttribute('color',new THREE.BufferAttribute(col,3));
  if(mat.userData.fin)for(const[at,n0]of[['aC',4],['aM',4],['aP',3]]){const T=at==='aP'?Float32Array:Uint8Array,arr=new T(n*n0);let q=0;for(const a of ex[at]){arr.set(a,q);q+=a.length}G2.setAttribute(at,new THREE.BufferAttribute(arr,n0,n0===4))}
  G2.computeBoundingSphere();const me=new THREE.Mesh(G2,mat);me.renderOrder=mat.transparent?2:-.8;out.push(me)}
 for(const o of grp.children.slice())grp.remove(o);for(const me of out)grp.add(me);
 for(const list of by.values())for(const o of list)o.geometry.dispose();
 return grp}

/* ---------- gun paint: each key is a kind of surface, the colour comes from the gun's own scheme below.
   a = main paint, a2 = its darker partner, c = accent, gm = gunmetal, gd = dark gunmetal, bk = black polymer ---------- */
const km=(col,metal,rough,wear,pat)=>{const m=new THREE.MeshStandardMaterial({color:col,metalness:metal,roughness:rough});m.userData.wear=wear;m.userData.pat=pat;return m};
const K={a:km(0x888888,.05,.36,.75),a2:km(0x666666,.05,.42,.6),c:km(0xff8800,.05,.34,.7),gm:km(0x4a505b,.55,.36,.8),gd:km(0x2b2f37,.5,.38,.75),bk:km(0x25282f,0,.52,.5),
 gr:km(0x23262c,0,.72,.35,'grip'),ga:km(0x888888,0,.6,.5,'grip'),rb:km(0x17191c,0,.85,.3),dk:km(0x0b0c0e,.1,.8,0),st:km(0xaab2ba,.92,.27,.6),cr:km(0xc9d1d9,.95,.2,.5),br:km(0xd9a441,.92,.27,.5),wd:km(0x7a4326,0,.42,.6,'wood'),
 rd:km(0xc4281c,.05,.4,.5),ln:km(0x1b4a66,.55,.07,0),bl:km(0xc4ccd4,.9,.22,.9)};
for(const k in K)MTK.set(K[k],k);
const SCHEME={
 ar:{a:0x3d485a,a2:0x2c3442,c:0xff8a1c},
 carbine:{a:0xced6de,a2:0x2f353f,c:0x14cdb6},
 shotgun:{a:0xcf3524,a2:0x8f2318,c:0xffce3a,wd:0xc4402a},
 sniper:{a:0x2c6fe0,a2:0x1c3f86,c:0x9fd4ff},
 crossbow:{a:0x7d49dc,a2:0x4b2c8c,c:0xe9e1cf,gm:0x4d4660,gd:0x2d2838},
 gl:{a:0xf5b81c,a2:0x2b2e35,c:0xff6a1a},
 wildcat:{a:0xf7b41a,a2:0x2a2d33,c:0xff7a12},
 pistol:{a:0x35bd80,a2:0x237a55,c:0xe8eef2},
 spray:{a:0xf0508a,a2:0xa82a5c,c:0xffdf48},
 revolver:{metal:1,a:0x9aa4ae,a2:0x747e89,c:0xe0ab3e,wd:0xa8402a},
 smg:{a:0x6cc534,a2:0x3f7d1e,c:0xf2f5f0},
 flare:{a:0xf2502a,a2:0xa8301a,c:0xffcc3a},
 daggers:{a:0x1fb9d0,a2:0x127384,c:0x46e8ff},
 energy:{a:0xced6de,a2:0x333945,c:0x46e8ff},
};
const KEYED=new Map();
function paintK(id,grp){const P=SCHEME[id]||{};grp.traverse(o=>{if(!o.isMesh)return;const k=MTK.get(o.material);if(!k||K[k]!==o.material)return;const col=k==='ga'?P.a:P[k];if(col===undefined)return;
 const key=k+col;if(!KEYED.has(key+(P.metal||''))){const m=o.material.clone();m.color.setHex(col);if(P.metal&&(k==='a'||k==='a2')){m.metalness=.88;m.roughness=.24}KEYED.set(key+(P.metal||''),m)}o.material=KEYED.get(key+(P.metal||''))})}

/* ---------- markings: small printed labels, arrows and stripes (one texture for every gun) ---------- */
const DEC={};const DEC_T=(()=>{const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,H);let cx=6,cy=6,rh=0;
 const slot=(n,w,h,draw)=>{if(cx+w+6>W){cx=6;cy+=rh+8;rh=0}x.save();x.beginPath();x.rect(cx,cy,w,h);x.clip();x.translate(cx,cy);x.fillStyle=x.strokeStyle='#fff';draw(w,h);x.restore();DEC[n]=[cx/W,1-(cy+h)/H,(cx+w)/W,1-cy/H,w/h];cx+=w+8;rh=Math.max(rh,h)};
 const txt=(n,s,h=44,f='900')=>{x.font=f+' '+h+'px Arial, sans-serif';const w=Math.ceil(x.measureText(s).width)+8;slot(n,w,h,()=>{x.font=f+' '+h+'px Arial, sans-serif';x.textBaseline='middle';x.fillText(s,4,h*.54)})};
 txt('ar','SIEGE-7',56);txt('carbine','BR·3',56);txt('shotgun','BREACHER',56);txt('sniper','LONGWATCH',56);txt('gl','THUMPER',60);txt('wildcat','WILDCAT',60);txt('smg','VIPER',56);txt('pistol','SIEGE-9',52);txt('spray','TRI-SHOT',52);txt('revolver','.44 SARHAD',44);txt('flare','SIGNAL',56);txt('energy','ION',56);txt('chainsaw','RIPPER',56);txt('smoke','SMOKE',52);txt('c4','M-3 CHARGE',48);txt('freeze','CRYO',52);
 txt('serial','SS 0417-K',30,'600');txt('serial2','EPIC STUDIOS',28,'600');txt('cal','5.56',40,'700');txt('fire','SAFE  ·  FIRE',24,'700');txt('caution','CAUTION',30,'800');txt('n40','40 mm',40,'800');txt('n1','01',72);txt('n7','07',72);
 slot('haz',200,40,(w,h)=>{for(let i=-1;i<8;i++){x.beginPath();x.moveTo(i*32,h);x.lineTo(i*32+16,h);x.lineTo(i*32+16+h,0);x.lineTo(i*32+h,0);x.fill()}});
 slot('chev',120,60,(w,h)=>{for(let i=0;i<3;i++){const o=i*36;x.beginPath();x.moveTo(o,0);x.lineTo(o+16,0);x.lineTo(o+40,h/2);x.lineTo(o+16,h);x.lineTo(o,h);x.lineTo(o+24,h/2);x.fill()}});
 slot('tri',56,50,(w,h)=>{x.beginPath();x.moveTo(w/2,2);x.lineTo(w-2,h-2);x.lineTo(2,h-2);x.fill();x.fillStyle='#000';x.fillRect(w/2-3,16,6,18);x.fillRect(w/2-3,38,6,5)});
 slot('star',60,60,(w,h)=>{x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?12:28;x.lineTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r)}x.fill()});
 slot('claw',110,70,(w,h)=>{for(let i=0;i<3;i++){x.beginPath();x.moveTo(20+i*30,2);x.quadraticCurveTo(26+i*30,h*.6,4+i*30,h-2);x.quadraticCurveTo(12+i*30,h*.5,10+i*30,4);x.fill()}});
 slot('solid',16,16,(w,h)=>x.fillRect(0,0,w,h));
 const t=new THREE.CanvasTexture(c);t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t})();
const decMat=c=>new THREE.MeshBasicMaterial({alphaMap:DEC_T,color:c,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
MT.decW=decMat(0xdfe5ea);MT.decD=decMat(0x15181d);MT.decO=decMat(0xffa030);
/* put a marking on a side: sx = 1 right, -1 left; x = distance out from the middle; u,y = centre; h = height */
function dec(p,n,sx,x,y,u,h,m=MT.decW,flip=0){const d=DEC[n],g=new THREE.PlaneGeometry(h*d[4],h),v=g.attributes.uv;for(let i=0;i<4;i++)v.setXY(i,v.getX(i)?d[2]:d[0],v.getY(i)?d[3]:d[1]);
 if(flip)g.rotateZ(Math.PI);g.rotateY(sx*Math.PI/2);g.translate(sx*(x+.0006),y,-u);return A(p,g,m)}

/* ---------- hard-surface shapes. Bevel faces are marked (aE) so the paint can wear them lighter. ---------- */
const edge=(g,f)=>{if(g.index)g=g.toNonIndexed();const p=g.attributes.position.array,n=p.length/3,a=new Uint8Array(n);
 for(let i=0;i<n;i+=3){const j=i*3,ax=p[j+3]-p[j],ay=p[j+4]-p[j+1],az=p[j+5]-p[j+2],bx=p[j+6]-p[j],by=p[j+7]-p[j+1],bz=p[j+8]-p[j+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1;if(f(Math.abs(z)/l))a[i]=a[i+1]=a[i+2]=1}
 g.setAttribute('aE',new THREE.BufferAttribute(a,1));return g};
const solid=(pts,t,b,o)=>{b=Math.min(b,t*.49);const g=new THREE.ExtrudeGeometry(shape(pts,o.holes),{depth:Math.max(.0002,t-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:o.bs||1,curveSegments:o.cs||5});
 g.translate(0,0,b);return b>0?edge(g,z=>z>.12&&z<.97):g};
/* bod: side profile (u,y) of thickness t with a clean chamfer b; the outline stays exactly on the points */
function bod(pts,t,b=.005,o={}){const g=solid(pts,t,b,o);g.translate(0,0,-t/2);g.rotateY(Math.PI/2);if(o.x)g.translate(o.x,0,0);return g}
/* sec: cross-section (x,y) pushed along the barrel from u0 to u1, chamfered at both ends */
function sec(pts,u0,u1,b=.003,o={}){const g=solid(pts,u1-u0,b,o);g.translate(0,0,-u1);return g}
/* plan: top-view outline (x,u) of thickness t, standing on height y */
function plan(pts,t,y,b=.003,o={}){const g=solid(pts,t,b,o);g.rotateX(-Math.PI/2);g.translate(0,y,0);return g}
/* cross-sections */
const oct=(w,h,c,y=0,x=0,cb=c)=>[[x-w/2+cb,y-h/2],[x+w/2-cb,y-h/2],[x+w/2,y-h/2+cb],[x+w/2,y+h/2-c],[x+w/2-c,y+h/2],[x-w/2+c,y+h/2],[x-w/2,y+h/2-c],[x-w/2,y-h/2+cb]];
const rr=(u0,u1,y0,y1,r)=>[[u0,y0,r],[u1,y0,r],[u1,y1,r],[u0,y1,r]];
/* turned parts along the barrel; profile points [radius,u]; sloped bits count as bevels */
function turn(pts,y=0,x=0,seg=24){const g=edge(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(Math.max(p[0],.0001),p[1])),seg).rotateX(-Math.PI/2),z=>z>.25&&z<.93);g.translate(x,y,0);return g}
const cyl=(r,u0,u1,y=0,x=0,c=.002,seg=22)=>turn([[0,u0],[r-c,u0],[r,u0+c],[r,u1-c],[r-c,u1],[0,u1]],y,x,seg);
const pipe=(r0,r1,u0,u1,y=0,x=0,c=.002,seg=24)=>turn([[r0,u0],[r1-c,u0],[r1,u0+c],[r1,u1-c],[r1-c,u1],[r0+c,u1],[r0,u1-c],[r0,u0]],y,x,seg);
/* a pin, screw or knob lying across the gun; hx cuts a dark socket */
const crossG=(r,xa,xb,y,u,c=.0015,seg=14)=>{const x0=Math.min(xa,xb),x1=Math.max(xa,xb);return turn([[0,x0],[r-c,x0],[r,x0+c],[r,x1-c],[r-c,x1],[0,x1]],0,0,seg).rotateY(-Math.PI/2).translate(0,y,-u)};
function screw(p,sx,x,y,u,r=.006,m=K.st){A(p,crossG(r,Math.min(sx*(x-.003),sx*(x+.0025)),Math.max(sx*(x-.003),sx*(x+.0025)),y,u,.001,14),m);
 const h=new THREE.CircleGeometry(r*.5,6);h.rotateY(sx*Math.PI/2);h.translate(sx*(x+.0027),y,-u);A(p,h,K.dk)}
const pin=(p,x,y,u,r=.0055,m=K.st)=>A(p,crossG(r,-x,x,y,u,.001,12),m);
const both=f=>{f(1);f(-1)};
/* a barrel end with a real hole */
function bore(p,r0,r1,u0,u1,y,m=K.gd,x=0){A(p,pipe(r0,r1,u0,u1,y,x),m);A(p,disc(r0+.001,x,y,u1-Math.min(.03,(u1-u0)*.7),false,18),K.dk)}
/* a machined slot: a dark recess with a thin lip */
const slot=(p,sx,x,y,u,w,h,lean=0)=>{const s=[[u-w/2,y-h/2,h*.45],[u+w/2,y-h/2,h*.45],[u+w/2+lean,y+h/2,h*.45],[u-w/2+lean,y+h/2,h*.45]];A(p,bod(s,.003,0,{x:sx*(x-.0008)}),K.dk)};

/* ---------- common gun parts ---------- */
function rail(p,u0,u1,y,w=.046,m=K.gd){const h=w/2;A(p,sec([[-h*.62,y],[h*.62,y],[h*.62,y+.005],[h,y+.008],[h,y+.0105],[-h,y+.0105],[-h,y+.008],[-h*.62,y+.005]],u0,u1,.002),m);
 const n=Math.max(2,Math.round((u1-u0)/.02)),d=(u1-u0)/n;for(let i=0;i<n;i++)A(p,sec([[-h,y+.009],[h,y+.009],[h,y+.014],[h-.004,y+.018],[-h+.004,y+.018],[-h,y+.014]],u0+(i+.2)*d,u0+(i+.8)*d,.0012),m)}
/* pistol grip: rounded body, stippled side panels, finger swells and a base cap; same place and size as before so the hand fits */
function pgrip(p,u,v,h,rake,w,o={}){const m=o.m||K.bk,t=Math.tan(rake),f=.031,b=.035,q=(d,s)=>u+d-s*t;
 A(p,bod([[u+f+.004,v+.004],[u-b-.002,v+.004],[u-b-.014,v-.018,.008],[q(-b-.003,h*.45),v-h*.45,.03],[q(-b-.002,h),v-h,.012],[q(f+.004,h),v-h-.003,.012],[q(f-.002,h*.72),v-h*.72,.015],[q(f+.003,h*.5),v-h*.5,.015],[q(f-.001,h*.28),v-h*.28,.012],[u+f,v-.012,.008]],w-.004,.012,{bs:3}),m);
 both(sx=>{A(p,bod([[q(f-.012,h*.16),v-h*.16,.006],[q(-b+.004,h*.16),v-h*.16,.006],[q(-b+.007,h*.86),v-h*.86,.008],[q(f-.009,h*.86),v-h*.86,.008]],.005,.002,{x:sx*(w/2-.001)}),o.g||K.gr);screw(p,sx,w/2+.0012,v-h*.5,q(-.004,h*.5),.0055)});
 A(p,bod([[q(f+.006,h),v-h+.002,.004],[q(-b-.004,h),v-h+.002,.004],[q(-b-.004,h+.01),v-h-.01,.005],[q(f+.006,h+.01),v-h-.012,.005]],w,.003),o.cap||K.gd);
 A(p,bod([[u-b-.004,v+.006],[u-b-.03,v+.002,.006],[u-b-.034,v-.008,.005],[u-b-.006,v-.022]],w*.62,.004),m)}
function vgrip(p,u,v,h,m,o={}){A(p,bod([[u-.03,v],[u+.03,v],[u+.024,v-h*.3,.012],[u+.027,v-h,.012],[u-.024,v-h,.012],[u-.024,v-h*.3,.012]],.046,.01,{bs:2}),m);
 for(let i=0;i<4;i++)A(p,bod(rr(u-.0262,u+.0275,v-h*.36-i*h*.15,v-h*.36-i*h*.15+h*.07,.002),.049,.0025),o.r||K.rb);
 A(p,sec(oct(.052,.014,.004,v+.001),u-.036,u+.036,.002),K.gd);A(p,bod(rr(u-.027,u+.03,v-h-.008,v-h+.004,.004),.05,.003),K.gd)}
/* one bent strip for the guard, and a curved trigger inside it */
function tguard(p,u0,u1,v,dep,m,t=.016,tr){A(p,bod([[u0,v+.002],[u1,v+.002],[u1+.005,v-dep,.014],[u0-.002,v-dep,.01]],t,.003,{holes:[[[u0+.007,v-.004],[u1-.007,v-.004],[u1-.004,v-dep+.007,.009],[u0+.006,v-dep+.007,.006]]]}),m);
 const x=tr===undefined?(u0+u1)/2-.004:tr;A(p,bod([[x-.005,v+.002],[x+.006,v+.002],[x+.003,v-dep*.38,.01],[x+.009,v-dep*.8,.003],[x+.003,v-dep*.82,.003],[x-.005,v-dep*.4,.01]],.009,.002),K.st)}
/* low reflex sight: the red dot sits exactly at (0, cy, z-.006), so aiming lines up with sight.y in weapons.js */
function holo(p,cy,z,base,o={}){const u=-z,m=o.m||K.bk,ac=o.c||K.c,w=.047;
 /* window frame: thin rounded hood, open front and back */
 A(p,sec([[-w,cy-.043],[w,cy-.043],[w,cy+.03,.016],[w-.018,cy+.045,.01],[-w+.018,cy+.045,.01],[-w,cy+.03,.016]],u-.021,u+.021,.003,{holes:[[[-w+.0075,cy-.035,.004],[w-.0075,cy-.035,.004],[w-.0075,cy+.027,.013],[w-.022,cy+.0385,.008],[-w+.022,cy+.0385,.008],[-w+.0075,cy+.027,.013]]]}),m);
 /* swept side guards running back to the base */
 both(sx=>{A(p,bod([[u-.05,cy-.05],[u+.045,cy-.05],[u+.045,cy-.038,.006],[u+.022,cy+.012,.012],[u-.02,cy+.012,.012],[u-.05,cy-.036,.006]],.006,.002,{x:sx*(w+.001)}),m);
  A(p,bod([[u-.012,cy-.03,.004],[u+.012,cy-.03,.004],[u+.006,cy-.004,.004],[u-.008,cy-.004,.004]],.003,.001,{x:sx*(w+.0042)}),ac)});
 /* body and clamp */
 A(p,sec(oct(.096,.02,.006,cy-.05),u-.056,u+.052,.004),m);const top=cy-.058;if(top>base+.004)A(p,sec([[-.03,base-.004],[.03,base-.004],[.036,top],[-.036,top]],u-.042,u+.042,.003),K.gd);
 A(p,sec(oct(.06,.014,.004,base-.004),u-.03,u+.034,.002),K.gd);both(s=>screw(p,1,.031,base-.004,u+s*.017,.0065));
 A(p,crossG(.012,.044,.058,cy-.05,u-.02,.002,18),K.gd);A(p,crossG(.0085,.058,.0605,cy-.05,u-.02,.001,14),K.st); /* battery cap */
 for(let i=0;i<2;i++)A(p,bod(rr(u-.036+i*.022,u-.02+i*.022,cy-.055,cy-.045,.003),.004,.001,{x:-.0485}),K.rb);
 A(p,box(.02,.004,.012,0,cy-.039,u+.03),K.dk);
 A(p,new THREE.PlaneGeometry(.077,.071).translate(0,cy+.0015,z-.012),MT.glass);
 A(p,ring(.0125,.0148,0,cy,-(z-.006),32),MT.dot);for(let i=0;i<4;i++)A(p,new THREE.PlaneGeometry(.0018,.0045).translate(0,.0165,0).rotateZ(i*Math.PI/2).translate(0,cy,z-.006),MT.dot);A(p,disc(.0028,0,cy,-(z-.006),true,12),MT.dot)}
/* pistol-size reflex sight */
function miniDot(p,cy,z,base,o={}){const u=-z,m=o.m||K.bk,w=.0265;
 A(p,sec([[-w,cy-.024],[w,cy-.024],[w,cy+.014,.01],[w-.011,cy+.0245,.006],[-w+.011,cy+.0245,.006],[-w,cy+.014,.01]],u-.004,u+.012,.002,{holes:[[[-w+.0055,cy-.019,.003],[w-.0055,cy-.019,.003],[w-.0055,cy+.012,.008],[w-.0135,cy+.0195,.005],[-w+.0135,cy+.0195,.005],[-w+.0055,cy+.012,.008]]]}),m);
 A(p,bod([[u-.034,base-.002],[u+.02,base-.002],[u+.02,cy-.018,.003],[u-.004,cy-.017],[u-.03,cy-.022,.004]],.052,.003),m);
 both(sx=>A(p,bod([[u-.03,cy-.026],[u+.006,cy-.026],[u+.006,cy+.004,.006],[u-.004,cy+.002,.006]],.005,.0015,{x:sx*(w-.0022)}),m));
 screw(p,1,.0265,cy-.028,u-.016,.005);A(p,box(.008,.003,.006,0,cy-.0205,u-.02),MT.dot);
 A(p,new THREE.PlaneGeometry(.043,.039).translate(0,cy+.0005,z-.004),MT.glass);A(p,ring(.0068,.0084,0,cy,-(z-.006),24),MT.dot);A(p,disc(.002,0,cy,-(z-.006),true,10),MT.dot)}
/* rifle scope: flared bells with hollow hoods, knurled turrets, power ring and two clamps */
function scopeOn(p,y,u0,u1,rb=.05,rt=.027,o={}){const re=rb*.88,um=(u0+u1)/2,m=o.m||K.gd;
 A(p,turn([[re-.007,u0+.012],[re-.007,u0],[re-.002,u0],[re,u0+.003],[re,u0+.055],[re-.004,u0+.062],[re-.004,u0+.075],[rt+.001,u0+.105],[rt,u0+.11],[rt,u1-.15],[rt+.003,u1-.14],[rb-.002,u1-.07],[rb,u1-.062],[rb,u1-.003],[rb-.003,u1],[rb-.008,u1],[rb-.008,u1-.022]],y,0,30),m);
 A(p,pipe(rb-.004,rb+.0025,u1-.03,u1-.014,y,0,.001,30),K.c);A(p,disc(rb-.008,0,y,u1-.022,false,28),K.ln);A(p,disc(re-.007,0,y,u0+.012,true,28),K.ln);
 A(p,pipe(rt,rt+.0065,u0+.115,u0+.14,y,0,.0015,24),K.bk);for(let i=0;i<20;i++){const a=i/20*6.283;A(p,box(.003,.003,.02,0,rt+.0065,u0+.1275).rotateZ(a).translate(0,y,0),K.bk)}
 const tur=(g)=>g; /* turret block, then top, right and left knobs */
 A(p,sec(oct(rt*2+.012,rt*2+.012,.012,y),um-.026,um+.026,.004),m);
 const knob=(rot)=>{const g=[turn([[0,rt+.004],[.013,rt+.004],[.013,rt+.01],[.017,rt+.012],[.017,rt+.029],[.0145,rt+.032],[0,rt+.032]],0,0,20)];for(let i=0;i<14;i++)g.push(box(.0022,.0022,.015,.0172,0,rt+.0205).rotateZ(i/14*6.283));g.forEach((q,i)=>{q.rotateX(Math.PI/2);if(rot)q.rotateZ(rot);q.translate(0,y,-um);A(p,q,i?K.gd:K.bk)});
  const c=pipe(.0145,.0176,rt+.0275,rt+.0295,0,0,.0005,20);c.rotateX(Math.PI/2);if(rot)c.rotateZ(rot);c.translate(0,y,-um);A(p,c,K.c)};knob(0);knob(-Math.PI/2);
 for(const u of o.rings||[um-.075,um+.085]){A(p,pipe(rt,rt+.007,u-.013,u+.013,y,0,.002,24),K.gm);A(p,sec(oct(.04,y-rt-o.base+.006,.006,(y-rt+o.base)/2),u-.013,u+.013,.002),K.gm);both(sx=>{A(p,sec(oct(.012,.012,.002,y,sx*(rt+.01)),u-.012,u+.012,.0015),K.gm)});both(sx=>screw(p,sx,rt+.016,y,u,.0045))}}
/* shoulder pad with grooves */
function butt(p,u,y0,y1,w){A(p,bod([[u,y0],[u,y1],[u-.02,y1,.008],[u-.026,(y0+y1)/2,.05],[u-.02,y0,.008]],w,.006,{bs:2}),K.rb);for(let i=1;i<6;i++)A(p,bod(rr(u-.026,u-.012,y0+(y1-y0)*i/6-.003,y0+(y1-y0)*i/6+.003,.001),w*.82,.001),K.dk)}

/* ---------- gloved hands ---------- */
/* hands are built round a bar along y (a grip); angles go round that bar: 0 = right, 90 = front, 180 = left, 270 = back */
const HAND={
 grip:{palm:[-138,18],pr:[.031,.057],ph:[-.078,.02],R:.047,fing:[[-.006,.0128],[-.031,.0125],[-.055,.0112]],arc:[[6,.053],[48,.05],[92,.049],[132,.048],[150,.043]],
  thumb:[[-.032,.0,.034],[-.05,.022,.018],[-.054,.036,-.012],[-.048,.043,-.04]],index:[[.05,.022,-.012],[.048,.025,-.044],[.032,.021,-.068]],pad:[-42,-.026],wrist:[.03,-.064,.092]},
 grip4:{palm:[-138,18],pr:[.031,.057],ph:[-.078,.03],R:.047,fing:[[.019,.0128],[-.006,.0128],[-.031,.0125],[-.055,.0112]],arc:[[6,.053],[48,.05],[92,.049],[132,.048],[150,.043]],
  thumb:[[-.032,.0,.034],[-.05,.026,.018],[-.054,.042,-.012],[-.048,.05,-.036]],pad:[-42,-.022],wrist:[.03,-.064,.092]},
 knife:{palm:[-138,18],pr:[.022,.048],ph:[-.06,.03],R:.036,fing:[[.017,.012],[-.006,.012],[-.029,.0118],[-.05,.0108]],arc:[[6,.043],[48,.04],[92,.039],[132,.038],[152,.033]],
  thumb:[[-.026,.008,.03],[-.04,.03,.014],[-.042,.046,-.01],[-.036,.055,-.032]],pad:[-42,-.02],wrist:[.026,-.06,.085]},
 fist:{palm:[-138,24],pr:[.004,.047],ph:[-.06,.029],R:.03,fing:[[.017,.0128],[-.006,.0128],[-.029,.0125],[-.05,.0115]],arc:[[2,.043],[40,.043],[86,.039],[128,.034],[172,.024],[215,.014]],
  thumb:[[-.02,.02,.034],[-.043,.032,.012],[-.045,.024,-.018],[-.02,.012,-.049]],pad:[-42,-.02],wrist:[-.044,-.016,.082]},
 cup:{palm:[68,212],pr:[.046,.07],ph:[-.052,.058],R:.062,fing:[[-.034,.0128],[-.009,.0128],[.016,.0125],[.04,.0115]],arc:[[64,.068],[30,.065],[-4,.064],[-34,.062],[-52,.056]],
  thumb:[[-.06,-.034,-.03],[-.068,.0,-.016],[-.066,.034,-.008],[-.06,.062,-.004]],pad:[138,.0],wrist:[-.06,-.1,-.045]},
 support:{palm:[-75,35],pr:[.05,.074],ph:[-.1,-.006],R:.077,fing:[[-.022,.013],[-.046,.0128],[-.07,.0125],[-.092,.0112]],arc:[[35,.08],[70,.079],[110,.078],[145,.074],[160,.068]],
  thumb:[[.055,-.03,.035],[.07,.0,.012],[.066,.02,-.025],[.058,.03,-.055]],pad:[-20,-.05],wrist:[.03,-.12,.07]},
};
const HANDS=new Map(); /* the same glove is built once and shared by every weapon that uses it */
function hand(kind,s,trig){
 const key=kind+s+(trig?'|'+[trig.x,trig.y,trig.z].map(v=>v.toFixed(3)).join():''),old=HANDS.get(key),H=HAND[kind],g=new THREE.Group();
 if(old){for(const m of old.meshes)g.add(new THREE.Mesh(m.geometry,m.material));for(const m of g.children)m.renderOrder=-.8;const wr=new THREE.Object3D();wr.position.copy(old.w);g.add(wr);g.userData.wrist=wr;g.userData.dir=old.dir.clone();return g}
 const raw=new THREE.Group();g.add(raw);
 const P=(th,h,r)=>V(s*r*Math.cos(th*D2R),h,-r*Math.sin(th*D2R)),M=MT.glove;
 /* palm: a thick curved shell that wraps the bar */
 const[a0,a1]=H.palm,[ri,ro]=H.pr,[h0,h1]=H.ph,pts=[];
 for(let i=0;i<=10;i++){const t=(a0+(a1-a0)*i/10)*D2R;pts.push(new THREE.Vector2(s*ro*Math.cos(t),ro*Math.sin(t)))}
 for(let i=10;i>=0;i--){const t=(a0+(a1-a0)*i/10)*D2R;pts.push(new THREE.Vector2(s*ri*Math.cos(t),ri*Math.sin(t)))}
 const pg=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:h1-h0-.016,bevelEnabled:true,bevelThickness:.008,bevelSize:.007,bevelSegments:3,curveSegments:4});
 pg.translate(0,0,h0+.008);pg.rotateX(-Math.PI/2);A(raw,pg,M);
 /* fingers curl round the bar; the last one is a little shorter */
 const sph=r=>new THREE.SphereGeometry(r,10,8);
 H.fing.forEach(([h,r],i)=>{const k=i===H.fing.length-1?.86:1,pp=H.arc.map(([th,R],j)=>P(H.arc[0][0]+(th-H.arc[0][0])*(j?k:1),h,R));
  const c=new THREE.CatmullRomCurve3(pp);A(raw,new THREE.TubeGeometry(c,14,r,8),M);const e=pp[pp.length-1];A(raw,sph(r).translate(e.x,e.y,e.z),M);
  const kn=pp[1];A(raw,sph(r*1.08).translate(kn.x,kn.y,kn.z),M)});
 const chain=(list,r)=>{const pp=list.map(p=>V(s*p[0],p[1],p[2])),c=new THREE.CatmullRomCurve3(pp);A(raw,new THREE.TubeGeometry(c,12,r,8),M);const e=pp[pp.length-1];A(raw,sph(r).translate(e.x,e.y,e.z),M);return pp};
 chain(H.thumb,.0138);
 if(H.index){const pp=H.index.slice();if(trig)pp.push([trig.x*s,trig.y,trig.z]);chain(pp,.0125)}
 /* hard knuckle pad on the back of the hand, and the heel down to the wrist */
 const[pt,ph]=H.pad,pc=P(pt,ph,ro+.006),pad=new THREE.Mesh(sec(oct(.05,.062,.014),-.006,.007,.004),MT.pad);pad.position.copy(pc);pad.lookAt(pc.clone().add(P(pt,0,1).setY(0)));raw.add(pad);
 const pc2=P(pt,ph-.006,ro+.012),pad2=new THREE.Mesh(sec(oct(.034,.042,.01),-.004,.005,.003),MT.cuff);pad2.position.copy(pc2);pad2.lookAt(pc2.clone().add(P(pt,0,1).setY(0)));raw.add(pad2);
 const w=V(s*H.wrist[0],H.wrist[1],H.wrist[2]),pb=P(pt,(h0+h1)/2,ro-.01),mid=pb.clone().lerp(w,.5),heel=new THREE.Mesh(sph(1),M);
 heel.scale.set(.036,.032,pb.distanceTo(w)*.62);heel.position.copy(mid);heel.lookAt(w);raw.add(heel);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.036,.034,.05,14),MT.cuff);cuff.position.copy(w);cuff.quaternion.setFromUnitVectors(V(0,1,0),w.clone().sub(pb).normalize());raw.add(cuff);
 G.finish([raw],raw);HANDS.set(key,{meshes:raw.children.slice(),w:w.clone(),dir:w.clone().sub(pb).normalize()});const wr=new THREE.Object3D();wr.position.copy(w);g.add(wr);g.userData.wrist=wr;g.userData.dir=w.clone().sub(pb).normalize();return g}
/* forearm in a camo sleeve: drawn each frame from the wrist back to an elbow point off screen */
const ARM_G=new THREE.CylinderGeometry(.068,.046,1,16,1,true).translate(0,.5,0),CUFF_G=new THREE.CylinderGeometry(.05,.05,.04,16).translate(0,.04,0);
function forearm(){const g=new THREE.Group(),sl=new THREE.Mesh(ARM_G,MT.sleeve),cf=new THREE.Mesh(CUFF_G,MT.cuff);sl.position.y=.03;g.add(sl,cf);g.userData.sleeve=sl;return g}

/* ---------- model scaffolding ---------- */
function newModel(id){
 const root=new THREE.Group(),S=new THREE.Group();root.add(S);
 const M={id,root,S,parts:{},L:{},R:{},hip:[.22,-.21,-.5],muz:[0,0,-.8],port:null,casing:null,held:{}};
 /* a moving part: pivot given as [x,y,u]; build its pieces in gun coordinates */
 M.part=(name,pv,parent)=>{const o=new THREE.Group(),inner=new THREE.Group();const pp=parent?parent.parent.userData.pv:[0,0,0];o.userData.pv=pv;o.position.set(pv[0]-pp[0],pv[1]-pp[1],-pv[2]+pp[2]);inner.position.set(-pv[0],-pv[1],pv[2]);o.add(inner);(parent?parent.parent:root).add(o);
  o.userData.home={p:o.position.clone(),r:o.rotation.clone()};o.userData.inner=inner;M.parts[name]=o;return inner};
 M.pose=(x,y,u,rx=0,ry=0,rz=0)=>[x,y,-u,rx,ry,rz];
 return M}

/* ---------- crossbow bolt: orange nock, carbon shaft, white wrap, two red vanes and a white cock vane, steel three-blade head.
   Built along -z with the nock at u0 and the shaft centre at x,y. Two materials only (coloured plastic + steel), so each bolt is two draws. */
const tint=(g,c)=>{const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)col.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
function bolt(p,x,y,u0,spin=0){const P=[],S=[],put=(g,c)=>{P.push(tint(g,c))};
 put(lathe([[0,-.001],[.0056,-.001],[.0063,.003],[.0063,.013],[.0054,.017]],12),0xf08a1a);
 put(box(.0016,.004,.007,0,.0045,.0025),0x111214);
 put(tube(.0051,.0051,.016,.398,0,0,10),0x24272b);
 put(tube(.0055,.0055,.016,.112,0,0,10),0xe6e0d2);
 for(let i=0;i<3;i++){const v=ext([[.022,0],[.098,0],[.094,.005,.003],[.07,.0128,.006],[.04,.0152,.006],[.027,.009]],.0013,{b:0});v.translate(0,.0055,0);v.rotateZ(i*2.0944+spin);put(v,i?0xc0322a:0xeeeae0)}
 for(let i=0;i<3;i++){const c=tube(.0056,.0056,.112+i*.006,.114+i*.006,0,0,10);put(c,i===1?0xc0322a:0x24272b)}
 S.push(lathe([[.0051,.396],[.0062,.399],[.0062,.41],[.0057,.413],[.0054,.44],[.0034,.466],[0,.483]],12));
 for(let i=0;i<3;i++){const b=ext([[.412,0],[.47,0],[.467,.0014],[.436,.0158,.002],[.417,.0102]],.0011,{b:0});b.translate(0,.0048,0);b.rotateZ(i*2.0944+spin+1.0472);S.push(b)}
 for(const g of P){g.translate(x,y,-u0);A(p,g,MT.boltP)}for(const g of S){g.translate(x,y,-u0);A(p,g,MT.steel)}}

/* ---------- the guns ---------- */
const B={};
B.ar=M=>{const S=M.S;
 /* upper receiver: chamfered slab with a raised shoulder, forward assist and a real ejection port */
 A(S,sec([[-.036,-.03],[.036,-.03],[.036,.026],[.024,.05],[-.024,.05],[-.036,.026]],-.205,.19,.004),K.a);
 A(S,bod([[-.02,-.026],[.186,-.026],[.186,.018,.004],[.13,.018],[.115,.03,.004],[-.005,.03,.004],[-.02,.012]],.081,.004),K.a);
 A(S,bod(rr(-.004,.098,-.012,.024,.004),.003,0,{x:.0408}),K.dk);A(S,bod([[-.006,-.018],[.1,-.018],[.1,-.012],[-.006,-.012]],.007,.0015,{x:.041}),K.gd); /* open dust cover */
 A(S,bod([[-.028,-.004],[-.006,-.012],[-.006,.022],[-.028,.012]],.016,.003,{x:.036}),K.a); /* brass deflector */
 A(S,crossG(.0105,.034,.05,.012,-.062,.002,16),K.gm);A(S,crossG(.0075,.05,.056,.012,-.062,.001,16),K.st);
 A(S,sec(oct(.062,.012,.003,.046),-.232,-.19,.002),K.gd);both(sx=>A(S,sec(oct(.014,.018,.003,.044,sx*.03),-.236,-.214,.003),K.gd)); /* charging handle */
 /* lower receiver, flared magazine well, bolt catch, selector, pins */
 A(S,bod([[-.205,-.026],[.13,-.026],[.13,-.07,.006],[.018,-.07,.01],[-.012,-.068],[-.1,-.07],[-.172,-.066,.02],[-.205,-.048,.01]],.064,.005),K.a2);
 A(S,bod([[.016,-.04],[.128,-.04],[.134,-.104,.004],[.012,-.104,.004]],.068,.005),K.a2);A(S,bod([[.009,-.098],[.137,-.098],[.14,-.114,.004],[.006,-.114,.004]],.076,.005),K.a2);
 both(sx=>{for(let i=0;i<3;i++)A(S,bod([[.034+i*.03,-.05],[.046+i*.03,-.05],[.048+i*.03,-.09],[.036+i*.03,-.09]],.004,.0015,{x:sx*.0345}),K.a);pin(S,.0345,-.048,-.188);pin(S,.0345,-.044,.112)});
 A(S,bod([[-.004,-.034],[.01,-.034,.003],[.01,-.062,.004],[-.004,-.066,.003]],.007,.002,{x:-.0345}),K.gm);
 A(S,crossG(.0085,-.038,.038,-.038,-.108,.001,16),K.gm);both(sx=>A(S,bod([[-.112,-.034],[-.104,-.042],[-.078,-.036,.003],[-.082,-.029,.003]],.006,.0015,{x:sx*.0385}),K.st));
 tguard(S,-.098,.008,-.07,.044,K.a2);A(S,crossG(.006,.03,.04,-.05,.0,.001,12),K.gm);
 pgrip(S,-.13,-.07,.165,.28,.058);
 /* handguard: dark core seen through angled vents, bright cheek plates at the front */
 A(S,sec(oct(.056,.066,.012,0),.185,.55,.002),K.dk);A(S,cyl(.02,.2,.5,.004),K.gd);
 const hol=[];for(let i=0;i<4;i++)hol.push([[.232+i*.06,-.024,.004],[.264+i*.06,-.024,.004],[.28+i*.06,.008,.004],[.248+i*.06,.008,.004]]);
 both(sx=>{A(S,bod([[.188,-.034],[.53,-.034],[.556,-.012,.005],[.556,.022],[.188,.022]],.011,.003,{x:sx*.0365,holes:hol}),K.a);
  A(S,bod([[.476,-.03],[.527,-.03],[.551,-.01,.004],[.551,.018],[.51,.018]],.005,.002,{x:sx*.0432}),K.c);A(S,bod([[.2,.012],[.47,.012],[.476,.018],[.2,.018]],.004,.001,{x:sx*.0425}),K.c);
  for(const u of[.205,.458])screw(S,sx,.0422,-.02,u,.0055)});
 A(S,sec([[-.042,.018],[.042,.018],[.034,.044],[.024,.05],[-.024,.05],[-.034,.044]],.187,.556,.004),K.a);
 A(S,sec([[-.024,-.05],[.024,-.05],[.042,-.03],[-.042,-.03]],.187,.54,.004),K.a);A(S,sec(oct(.09,.094,.016,0),.18,.196,.004),K.gd);
 rail(S,-.19,.55,.048,.044);
 /* barrel, gas block, three-port muzzle brake with a real bore */
 A(S,turn([[0,.5],[.0165,.5],[.0165,.6],[.0135,.606],[.0135,.72],[0,.72]],.008),K.gd);A(S,sec(oct(.036,.044,.008,.014),.572,.6,.003),K.gm);
 bore(S,.0085,.021,.708,.808,.008,K.gm);for(let i=0;i<3;i++){both(sx=>A(S,bod([[.728+i*.024,-.006],[.738+i*.024,-.006],[.744+i*.024,.022],[.734+i*.024,.022]],.004,0,{x:sx*.0195}),K.dk))}A(S,pipe(.02,.0235,.706,.718,.008),K.c);
 vgrip(S,.4,-.05,.112,K.c);
 holo(S,.13,.02,.066);
 /* skeleton stock on a grooved buffer tube */
 A(S,cyl(.0215,-.36,-.2,.006),K.gd);for(let i=0;i<5;i++)A(S,pipe(.021,.0235,-.232-i*.022,-.222-i*.022,.006),K.gm);A(S,cyl(.03,-.214,-.202,.004),K.gm);
 A(S,bod([[-.292,.036,.01],[-.48,.042,.008],[-.488,-.108,.01],[-.452,-.114,.01],[-.372,-.05,.02],[-.292,-.03,.012]],.056,.008,{holes:[[[-.462,-.026,.008],[-.394,-.026,.01],[-.462,-.088,.008]]]}),K.c);
 A(S,bod([[-.3,.03],[-.45,.036],[-.45,.05,.008],[-.315,.046,.012]],.044,.007,{bs:2}),K.bk);both(sx=>{A(S,bod(rr(-.44,-.32,-.008,.014,.006),.006,.002,{x:sx*.028}),K.a2);screw(S,sx,.031,.003,-.425,.005);screw(S,sx,.031,.003,-.335,.005)});
 A(S,bod([[-.4,-.036],[-.36,-.03],[-.366,-.05,.006],[-.392,-.058,.006]],.024,.003),K.gd);butt(S,-.486,-.112,.046,.062);
 dec(S,'ar',-1,.0405,-.004,.108,.02);dec(S,'serial',-1,.032,-.056,-.03,.008);dec(S,'fire',-1,.0322,-.052,-.095,.006);dec(S,'chev',-1,.0425,-.012,.217,.011,MT.decO,1);dec(S,'cal',1,.0344,-.028,-.15,.009);
 const bolt=M.part('bolt',[0,0,0]);A(bolt,bod(rr(.0,.092,-.008,.02,.003),.004,.001,{x:.042}),K.st);A(bolt,bod(rr(.03,.036,-.008,.02,0),.002,0,{x:.0438}),K.dk);
 /* curved, ribbed magazine with a round window */
 const mag=M.part('mag',[0,-.1,.07]);A(mag,bod([[.022,-.086],[.12,-.086],[.123,-.15],[.137,-.23],[.156,-.306],[.068,-.318],[.052,-.24],[.038,-.16]],.05,.006),K.c);
 both(sx=>{for(let i=0;i<3;i++){const o=i*.026;A(mag,bod([[.05+o,-.124],[.06+o,-.124],[.063+o,-.17],[.08+o,-.25],[.096+o,-.294],[.085+o,-.296],[.069+o,-.25],[.053+o,-.17]],.004,.0015,{x:sx*.0255}),K.c)}});
 A(mag,bod([[.062,-.306],[.16,-.294],[.166,-.32,.006],[.058,-.334,.006]],.06,.005),K.bk);A(mag,bod([[.1,-.15],[.112,-.15],[.128,-.232],[.117,-.232]],.052,0),K.dk);for(let i=0;i<5;i++)A(mag,crossG(.0042,-.0265,.0265,-.158-i*.015,.1075+i*.0028,.001,10),K.br);
 M.trig=[0,-.086,-.045];M.R.home=M.pose(0,-.11,-.142,-.28);M.L.home=M.pose(0,-.1,.4,0);M.L.mag=M.pose(.0,-.26,.1,.05,0,0);
 M.muz=[0,.008,-.81];M.port=[.045,.014,.03];M.casing='rifle';M.reload='rifle';M.grip='grip';M.lgrip='grip4';M.hip=[.22,-.21,-.5];M.tilt=[-.05,.03,0,.12,.25,.5];
};
B.carbine=M=>{const S=M.S;
 /* one smooth shell from stock to muzzle over a dark chassis, glowing vents along the front */
 A(S,sec([[-.032,-.034],[.032,-.034],[.032,.04],[.022,.05],[-.022,.05],[-.032,.04]],-.2,.4,.003),K.a2);
 both(sx=>{A(S,bod([[-.205,-.026,.01],[.05,-.026],[.075,-.036,.01],[.385,-.03,.02],[.418,.004,.016],[.4,.04,.012],[.215,.052,.02],[.03,.052],[-.0,.046],[-.17,.056,.02],[-.215,.036,.01]],.014,.005,{x:sx*.0365,bs:2,
   holes:[0,1,2,3].map(i=>[[.186+i*.05,-.012,.004],[.216+i*.05,-.012,.004],[.228+i*.05,.02,.004],[.198+i*.05,.02,.004]])}),K.a);
  for(let i=0;i<4;i++)A(S,bod([[.182+i*.05,-.014],[.218+i*.05,-.014],[.23+i*.05,.022],[.194+i*.05,.022]],.002,0,{x:sx*.0335}),MT.teal);
  A(S,bod([[.06,-.034],[.15,-.03],[.168,.042],[.12,.05],[.1,.05]],.004,.0015,{x:sx*.0435}),K.a2);screw(S,sx,.0455,-.014,.112,.0055);screw(S,sx,.0455,.026,.128,.0055);screw(S,sx,.0435,-.008,-.188,.005)});
 A(S,sec([[-.024,.038],[.024,.038],[.018,.057],[-.018,.057]],-.19,.36,.004),K.a);A(S,sec([[-.022,-.05],[.022,-.05],[.034,-.03],[-.034,-.03]],.13,.39,.005),K.a2);
 A(S,bod([[-.004,-.028],[.13,-.028],[.13,-.06,.008],[.118,-.102,.004],[-.002,-.102,.004],[-.012,-.066,.01],[-.194,-.066,.02],[-.2,-.03]],.064,.005),K.a2);A(S,bod([[-.004,-.092],[.124,-.092],[.126,-.106,.004],[-.008,-.106,.004]],.072,.004),K.a2);
 A(S,bod(rr(-.062,.034,.006,.034,.005),.003,0,{x:.0432}),K.dk);A(S,bod([[-.068,-.0],[.04,-.0],[.04,.006],[-.068,.006]],.006,.0015,{x:.0435}),K.gd);
 tguard(S,-.095,.0,-.066,.042,K.a2);pgrip(S,-.13,-.066,.164,.25,.058);both(sx=>A(S,bod([[-.13,-.036],[-.122,-.046],[-.094,-.04,.003],[-.1,-.031,.003]],.006,.0015,{x:sx*.034}),K.c));
 A(S,cyl(.0165,.38,.55,.012),K.gd);A(S,pipe(.0155,.024,.396,.42,.012,0,.004),K.gm);bore(S,.0085,.0215,.53,.63,.012,K.gm);
 for(let k=0;k<4;k++)for(let i=0;i<2;i++)A(S,box(.007,.003,.026,0,.0205,.565+i*.036).rotateZ(k*Math.PI/2+.785).translate(0,.012,0),K.dk);A(S,pipe(.0205,.0232,.532,.54,.012),K.c);
 rail(S,-.17,.2,.055,.044);holo(S,.137,0,.073);
 /* open stock with a raised cheek */
 A(S,bod([[-.208,.046,.008],[-.33,.04,.03],[-.474,.044,.012],[-.488,-.12,.014],[-.43,-.126,.012],[-.31,-.06,.03],[-.208,-.044,.01]],.054,.008,{holes:[[[-.44,-.018,.012],[-.29,-.014,.014],[-.318,-.044,.014],[-.44,-.09,.014]]]}),K.a);
 A(S,bod([[-.34,.03],[-.455,.034],[-.455,.054,.01],[-.352,.05,.014]],.042,.007,{bs:2}),K.a2);both(sx=>{A(S,bod([[-.3,.024],[-.24,.026],[-.24,.032],[-.305,.03]],.003,.001,{x:sx*.0275}),K.c);screw(S,sx,.0272,.006,-.462,.005)});butt(S,-.484,-.122,.046,.06);
 dec(S,'carbine',-1,.0435,.012,-.09,.026,MT.decD);dec(S,'chev',-1,.0435,.01,.02,.014,MT.decD,1);dec(S,'serial',1,.0435,-.014,-.12,.008,MT.decD);dec(S,'tri',1,.0435,.022,-.1,.016,MT.decD);dec(S,'cal',-1,.032,-.052,.05,.01);
 const bolt=M.part('bolt',[0,0,0]);A(bolt,bod(rr(-.058,.03,.01,.031,.003),.004,.001,{x:.0442}),K.st);A(bolt,bod(rr(-.034,-.028,.01,.031,0),.002,0,{x:.0464}),K.dk);A(bolt,crossG(.007,-.058,-.04,.036,.09,.0015,14),K.gd);A(bolt,crossG(.0085,-.066,-.056,.036,.09,.002,14),K.c);
 const mag=M.part('mag',[0,-.098,.06]);A(mag,bod([[.01,-.088],[.108,-.088],[.127,-.285],[.034,-.288]],.048,.006),K.a2);
 both(sx=>{for(let i=0;i<4;i++)A(mag,bod([[.028+i*.0055,-.13-i*.036],[.1+i*.0035,-.128-i*.036],[.102+i*.0035,-.142-i*.036],[.0296+i*.0055,-.144-i*.036]],.004,.0015,{x:sx*.0245}),K.gd);A(mag,bod([[.088,-.116],[.094,-.116],[.108,-.264],[.102,-.264]],.003,0,{x:sx*.0262}),K.c)});A(mag,bod([[.028,-.28],[.131,-.277],[.134,-.3,.005],[.026,-.304,.005]],.058,.004),K.bk);
 M.trig=[0,-.084,-.04];M.R.home=M.pose(0,-.108,-.142,-.25);M.L.home=M.pose(0,.003,.3,-Math.PI/2);M.L.mag=M.pose(-.0,-.24,.08,-.1,0,0);
 M.muz=[0,.012,-.64];M.port=[.05,.022,.02];M.casing='rifle';M.reload='rifle';M.grip='grip';M.lgrip='cup';M.hip=[.22,-.21,-.5];M.tilt=[-.05,.03,0,.12,.25,.5];
};
B.smg=M=>{const S=M.S;
 A(S,sec([[-.033,-.035],[.033,-.035],[.033,.03],[.02,.05],[-.02,.05],[-.033,.03]],-.16,.205,.005),K.a);
 both(sx=>{A(S,bod([[-.12,-.03],[.19,-.03],[.2,-.01],[.16,.004],[-.06,.004],[-.1,.022],[-.14,.022],[-.14,-.018]],.006,.002,{x:sx*.034}),K.a2);for(let i=0;i<4;i++)slot(S,sx,.0368,-.013,.075+i*.028,.016,.009,.006);screw(S,sx,.037,-.012,-.105,.0055);screw(S,sx,.037,-.012,.038,.0055)});
 A(S,bod(rr(-.014,.058,.01,.03,.004),.003,0,{x:.0328}),K.dk);
 A(S,bod([[-.168,-.03,.006],[-.15,-.036],[-.15,.044],[-.172,.034,.008]],.062,.004),K.gd);
 /* perforated barrel shroud */
 A(S,sec(oct(.036,.042,.01,.003),.2,.32,.002),K.dk);const hl=[0,1,2,3].map(i=>[[.218+i*.03,-.012,.005],[.234+i*.03,-.012,.005],[.24+i*.03,.016,.005],[.224+i*.03,.016,.005]]);
 both(sx=>A(S,bod([[.2,-.026],[.335,-.026],[.342,-.016],[.342,.026],[.33,.034],[.2,.034]],.009,.003,{x:sx*.0235,holes:hl}),K.gd));A(S,sec([[-.027,.024],[.027,.024],[.02,.038],[-.02,.038]],.2,.34,.003),K.gd);A(S,sec([[-.02,-.032],[.02,-.032],[.027,-.02],[-.027,-.02]],.2,.34,.003),K.gd);
 bore(S,.007,.0165,.33,.374,.003,K.gm);A(S,pipe(.016,.0185,.342,.35,.003),K.c);
 rail(S,-.14,.2,.047,.042);holo(S,.128,0,.065);
 A(S,bod([[.024,-.03],[.116,-.03],[.116,-.07,.004],[.024,-.07,.004]],.056,.005),K.a);A(S,bod([[.018,-.064],[.122,-.064],[.124,-.076,.004],[.016,-.076,.004]],.062,.004),K.a2);
 tguard(S,-.07,.025,-.035,.042,K.a2);pgrip(S,-.1,-.035,.152,.24,.056);
 /* folding wire stock with a shaped butt */
 both(sx=>{A(S,cyl(.0065,-.425,-.16,-.005,sx*.022,.001,14),K.st);A(S,sec(oct(.016,.02,.003,-.005,sx*.022),-.186,-.158,.003),K.gd)});A(S,sec(oct(.052,.012,.003,-.005),-.31,-.29,.003),K.gd);
 A(S,bod([[-.415,.03,.008],[-.436,.034,.006],[-.438,-.088,.01],[-.414,-.07,.01]],.054,.004,{holes:[[[-.421,-.018,.003],[-.43,-.018,.003],[-.43,-.05,.003],[-.421,-.05,.003]]]}),K.gd);butt(S,-.434,-.09,.036,.06);
 vgrip(S,.27,-.03,.088,K.a2);
 dec(S,'smg',-1,.033,.0155,.075,.018,MT.decW);dec(S,'claw',-1,.033,.018,-.004,.02,MT.decD);dec(S,'serial',1,.033,.02,-.075,.008,MT.decD);dec(S,'caution',1,.033,.02,.118,.01,MT.decD);
 const bolt=M.part('bolt',[0,0,0]);A(bolt,bod(rr(-.012,.056,.012,.028,.003),.003,.001,{x:.034}),K.st);A(bolt,crossG(.006,-.05,-.03,.022,.11,.001,12),K.gd);A(bolt,crossG(.0095,-.066,-.048,.022,.11,.0025,16),K.c);
 const mag=M.part('mag',[0,-.035,.07]);A(mag,bod([[.036,-.03],[.104,-.03],[.104,-.268],[.036,-.268]],.04,.006),K.gd);both(sx=>{for(let i=0;i<5;i++)A(mag,bod(rr(.044,.092,-.108-i*.032,-.096-i*.032,.003),.004,.0015,{x:sx*.0205}),K.gm)});A(mag,bod([[.03,-.262],[.11,-.262],[.114,-.284,.005],[.028,-.284,.005]],.05,.004),K.a);
 M.trig=[0,-.05,-.02];M.R.home=M.pose(0,-.075,-.112,-.24);M.L.home=M.pose(0,-.07,.27,0);M.L.mag=M.pose(0,-.2,.07,0,0,0);
 M.muz=[0,.003,-.38];M.port=[.04,.02,.02];M.casing='pistol';M.reload='rifle';M.grip='grip';M.lgrip='grip4';M.hip=[.2,-.2,-.46];M.tilt=[-.05,.03,0,.12,.25,.5];
};
B.shotgun=M=>{const S=M.S;
 A(S,sec([[-.036,-.052],[.036,-.052],[.043,-.044],[.043,.022],[.03,.046],[-.03,.046],[-.043,.022],[-.043,-.044]],-.14,.165,.005),K.gd);A(S,bod([[-.172,-.03,.01],[-.13,-.05],[-.13,.044],[-.172,.03,.012]],.074,.008),K.gd);
 A(S,bod(rr(-.024,.068,-.01,.024,.005),.003,0,{x:.0422}),K.dk);A(S,bod(rr(-.018,.062,-.006,.02,.003),.002,.0005,{x:.0432}),K.st);A(S,box(.044,.004,.09,0,-.0525,.06),K.dk);
 both(sx=>{A(S,bod([[.1,-.044],[.16,-.044],[.16,.02],[.128,.02]],.004,.0015,{x:sx*.0435}),K.c);screw(S,sx,.0455,-.026,.144,.006);screw(S,sx,.0432,-.034,-.1,.006);screw(S,sx,.0432,-.034,-.02,.005)});
 /* barrel with a vented rib and heat shield, magazine tube, clamp */
 A(S,cyl(.0235,.15,.79,.025),K.gm);A(S,sec(oct(.014,.006,.0015,.056),.17,.78,.001),K.gd);for(let i=0;i<14;i++)A(S,box(.008,.008,.012,0,.0505,.185+i*.044),K.gd);
 const vent=[];for(let i=0;i<6;i++)vent.push(rr(.196+i*.043,.222+i*.043,.014,.036,.009));
 both(sx=>A(S,bod([[.17,.002],[.45,.002],[.46,.01],[.46,.042],[.45,.048],[.17,.048]],.006,.002,{x:sx*.0275,holes:vent}),K.gd));A(S,sec([[-.0295,.044],[.0295,.044],[.018,.054],[-.018,.054]],.17,.458,.002),K.gd);
 bore(S,.0165,.0285,.77,.812,.025,K.gd);for(let i=0;i<8;i++)A(S,box(.006,.004,.016,0,.028,.79).rotateZ(i*Math.PI/4).translate(0,.025,0),K.dk);A(S,sec(oct(.012,.012,.003,.063),.752,.768,.002),K.gd);A(S,new THREE.SphereGeometry(.0065,12,8).translate(0,.0705,-.76),MT.glow);
 A(S,cyl(.0205,.15,.715,-.03),K.gd);A(S,turn([[0,.71],[.023,.71],[.023,.735],[.017,.748],[0,.748]],-.03),K.gm);for(let i=0;i<10;i++)A(S,box(.003,.003,.02,0,.023,.7225).rotateZ(i*.6283).translate(0,-.03,0),K.gd);
 A(S,sec([[-.02,-.056],[.02,-.056],[.026,-.044],[.026,-.016],[.031,.01],[.031,.04],[.02,.052],[-.02,.052],[-.031,.04],[-.031,.01],[-.026,-.016],[-.026,-.044]],.664,.69,.003),K.gm);both(sx=>screw(S,sx,.0285,-.003,.677,.005));
 /* stained stock with a pistol-grip wrist, metal joint and side saddle of shells */
 A(S,bod([[-.15,.036],[-.21,.026,.03],[-.31,.02,.03],[-.51,.018,.01],[-.52,-.146,.012],[-.475,-.154,.014],[-.33,-.112,.03],[-.272,-.112,.02],[-.262,-.19,.02],[-.256,-.216,.014],[-.196,-.222,.014],[-.183,-.16,.03],[-.17,-.1,.02],[-.136,-.064,.02],[-.14,-.044]],.066,.014,{bs:3}),K.wd);
 both(sx=>{A(S,bod([[-.196,-.1,.006],[-.244,-.096,.006],[-.248,-.19,.008],[-.206,-.196,.008]],.004,.0015,{x:sx*.0325}),K.gr);A(S,bod([[-.152,.028],[-.19,.02,.01],[-.186,-.046,.01],[-.15,-.044]],.004,.0015,{x:sx*.0335}),K.gd);screw(S,sx,.0355,-.008,-.17,.006)});
 A(S,bod([[-.33,.014],[-.47,.012],[-.47,.03,.01],[-.342,.032,.014]],.046,.008,{bs:2}),K.bk);A(S,bod([[-.506,.02],[-.516,.02],[-.528,-.148],[-.518,-.148]],.069,.002),K.c);butt(S,-.52,-.15,.02,.068);
 tguard(S,-.11,-.02,-.05,.044,K.gd);A(S,crossG(.006,-.047,.047,-.03,-.118,.0015,14),K.c);
 A(S,bod(rr(-.108,.034,-.03,.004,.004),.008,.002,{x:-.0465}),K.bk);for(let i=0;i<4;i++){const u=-.085+i*.032,sh=(r,a,b,c,m)=>A(S,turn([[0,a],[r-c,a],[r,a+c],[r,b-c],[r-c,b],[0,b]],0,0,16).rotateX(Math.PI/2).translate(-.0625,-.005,-u),m);sh(.0118,-.034,.03,.002,K.rd);sh(.0124,.012,.036,.001,K.br)}
 A(S,bod(rr(-.106,.032,-.02,-.01,.002),.004,.001,{x:-.0755}),K.bk);
 rail(S,-.09,.1,.044,.042);holo(S,.122,.05,.062);
 dec(S,'shotgun',1,.0432,-.034,.05,.013);dec(S,'haz',-1,.0432,.017,.06,.01,MT.decO);dec(S,'serial',-1,.0432,-.04,.05,.007);
 const pump=M.part('pump',[0,-.033,.37]);A(pump,sec([[-.024,-.075],[.024,-.075],[.04,-.056],[.04,-.012],[.032,.002],[-.032,.002],[-.04,-.012],[-.04,-.056]],.268,.472,.008),K.wd);
 for(let i=0;i<6;i++)A(pump,sec([[-.026,-.0785],[.026,-.0785],[.0428,-.058],[.0428,-.016],[-.0428,-.016],[-.0428,-.058]],.292+i*.027,.308+i*.027,.003),K.a2);A(pump,sec([[-.025,-.077],[.025,-.077],[.042,-.057],[.042,-.01],[-.042,-.01],[-.042,-.057]],.456,.466,.002),K.c);both(sx=>A(pump,sec(oct(.005,.012,.001,-.022,sx*.03),.12,.28,.001),K.st));
 M.trig=[0,-.07,-.06];M.R.home=M.pose(0,-.105,-.18,-.32);M.L.home=M.pose(0,-.033,.37,-Math.PI/2);M.L.port=M.pose(-.01,-.1,.08,-1.2,0,.2);M.L.low=M.pose(-.1,-.42,.15,-1,0,.3);
 M.muz=[0,.025,-.81];M.port=[.05,.005,.03];M.casing='shell';M.reload='shells';M.grip='grip';M.lgrip='cup';M.hip=[.22,-.2,-.5];M.tilt=[-.04,.04,0,.12,.1,-.6];
 const sh=new THREE.Group();A(sh,cyl(.0115,-.025,.03,0,0,.002,16),K.rd);A(sh,cyl(.012,-.03,-.01,0,0,.001,16),K.br);M.held.shell=sh;M.heldAt={shell:[.0,.0,-.07]};
};
B.sniper=M=>{const S=M.S;
 /* action, heavy fluted barrel, big two-chamber brake */
 A(S,sec([[-.026,.004],[.026,.004],[.033,.018],[.033,.04],[.018,.056],[-.018,.056],[-.033,.04],[-.033,.018]],-.215,.19,.004),K.gd);A(S,bod(rr(-.05,.07,.024,.05,.006),.003,0,{x:.0325}),K.dk);A(S,cyl(.0285,-.26,-.2,.03),K.gm);
 A(S,turn([[0,.18],[.034,.18],[.034,.205],[.028,.215],[.027,.3],[.0215,.34],[.0195,.885],[0,.885]],.03),K.gd);for(let k=0;k<6;k++)A(S,sec(oct(.006,.004,.001,.0205),.37,.8,.001).rotateZ(k*Math.PI/3).translate(0,.03,0),K.dk);
 bore(S,.0105,.03,.87,1.004,.03,K.gm);for(let i=0;i<3;i++)both(sx=>A(S,bod([[.898+i*.034,.012],[.914+i*.034,.012],[.922+i*.034,.048],[.906+i*.034,.048]],.005,.001,{x:sx*.028}),K.dk));A(S,pipe(.029,.0325,.87,.88,.03),K.c);A(S,pipe(.019,.0255,.84,.868,.03),K.gd);
 /* thumbhole chassis: main shell, darker lower tray, vented fore-end */
 const hl=[0,1,2,3].map(i=>[[.225+i*.062,-.036,.005],[.262+i*.062,-.036,.005],[.274+i*.062,-.012,.005],[.237+i*.062,-.012,.005]]);
 A(S,sec(oct(.05,.05,.008,-.03),-.2,.5,.002),K.dk);
 both(sx=>{A(S,bod([[-.225,.004],[.2,.004],[.49,.0,.01],[.528,-.022,.01],[.528,-.04],[.49,-.064,.01],[.13,-.064],[.09,-.072],[-.06,-.072],[-.09,-.064],[-.225,-.062]],.013,.005,{x:sx*.031,holes:hl}),K.a);
  A(S,bod([[-.14,-.05],[.11,-.05],[.16,-.01],[-.12,-.01]],.004,.0015,{x:sx*.0385}),K.a2);screw(S,sx,.0405,-.03,.09,.006);screw(S,sx,.0405,-.03,-.09,.006);A(S,bod([[.468,-.05],[.5,-.05],[.52,-.036],[.52,-.024],[.485,-.006],[.468,-.006]],.004,.0015,{x:sx*.0375}),K.c)});
 A(S,sec([[-.03,-.004],[.03,-.004],[.024,.012],[-.024,.012]],.19,.505,.004),K.a);A(S,sec([[-.022,-.074],[.022,-.074],[.032,-.056],[-.032,-.056]],.12,.5,.005),K.a2);
 A(S,bod([[-.05,-.06],[.09,-.06],[.082,-.106,.006],[-.04,-.106,.006]],.066,.006),K.a2);
 rail(S,-.19,.18,.053,.046);scopeOn(S,.13,-.27,.26,.05,.0275,{base:.071,rings:[-.085,.1]});
 pgrip(S,-.12,-.066,.155,.22,.056);tguard(S,-.092,-.004,-.066,.042,K.gd);
 A(S,bod([[-.215,.002,.008],[-.26,-.004,.02],[-.36,.03,.03],[-.59,.038,.01],[-.602,-.136,.012],[-.545,-.146,.012],[-.33,-.09,.03],[-.215,-.062]],.056,.009,{holes:[[[-.535,-.03,.012],[-.36,-.02,.016],[-.33,-.05,.012],[-.36,-.066,.012],[-.535,-.1,.014]]]}),K.a);
 A(S,bod([[-.38,.036],[-.54,.036],[-.55,.074,.014],[-.4,.074,.018]],.046,.01,{bs:2}),K.bk);both(sx=>{A(S,crossG(.008,sx*.02,sx*.031,.026,-.47,.002,14),K.c);screw(S,sx,.028,.006,-.575,.005);A(S,bod([[-.45,.006],[-.57,.01],[-.57,.018],[-.44,.014]],.003,.001,{x:sx*.0285}),K.c)});butt(S,-.598,-.14,.046,.062);
 /* folded bipod */
 A(S,sec(oct(.052,.02,.005,-.08),.462,.51,.004),K.gd);both(sx=>{A(S,cyl(.0068,.3,.48,-.085,sx*.019,.001,14),K.gm);A(S,cyl(.0088,.36,.48,-.085,sx*.019,.001,14),K.gd);A(S,cyl(.0105,.282,.306,-.085,sx*.019,.003,14),K.rb)});
 dec(S,'sniper',-1,.0405,-.03,.0,.018);dec(S,'n7',-1,.028,.012,-.56,.02);dec(S,'serial',1,.0405,-.03,.0,.009);dec(S,'tri',1,.028,.012,-.55,.016);
 const bolt=M.part('bolt',[0,.03,-.1]);A(bolt,cyl(.0195,-.2,.1,.03,0,.002,18),K.st);for(let i=0;i<4;i++)A(bolt,sec(oct(.005,.004,.001,.0195),-.05,.09,.001).rotateZ(i*Math.PI/2+.4).translate(0,.03,0),K.dk);A(bolt,cyl(.024,-.27,-.225,.03,0,.004),K.gd);
 rod(bolt,V(.022,.03,.125),V(.074,-.004,.135),.0065,K.st,12);const kn=new THREE.SphereGeometry(.0185,18,12);kn.translate(.084,-.01,.137);A(bolt,kn,K.gd);A(bolt,crossG(.012,.018,.036,.028,-.125,.002,16),K.gd);
 const mag=M.part('mag',[0,-.1,.02]);A(mag,bod([[-.028,-.096],[.072,-.096],[.074,-.146],[-.028,-.146]],.048,.005),K.gd);A(mag,bod([[-.034,-.14],[.08,-.14],[.082,-.158,.005],[-.034,-.158,.005]],.056,.004),K.c);
 M.trig=[0,-.08,-.04];M.R.home=M.pose(0,-.105,-.132,-.22);M.R.bolt=M.pose(.1,-.01,-.15,.2,-.3,.9);
 M.L.home=M.pose(0,-.03,.32,-Math.PI/2);M.L.mag=M.pose(0,-.2,.02,0,0,0);
 M.muz=[0,.03,-1.01];M.port=[.04,.05,.02];M.casing='sniper';M.reload='bolt';M.grip='grip';M.lgrip='cup';M.hip=[.22,-.21,-.48];M.tilt=[-.05,.03,0,.12,.2,.45];
};
B.crossbow=M=>{const S=M.S;
 /* sculpted stock, darker keel plates, pale rail with a real groove */
 A(S,bod([[-.47,.03,.012],[-.33,.026,.03],[-.2,.036],[.06,.036],[.34,.032,.01],[.362,-.004,.012],[.3,-.022,.03],[.08,-.034,.02],[-.02,-.038],[-.09,-.04,.02],[-.2,-.066,.03],[-.3,-.112,.02],[-.462,-.122,.014]],.056,.009,{bs:2,holes:[[[-.405,-.01,.012],[-.25,-.004,.014],[-.226,-.034,.012],[-.29,-.066,.014],[-.405,-.086,.012]]]}),K.a);
 both(sx=>{A(S,bod([[-.13,.024],[.31,.022],[.33,.002,.006],[.29,-.01,.02],[.08,-.02,.02],[-.1,-.024]],.006,.002,{x:sx*.0285}),K.a2);for(let i=0;i<4;i++)slot(S,sx,.0318,.006,.15+i*.036,.022,.01,.007);screw(S,sx,.0315,.0,-.085,.0055);screw(S,sx,.0315,.002,.1,.0055);A(S,bod([[-.44,.01],[-.26,.014],[-.26,.02],[-.44,.017]],.003,.001,{x:sx*.0285}),K.c)});
 A(S,bod([[-.33,.02],[-.45,.022],[-.45,.044,.012],[-.345,.04,.016]],.042,.008,{bs:2}),K.bk);butt(S,-.468,-.118,.034,.06);
 pgrip(S,-.11,-.036,.155,.3,.054,{cap:K.c});tguard(S,-.08,.01,-.036,.04,K.gd);
 A(S,sec([[-.024,.032],[.024,.032],[.024,.05],[.02,.0545],[.0062,.0545],[.004,.05],[-.004,.05],[-.0062,.0545],[-.02,.0545],[-.024,.05]],-.06,.42,.002),K.c);
 A(S,sec([[-.026,.03],[.026,.03],[.03,.05],[.024,.0635],[.0085,.0635],[.0085,.056],[-.0085,.056],[-.0085,.0635],[-.024,.0635],[-.03,.05]],.0,.075,.003),K.gd); /* string latch block */
 both(sx=>{A(S,crossG(.0055,sx*.026,sx*.033,.046,.036,.001,12),K.st)});
 /* front riser with a foot stirrup */
 A(S,sec([[-.03,-.014],[.03,-.014],[.037,.004],[.037,.052],[.026,.064],[.009,.064],[.009,.054],[-.009,.054],[-.009,.064],[-.026,.064],[-.037,.052],[-.037,.004]],.34,.452,.005),K.gm);both(sx=>{A(S,bod([[.35,.004],[.44,.004],[.44,.022],[.36,.022]],.004,.0015,{x:sx*.0375}),K.c);screw(S,sx,.0375,.037,.432,.006)});
 A(S,plan([[-.044,.445,.006],[-.044,.52,.024],[.044,.52,.024],[.044,.445,.006]],.01,.0,.003,{holes:[[[-.034,.452],[-.034,.51,.018],[.034,.51,.018],[.034,.452]]]}),K.gd);
 scopeOn(S,.12,-.09,.15,.038,.0215,{base:.058,rings:[-.03,.09]});
 /* limbs: layered, tapering, with cam wheels at the tips (string points stay where they were) */
 for(const s of[-1,1]){const L=M.part(s>0?'limbR':'limbL',[s*.035,.04,.4]);
  const c=new THREE.CatmullRomCurve3([V(s*.03,.4,0),V(s*.13,.412,0),V(s*.23,.385,0),V(s*.312,.318,0)]),N=12,strip=(w0,w1,t0,t1,off=0)=>{const a=[],b=[];for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,p=c.getPoint(t),d=c.getTangent(t),w=w0+(w1-w0)*i/N;a.push([p.x-d.y*(w+off)*s,p.y+d.x*(w+off)*s]);b.push([p.x+d.y*(w-off)*s,p.y-d.x*(w-off)*s])}const q=a.concat(b.reverse());return s>0?q:q.reverse()};
  A(L,plan(strip(.013,.006,0,.97),.034,.023,.003),K.gd);A(L,plan(strip(.006,.004,.05,.9,.0125),.026,.027,.002),K.a);
  A(L,plan(strip(.017,.0145,0,.24),.042,.019,.003),K.gm);for(const t of[.07,.17]){const p=c.getPoint(t);A(L,cyl(.006,-.0635,-.0165,0,0,.001,12).rotateX(-Math.PI/2).translate(p.x,0,-p.y),K.st)}
  const wh=(r,a,b,m)=>A(L,cyl(r,-b,-a,0,0,.0015,26).rotateX(-Math.PI/2).translate(s*.31,0,-.32),m);wh(.025,.028,.034,K.c);wh(.025,.046,.052,K.c);wh(.02,.034,.046,K.gd);wh(.007,.022,.058,K.st)}
 const arrow=M.part('arrow',[0,.062,.06]);bolt(arrow,0,.062,.06);
 /* side quiver on the left: two clamps on arms from the stock, three bolts nose forward with their vanes turned to nest */
 const QX=[-.098,-.104,-.098],QY=[.03,-.004,-.038],QU=-.1;
 for(const u of[.045,.27]){A(S,sec(oct(.074,.012,.003,-.004,-.066),u-.009,u+.009,.002),K.gm);A(S,sec(oct(.026,.106,.006,-.004,-.101),u-.013,u+.013,.003),K.rb);A(S,sec(oct(.006,.034,.002,-.004,-.0335),u-.026,u+.026,.002),K.gm);
  for(let i=0;i<3;i++)A(S,box(.03,.004,.03,-.101,QY[i]+.0125,u),K.gd)}
 for(const k of[-1,1])screw(S,-1,.037,-.004,.045+k*.016,.0045);
 bolt(M.part('qb0',[QX[0],QY[0],.15]),QX[0],QY[0],QU,0);const ql=M.part('qlow',[QX[1],QY[1],.15]);bolt(ql,QX[1],QY[1],QU,.5);bolt(ql,QX[2],QY[2],QU,1.05);
 M.quiver={x:QX[0],y:QY[0],u:QU};
 /* left hand closes into a fist round the string and the bolt while reloading; HB = where the fist holds the bolt (from the nock) */
 M.fist=true;const HB=.215;M.HB=HB;
 const hb=new THREE.Group();bolt(hb,0,.062,.06);M.fistBolt=hb;
 M.trig=[0,-.052,-.035];M.R.home=M.pose(0,-.072,-.122,-.3);M.L.home=M.pose(0,.0,.2,-Math.PI/2);
 M.muz=[0,.062,-.5];M.port=null;M.casing=null;M.reload='bow';M.grip='grip';M.lgrip='cup';M.hip=[.22,-.2,-.48];M.tilt=[0,-.02,0,-.08,0,.05];
 M.string=true;
};
B.gl=M=>{const S=M.S;
 /* rear housing and a top strap over a big six-shot drum */
 A(S,sec([[-.03,-.05],[.03,-.05],[.042,-.03],[.042,.052],[.028,.08],[-.028,.08],[-.042,.052],[-.042,-.03]],-.19,-.066,.007),K.a);A(S,bod([[-.225,-.01,.012],[-.185,-.04],[-.185,.07],[-.225,.046,.014]],.062,.008),K.a2);
 both(sx=>{A(S,bod([[-.165,-.02,.004],[-.09,-.02,.004],[-.09,.03,.004],[-.165,.03,.004]],.005,.002,{x:sx*.0425}),K.a2);screw(S,sx,.0425,.048,-.09,.006);screw(S,sx,.0425,-.034,-.165,.005)});
 A(S,sec([[-.024,.068],[.024,.068],[.03,.076],[.024,.088],[-.024,.088],[-.03,.076]],-.17,.13,.004),K.a2);A(S,cyl(.0115,-.066,.1,-.005),K.st);
 /* front plate and barrel in a vented jacket */
 A(S,sec([[-.036,-.078],[.036,-.078],[.052,-.056],[.052,.062],[.034,.092],[-.034,.092],[-.052,.062],[-.052,-.056]],.1,.132,.006),K.a);both(sx=>{screw(S,sx,.052,-.04,.116,.006);screw(S,sx,.052,.046,.116,.006)});
 A(S,cyl(.0365,.125,.49,.04,0,.002,28),K.gd);A(S,pipe(.034,.045,.13,.17,.04,0,.005,28),K.gm);
 const vh=[0,1,2,3].map(i=>[[.2+i*.05,.024,.007],[.228+i*.05,.024,.007],[.24+i*.05,.056,.007],[.212+i*.05,.056,.007]]);
 both(sx=>A(S,bod([[.178,.012],[.415,.012],[.43,.024],[.43,.056],[.415,.068],[.178,.068]],.009,.0035,{x:sx*.0405,holes:vh}),K.a));A(S,sec([[-.043,.062],[.043,.062],[.028,.084],[-.028,.084]],.178,.43,.005),K.a);A(S,sec([[-.026,-.004],[.026,-.004],[.043,.016],[-.043,.016]],.178,.43,.005),K.a2);
 bore(S,.031,.049,.43,.52,.04,K.gd);A(S,pipe(.044,.052,.452,.468,.04,0,.002,28),K.c);for(let i=0;i<10;i++)A(S,box(.008,.004,.024,0,.049,.497).rotateZ(i*.6283).translate(0,.04,0),K.gm);
 rail(S,-.09,.13,.084,.044);holo(S,.166,.02,.102);A(S,sec([[-.008,.084],[.008,.084],[.004,.108],[-.004,.108]],.4,.414,.002),K.gd);
 pgrip(S,-.14,-.045,.155,.28,.058);tguard(S,-.11,-.02,-.047,.04,K.a2);
 /* sliding wire stock */
 both(sx=>{A(S,cyl(.0072,-.425,-.2,.024,sx*.02,.001,14),K.st)});A(S,cyl(.0072,-.425,-.2,-.022,0,.001,14),K.st);A(S,bod([[-.41,.05,.01],[-.432,.052,.006],[-.434,-.094,.01],[-.41,-.05,.02]],.054,.005),K.a2);butt(S,-.43,-.096,.054,.064);
 vgrip(S,.32,-.006,.116,K.bk);
 dec(S,'gl',-1,.045,.014,-.1275,.0125,MT.decW);dec(S,'haz',1,.045,.012,-.128,.012,MT.decO);dec(S,'tri',1,.045,-.008,-.128,.014,MT.decO);
 const D=-.005,drum=M.part('drum',[0,D,.017]);
 A(drum,turn([[0,-.062],[.066,-.062],[.075,-.054],[.075,-.044],[.071,-.04],[.071,.076],[.075,.08],[.075,.09],[.068,.097],[0,.097]],D,0,36),K.gm);
 for(let k=0;k<6;k++){const a=k*Math.PI/3,x=Math.sin(a)*.045,y=D+Math.cos(a)*.045,b=a+Math.PI/6;
  A(drum,pipe(.0195,.0225,.088,.101,y,x,.001,20),K.st);A(drum,disc(.0195,x,y,.0985,false,18),K.dk);A(drum,turn([[0,.09],[.016,.09],[.013,.0995],[.005,.103],[0,.103]],y,x,16),K.c);
  A(drum,disc(.021,x,y,-.0635,true,18),K.br);A(drum,disc(.007,x,y,-.0638,true,12),K.st);
  A(drum,sec(oct(.024,.008,.003,.0705),-.03,.066,.003).rotateZ(-b).translate(0,D,0),K.dk);A(drum,sec(oct(.03,.01,.003,.0685),-.026,.062,.003).rotateZ(-a).translate(0,D,0),K.gd)}
 M.trig=[0,-.068,-.065];M.R.home=M.pose(0,-.085,-.152,-.28);M.L.home=M.pose(0,-.05,.32,0);M.L.drum=M.pose(-.06,-.04,-.1,-1.3,0,.5);M.L.low=M.pose(-.12,-.42,.0,-1,0,.4);
 M.muz=[0,.04,-.53];M.port=null;M.casing=null;M.reload='drum';M.grip='grip';M.lgrip='grip4';M.hip=[.22,-.2,-.48];M.tilt=[-.06,.03,0,.18,.2,.55];
 const gr=new THREE.Group();A(gr,cyl(.0185,-.02,.03,0,0,.002,20),K.br);A(gr,turn([[0,.03],[.0185,.03],[.0185,.042],[.012,.06],[0,.066]],0,0,20),K.c);M.held.gren=gr;M.heldAt={gren:[0,0,-.07]};
};
/* the shared pistol frame: dust cover with rail, rounded trigger guard, contoured grip with stippled sides */
function pframe(S,m,gm,o={}){
 A(S,bod([[-.112,-.03],[-.1,.002],[.17,.002],[.172,-.018,.006],[.16,-.03],[.075,-.032],[-.02,-.034]],.05,.005),m);
 for(let i=0;i<3;i++)A(S,bod(rr(.092+i*.024,.104+i*.024,-.037,-.028,.002),.036,.002),m);
 A(S,bod([[-.014,-.024],[-.096,-.024],[-.13,-.012,.006],[-.137,-.024,.006],[-.112,-.052,.02],[-.128,-.11,.04],[-.158,-.2,.012],[-.152,-.212,.008],[-.08,-.216,.01],[-.07,-.19,.012],[-.064,-.16,.014],[-.05,-.128,.014],[-.046,-.1,.012],[-.031,-.07,.014]],.05,.012,{bs:3}),m);
 both(sx=>{A(S,bod([[-.05,-.066,.008],[-.106,-.062,.008],[-.144,-.192,.01],[-.084,-.196,.01]],.005,.002,{x:sx*.0245}),gm);A(S,bod([[-.09,-.012],[-.05,-.014],[-.05,-.006,.002],[-.09,-.004,.002]],.006,.0015,{x:sx*.0262}),K.gd);screw(S,sx,.0255,-.016,.03,.004);screw(S,sx,.0265,-.128,-.098,.005)});
 A(S,bod(rr(-.002,.022,-.012,-.004,.002),.006,.0015,{x:-.0262}),K.gd);
 tguard(S,-.03,.062,-.03,.046,m,.016,.004);A(S,bod([[.056,-.036],[.063,-.036],[.071,-.07,.006],[.062,-.072,.004]],.018,.002),m)}
B.pistol=M=>{const S=M.S;pframe(S,K.bk,K.gr);A(S,cyl(.0125,-.03,.17,.023),K.st);
 const sl=M.part('slide',[0,.025,0]);
 A(sl,sec([[-.026,.003],[.026,.003],[.029,.008],[.029,.034],[.018,.05],[-.018,.05],[-.029,.034],[-.029,.008]],-.108,.172,.005),K.a);
 /* front corner cuts, serrations front and back, chamber window with a steel barrel hood */
 both(sx=>{for(let i=0;i<6;i++)A(sl,bod([[-.098+i*.0098,.008],[-.0935+i*.0098,.008],[-.0885+i*.0098,.036],[-.093+i*.0098,.036]],.003,0,{x:sx*.0282}),K.dk);for(let i=0;i<4;i++)A(sl,bod([[.116+i*.0098,.008],[.1205+i*.0098,.008],[.1255+i*.0098,.034],[.121+i*.0098,.034]],.003,0,{x:sx*.0282}),K.dk);
  A(sl,bod([[-.034,.0055],[.108,.0055],[.108,.0105],[-.034,.0105]],.003,.001,{x:sx*.0288}),K.a2)});
 A(sl,bod(rr(.032,.078,.018,.045,.003),.004,.001,{x:.0275}),K.st);A(sl,sec([[-.004,.0485],[.0185,.0485],[.0278,.036],[.0278,.044],[.0195,.0515],[-.004,.0515]],.032,.078,.0008),K.st);
 A(sl,pipe(.0135,.0165,.168,.1745,.023),K.gd);A(sl,pipe(.0078,.0125,.16,.18,.023),K.st);A(sl,disc(.0085,0,.023,.173,false,14),K.dk);A(sl,cyl(.005,.16,.174,.0085,0,.001,12),K.gd);
 A(sl,sec(oct(.007,.012,.002,.0555),.15,.162,.002),K.gd);A(sl,disc(.0022,0,.057,.1495,true,10),MT.glow);A(sl,bod([[-.1,.048],[-.08,.048],[-.082,.062],[-.095,.062]],.036,.002),K.gd);both(sx=>A(sl,disc(.0022,sx*.009,.057,-.1005,true,10),MT.glow));
 miniDot(sl,.1,-.02,.05);
 dec(sl,'pistol',-1,.029,.0245,.05,.012);dec(sl,'serial',1,.029,.0145,.0,.007);dec(S,'serial2',-1,.025,-.022,.12,.0055);
 const mag=M.part('mag',[0,-.03,-.06]);A(mag,bod([[-.03,-.04],[-.05,-.04],[-.142,-.204],[-.09,-.204]],.034,.003),K.gd);A(mag,bod([[-.152,-.206],[-.082,-.21],[-.074,-.224,.006],[-.152,-.224,.006]],.05,.005),K.a);
 M.trig=[0,-.045,.005];M.R.home=M.pose(0,-.07,-.068,-.3);M.L.home=M.pose(-.006,-.07,-.068,-.3);M.L.mag=M.pose(-.03,-.28,-.09,-.2,0,0);M.L.low=M.pose(-.1,-.45,-.1,-.5,0,.4);M.L.slide=M.pose(-.01,.09,-.06,.6,0,-1.1);
 M.muz=[0,.023,-.19];M.port=[.03,.06,.04];M.casing='pistol';M.reload='pistol';M.grip='grip';M.lgrip='support';M.hip=[.17,-.165,-.42];M.tilt=[-.03,.03,0,.1,.3,.4];M.slideLock=true;
};
B.spray=M=>{const S=M.S;pframe(S,K.a,K.ga);both(sx=>A(S,bod([[.0,-.026],[.15,-.026],[.16,-.016],[.0,-.016]],.004,.0015,{x:sx*.0255}),K.a2));
 A(S,cyl(.0125,-.03,.19,.023),K.st);
 const sl=M.part('slide',[0,.025,0]);A(sl,sec([[-.026,.003],[.026,.003],[.029,.008],[.029,.036],[.02,.05],[-.02,.05],[-.029,.036],[-.029,.008]],-.108,.172,.005),K.gd);
 both(sx=>{for(let i=0;i<5;i++)A(sl,bod([[-.099+i*.011,.007],[-.093+i*.011,.007],[-.088+i*.011,.038],[-.094+i*.011,.038]],.005,.0015,{x:sx*.0285}),K.gm);for(let i=0;i<3;i++)A(sl,bod([[.078+i*.024,.014,.003],[.094+i*.024,.014,.003],[.1+i*.024,.034,.003],[.084+i*.024,.034,.003]],.002,0,{x:sx*.0285}),K.st)});
 A(sl,bod(rr(.02,.066,.02,.046,.003),.004,.001,{x:.0275}),K.st);
 /* long ported compensator */
 A(S,sec([[-.024,-.006],[.024,-.006],[.031,.004],[.031,.04],[.02,.055],[-.02,.055],[-.031,.04],[-.031,.004]],.174,.256,.005),K.a);both(sx=>{for(let i=0;i<3;i++)slot(S,sx,.0315,.026,.192+i*.021,.012,.022,.006)});for(let i=0;i<3;i++)A(S,box(.026,.002,.009,0,.0552,.194+i*.021),K.dk);
 A(S,pipe(.009,.0165,.25,.262,.023),K.gm);A(S,disc(.0095,0,.023,.256,false,16),K.dk);A(S,bod([[.17,-.006],[.25,-.006],[.236,-.03,.008],[.17,-.03]],.044,.005),K.a);
 /* sight bridge fixed to the frame so the slide can move under it */
 both(sx=>A(S,bod([[.0,-.02],[.034,-.02],[.034,.052],[.03,.062],[-.0,.062]],.006,.002,{x:sx*.0345}),K.gm));A(S,sec(oct(.076,.008,.003,.058),-.004,.042,.002),K.gm);both(sx=>screw(S,sx,.0375,-.008,.017,.005));miniDot(S,.105,-.04,.061,{});
 A(S,bod(rr(-.092,-.05,-.022,.0,.004),.012,.003,{x:-.03}),K.gd);A(S,crossG(.0065,-.041,-.034,-.011,-.06,.0015,14),K.c);
 dec(S,'spray',-1,.031,.0035,.215,.008,MT.decD);dec(S,'chev',-1,.0275,-.021,.075,.008,MT.decW,1);dec(S,'star',1,.031,.0035,.215,.01,MT.decD);
 const mag=M.part('mag',[0,-.03,-.06]);A(mag,bod([[-.03,-.04],[-.055,-.04],[-.18,-.3],[-.13,-.3]],.036,.004),K.gd);both(sx=>{for(let i=0;i<3;i++)A(mag,crossG(.004,sx*.017,sx*.0188,-.232-i*.02,-.122-i*.0088,.0005,10),K.br)});A(mag,bod([[-.188,-.296],[-.122,-.302],[-.12,-.32,.006],[-.192,-.32,.006]],.05,.005),K.c);
 M.trig=[0,-.045,.005];M.R.home=M.pose(0,-.07,-.068,-.3);M.L.home=M.pose(-.006,-.07,-.068,-.3);M.L.mag=M.pose(-.03,-.33,-.12,-.2,0,0);M.L.low=M.pose(-.1,-.5,-.1,-.5,0,.4);M.L.slide=M.pose(-.01,.09,-.06,.6,0,-1.1);
 M.muz=[0,.023,-.26];M.port=[.03,.06,.05];M.casing='pistol';M.reload='pistol';M.grip='grip';M.lgrip='support';M.hip=[.17,-.165,-.42];M.tilt=[-.03,.03,0,.1,.3,.4];
};
B.revolver=M=>{const S=M.S;
 /* open frame: the cylinder sits in a real window under the top strap */
 A(S,bod([[-.09,-.036,.01],[-.06,-.058],[.066,-.058,.008],[.112,-.036,.01],[.112,.054,.006],[-.066,.06,.006],[-.096,.034,.02]],.05,.007,{holes:[[[-.057,-.05,.005],[.057,-.05,.005],[.057,.0465,.005],[-.057,.0465,.005]]]}),K.a);
 both(sx=>{A(S,bod([[-.088,-.024],[-.062,-.046],[-.062,.036],[-.086,.028]],.004,.0015,{x:sx*.0255}),K.a2);screw(S,sx,.0275,-.034,-.071,.005);screw(S,sx,.0255,-.05,.052,.0045);screw(S,sx,.0255,.044,.092,.0045)});A(S,bod([[-.09,.0],[-.066,.0],[-.068,.022,.004],[-.086,.02,.004]],.008,.0025,{x:-.029}),K.gd);
 A(S,sec([[-.012,.054],[.012,.054],[.009,.0625],[.003,.0625],[.002,.0585],[-.002,.0585],[-.003,.0625],[-.009,.0625]],-.07,.11,.001),K.gd);
 /* heavy barrel: full underlug, vented rib, ramp front sight */
 A(S,sec([[-.012,-.034],[.012,-.034],[.02,-.024],[.022,.024],[.014,.043],[-.014,.043],[-.022,.024],[-.02,-.024]],.106,.325,.005),K.a);both(sx=>{A(S,bod([[.12,-.017],[.3,-.017],[.312,-.007],[.12,-.007]],.003,.001,{x:sx*.0205}),K.a2)});
 A(S,bod([[.106,.04],[.33,.04],[.33,.054],[.106,.058]],.013,.0025,{holes:[0,1,2,3].map(i=>rr(.128+i*.047,.16+i*.047,.0435,.0505,.003))}),K.a);A(S,bod([[.27,.05],[.322,.05],[.316,.074,.003],[.306,.074]],.007,.0015),K.gd);A(S,bod([[.296,.063],[.306,.0725],[.303,.0755],[.292,.0655]],.0055,0),MT.dot);
 A(S,pipe(.0105,.017,.318,.334,.022),K.gd);A(S,disc(.0112,0,.022,.327,false,18),K.dk);A(S,cyl(.0065,.05,.2,-.026,0,.001,14),K.st);
 /* carved grip with a steel spine and brass medallion */
 A(S,bod([[-.05,-.03],[-.112,-.022,.012],[-.128,-.05,.02],[-.134,-.1,.05],[-.172,-.186,.02],[-.17,-.212,.018],[-.115,-.222,.016],[-.092,-.19,.03],[-.086,-.13,.03],[-.07,-.08,.02]],.034,.004),K.a);
 both(sx=>{A(S,bod([[-.058,-.04,.008],[-.108,-.034,.01],[-.124,-.062,.02],[-.13,-.108,.05],[-.164,-.188,.02],[-.16,-.206,.012],[-.118,-.214,.012],[-.098,-.186,.03],[-.09,-.13,.03],[-.075,-.084,.02]],.017,.008,{x:sx*.0225,bs:3}),K.wd);A(S,crossG(.0085,sx*.029,sx*.0322,-.09,-.106,.001,20),K.c);dec(S,'star',sx,.0322,-.09,-.106,.011,MT.decD);A(S,bod([[-.115,-.12],[-.128,-.12],[-.148,-.184],[-.124,-.19]],.004,.001,{x:sx*.0302}),K.gr)});
 tguard(S,-.05,.034,-.05,.04,K.a,.014,-.012);
 const crane=M.part('crane',[-.022,-.04,0]);A(crane,sec(oct(.012,.016,.003,-.044,-.012),.045,.072,.002),K.a2);A(crane,cyl(.01,.044,.07,-.003,0,.001,14),K.a2);
 const cy=M.part('cyl',[0,-.003,0],crane);
 A(cy,turn([[0,-.049],[.042,-.049],[.0445,-.0465],[.0445,.04],[.04,.05],[0,.05]],-.003,0,36),K.a);A(cy,cyl(.012,-.0535,-.047,-.003),K.gd);
 for(let k=0;k<6;k++){const a=k*Math.PI/3,x=Math.sin(a)*.0285,y=-.003+Math.cos(a)*.0285,b=a+Math.PI/6;
  A(cy,sec(oct(.0135,.008,.0035,.0432),-.012,.052,.0035).rotateZ(-b).translate(0,-.003,0),K.gd);A(cy,box(.007,.002,.012,0,.0445,-.034).rotateZ(-b).translate(0,-.003,0),K.dk);
  A(cy,disc(.0112,x,y,-.0505,true,18),K.br);A(cy,pipe(.0085,.0112,-.0515,-.049,y,x,.0004,18),K.br);A(cy,disc(.0038,x,y,-.0508,true,10),K.st);A(cy,pipe(.0092,.0108,.046,.0505,y,x,.0004,18),K.a2);A(cy,disc(.0094,x,y,.0503,false,16),K.dk);A(cy,turn([[0,.04],[.008,.04],[.005,.0506],[0,.052]],y,x,12),K.br)}
 const ham=M.part('hammer',[0,.02,-.075]);A(ham,bod([[-.07,.005],[-.078,.05,.005],[-.092,.062],[-.112,.072,.004],[-.118,.064,.004],[-.1,.048,.008],[-.092,.005]],.014,.003),K.gd);for(let i=0;i<3;i++)A(ham,box(.0145,.002,.003,0,.0695-i*.0012,-.102-i*.005),K.dk);
 dec(S,'revolver',-1,.0222,.008,.212,.0115,MT.decD);dec(S,'revolver',1,.0222,.008,.212,.0115,MT.decD);
 M.trig=[0,-.055,-.01];M.R.home=M.pose(0,-.072,-.1,-.36);M.L.home=M.pose(-.006,-.072,-.1,-.36);M.L.fan=M.pose(-.03,.11,-.1,1.4,0,-1.4);M.L.fan2=M.pose(.02,.06,-.13,1.3,0,-1.5);
 M.L.low=M.pose(-.12,-.45,.0,-.5,0,.4);M.L.load=M.pose(-.12,-.06,-.14,-.2,.3,.6);
 M.muz=[0,.022,-.34];M.port=null;M.casing=null;M.reload='revolver';M.grip='grip';M.lgrip='support';M.hip=[.2,-.185,-.44];M.tilt=[0,0,0,0,0,0];
 const ld=new THREE.Group();A(ld,cyl(.034,-.04,-.015,0,0,.003,24),K.gd);A(ld,cyl(.014,-.06,-.04,0,0,.002,16),K.c);for(let k=0;k<6;k++){const b=k*Math.PI/3;A(ld,cyl(.0095,-.015,.022,Math.cos(b)*.0285,Math.sin(b)*.0285,.001,12),K.br)}M.held.loader=ld;M.heldAt={loader:[.0,.0,-.06]};
};
B.flare=M=>{const S=M.S;
 /* chunky break-open signal launcher: rounded receiver, fat ribbed barrel, big bore */
 A(S,bod([[-.088,-.004,.014],[-.07,-.038],[.076,-.038,.006],[.076,.02],[.05,.056,.01],[-.04,.056,.016],[-.088,.03,.014]],.064,.01,{bs:2}),K.a);
 A(S,bod([[-.05,.044],[.05,.044],[.046,.066,.006],[-.036,.066,.008]],.044,.005),K.gd);both(sx=>{A(S,bod([[-.036,.068],[-.018,.068],[-.022,.082,.003],[-.034,.082,.003]],.01,.002,{x:sx*.013}),K.gd);A(S,disc(.0024,sx*.013,.076,-.0365,true,10),MT.glow);
  A(S,bod([[-.066,-.022,.004],[.058,-.022,.004],[.058,.012,.004],[-.066,.016,.006]],.005,.002,{x:sx*.0325}),K.a2);screw(S,sx,.035,-.012,-.05,.0055);screw(S,sx,.035,-.012,.036,.005)});
 A(S,crossG(.0125,-.04,.04,-.02,.07,.003,18),K.st);both(sx=>{const h=new THREE.CircleGeometry(.006,6);h.rotateY(sx*Math.PI/2);h.translate(sx*.0404,-.02,-.07);A(S,h,K.dk)});
 A(S,bod([[-.022,-.026],[-.086,-.026],[-.1,-.04,.01],[-.11,-.09,.04],[-.144,-.196,.02],[-.134,-.214,.014],[-.066,-.222,.014],[-.056,-.19,.02],[-.048,-.14,.03],[-.034,-.08,.02]],.056,.013,{bs:3}),K.bk);
 both(sx=>{A(S,bod([[-.042,-.07,.01],[-.092,-.066,.01],[-.128,-.186,.012],[-.072,-.196,.012]],.006,.002,{x:sx*.0275}),K.gr);dec(S,'star',sx,.0305,-.125,-.082,.022,MT.decO)});A(S,bod([[-.144,-.198],[-.056,-.21],[-.056,-.226,.006],[-.146,-.216,.006]],.06,.005),K.a);
 A(S,new THREE.TorusGeometry(.014,.0038,10,22).rotateY(Math.PI/2).translate(0,-.232,.104),K.st);
 tguard(S,-.04,.06,-.036,.05,K.gd,.02,.014);A(S,bod(rr(-.016,.02,.014,.036,.005),.012,.003,{x:-.037}),K.gd);for(let i=0;i<3;i++)A(S,bod(rr(-.01+i*.009,-.006+i*.009,.017,.033,0),.003,0,{x:-.0432}),K.dk);
 const br=M.part('brl',[0,-.02,.07]);
 A(br,turn([[.031,.08],[.031,.07],[.05,.07],[.053,.074],[.053,.098],[.047,.104],[.047,.262],[.05,.268],[.056,.3],[.0605,.306],[.0605,.326],[.057,.331],[.04,.331],[.036,.322],[.034,.29],[0,.29]],.014,0,32),K.a);
 A(br,pipe(.055,.0625,.306,.322,.014,0,.002,32),K.c);A(br,disc(.0355,0,.014,.2935,false,24),K.dk);for(const u of[.12,.142,.164])A(br,pipe(.046,.0515,u,u+.013,.014,0,.003,32),K.gd);
 for(let i=0;i<3;i++)for(let k=0;k<8;k++)A(br,bod(rr(.194+i*.022,.206+i*.022,-.004,.004,.003),.002,0,{x:.0468}).rotateZ((k+.5)*Math.PI/4).translate(0,.014,0),K.dk);
 A(br,sec([[-.011,.054],[.011,.054],[.008,.073],[-.008,.073]],.078,.262,.003),K.gd);for(let i=0;i<8;i++)A(br,box(.013,.002,.008,0,.0732,.095+i*.02),K.dk);A(br,bod([[.268,.066],[.3,.07],[.3,.096,.003],[.292,.096]],.008,.002),K.gd);A(br,disc(.0032,0,.09,.285,true,10),MT.glow);A(br,sec(oct(.034,.03,.006,-.028),.072,.128,.004),K.gd);
 A(br,disc(.031,0,.014,.078,true,24),K.dk);A(br,ring(.0225,.03,0,.014,.0725,24),K.br);A(br,disc(.0225,0,.014,.0728,true,24),K.rd);A(br,disc(.006,0,.014,.0725,true,14),K.br);
 const ham=M.part('hammer',[0,.038,-.05]);A(ham,bod([[-.046,.032],[-.062,.07,.006],[-.078,.08],[-.1,.09,.004],[-.106,.08,.005],[-.088,.064,.01],[-.074,.032]],.016,.003),K.gd);A(ham,bod([[-.084,.078],[-.104,.0885],[-.106,.084],[-.086,.073]],.024,.002),K.st);
 dec(S,'flare',-1,.035,-.003,.01,.017);dec(S,'caution',1,.035,-.003,.005,.013);
 M.trig=[0,-.055,.02];M.R.home=M.pose(0,-.075,-.075,-.36);M.L.home=M.pose(-.006,-.075,-.075,-.36);M.L.low=M.pose(-.12,-.45,-.05,-.5,0,.4);M.L.breech=M.pose(-.04,-.03,.02,-1.3,.2,.5);
 M.muz=[0,.014,-.34];M.port=null;M.casing=null;M.reload='flare';M.grip='grip';M.lgrip='support';M.hip=[.19,-.18,-.44];M.tilt=[-.02,.05,0,.25,.2,.3];
 const c=new THREE.Group();A(c,cyl(.028,-.02,.054,0,0,.003,22),K.rd);A(c,cyl(.032,-.028,-.012,0,0,.002,22),K.br);A(c,pipe(.027,.0285,.02,.03,0,0,.0005,22),K.c);M.held.flare=c;M.heldAt={flare:[0,0,-.07]};
};
B.daggers=M=>{
 for(const s of[1,-1]){const k=M.part(s>0?'kR':'kL',[s*.16,-.06,.05]),x=s*.16,y=-.06,at=(pts,t,b,o)=>bod(pts,t,b,o).translate(x,y,0);
  A(k,cyl(.0115,-.024,.076,y,x,.001,16),K.gd);for(let i=0;i<9;i++)A(k,turn([[.0105,-.0052],[.0128,-.0034],[.0138,0],[.0128,.0034],[.0105,.0052]],y,x,16).translate(0,0,.018-i*.0102),K.a);
  A(k,new THREE.TorusGeometry(.017,.0042,12,26).rotateY(Math.PI/2).translate(x,y,.043),K.st);A(k,cyl(.0095,-.03,-.02,y,x,.002,14),K.gm);
  /* winged guard, then a broad blade ground to a fine edge with a dark flat, cut-outs and a glowing line */
  A(k,at([[.07,-.026,.004],[.08,-.03,.004],[.09,-.012,.006],[.094,0],[.09,.012,.006],[.08,.03,.004],[.07,.026,.004]],.017,.004),K.gm);both(q=>A(k,crossG(.004,.0075,.0098,q*.016,.08,.0008,12).translate(x,y,0),K.a));
  const bl=[[.088,-.013],[.108,-.013,.006],[.128,-.021,.012],[.2,-.0185,.05],[.302,0],[.2,.0185,.05],[.128,.021,.012],[.108,.013,.006],[.088,.013]];
  A(k,at(bl,.0078,.0038,{holes:[[[.128,-.004,.003],[.15,-.004,.003],[.15,.004,.003],[.128,.004,.003]]]}),K.bl);A(k,at([[.094,-.0085],[.16,-.011,.02],[.22,-.0075,.02],[.258,0],[.22,.0075,.02],[.16,.011,.02],[.094,.0085]],.0084,.0004,{holes:[[[.127,-.005,.003],[.151,-.005,.003],[.151,.005,.003],[.127,.005,.003]]]}),K.gm);
  A(k,at([[.158,-.0014],[.244,-.0008],[.244,.0008],[.158,.0014]],.0092,0),MT.eglow);A(k,at([[.098,-.0014],[.12,-.0014],[.12,.0014],[.098,.0014]],.0092,0),MT.eglow)}
 M.R.home=M.pose(.16,-.06,.0,-Math.PI/2,0,0);M.L.home=M.pose(-.16,-.06,.0,-Math.PI/2,0,0);
 M.muz=[0,0,-.3];M.port=null;M.casing=null;M.reload='knives';M.grip='knife';M.lgrip='knife';M.hip=[.0,-.2,-.44];M.tilt=[0,0,0,0,0,0];
};
/* Wildcat: compact boxy SMG, yellow upper with black lower, long magazine in front of the grip, stubby barrel */
B.wildcat=M=>{const S=M.S;
 A(S,sec([[-.034,-.014],[.034,-.014],[.037,-.006],[.037,.034],[.022,.058],[-.022,.058],[-.037,.034],[-.037,-.006]],-.168,.2,.007),K.a);A(S,sec([[-.03,-.008],[.03,-.008],[.032,.036],[.018,.052],[-.018,.052],[-.032,.036]],.195,.222,.005),K.gd);
 both(sx=>{A(S,bod([[-.15,-.01],[-.02,-.01],[.012,.014,.006],[.17,.014],[.17,.022],[-.03,.022,.006],[-.06,.0],[-.15,.0]],.005,.002,{x:sx*.0365}),K.a2);for(let i=0;i<5;i++)slot(S,sx,.0378,.001,.055+i*.026,.017,.0095,.007);screw(S,sx,.0375,.024,-.14,.006);A(S,bod([[.182,-.01],[.198,-.008],[.198,.03],[.182,.034]],.004,.0015,{x:sx*.0365}),K.c)});
 A(S,bod(rr(-.006,.068,.024,.044,.004),.004,0,{x:.0345}),K.dk);A(S,bod([[-.01,.018],[.072,.018],[.072,.024],[-.01,.024]],.005,.0015,{x:.037}),K.gd);
 A(S,bod([[-.164,-.01],[.172,-.01],[.172,-.05,.01],[.156,-.066,.008],[-.1,-.068,.01],[-.164,-.042,.014]],.062,.006),K.a2);A(S,bod([[.046,-.05],[.146,-.05],[.138,-.128,.004],[.054,-.128,.004]],.064,.006),K.a2);A(S,bod([[.046,-.12],[.146,-.12],[.146,-.136,.004],[.046,-.136,.004]],.071,.005),K.gd);
 both(sx=>{for(let i=0;i<3;i++)A(S,bod([[.064+i*.024,-.062],[.076+i*.024,-.062],[.074+i*.022,-.112],[.064+i*.022,-.112]],.004,.0015,{x:sx*.0325}),K.gd);pin(S,.033,-.032,-.13);pin(S,.033,-.032,.02);A(S,bod([[-.086,-.03],[-.078,-.042],[-.05,-.036,.003],[-.056,-.026,.003]],.006,.0015,{x:sx*.0325}),K.c)});
 pgrip(S,-.075,-.062,.155,.22,.058);tguard(S,-.05,.04,-.064,.044,K.a2);
 A(S,cyl(.021,.2,.262,.022),K.gm);for(let i=0;i<3;i++)A(S,pipe(.02,.0245,.228+i*.014,.236+i*.014,.022,0,.002),K.gd);bore(S,.0085,.0205,.262,.345,.022,K.gd);for(let k=0;k<6;k++)A(S,box(.005,.003,.03,0,.0198,.315).rotateZ(k*Math.PI/3).translate(0,.022,0),K.dk);A(S,pipe(.0195,.0225,.27,.28,.022),K.c);
 both(sx=>A(S,bod([[.17,.05],[.196,.05],[.19,.092,.003],[.182,.092,.003]],.005,.0015,{x:sx*.012}),K.gd));A(S,box(.004,.02,.004,0,.074,.186),MT.dot);
 A(S,bod([[-.168,.04],[-.246,.032,.01],[-.25,-.05,.014],[-.2,-.04,.02],[-.168,-.036]],.054,.008,{holes:[[[-.224,.01,.006],[-.186,.012,.006],[-.186,-.018,.006],[-.224,-.026,.006]]]}),K.a2);butt(S,-.244,-.054,.036,.062);both(sx=>screw(S,sx,.027,.022,-.2,.005));
 rail(S,-.14,.165,.055,.044);holo(S,.137,.01,.073);
 dec(S,'wildcat',-1,.037,.0325,-.02,.016,MT.decD);dec(S,'claw',1,.037,.0315,-.09,.018,MT.decD);dec(S,'serial',1,.031,-.054,-.09,.007);dec(S,'haz',-1,.0355,-.128,.096,.008,MT.decO);
 const bolt=M.part('bolt',[0,0,0]);A(bolt,bod(rr(-.004,.066,.026,.042,.003),.004,.001,{x:.0352}),K.st);A(bolt,bod(rr(.026,.056,.034,.046,.003),.012,.003,{x:-.041}),K.gd);A(bolt,bod(rr(.03,.05,.03,.05,.005),.014,.004,{x:-.053}),K.c);
 const mag=M.part('mag',[0,-.062,.095]);A(mag,bod([[.062,-.118],[.13,-.118],[.125,-.354],[.067,-.354]],.046,.006),K.gd);both(sx=>{for(let i=0;i<6;i++)A(mag,bod(rr(.074,.118,-.162-i*.032,-.15-i*.032,.004),.003,0,{x:sx*.0225}),i<5?K.br:K.dk)});A(mag,bod([[.057,-.348],[.135,-.348],[.138,-.374,.006],[.054,-.374,.006]],.058,.005),K.a);
 M.trig=[0,-.08,.0];M.R.home=M.pose(0,-.1,-.08,-.22);M.L.home=M.pose(0,-.13,.096,.05);M.L.mag=M.pose(0,-.27,.096,.05,0,0);
 M.muz=[0,.022,-.36];M.port=[.04,.03,.04];M.casing='pistol';M.reload='rifle';M.grip='grip';M.lgrip='grip4';M.hip=[.18,-.19,-.46];M.tilt=[-.05,.03,0,.12,.25,.5];
};
/* Energy Pistols: two sleek white pistols with a glowing core between split rails; one in each hand, firing in turn */
B.energy=M=>{
 for(const s of[1,-1]){const X=s*.15,k=M.part(s>0?'pR':'pL',[X,-.06,-.02]),E=MT.eglow,b=(p,t,c,o={})=>bod(p,t,c,Object.assign({},o,{x:X+(o.x||0)}));
  A(k,b([[-.108,-.026],[-.1,.006],[.15,.006],[.162,-.01,.008],[.14,-.03],[.075,-.032],[-.02,-.034]],.046,.005),K.a2);
  A(k,b([[-.014,-.026],[-.094,-.026],[-.128,-.012,.006],[-.134,-.026,.006],[-.112,-.056,.02],[-.124,-.11,.04],[-.15,-.196,.012],[-.144,-.208,.008],[-.076,-.212,.01],[-.066,-.18,.02],[-.046,-.11,.02],[-.031,-.07,.014]],.048,.012,{bs:3}),K.bk);
  A(k,b([[-.03,-.028],[.064,-.028],[.07,-.076,.014],[-.032,-.076,.01]],.015,.003,{holes:[[[-.023,-.034],[.057,-.034],[.061,-.069,.009],[-.026,-.069,.006]]]}),K.a2);A(k,b([[-.001,-.03],[.01,-.03],[.012,-.064,.003],[.005,-.066,.003]],.008,.002),K.st);
  /* split upper: white shells left and right of a glowing core */
  A(k,sec(oct(.03,.03,.006,.03,X),-.09,.17,.002),K.gd);A(k,sec(oct(.0312,.008,.001,.03,X),-.07,.15,0),E);
  both(sx=>{A(k,b([[-.112,.006],[.15,.006],[.176,.016,.006],[.146,.0235],[-.07,.0235],[-.086,.03],[-.07,.0365],[.146,.0365],[.17,.044,.004],[.142,.056],[-.08,.058,.012],[-.118,.04,.012]],.014,.004,{x:sx*.021}),K.a);
   A(k,b([[-.106,.014,.004],[-.09,.014,.004],[-.086,.03],[-.096,.046,.004],[-.108,.038,.004]],.004,.0015,{x:sx*.0275}),K.a2);A(k,b([[-.046,-.07,.008],[-.104,-.066,.008],[-.138,-.188,.01],[-.08,-.192,.01]],.005,.002,{x:sx*.0235}),K.gr);A(k,b([[-.084,-.018],[-.03,-.018],[-.022,-.008],[-.078,-.006]],.003,0,{x:sx*.0232}),E);
   A(k,b([[.06,-.022],[.13,-.022],[.146,-.012],[.146,-.006],[.06,-.006]],.004,.0015,{x:sx*.0235}),K.a);A(k,b([[.106,.047],[.146,.046],[.152,.043],[.112,.042]],.002,0,{x:sx*.0282}),K.gd)});
  A(k,sec([[X-.0165,.05],[X+.0165,.05],[X+.011,.0635],[X-.011,.0635]],-.09,.126,.004),K.a);for(let i=0;i<4;i++)A(k,box(.018,.002,.007,X,.0638,-.066+i*.014),K.dk);A(k,box(.006,.002,.1,X,.0638,.05),E);
  /* emitter: ring coils round a bright lens */
  A(k,turn([[.017,.2],[.0265,.2],[.03,.196],[.03,.182],[.026,.178],[.026,.164],[.02,.158],[0,.158]],.03,X,28),K.gd);A(k,pipe(.0285,.0318,.184,.192,.03,X,.001,28),E);A(k,disc(.0175,X,.03,.19,false,22),E);for(let i=0;i<3;i++)A(k,sec(oct(.008,.01,.002,.03),.168,.207,.002).rotateZ(i*2.0944).translate(X,.03,0),K.a);
  A(k,b([[-.15,-.2],[-.076,-.206],[-.074,-.218,.004],[-.152,-.214,.004]],.052,.004),K.a);A(k,b([[-.13,-.203],[-.095,-.206],[-.095,-.211],[-.13,-.209]],.0535,0),E);
  dec(k,'energy',-1,-X+.028,.0125,.05,.0085,MT.decD);dec(k,'energy',1,X+.028,.0125,.05,.0085,MT.decD)}
 M.R.home=M.pose(.15,-.07,-.068,-.3);M.L.home=M.pose(-.15,-.07,-.068,-.3);M.trig=[.15,-.045,.005];
 M.dual=['pR','pL'];M.flashC=0x7ff3ff;
 M.muz=[.15,.03,-.215];M.port=null;M.casing=null;M.reload='none';M.grip='grip';M.lgrip='grip';M.hip=[0,-.15,-.42];M.tilt=[0,0,0,0,0,0];
};
/* ---------- build every viewmodel, replacing the old block ones ---------- */
const STAR=canvasTex(128,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.18,'rgba(255,220,140,.95)');g.addColorStop(.45,'rgba(255,150,50,.35)');g.addColorStop(1,'rgba(255,120,30,0)');
 c.fillStyle=g;c.fillRect(0,0,s,s);c.translate(s/2,s/2);for(let i=0;i<8;i++){c.rotate(Math.PI/4);const w=i%2?.05:.09;const gg=c.createLinearGradient(0,0,s/2,0);gg.addColorStop(0,'rgba(255,240,200,.95)');gg.addColorStop(1,'rgba(255,140,40,0)');c.fillStyle=gg;c.beginPath();c.moveTo(0,-s*w);c.lineTo(s/2*(i%2?.7:1),0);c.lineTo(0,s*w);c.fill()}});
const FLAME=canvasTex(128,(c,s)=>{const g=c.createLinearGradient(0,0,s,0);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.35,'rgba(255,190,90,.85)');g.addColorStop(1,'rgba(255,110,20,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,s*.3);c.quadraticCurveTo(s*.55,s*.12,s,s/2);c.quadraticCurveTo(s*.55,s*.88,0,s*.7);c.fill()});
G.FLAME=FLAME;
G.models={};
/* viewmodel space: the guns are drawn as if with a narrower field of view than the world (less stretching at wide FOV).
   Only x and y are scaled, so the sight stays exactly on the screen centre when aiming. */
const VSP=G.space=new THREE.Object3D();camera.add(VSP);G.vfov=56;
G.fitSpace=()=>{const k=Math.tan(camera.fov*D2R/2)/Math.tan(G.vfov*D2R/2);VSP.scale.set(k,k,1)};
G.bake=bake;
function build(w){
 const M=newModel(w.id);B[w.id](M);
 paintK(w.id,M.root);for(const k in M.held)paintK(w.id,M.held[k]);
 const gr=[M.S];for(const k in M.parts)gr.push(M.parts[k].userData.inner);G.finish(gr,M.root);
 /* hands */
 const rTrig=M.trig?(()=>{const h=M.R.home,mx=new THREE.Matrix4().compose(V(h[0],h[1],h[2]),new THREE.Quaternion().setFromEuler(new THREE.Euler(h[3],h[4],h[5])),V(1,1,1)).invert();return V(M.trig[0],M.trig[1],M.trig[2]).applyMatrix4(mx)})():null;
 const rh=hand(M.grip,1,M.grip==='grip'?rTrig:null),lh=hand(M.lgrip,M.lgrip==='cup'?1:-1,M.dual?rTrig:null);
 M.root.add(rh,lh);M.rh=rh;M.lh=lh;
 for(const k in M.held){const h=M.held[k];G.finish([h],h);const a=M.heldAt[k];h.position.set(a[0],a[1],a[2]);h.visible=false;lh.add(h)}
 if(M.fist){const f=hand('knife',-1);f.visible=false;M.root.add(f);M.lh2=f;G.finish([M.fistBolt],M.fistBolt);f.add(M.fistBolt)}
 M.arms=[{hand:rh,fa:forearm(),el:[.26,-.36,-.1]},{hand:lh,fa:forearm(),el:[-.16,-.38,-.4]}];if(M.dual)M.arms[1].el=[-.26,-.36,-.1];for(const a of M.arms)M.root.add(a.fa);
 /* crossbow string: two thin cords from the limb tips to the nock */
 if(M.string){M.cords=[0,1].map(()=>{const me=new THREE.Mesh(new THREE.CylinderGeometry(.0028,.0028,1,5).translate(0,.5,0),MT.string);M.root.add(me);return me})}
 /* muzzle flash: the old sprite stays (weapons.js reads its position), plus two flame cards along the barrel */
 const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:STAR,color:0xffd9a0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));fl.scale.setScalar(.3);if(M.flashC)fl.material.color.setHex(M.flashC);fl.position.set(M.muz[0],M.muz[1],M.muz[2]-.02);fl.visible=false;M.root.add(fl);M.root.userData.flash=fl;
 const fg=new THREE.Group();fg.position.copy(fl.position);fg.visible=false;const fm=new THREE.MeshBasicMaterial({map:FLAME,color:M.flashC||0xffd090,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,side:THREE.DoubleSide});
 for(const r of[0,Math.PI/2]){const p=new THREE.Mesh(new THREE.PlaneGeometry(.26,.09).translate(.13,0,0),fm);p.rotation.set(r,Math.PI/2,0);fg.add(p)}M.root.add(fg);M.flameG=fg;
 if(M.port){M.portO=new THREE.Object3D();M.portO.position.set(M.port[0],M.port[1],-M.port[2]);M.root.add(M.portO)}
 M.root.traverse(o=>{o.castShadow=o.receiveShadow=false;o.frustumCulled=false});
 M.root.scale.setScalar(.62);M.root.visible=false;M.size=M.size||.62;
 const old=VM[w.id];if(old){camera.remove(old);old.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry!==BOXG&&o.geometry!==CYL)o.geometry.dispose()})}
 VSP.add(M.root);VM[w.id]=M.root;G.models[w.id]=M;
}
for(const w of WEAPONS){if(!B[w.id])continue;try{build(w)}catch(e){console.error('gun model',w.id,e)}}
G.bake=bake;
/* building blocks for js/arsenal.js (melee and utility models share the same hands, sleeves and paint) */
G.H={hand,forearm,box,disc,A,bake,sm,V,D2R,MT,K,km,DEC,bod,sec,plan,turn,cyl,pipe,oct,rr,crossG,screw,slot,dec,both,edge};
/* Low graphics (phones): the same guns with cheaper per-vertex lighting */
const LOWM=new Map();
function lowMat(m){if(!m.isMeshStandardMaterial)return m;if(m.userData.fin){if(!LOWM.has(m))LOWM.set(m,G.finishLow(m));return LOWM.get(m)}if(!LOWM.has(m)){const c=m.color.clone();if(m.metalness>.5)c.multiplyScalar(1.25);
 LOWM.set(m,new THREE.MeshLambertMaterial({color:c,map:m.map,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,side:m.side,vertexColors:m.vertexColors}))}return LOWM.get(m)}
G.setLow=low=>{if(G.low===low)return;G.low=low;for(const id in G.models)G.models[id].root.traverse(o=>{if(!o.isMesh)return;if(!o.userData.hiMat)o.userData.hiMat=o.material;o.material=low?lowMat(o.userData.hiMat):o.userData.hiMat})};
const _aqG=applyQuality;applyQuality=function(){_aqG();try{G.setLow(SETTINGS.gfx==='low')}catch(e){console.error(e)}};
G.setLow(SETTINGS.gfx==='low');
/* put both hands in their resting grip (the animation code moves them from here) */
G.home=M=>{const set=(h,p)=>{h.position.set(p[0],p[1],p[2]);h.rotation.set(p[3],p[4],p[5])};set(M.rh,M.R.home);set(M.lh,M.L.home)};
for(const k in G.models)G.home(G.models[k]);
})();
