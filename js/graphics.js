/* Sarhad Siege · graphics quality: Low, Medium, High, Epic, Ultra.
   Looks only. Nothing here changes hitboxes, damage, movement or AI:
   collision boxes stay in world.js, and every extra mesh added here is decoration that bullets and players ignore. */
'use strict';
const GFX_LEVELS=['low','medium','high','epic','ultra'];
const GFX={
 low:   {pr:.8,  shadow:0,   soft:0,ext:0, tex:0,   pbr:0,env:0,post:0,fogK:.85,clouds:0,grass:0,   rocks:0, hills:0},
 medium:{pr:1,   shadow:1024,soft:0,ext:40,tex:256, pbr:1,env:0,post:0,fogK:1,  clouds:0,grass:450, rocks:12,hills:1,lam:1}, /* lam: light worked out per corner, much cheaper for weaker PCs */
 high:  {pr:1.25,shadow:2048,soft:1,ext:38,tex:512, pbr:1,env:1,post:0,fogK:1.15,clouds:1,grass:1200,rocks:24,hills:1},
 epic:  {pr:1.45,shadow:2048,soft:1,ext:36,tex:1024,pbr:1,env:1,post:1,fogK:1.3, clouds:1,grass:2200,rocks:32,hills:1},
 ultra: {pr:1.85,shadow:3072,soft:1,ext:42,tex:1024,pbr:1,env:1,post:2,fogK:1.5, clouds:1,grass:3400,rocks:44,hills:1},
};
/* first run (or the old 4-step setting): phones start on Low, computers on High */
if(!GFX[SETTINGS.gfx]){const q=SETTINGS.q;SETTINGS.gfx=q===.6?'low':q===2?'ultra':q===1.5?'high':COARSE?'low':'high';delete SETTINGS.shadow;saveSettings()}
const gq=()=>GFX[SETTINGS.gfx]||GFX.medium;

/* ---------- procedural textures (seamless, made in code, no downloads) ---------- */
function gRand(seed){let s=seed>>>0||1;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
/* adds one layer of smooth noise to o; the sideways steps are the same on every row, so they are worked out once */
function vnoise(N,cells,rnd,o,amp){const g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=rnd();
 const k=cells/N,C0=new Int32Array(N),SX=new Float32Array(N),row=new Float32Array(cells+1);
 for(let x=0;x<N;x++){const fx=x*k,ix=fx|0,tx=fx-ix;C0[x]=ix;SX[x]=tx*tx*(3-2*tx)}
 for(let y=0,i=0;y<N;y++){const fy=y*k,iy=fy|0,ty=fy-iy,sy=ty*ty*(3-2*ty),a=(iy%cells)*cells,b=((iy+1)%cells)*cells;
  for(let c=0;c<cells;c++)row[c]=(g[a+c]+(g[b+c]-g[a+c])*sy)*amp;row[cells]=row[0];
  for(let x=0;x<N;x++,i++){const c=C0[x],v=row[c];o[i]+=v+(row[c+1]-v)*SX[x]}}}
function fbm(N,base,oct,seed,pers=.5){const rnd=gRand(seed),o=new Float32Array(N*N);let amp=1,tot=0;
 for(let i=0;i<oct;i++){const c=base<<i;if(c>N)break;vnoise(N,c,rnd,o,amp);tot+=amp;amp*=pers}
 const q=1/tot;for(let j=0;j<o.length;j++)o[j]*=q;return o}
function texAniso(){const mx=renderer.capabilities.getMaxAnisotropy();return Math.min(mx,SETTINGS.gfx==='ultra'?16:SETTINGS.gfx==='epic'?12:SETTINGS.gfx==='high'?8:4)}
function texFrom(N,fill){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N);fill(im.data);x.putImageData(im,0,0);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=texAniso();return t}
function albedoTex(N,a){return texFrom(N,d=>{for(let i=0;i<N*N;i++){const v=clamp(a[i],0,1)*255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}})}
function colorTex(N,fn){return texFrom(N,d=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,c=fn(x,y,i);d[i*4]=clamp(c[0],0,1)*255;d[i*4+1]=clamp(c[1],0,1)*255;d[i*4+2]=clamp(c[2],0,1)*255;d[i*4+3]=255}})}
function normalTex(N,h,str){return texFrom(N,d=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const dx=(h[y*N+(x+1)%N]-h[y*N+(x-1+N)%N])*str,dy=(h[((y+1)%N)*N+x]-h[((y-1+N)%N)*N+x])*str,l=Math.hypot(dx,dy,1),i=(y*N+x)*4;
 d[i]=(-dx/l*.5+.5)*255;d[i+1]=(-dy/l*.5+.5)*255;d[i+2]=(1/l*.5+.5)*255;d[i+3]=255}})}
function blobs(N,h,a,n,rmin,rmax,seed,dh,da){const r=gRand(seed);for(let k=0;k<n;k++){const cx=r()*N,cy=r()*N,rad=rmin+r()*(rmax-rmin),sh=r()*.6+.7,tone=(r()-.5)*da;
 for(let y=-rad;y<=rad;y++)for(let x=-rad*sh;x<=rad*sh;x++){const q=1-(x*x/(sh*sh)+y*y)/(rad*rad);if(q<=0)continue;const i=(((cy+y)|0)%N+N)%N*N+(((cx+x)|0)%N+N)%N;h[i]+=Math.sqrt(q)*dh;if(a)a[i]+=tone*Math.sqrt(q)}}}
const SURF={};
function makeSurfaces(N){
 const s=N/256,out={};
/* a few thin branching cracks, drawn as lines (0 = clean, 1 = crack) */
 const cracks=(n,len,seed,w=1.1)=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),r=gRand(seed);x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';
  const walk=(px,py,a,l,wd)=>{const P=[[px,py]];for(let d=0;d<l;){const st=(5+r()*13)*s;a+=(r()-.5)*1.25;px+=Math.cos(a)*st;py+=Math.sin(a)*st;d+=st;P.push([px,py]);if(r()<.16&&wd>.6*s)walk(px,py,a+(r()<.5?-1:1)*(.6+r()*.6),l*.35,wd*.6)}
   for(const ox of[-N,0,N])for(const oy of[-N,0,N]){x.lineWidth=wd;x.beginPath();P.forEach(([u,v],i)=>i?x.lineTo(u+ox,v+oy):x.moveTo(u+ox,v+oy));x.stroke()}};
  for(let i=0;i<n;i++)walk(r()*N,r()*N,r()*6.3,len*N*(.6+r()*.7),w*s);
  const d=x.getImageData(0,0,N,N).data,o=new Float32Array(N*N);for(let i=0;i<o.length;i++)o[i]=d[i*4+3]/255;return o};
 const sst=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
 { /* poured concrete: big clean panels with soft recessed seams, tie holes, faint rain marks and one or two real cracks */
  const f=fbm(N,32,3,12),st=fbm(N,3,4,13),strk=fbm(N,16,3,15),cr=cracks(2,.34,16),h=new Float32Array(N*N),a=new Float32Array(N*N),rg=new Float32Array(N*N),warm=new Float32Array(N*N),H2=N/2,H4=N/4;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,py=Math.min(y%H2,H2-y%H2),px=Math.min(x%H2,H2-x%H2),e=Math.min(px,py)/s,seam=1-sst(.8,2.6,e),lip=sst(2.4,3.6,e)*(1-sst(4,8,e));
   const tx=Math.abs((x%H2)-H4)-H4*.62,ty=Math.abs((y%H2)-H4)-H4*.62,td=Math.sqrt(tx*tx+ty*ty)/s,tie=1-sst(1.8,3.2,td);
   const below=(y%H2)/H2,rain=Math.max(0,strk[x]-.47)*(1-below)*.55,pt=st[i]-.5;
   h[i]=f[i]*.16+st[i]*.2-seam*.75-tie*.8-cr[i]*.5;
   a[i]=.93+pt*.2+(f[i]-.5)*.1-rain-seam*.3+lip*.05-tie*.36-cr[i]*.34;warm[i]=pt*.12+rain*.25;rg[i]=clamp(.82-pt*.3+seam*.1,.5,1)}
  blobs(N,h,a,Math.round(26*s*s),.7,1.7*s,14,-.14,-.14);
  out.concrete={map:colorTex(N,(x,y,i)=>{const v=a[i],w=warm[i];return[v*(1+w),v,v*(1-w*1.1)]}),normal:normalTex(N,h,2.6*s),rmap:albedoTex(N,rg),rough:1,T:2.6}}
 { /* paving slabs: rounded stone tiles, each its own shade, soft dark joints, a chipped corner or crack here and there */
  const f=fbm(N,40,2,22),st=fbm(N,4,4,21),cr=cracks(2,.3,23),h=new Float32Array(N*N),a=new Float32Array(N*N),rg=new Float32Array(N*N),tint=new Float32Array(N*N),J=N/2,R=11*s;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,jx=Math.min(x%J,J-x%J),jy=Math.min(y%J,J-y%J),q=jx<R&&jy<R?R-Math.hypot(R-jx,R-jy):Math.min(jx,jy),j=q/s+(st[i]-.5)*2.4;
   const gap=1-sst(1.6,3.2,j),bev=1-sst(2.6,8,j),lip=sst(3,5,j)*(1-sst(6,12,j)),sx=(x/J|0),sy=(y/J|0),k=sx+sy*2,tone=[.035,-.045,-.015,.03][k],warm=[.02,-.012,.03,-.022][k],p=st[i]-.5;
   h[i]=f[i]*.14+st[i]*.3-bev*.34-gap*.5-cr[i]*.4;
   a[i]=.92+tone+p*.2+(f[i]-.5)*.12-gap*.44-bev*.05+lip*.05-cr[i]*.3;tint[i]=warm+p*.05;rg[i]=clamp(.76+gap*.24-p*.5,.45,1)}
  blobs(N,h,a,Math.round(16*s*s),.8,1.8*s,24,-.12,-.12);
  out.slab={map:colorTex(N,(x,y,i)=>{const v=a[i],w=tint[i];return[v*(1+w),v*(1+w*.2),v*(1-w*1.1)]}),normal:normalTex(N,h,2.8*s),rmap:albedoTex(N,rg),rough:1,T:4}}
 { /* wind-blown sand: broad soft ripples that fade in and out, fine grain */
  const w=fbm(N,4,3,31),f=fbm(N,64,2,32),m=fbm(N,3,3,33),h=new Float32Array(N*N),a=new Float32Array(N*N),crA=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,ph=2*Math.PI*(x/N*6+y/N*2)+w[i]*7,t=.5+.5*Math.sin(ph+.55*Math.sin(ph)),k=.25+.75*sst(.38,.62,m[i]),r=.5+(t-.5)*k;
   h[i]=r*.62+f[i]*.12;a[i]=.89+(f[i]-.5)*.1+(r-.5)*.13+(m[i]-.5)*.12;crA[i]=r}
  out.sand={map:colorTex(N,(x,y,i)=>{const v=a[i],c=crA[i];return[v*(1.03+c*.02),v*(.98+c*.02),v*(.9+c*.05)]}),normal:normalTex(N,h,2.5*s),rough:.95,T:5}}
 { /* packed earth: soft light and dark patches, half-buried pebbles, a few dry cracks */
  const f=fbm(N,5,4,42),g=fbm(N,32,3,44),cr=cracks(3,.3,41),h=new Float32Array(N*N),a=new Float32Array(N*N);
  for(let i=0;i<N*N;i++){h[i]=f[i]*.5+g[i]*.24-cr[i]*.4;a[i]=.88+(f[i]-.5)*.34+(g[i]-.5)*.18-cr[i]*.22}
  blobs(N,h,a,Math.round(46*s*s),1.0*s,3.4*s,43,.3,.3);
  out.dirt={map:colorTex(N,(x,y,i)=>{const v=a[i],e=f[i]-.5;return[v*(1.04+e*.14),v*(.98+e*.04),v*(.88-e*.12)]}),normal:normalTex(N,h,2.9*s),rough:.95,T:4.6}}
 { /* layered rock: broad ledges with worn edges, soft warm and cool bands, a few deep cracks */
  const h=fbm(N,3,6,51,.5),f=fbm(N,20,3,52),cr=cracks(4,.45,53,1.5),a=new Float32Array(N*N),stA=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,p=y/N*6+h[i]*1.7,q=p-Math.floor(p),led=q<.82?q/.82:(1-q)/.18,band=.5+.5*Math.sin(Math.floor(p)*2.4);
   a[i]=.84+(h[i]-.5)*.3+(led-.5)*.1+(f[i]-.5)*.14+(band-.5)*.08-cr[i]*.3;stA[i]=band;h[i]=h[i]*.85+led*.2+f[i]*.16-cr[i]*.4}
  out.rock={map:colorTex(N,(x,y,i)=>{const v=a[i],st=stA[i]-.5;return[v*(1.03+st*.12),v*(.99+st*.03),v*(.94-st*.12)]}),normal:normalTex(N,h,3.8*s),rough:.9,T:6}}
 { /* corrugated steel containers & railcars: deep ribs, specular bevels, weld seams and realistic rust streaks */
  const f=fbm(N,8,4,61),st=fbm(N,3,4,62),h=new Float32Array(N*N),a=new Float32Array(N*N),ru=new Float32Array(N*N),rg=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N*8%1,r=u<.12||u>.88?0:u<.22?(u-.12)/.1:u>.78?(.88-u)/.1:1;
   const bevel=(u>.12&&u<.22)||(u>.78&&u<.88)?1:0,seam=y<2.2*s||y>N-2.2*s?1:0,rustAmt=st[i]>.56?(st[i]-.56)*2.1:0;
   h[i]=r*.75+f[i]*.06-(seam?.45:0);a[i]=.92+(f[i]-.5)*.12+(bevel?.08:0)-(r<.1?.14:0)-rustAmt*.55-(seam?.24:0);
   ru[i]=rustAmt;rg[i]=clamp(.42+rustAmt*.55+(r<.1?.15:0),.25,1)}
  out.ribbed={map:colorTex(N,(x,y,i)=>{const v=a[i],r=ru[i];return[v*(1+r*.38),v*(1-r*.16),v*(1-r*.48)]}),normal:normalTex(N,h,4.4*s),rmap:albedoTex(N,rg),rough:1,metal:.44,T:3}}
 { /* painted steel vehicle cabs & fittings with brushed metal sheen and subtle chipped wear */
  const f=fbm(N,6,4,63),st=fbm(N,4,3,64),h=new Float32Array(N*N),a=new Float32Array(N*N),rg=new Float32Array(N*N);
  for(let i=0;i<N*N;i++){const wear=st[i]>.65?(st[i]-.65)*1.4:0;h[i]=f[i]*.06;a[i]=.94+(f[i]-.5)*.08-wear;rg[i]=clamp(.32+wear*.5,.22,.92)}
  out.paint={map:albedoTex(N,a),normal:normalTex(N,h,2.2*s),rmap:albedoTex(N,rg),rough:1,metal:.38,T:2}}
 { /* wooden crate planks with rich grain contrast, deep bevel seams, knots and dark iron nails */
  const f=fbm(N,4,4,101),gr=fbm(N,16,4,102),h=new Float32Array(N*N),a=new Float32Array(N*N),plTone=new Float32Array(N*N),P=N/4;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,py=y%P,e=Math.min(py,P-py),pl=y/P|0,seam=e<2.0*s,
   st=.5+.5*Math.sin((x/N*2+gr[i]*1.5+pl*.31)*Math.PI*22),bev=e<6*s?(6*s-e)/(6*s):0;
   const nx=Math.min(x%(N/2),(N/2)-x%(N/2)),nail=!seam&&nx<3.4*s&&Math.abs(py-P*.5)<2.8*s?1:0;
   h[i]=.55+st*.18+f[i]*.14-(seam?.75:bev*.26)-(nail?.3:0);
   a[i]=.86+(st-.5)*.24+(f[i]-.5)*.2+((pl*37)%5-2)*.045-(seam?.46:bev*.12)-(nail?.36:0);
   plTone[i]=((pl*23)%5-2)*.035}
  blobs(N,h,a,Math.round(14*s*s),1.1*s,2.8*s,103,-.34,-.46);
  out.wood={map:colorTex(N,(x,y,i)=>{const v=a[i],t=plTone[i];return[v*(1.04+t),v*(.97+t*.3),v*(.86-t*.5)]}),normal:normalTex(N,h,3.5*s),rough:.78,T:1.6}}
 { /* woven burlap sandbag fabric with crisp cross-weave threads and dusty creases */
  const f=fbm(N,4,4,111),g=fbm(N,32,2,112),h=new Float32Array(N*N),a=new Float32Array(N*N),W=N/48;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,cx=(x/W|0),cy=(y/W|0),u=(x%W)/W,v=(y%W)/W,over=(cx+cy)%2,
   t=over?Math.sin(u*Math.PI):Math.sin(v*Math.PI);h[i]=t*.66+g[i]*.2+f[i]*.2;a[i]=.82+(t-.5)*.28+(f[i]-.5)*.28+(g[i]-.5)*.1}
  out.cloth={map:albedoTex(N,a),normal:normalTex(N,h,3.0*s),rough:.95,T:.9}}
 /* large-scale patchiness so the ground never looks like one repeated tile */
 out.macro=albedoTex(128,fbm(128,2,4,71));
 return out}
function surfaces(){const N=gq().tex;return SURF[N]||(SURF[N]=makeSurfaces(N))}
/* ---------- close-up detail: a fine grain that fades in near the camera, so walls and floors stay crisp up close
   instead of turning into a soft blur (the far look is unchanged). One small shared picture, two lookups per pixel. ---------- */
const DET=(()=>{const N=256,g=fbm(N,32,3,81),f=fbm(N,64,2,82),h=new Float32Array(N*N),a=new Float32Array(N*N);
 for(let i=0;i<N*N;i++){h[i]=g[i]*.65+f[i]*.35;a[i]=.5+(h[i]-.5)*1.6}
 blobs(N,h,a,260,.5,1.6,83,.22,.5);
 /* one picture holds both: bumps in red/green/blue, brightness in alpha, so each pixel needs a single lookup */
 const d=new Uint8Array(N*N*4);{for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(h[y*N+(x+1)%N]-h[y*N+(x-1+N)%N])*3.2,dy=(h[((y+1)%N)*N+x]-h[((y-1+N)%N)*N+x])*3.2,l=Math.hypot(dx,dy,1),i=(y*N+x)*4;
  d[i]=(-dx/l*.5+.5)*255;d[i+1]=(-dy/l*.5+.5)*255;d[i+2]=(1/l*.5+.5)*255;d[i+3]=clamp(a[y*N+x],0,1)*255}}
 const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t})();
const DET_ON={value:1}; /* shared switch (1 = on) */
/* light from the sky and the ground as three colours (High and up). Matt walls and floors only ever saw a blurred
   sky anyway, so this gives the same soft light without about 16 picture lookups per pixel. It follows the sky as it changes. */
const SKYL={up:{value:new THREE.Color()},hor:{value:new THREE.Color()},gnd:{value:new THREE.Color()}};
function syncSkyLight(){const u=SKY_MAT.uniforms;{const h=SKYL.hor.value.copy(u.mid.value),l=(h.r+h.g+h.b)/3;h.r+=(l-h.r)*.35;h.g+=(l-h.g)*.35;h.b+=(l-h.b)*.35;h.multiplyScalar(.6)};SKYL.up.value.copy(u.top.value).lerp(u.mid.value,.3).multiplyScalar(.8);if(MAP){const g=SKYL.gnd.value.set(MAP.ground),l=(g.r+g.g+g.b)/3;g.r+=(l-g.r)*.45;g.g+=(l-g.g)*.45;g.b+=(l-g.b)*.45;g.multiplyScalar(.42)}}
const SKYL_GLSL=`
 vec3 wn=inverseTransformDirection(normal,viewMatrix),wr=inverseTransformDirection(reflect(-geometry.viewDir,normal),viewMatrix);
 iblIrradiance+=PI*(wn.y>0.?mix(uHor,uUp,wn.y):mix(uHor,uGnd,-wn.y));
 float wk=mix(.12,1.,material.specularRoughness),wh=clamp(wr.y/wk*.5+.5,0.,1.);
 radiance+=mix(uGnd,mix(uHor,uUp,clamp(wr.y,0.,1.)),wh);
`;
/* very bright paint rolls off softly and keeps its colour instead of clipping to flat white */
const SOFT_GLSL='#include <tonemapping_fragment>\n{vec3 g=gl_FragColor.rgb;float t=max(g.r,max(g.g,g.b));if(t>.7){float q=.7+.3*(t-.7)/(t-.4);g*=q/t;gl_FragColor.rgb=mix(g,vec3(q),clamp((t-.75)*.42,0.,.3));}}';
function addDetail(m,kind){
 if(!m||m.userData.det)return m;const T=(surfaces()[kind]||{T:3}).T,lam=!!m.isMeshLambertMaterial,prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
 m.userData.det=1;
 m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev(sh,r);
  sh.uniforms.tDet={value:DET};sh.uniforms.uDetK={value:T/.62};sh.uniforms.uDetOn=DET_ON;
  /* far pixels skip the lookup entirely */
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tDet;uniform float uDetK,uDetOn;')
   .replace('#include <map_fragment>','#include <map_fragment>\nfloat detF=(1.0-smoothstep(2.0,12.0,1.0/gl_FragCoord.w))*uDetOn;vec4 detT=vec4(0.5,0.5,1.0,0.5);if(detF>0.001){detT=texture2D(tDet,vUv*uDetK);diffuseColor.rgb*=mix(1.0,0.84+0.32*detT.a,detF*0.5);}');
  if(!lam)sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',SOFT_GLSL);
  if(!lam&&gq().env){sh.uniforms.uUp=SKYL.up;sh.uniforms.uHor=SKYL.hor;sh.uniforms.uGnd=SKYL.gnd;
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uUp,uHor,uGnd;').replace('#include <lights_fragment_maps>',SKYL_GLSL)}
  if(!lam)sh.fragmentShader=sh.fragmentShader.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale;mapN.xy+=(detT.xy*2.0-1.0)*detF*0.58;')};
 const base=pk&&pk!==THREE.Material.prototype.customProgramCacheKey?pk():'';m.customProgramCacheKey=()=>base+'ssdet'+(gq().env?'E':'');
 m.needsUpdate=true;return m}
/* chain-link fence panel */
const LINK_TEX=(()=>{const t=canvasTex(128,(c,s)=>{c.clearRect(0,0,s,s);c.strokeStyle='rgba(205,212,218,1)';c.lineWidth=5;
 for(let i=-s;i<=s*2;i+=s/4){c.beginPath();c.moveTo(i,0);c.lineTo(i+s,s);c.stroke();c.beginPath();c.moveTo(i,s);c.lineTo(i+s,0);c.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();

/* faces turned away from the sun are dark anyway, so they skip the shadow lookups (same picture, less work) */
THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace('all( bvec2( directLight.visible, receiveShadow ) )','(directLight.visible&&receiveShadow&&dot(geometry.normal,directLight.direction)>0.0)');

/* ---------- world materials ---------- */
const GMC={},GEOC={};
function surfMat(kind,color,o={}){const k=SETTINGS.gfx+kind+color+(o.flat?'f':'');if(GMC[k])return GMC[k];const S=surfaces()[kind];
 const m=gq().lam?new THREE.MeshLambertMaterial({color,map:S.map}):new THREE.MeshStandardMaterial({color,map:S.map,normalMap:S.normal,roughnessMap:S.rmap||null,roughness:S.rough,metalness:S.metal||0,flatShading:!!o.flat,envMapIntensity:.52});
 if(m.normalScale)m.normalScale.set(1.05,1.05);m.userData.surf=[kind,!!o.flat];addDetail(m,kind);return GMC[k]=m}
/* box UVs sized in metres, so a big wall and a small crate show the same texture scale */
function uvBox(sx,sy,sz,T){const k='b'+[sx,sy,sz,T].map(v=>v.toFixed(2)).join('|');if(GEOC[k])return GEOC[k];
 const g=BOXG.clone(),uv=g.attributes.uv,o=((sx*7.13+sy*3.7+sz*1.9)%1);
 for(let f=0;f<6;f++){const[u,v]=f<2?[sz,sy]:f<4?[sx,sz]:[sx,sy];for(let j=0;j<4;j++){const i=f*4+j;uv.setXY(i,uv.getX(i)*u/T+o,uv.getY(i)*v/T+o*.7)}}
 return GEOC[k]=g}
/* dunes and mounds: texture laid on from above, so it never pinches together at the top */
function uvTop(geo,sx,sz,T){const k='t'+geo.uuid+[sx,sz,T].map(v=>v.toFixed(2)).join('|');if(GEOC[k])return GEOC[k];const g=geo.clone(),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)*sx/T,-p.getZ(i)*sz/T);return GEOC[k]=g}
function uvScaled(geo,us,vs){const k=geo.uuid+us.toFixed(2)+'|'+vs.toFixed(2);if(GEOC[k])return GEOC[k];const g=geo.clone(),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*us,uv.getY(i)*vs);return GEOC[k]=g}
const MAP_SURF={wagah:{ground:'slab',walls:'concrete'},khokhrapar:{ground:'sand',walls:'concrete',dune:'sand'},torkham:{ground:'dirt',walls:'rock',rock:'rock'},taftan:{ground:'dirt',walls:'concrete'}};
/* macro patches + soft distance darkening on the ground (High and up) */
function groundMat(kind,color){const k=SETTINGS.gfx+'ground'+kind+color;if(GMC[k])return GMC[k];const m=surfMat(kind,color).clone();m.userData={surf:[kind,false]};
 if(gq().env){const mac=surfaces().macro;m.onBeforeCompile=sh=>{sh.uniforms.tMacro={value:mac};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWxz;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWxz=(modelMatrix*vec4(transformed,1.0)).xz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWxz;uniform sampler2D tMacro;').replace('#include <map_fragment>','#include <map_fragment>\nfloat mcr=texture2D(tMacro,vWxz/70.0).r*0.6+texture2D(tMacro,vWxz/17.0+0.37).r*0.4;diffuseColor.rgb*=mix(0.8,1.14,mcr);')};
  m.customProgramCacheKey=()=>'ssground'}
 addDetail(m,kind);return GMC[k]=m}
const WOOD_C=new Set([0x7b6a4e,0x8a7752,0x9c7a4e,0x8f7f62]),CLOTH_C=new Set([0xa89a78,0xc9a777,0x8c7a5e]);
function isUpgradable(o){return o.isMesh&&o.material&&o.material.isMeshLambertMaterial&&!o.userData.gfxSkip}
function upgradeWorld(){
 if(!world)return;const q=gq(),S=MAP_SURF[MAP.id]||{ground:'dirt',walls:'concrete'};
 const wallSet=new Set(solids.filter(s=>s.wall).map(s=>s.m));
 world.traverse(o=>{
  if(!o.isMesh)return;const u=o.userData;
  if(!u.baseMat){if(!isUpgradable(o))return;u.baseMat=o.material;u.baseGeo=o.geometry}
  if(!q.pbr){o.material=u.baseMat;o.geometry=u.baseGeo;o.visible=true;return}
  const c=u.baseMat.color.getHex(),sc=o.scale,g=u.baseGeo;
  if(o===ground){o.renderOrder=.2;o.material=groundMat(S.ground,c);const T=surfaces()[S.ground].T,gk='ground'+T;o.geometry=GEOC[gk]||(GEOC[gk]=uvScaled(new THREE.PlaneGeometry(300,300),300/T,300/T));return}
  if(wallSet.has(o)){o.material=FENCE_HIDE;return} /* the solid fence box stays for collision; a see-through panel is drawn instead */
  if(c===0x9fd0ff){o.material=GLASS;return}
  let kind=o.userData.kind||S.walls;
  if(o.userData.kind){}else if(WOOD_C.has(c)&&g===BOXG)kind='wood';
  else if(CLOTH_C.has(c)&&(g===SPH||(g===BOXG&&sc.y<1.2)))kind='cloth';
  else if(g===SPH)kind=S.dune||'dirt';else if(g===ICO)kind=S.rock||'rock';
  else if(c===0x15181b||c===0x2a2420||c===0x2e3a46)kind='concrete';
  else if(g===BOXG&&sc.y>2.5&&sc.y<3.6&&Math.max(sc.x,sc.z)>=7.9&&Math.min(sc.x,sc.z)<2.9)kind='ribbed'; /* truck boxes and train cars */
  const T=surfaces()[kind].T;o.material=surfMat(kind,c,{flat:g===ICO});
  if(g===BOXG)o.geometry=uvBox(sc.x,sc.y,sc.z,T);
  else if(g===CYL)o.geometry=uvScaled(g,Math.max(1,2*Math.PI*Math.max(sc.x,sc.z)/T),Math.max(1,sc.y/T));
  else if(g===SPH&&sc.x>4)o.geometry=uvTop(g,sc.x,sc.z,T);
  else if(g===SPH||g===ICO)o.geometry=uvScaled(g,Math.max(1,2*Math.PI*Math.max(sc.x,sc.z)/T),Math.max(1,Math.PI*sc.y/T));
 });
 if(DECOR.g)DECOR.g.visible=q.pbr>0;
}
const FENCE_HIDE=new THREE.MeshBasicMaterial({visible:false});
const GLASS=new THREE.MeshStandardMaterial({color:0x6f97b8,roughness:.08,metalness:.6,envMapIntensity:1.2});

/* ---------- decoration that bullets and players ignore: fence mesh, grass, pebbles, rocks and far hills ---------- */
const DECOR={g:null,hills:[]};
/* grass blades. The see-through parts are filled with green too (a canvas would leave them black, which turned far tufts black) */
const TUFT_TEX=(()=>{const N=128,cn=document.createElement('canvas');cn.width=cn.height=N;const c=cn.getContext('2d'),r=gRand(9);
 for(let i=0;i<30;i++){const k=i/30,x=N*(.16+r()*.68),h=N*(.38+k*.28+r()*.3),bend=(x/N-.5)*N*.5+(r()-.5)*N*.22,w=4+r()*4.5,g=c.createLinearGradient(0,N,0,N-h),b=.82+r()*.18,q=(R,G,B)=>'rgb('+(R*b|0)+','+(G*b|0)+','+(B*b|0)+')';
  g.addColorStop(0,q(150,152,112));g.addColorStop(.45,q(214,220,168));g.addColorStop(1,q(255,252,206));
  c.fillStyle=g;c.beginPath();c.moveTo(x-w*.5,N);c.quadraticCurveTo(x+bend*.3-w*.45,N-h*.55,x+bend,N-h);c.quadraticCurveTo(x+bend*.3+w*.5,N-h*.5,x+w*.5,N);c.closePath();c.fill()}
 const d=c.getImageData(0,0,N,N).data,o=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,j=((N-1-y)*N+x)*4,al=d[i+3],k=1-y/N;if(al>8){o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2]}else{o[j]=150+k*95;o[j+1]=152+k*92;o[j+2]=112+k*80}o[j+3]=al}
 const t=new THREE.DataTexture(o,N,N,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
/* three crossed cards (double-sided) = half the vertices of 6 planes for the exact same look */
const TUFT_GEO=(()=>{const a=new THREE.PlaneGeometry(1,1).translate(0,.5,0),gs=[];for(const r of[0,Math.PI/3,Math.PI*2/3])gs.push(a.clone().rotateY(r));
 const pos=[],uv=[],nor=[];for(const g of gs){pos.push(...g.attributes.position.array);uv.push(...g.attributes.uv.array);for(let i=0;i<g.attributes.position.count;i++)nor.push(0,1,0)}
 const idx=[];gs.forEach((g,n)=>{for(const i of g.index.array)idx.push(i+n*4)});const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));G.setIndex(idx);return G})();
const GRASS_COL={wagah:0x66803a,khokhrapar:0x99864a,torkham:0x5f7d38,taftan:0x8a7f40};
const GRASS_IN={wagah:.12,khokhrapar:.5,torkham:.7,taftan:.35}; /* how much grows inside the arena vs outside the fence */
const WIND={value:0};
function grassMat(c){const k='grass'+c;if(GMC[k])return GMC[k];const m=new THREE.MeshLambertMaterial({color:c,map:TUFT_TEX,alphaTest:.5,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{sh.uniforms.uWind=WIND;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wp0=instanceMatrix*vec4(0.,0.,0.,1.);float sway=sin(uWind*1.7+wp0.x*.35+wp0.z*.21)*.09*position.y;transformed.x+=sway;transformed.z+=sway*.6;');
  sh.fragmentShader=sh.fragmentShader.split('( gl_FrontFacing )').join('( true )')}; /* both sides of a blade get the light from above */;
 m.customProgramCacheKey=()=>'ssgrass3';return GMC[k]=m}
function buildDecor(){
 if(DECOR.g){scene.remove(DECOR.g);DECOR.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own){o.geometry.dispose();if(o.material.map&&o.material.map!==LINK_TEX)o.material.map.dispose();o.material.dispose()}if(o.userData.ownMat)o.material.dispose()});DECOR.g=null}
 DECOR.hills=[];
 const q=gq();if(!q.pbr||!world)return;const g=new THREE.Group(),m=MAP,r=gRand(m.id.length*977+q.grass),S=MAP_SURF[m.id]||{};
 /* chain-link panels + top rail where the solid fence is */
 const lm=q.lam?new THREE.MeshLambertMaterial({map:LINK_TEX,color:0xb8c0c8,alphaTest:.45,side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({map:LINK_TEX,color:0xb8c0c8,metalness:.7,roughness:.45,alphaTest:.45,side:THREE.DoubleSide,transparent:false});
 for(const s of solids.filter(s=>s.wall)){const w=s.x1-s.x0,d=s.z1-s.z0,h=s.y1-s.y0,len=Math.max(w,d),along=w>d;
  const t=LINK_TEX.clone();t.needsUpdate=true;t.repeat.set(len/1.1,h/1.1);const mm=lm.clone();mm.map=t;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(len,h),mm);p.position.set((s.x0+s.x1)/2,s.y0+h/2,(s.z0+s.z1)/2);if(!along)p.rotation.y=Math.PI/2;p.castShadow=!q.lam&&!COARSE;p.userData.own=1;g.add(p);
  const rail=new THREE.Mesh(CYL,surfMat('concrete',0x6a737b));rail.scale.set(.05,len,.05);rail.rotation[along?'z':'x']=Math.PI/2;rail.position.set(p.position.x,s.y1,p.position.z);g.add(rail)}
 /* grass tufts across the arena (they never block anything) */
 const n=q.grass*(m.id==='khokhrapar'||m.id==='taftan'?.45:1)*(m.bx*m.bz/900);
 if(n>0){const im=new THREE.InstancedMesh(TUFT_GEO,grassMat(GRASS_COL[m.id]||0x8f9a52),Math.round(n)),o=new THREE.Object3D(),col=new THREE.Color();let k=0;
  for(let i=0;i<n*3&&k<im.count;i++){const x=(r()*2-1)*(m.bx+18),z=(r()*2-1)*(m.bz+18);if(inSolid(x,z,.3,.5))continue;if(Math.abs(x)<m.bx&&Math.abs(z)<m.bz&&r()>(GRASS_IN[m.id]??.6))continue;
   const s=.35+r()*.55;o.position.set(x,0,z);o.rotation.set(0,r()*6.3,0);o.scale.set(s*1.3,s,s*1.3);o.updateMatrix();im.setMatrixAt(k,o.matrix);im.setColorAt(k,col.setHSL(0,0,.75+r()*.35));k++}
  im.count=k;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.receiveShadow=true;im.renderOrder=.1;g.add(im)}
 /* pebbles on the floor, rocks and boulders beyond the fence */
 const rk=surfMat(S.rock||'rock',m.id==='khokhrapar'?0xb49a72:m.id==='taftan'?0x8a7e6c:0x7a7268,{flat:true});
 const pg=uvScaled(ICO,1,1);
 {const pn=q.rocks*8,im=new THREE.InstancedMesh(pg,rk,pn),o=new THREE.Object3D();let k=0;
  for(let i=0;i<pn*3&&k<pn;i++){const x=(r()*2-1)*m.bx,z=(r()*2-1)*m.bz;if(inSolid(x,z,.3,.5))continue;const s=.05+r()*.13;o.position.set(x,s*.2,z);o.rotation.set(r()*3,r()*3,r()*3);o.scale.set(s*1.4,s*.7,s);o.updateMatrix();im.setMatrixAt(k++,o.matrix)}
  im.count=k;im.receiveShadow=true;g.add(im)}
 /* instanced boulders beyond the fence: 1 draw call instead of up to 48 */
 if(q.rocks>0){const bg=uvScaled(ICO,2,1.5),im=new THREE.InstancedMesh(bg,rk,q.rocks),o=new THREE.Object3D();let k=0;
  for(let i=0;i<q.rocks;i++){const a=r()*Math.PI*2,R=Math.max(m.bx,m.bz)+4+r()*30,x=clamp(Math.cos(a)*R,-(m.bx+40),m.bx+40),z=clamp(Math.sin(a)*R,-(m.bz+40),m.bz+40);
   if(Math.abs(x)<m.bx+2&&Math.abs(z)<m.bz+2)continue;const s=.8+r()*3.2;o.scale.set(s*(1+r()*.6),s*(.5+r()*.5),s*(1+r()*.6));o.position.set(x,s*.15,z);o.rotation.set(r(),r()*6,r()*.4);o.updateMatrix();im.setMatrixAt(k++,o.matrix)}
  im.count=k;im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.castShadow=!q.lam&&!COARSE;im.receiveShadow=true;g.add(im)}
 /* contact shadows: a soft dark edge on the ground round everything that stands on it (one mesh, corners only) */
 {const P=[],C=[],I=[],e0=.5;for(const s of solids){if(s.wall||s.y0>.45||s.y1-s.y0<.4)continue;const e=Math.min(.95,.3+(s.y1-s.y0)*.24),d=s.y0>.1?.72:e0,x0=s.x0+.03,x1=s.x1-.03,z0=s.z0+.03,z1=s.z1-.03,b=P.length/3,k=e*.72;
   const put=(x,z,c)=>{P.push(x,.014,z);C.push(c)};for(const[x,z,dx,dz]of[[x0,z0,-1,-1],[x1,z0,1,-1],[x1,z1,1,1],[x0,z1,-1,1]]){put(x,z,d);if(dx===dz){put(x+dx*e,z,1);put(x+dx*k,z+dz*k,1);put(x,z+dz*e,1)}else{put(x+dx*e,z,1);put(x+dx*k,z+dz*k,1);put(x,z+dz*e,1)}}
   const q=(i,j)=>b+i*4+j;for(let i=0;i<4;i++){I.push(q(i,0),q(i,1),q(i,2),q(i,0),q(i,2),q(i,3));const n=(i+1)%4,a=i%2?1:3;I.push(q(i,0),q(i,a),q(n,a),q(i,0),q(n,a),q(n,0))}
   I.push(q(0,0),q(1,0),q(2,0),q(0,0),q(2,0),q(3,0))} /* and the ground under it (trucks and train cars stand on wheels) */
  if(I.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('shade',new THREE.Float32BufferAttribute(C,1));G.setIndex(I);
   const me=new THREE.Mesh(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.MultiplyBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{far:{value:60}},
    vertexShader:'attribute float shade;varying float vS;varying float vD;void main(){vS=shade;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform float far;varying float vS;varying float vD;void main(){float k=(vS-1.)*-1.;k*=k*1.3;gl_FragColor=vec4(vec3(1.-min(k*1.6,.62)*(1.-smoothstep(far*.35,far,vD))),1.);}'}));
   me.material.uniforms.far.value=m.fog[2]*q.fogK*.8;me.userData.own=1;me.frustumCulled=false;g.add(me)}}
 /* far mountains: two ridge lines with sunlit and shaded faces (tinted live by SKY_FX to match waves & Match Point / Sudden Death) */
 if(q.hills){const fogC=new THREE.Color(m.fog[0]),base=new THREE.Color(m.id==='torkham'?0x5f5a55:m.id==='khokhrapar'?0xc09a68:0x86755f),sharp=m.id==='torkham'?1:m.id==='wagah'?.55:.25,HH=m.id==='torkham'?52:m.id==='wagah'?24:15;
  for(let ring=0;ring<2;ring++){const w=ring?.74:.5,hm=new THREE.MeshBasicMaterial({color:base.clone().lerp(fogC,w),fog:false,vertexColors:true}),n=150,R=175+ring*50,ph=r()*9,H=[],P=[],C=[];
   DECOR.hills.push({m:hm,base:base.clone(),w});
   for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,f=k=>Math.sin(a*k+ph*k*.7),rg=k=>1-Math.abs(f(k));let h=.42+.2*f(3)+.16*f(5);h+=sharp*(.42*rg(7)+.24*rg(13)+.12*rg(29))+(1-sharp)*(.14*f(9)+.05*f(17));H.push(Math.max(.12,h)*HH*(ring?1.75:1))}H[n]=H[0];
   /* each stretch of ridge has a crest, a shoulder pushed towards the player and a foot */
   const row=(i,k)=>{const a=(i+(k===1&&i%2?.5:0))/n*Math.PI*2,rr=R-(k===1?14:k===2?30:0),y=k===0?H[i%n]:k===1?H[i%n]*.5:-4;return[Math.cos(a)*rr,y,Math.sin(a)*rr]},A=new THREE.Vector3(),B=new THREE.Vector3(),D=new THREE.Vector3(),sd=new THREE.Vector3(.54,.6,.36);
   const tri=(p0,p1,p2)=>{A.fromArray(p1).sub(D.fromArray(p0));B.fromArray(p2).sub(D);A.cross(B).normalize();if(A.x*p0[0]+A.z*p0[2]>0)A.negate();const l=.86+.26*A.dot(sd);for(const p of[p0,p1,p2]){P.push(...p);const v=l*(p[1]<0?1.1:1);C.push(v,v,v)}};
   for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=row(i,k),b=row(i+1,k),c=row(i,k+1),d=row(i+1,k+1);if((i+k)%2){tri(a,b,c);tri(b,d,c)}else{tri(a,b,d);tri(a,d,c)}}
   const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));hm.side=THREE.DoubleSide;
   const me=new THREE.Mesh(G,hm);me.frustumCulled=false;me.renderOrder=.9;me.userData.own=1;g.add(me)}}
 scene.add(g);DECOR.g=g;
}

/* ---------- environment light (reflections on armour, glass and metal) ---------- */
const ENVC={};let pmrem=null;
function buildEnv(){
 if(!gq().env){scene.environment=null;return}
 const k=MAP.id;if(ENVC[k]){scene.environment=ENVC[k];return}
 pmrem=pmrem||new THREE.PMREMGenerator(renderer);
 const es=new THREE.Scene(),sky=new THREE.Mesh(new THREE.SphereGeometry(40,24,12),SKY_MAT);es.add(sky);
 const gd=new THREE.Mesh(new THREE.CircleGeometry(38,24),new THREE.MeshBasicMaterial({color:new THREE.Color(MAP.ground).multiplyScalar(.85)}));gd.rotation.x=-Math.PI/2;gd.position.y=-3;es.add(gd);
 const rt=pmrem.fromScene(es,0,.1,100);ENVC[k]=rt.texture;scene.environment=rt.texture;sky.geometry.dispose();gd.geometry.dispose();gd.material.dispose();
}

/* ---------- sky clouds (High and up) ---------- */
/* the cloud noise is worked out once into a tiling picture, so each sky pixel does 2 lookups instead of 10 noise sums */
const CLOUD_TEX=(()=>{const N=256,f=fbm(N,6,6,91,.55),o=new Float32Array(N*N);
 /* round puffs (distance to the nearest scattered point) mixed with noise */
 for(const[c,amp,sd]of[[7,.62,92],[15,.3,93]]){const r=gRand(sd),px=[],py=[];for(let i=0;i<c*c;i++){px.push(r());py.push(r())}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*c,v=y/N*c,iu=u|0,iv=v|0;let b=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=((iv+j+c)%c)*c+(iu+i+c)%c,dx=iu+i+px[q]-u,dy=iv+j+py[q]-v,d=dx*dx+dy*dy;if(d<b)b=d}o[y*N+x]+=Math.max(0,1-Math.sqrt(b))*amp}}
 for(let i=0;i<N*N;i++)o[i]=clamp((o[i]*.55+f[i]*.75-.2)*1.25,0,1);return albedoTex(N,o)})();CLOUD_TEX.anisotropy=1;
SKY_MAT.uniforms.uTime={value:0};SKY_MAT.uniforms.uClouds={value:0};SKY_MAT.uniforms.uCover={value:.5};SKY_MAT.uniforms.tCloud={value:CLOUD_TEX};SKY_MAT.uniforms.uDark={value:0};
SKY_MAT.fragmentShader='uniform vec3 top,mid,bot,sunCol,sunDir;uniform float uTime,uClouds,uCover,uDark;uniform sampler2D tCloud;varying vec3 vP;'+
 'void main(){vec3 v=normalize(vP);float h=v.y;vec3 c=h>0.0?mix(mid,top,pow(clamp(h*1.55,0.0,1.0),0.68)):mix(mid,bot,clamp(-h*4.0,0.0,1.0));'+
 'c+=mid*exp(-abs(h)*7.5)*0.2*(1.0+uDark*1.4);float s=max(dot(v,sunDir),0.0);'+
 /* clouds: one lookup for the shape and one a step towards the sun, so the sunny side is bright and the far side shaded */
 'if(uClouds>0.5&&h>0.0){vec2 uv=v.xz/(h+0.2)*0.2+vec2(uTime*0.0016,uTime*0.0006);float d=texture2D(tCloud,uv,-0.8).r,d2=texture2D(tCloud,uv+sunDir.xz*0.022,0.4).r;'+
 'float t=1.0-uCover*0.95,cl=smoothstep(t,t+0.17,d)*smoothstep(0.02,0.2,h);float lit=clamp(0.62+(d-d2)*2.4-(d-t)*0.35,0.0,1.0);'+
 'vec3 lo=mix(mix(top,mid,0.55)*0.92,mid*0.4,uDark),hi=mix(mix(vec3(1.0),sunCol,0.35),mix(mid,sunCol,0.4),uDark);'+
 'c=mix(c,mix(lo,hi,lit)+sunCol*pow(s,9.0)*0.3,cl*0.92);}'+
 'c+=sunCol*(smoothstep(0.9988,0.9993,s)*0.9+pow(s,300.0)*0.7+pow(s,16.0)*0.3);gl_FragColor=linearToOutputTexel(vec4(c,1.0));}'; /* encoded so the reflection map (RGBE) reads it right */
SKY_MAT.needsUpdate=true;
const CLOUD_COVER={wagah:.42,khokhrapar:.26,torkham:.55,taftan:.34};

/* ---------- custom dynamic sky themes (per map, per wave, and Duels Match Point / Sudden Death) ---------- */
const SKY_FX=(function(){
 const MAP_THEMES={
  wagah:     {top:0x3264a6,mid:0xf4b27a,bot:0x6e4e38,sun:0xffe2a8,fog:0xeeb07e,sunI:1.08,hTop:0xffe6c8,hBot:0x4a382c,hI:.78,dark:0},
  khokhrapar:{top:0x1f6e96,mid:0xf6d496,bot:0x82623c,sun:0xfff2c8,fog:0xf0d29a,sunI:1.15,hTop:0xfff4de,hBot:0x7a5a36,hI:.74,dark:0},
  torkham:   {top:0x2e4e72,mid:0xb4c8d8,bot:0x4e4438,sun:0xf2f6ff,fog:0xaabcc9,sunI:1.02,hTop:0xe2ecfa,hBot:0x4c3e2e,hI:.82,dark:0},
  taftan:    {top:0x4a5574,mid:0xe2c08e,bot:0x66523a,sun:0xffe0a6,fog:0xd9be92,sunI:.95, hTop:0xf4e4c4,hBot:0x5a4a38,hI:.84,dark:0},
 };
 const WAVE_THEMES=[
  null, /* wave 1 uses the map's custom clear daylight theme */
  {top:0x3a4882,mid:0xf5a256,bot:0x66402a,sun:0xffc264,fog:0xe89c5a,sunI:1.08,hTop:0xffd8a4,hBot:0x4e3222,hI:.76,dark:.15}, /* wave 2: golden hour */
  {top:0x2b1d4e,mid:0xe85c36,bot:0x471e18,sun:0xff7434,fog:0xc85438,sunI:1.02,hTop:0xffad88,hBot:0x3e1c18,hI:.72,dark:.45}, /* wave 3: crimson sunset */
  {top:0x180a1a,mid:0xb82422,bot:0x240c0c,sun:0xff3c26,fog:0x7a2220,sunI:.96, hTop:0xff7868,hBot:0x2c1012,hI:.68,dark:.78}, /* wave 4: final wave crimson storm */
 ];
 const DUEL_MP={top:0x4e0810,mid:0xe02222,bot:0x34090c,sun:0xff4a30,fog:0x9e1e20,sunI:1.06,hTop:0xff7e70,hBot:0x3a1012,hI:.76,dark:.55}; /* match point: red sky */
 const DUEL_SD={top:0x040104,mid:0xa60a14,bot:0x080102,sun:0xff1a22,fog:0x280609,sunI:.96, hTop:0xff4448,hBot:0x180305,hI:.64,dark:1.0};  /* sudden death: black-red pitch */
 const C=()=>new THREE.Color();
 const tgt={top:C(),mid:C(),bot:C(),sun:C(),fog:C(),hTop:C(),hBot:C(),sunI:1,hI:.75,dark:0,active:false};
 function setTheme(th,instant){
  if(!th)return;
  tgt.top.setHex(th.top);tgt.mid.setHex(th.mid);tgt.bot.setHex(th.bot);tgt.sun.setHex(th.sun);tgt.fog.setHex(th.fog);
  tgt.hTop.setHex(th.hTop);tgt.hBot.setHex(th.hBot);tgt.sunI=th.sunI;tgt.hI=th.hI;tgt.dark=th.dark||0;tgt.active=true;
  if(instant){
   SKY_MAT.uniforms.top.value.copy(tgt.top);SKY_MAT.uniforms.mid.value.copy(tgt.mid);SKY_MAT.uniforms.bot.value.copy(tgt.bot);
   SKY_MAT.uniforms.sunCol.value.copy(tgt.sun);SKY_MAT.uniforms.uDark.value=tgt.dark;
   if(scene.fog)scene.fog.color.copy(tgt.fog);
   for(const h of DECOR.hills)h.m.color.copy(h.base).multiplyScalar(1-tgt.dark*.72).lerp(tgt.fog,h.w);
   sun.color.copy(tgt.sun);sun.intensity=tgt.sunI;
   hemi.color.copy(tgt.hTop);hemi.groundColor.copy(tgt.hBot);hemi.intensity=tgt.hI*(gq().env?.82:1);syncSkyLight();
  }
 }
 function forMap(id,instant){setTheme(MAP_THEMES[id]||MAP_THEMES.wagah,instant)}
 function forWave(w,id){setTheme(WAVE_THEMES[(w-1)%WAVE_THEMES.length]||MAP_THEMES[id]||MAP_THEMES.wagah,false)}
 function forDuel(my,their,toWin,id){
  const sd=my>=toWin-1&&their>=toWin-1,mp=!sd&&(my>=toWin-1||their>=toWin-1);
  setTheme(sd?DUEL_SD:mp?DUEL_MP:(MAP_THEMES[id]||MAP_THEMES.wagah),false);
  return sd?'sd':mp?'mp':'normal';
 }
 function tick(dt){
  if(!tgt.active)return;
  const k=Math.min(1,dt*1.8);
  SKY_MAT.uniforms.top.value.lerp(tgt.top,k);SKY_MAT.uniforms.mid.value.lerp(tgt.mid,k);SKY_MAT.uniforms.bot.value.lerp(tgt.bot,k);
  SKY_MAT.uniforms.sunCol.value.lerp(tgt.sun,k);SKY_MAT.uniforms.uDark.value=lerp(SKY_MAT.uniforms.uDark.value,tgt.dark,k);
  if(scene.fog)scene.fog.color.lerp(tgt.fog,k);
  const dk=SKY_MAT.uniforms.uDark.value;
  for(const h of DECOR.hills)h.m.color.copy(h.base).multiplyScalar(1-dk*.72).lerp(scene.fog?scene.fog.color:tgt.fog,h.w);
  sun.color.lerp(tgt.sun,k);sun.intensity=lerp(sun.intensity,tgt.sunI,k);
  hemi.color.lerp(tgt.hTop,k);hemi.groundColor.lerp(tgt.hBot,k);
  hemi.intensity=lerp(hemi.intensity,tgt.hI*(gq().env?.82:1),k);syncSkyLight();
 }
 return{forMap,forWave,forDuel,setTheme,tick};
})();
window.SKY_FX=SKY_FX;

/* ---------- post effects: soft bloom + light colour grade (Epic and Ultra) ---------- */
let composer=null,bloomPass=null,gradePass=null,inComposer=false;
const GRADE={uniforms:{tDiffuse:{value:null},sat:{value:1.08},con:{value:1.06},vig:{value:.32}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,con,vig;varying vec2 vUv;void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 c=t.rgb;float l=dot(c,vec3(0.299,0.587,0.114));c=mix(vec3(l),c,sat);c=(c-0.5)*con+0.5;vec2 d=vUv-0.5;c*=1.0-vig*dot(d,d)*1.8;gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}'};
/* edge smoothing samples: Ultra uses 8, but when the picture is already drawn at 1.5x+ pixels per screen pixel,
   4 give the same smooth edges for half the work */
function msaaN(){const q=gq();return q.post>1&&renderer.getPixelRatio()<1.45?8:4}
function setupPost(){
 const q=gq();if(!q.post||!THREE.EffectComposer){if(composer){composer.renderTarget1.dispose();composer.renderTarget2.dispose();composer=null}return}
 const pr=renderer.getPixelRatio(),w=innerWidth,h=innerHeight;
 if(!composer){let rt;const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat};
  if(renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget){rt=new THREE.WebGLMultisampleRenderTarget(w*pr,h*pr,o);rt.samples=msaaN()}else rt=new THREE.WebGLRenderTarget(w*pr,h*pr,o);
  composer=new THREE.EffectComposer(renderer,rt);composer.addPass(new THREE.RenderPass(scene,camera));
  bloomPass=new THREE.UnrealBloomPass(new THREE.Vector2(Math.max(1,Math.floor(w*.5)),Math.max(1,Math.floor(h*.5))),.38,.45,.9);composer.addPass(bloomPass);
  gradePass=new THREE.ShaderPass(GRADE);composer.addPass(gradePass)}
 if(composer.renderTarget1.samples!==undefined)composer.renderTarget1.samples=composer.renderTarget2.samples=msaaN();
 composer.setPixelRatio(pr);composer.setSize(w,h);
 if(bloomPass)bloomPass.setSize(Math.max(1,Math.floor(w*.5)),Math.max(1,Math.floor(h*.5)));
 bloomPass.strength=q.post>1?.45:.38;
}
const _render=renderer.render.bind(renderer);
renderer.render=function(s,c){if(composer&&s===scene&&c===camera&&!inComposer){inComposer=true;try{composer.render()}finally{inComposer=false}}else _render(s,c)};

/* ---------- applying a level ---------- */
/* auto resolution (perf.js) can lower the render scale a little when the frame rate drops */
const RES={scale:1};
/* Sharpness setting: auto = the screen's own resolution (capped per level) and auto resolution only steps in when FPS really falls;
   full = always the screen's resolution; fast = the older lower caps (softer, fastest). */
const SHARP_CAP={low:1,medium:1.5,high:1.5,epic:1.5,ultra:2};
const SHARP_CAP_M={low:1,medium:1.15,high:1.25,epic:1.4,ultra:1.6};
function basePR(){const q=gq(),d=devicePixelRatio||1,m=SETTINGS.sharp||'auto';if(m==='fast')return Math.min(d,q.pr);const cap=(COARSE?SHARP_CAP_M:SHARP_CAP)[SETTINGS.gfx]||1.5;return Math.min(d,m==='full'?(SETTINGS.gfx==='low'?1.5:2):cap)}
function applyRes(){const pr=basePR()*RES.scale;renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);
 if(composer){if(composer.renderTarget1.samples!==undefined)composer.renderTarget1.samples=composer.renderTarget2.samples=msaaN();composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);
  if(bloomPass)bloomPass.setSize(Math.max(1,Math.floor(innerWidth*.5)),Math.max(1,Math.floor(innerHeight*.5)))}}
let _lastGfx='';
function applyGfx(){
 const q=gq(),changed=_lastGfx!==SETTINGS.gfx;_lastGfx=SETTINGS.gfx;
 applyRes();
 const shSize=COARSE&&q.shadow>1536?1536:q.shadow;
 const on=shSize>0;renderer.shadowMap.enabled=sun.castShadow=on;
 if(on){renderer.shadowMap.type=q.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
  if(sun.shadow.mapSize.x!==shSize){sun.shadow.mapSize.set(shSize,shSize);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  Object.assign(sun.shadow.camera,{left:-q.ext,right:q.ext,top:q.ext,bottom:-q.ext,near:1,far:200});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.03}
 if(MAP&&scene.fog){scene.fog.near=MAP.fog[1]*q.fogK;scene.fog.far=MAP.fog[2]*q.fogK}
 SKY_MAT.uniforms.uClouds.value=q.clouds;
 if(MAP&&changed){upgradeWorld();buildEnv()}else if(MAP&&!scene.environment&&q.env)buildEnv();
 hemi.intensity=MAP?MAP.hemi[2]*(q.env?.8:1):hemi.intensity;
 setupPost();
 if(changed)scene.traverse(o=>{if(o.material&&o.material.needsUpdate!==undefined)o.material.needsUpdate=true});
}
const _bm2=buildMap;
buildMap=function(m){
 _bm2(m);SKY_MAT.uniforms.uCover.value=CLOUD_COVER[m.id]??.4;
 SKY_FX.forMap(m.id,true);
 upgradeWorld();buildDecor();buildEnv();
};
function setGfx(level){if(!GFX[level])return;SETTINGS.gfx=level;RES.scale=1;_lastGfx='';saveSettings();if(MAP){upgradeWorld();buildDecor()}applyQuality()}

/* the sun's shadow box follows the player, so shadows stay sharp on every map size */
const _sv=new V3();
const _updG=updateFX;updateFX=function(dt){_updG(dt);
 WIND.value+=dt;SKY_MAT.uniforms.uTime.value+=dt;SKY_FX.tick(dt);
 if(!sun.castShadow)return;const q=gq(),c=rig.position,tex=2*q.ext/q.shadow;
 _sv.set(Math.round(c.x/tex)*tex,0,Math.round(c.z/tex)*tex);sun.target.position.copy(_sv);sun.position.set(_sv.x+30,45,_sv.z+20);sun.target.updateMatrixWorld()};
