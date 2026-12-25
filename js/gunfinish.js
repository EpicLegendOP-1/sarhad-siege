/* Sarhad Siege · gun finish. Turns the plain shapes from gunmodels.js into finished guns (looks only):
   1. creased, area-weighted normals: flat faces stay flat and every bevel catches a clean highlight;
   2. one paint for the whole gun: colour, metal, roughness and pattern are stored per vertex, so a gun body is a single draw;
   3. soft contact shadows: each gun gets a small 3D map of how solid the space around it is, read per pixel;
   4. lighter worn edges, wood grain, grip stipple and faint smudges, and bright paint that rolls off instead of clipping to white. */
'use strict';
(function(){
const G=window.GUN=window.GUN||{};
/* patterns a material can ask for (userData.pat) */
const PAT={none:0,grip:.35,wood:.65,weave:1};

/* ---------- fast "same point?" lookup: gives every distinct row of whole numbers its own id ---------- */
let HT=new Int32Array(1<<17);
function ids(q,w,n){ /* q = n rows of w integers */
 let cap=1<<10;while(cap<n*2)cap<<=1;if(HT.length<cap)HT=new Int32Array(cap);else HT.fill(0,0,cap);const mask=cap-1,id=new Int32Array(n),first=new Int32Array(n);let c=0;
 for(let i=0;i<n;i++){const o=i*w;let h=0;for(let k=0;k<w;k++)h=Math.imul(h^q[o+k],0x9E3779B1),h^=h>>>15;h&=mask;
  for(;;){const e=HT[h];if(!e){first[c]=i;HT[h]=++c;id[i]=c-1;break}const f=first[e-1]*w;let same=true;for(let k=0;k<w;k++)if(q[f+k]!==q[o+k]){same=false;break}if(same){id[i]=e-1;break}h=(h+1)&mask}}
 return{id,first,n:c}}

/* ---------- normals: average the faces round each point, but only those within the crease angle, big faces count more ---------- */
const CREASE=Math.cos(38*Math.PI/180);
function crease(g){ /* flat faces only blend with flat faces, so long thin triangles never bend their light; bevels blend with everything */
 const ed=g.attributes.aE?g.attributes.aE.array:null,p=g.attributes.position.array,nV=p.length/3,nT=nV/3,fn=new Float32Array(nT*3),ln=new Float32Array(nT),out=new Float32Array(p.length),q=new Int32Array(p.length);
 for(let i=0;i<p.length;i++)q[i]=Math.round(p[i]*2e4);const{id,n}=ids(q,3,nV),st=new Int32Array(n+1),at=new Int32Array(nV);
 for(let i=0;i<nV;i++)st[id[i]+1]++;for(let i=0;i<n;i++)st[i+1]+=st[i];const w=st.slice();for(let i=0;i<nV;i++)at[w[id[i]]++]=(i/3)|0;
 for(let t=0;t<nT;t++){const i=t*9,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
  const x=fn[t*3]=ay*bz-az*by,y=fn[t*3+1]=az*bx-ax*bz,z=fn[t*3+2]=ax*by-ay*bx;ln[t]=Math.sqrt(x*x+y*y+z*z)}
 for(let i=0;i<nV;i++){const t=(i/3)|0,nx=fn[t*3],ny=fn[t*3+1],nz=fn[t*3+2],lim=CREASE*ln[t],flat=ed&&!ed[t*3],v=id[i];let x=0,y=0,z=0;
  for(let k=st[v];k<st[v+1];k++){const r=at[k];if(flat&&ed[r*3])continue;const X=fn[r*3],Y=fn[r*3+1],Z=fn[r*3+2];if(nx*X+ny*Y+nz*Z>=lim*ln[r]){x+=X;y+=Y;z+=Z}}
  const l=Math.sqrt(x*x+y*y+z*z)||1;out[i*3]=x/l;out[i*3+1]=y/l;out[i*3+2]=z/l}
 g.setAttribute('normal',new THREE.BufferAttribute(out,3))}

/* corners that are identical in every way are stored once: about a quarter of the points for the graphics card to work through */
function weld(g){const A=['position','normal','aC','aM','aP'],n=g.attributes.position.count,P=g.attributes.position.array,N=g.attributes.normal.array,c=new Int32Array(g.attributes.aC.array.buffer),m=new Int32Array(g.attributes.aM.array.buffer),q=new Int32Array(n*8);
 for(let i=0;i<n;i++){const o=i*8,j=i*3;q[o]=Math.round(P[j]*1e5);q[o+1]=Math.round(P[j+1]*1e5);q[o+2]=Math.round(P[j+2]*1e5);q[o+3]=Math.round(N[j]*200);q[o+4]=Math.round(N[j+1]*200);q[o+5]=Math.round(N[j+2]*200);q[o+6]=c[i];q[o+7]=m[i]}
 const{id,first,n:u}=ids(q,8,n),r=new THREE.BufferGeometry();
 for(const k of A){const a=g.attributes[k],w=a.itemSize,s=a.array,d=new s.constructor(u*w);for(let i=0;i<u;i++)for(let e=0;e<w;e++)d[i*w+e]=s[first[i]*w+e];r.setAttribute(k,new THREE.BufferAttribute(d,w,a.normalized))}
 r.setIndex(new THREE.BufferAttribute(u<65536?new Uint16Array(id):new Uint32Array(id),1));return r}

/* the camera always looks at a held item from behind, so its triangles are stored nearest first: hidden faces are then
   skipped before they are lit. 48 distance steps keep neighbours together (cheap for the corner cache too). */
const EYE=[-.25,.3,.75],BINS=48;
function nearFirst(p,ix){const n=ix.length/3|0,d=new Float32Array(n),b=new Uint8Array(n),st=new Int32Array(BINS+1),ex=EYE[0],ey=EYE[1],ez=EYE[2];let lo=1e9,hi=0;
 for(let t=0,i=0;t<n;t++,i+=9){const x=p[i]+p[i+3]-2*ex,y=p[i+1]+p[i+4]-2*ey,z=p[i+2]+p[i+5]-2*ez,l=Math.sqrt(x*x+y*y+z*z);d[t]=l;if(l<lo)lo=l;if(l>hi)hi=l}
 const k=(BINS-.01)/(hi-lo||1);for(let t=0;t<n;t++){b[t]=(d[t]-lo)*k;st[b[t]+1]++}for(let i=0;i<BINS;i++)st[i+1]+=st[i];
 const o=new ix.constructor(ix.length);for(let t=0;t<n;t++){const q=st[b[t]]++*3;o[q]=ix[t*3];o[q+1]=ix[t*3+1];o[q+2]=ix[t*3+2]}ix.set(o)}

/* ---------- solidity map: every closed piece is filled into a small grid, then blurred ---------- */
const OPEN={CircleGeometry:1,PlaneGeometry:1,RingGeometry:1};
function field(pieces,box,cells=100000,want3D=true){
 const s=box.max.clone().sub(box.min),PADDING=.03;s.addScalar(PADDING*2);const mn=box.min.clone().subScalar(PADDING);
 const cell=Math.max(.0075,Math.cbrt(s.x*s.y*s.z/cells)),nx=Math.ceil(s.x/cell),ny=Math.ceil(s.y/cell),nz=Math.ceil(s.z/cell),a=new Float32Array(nx*ny*nz);
 const size=new THREE.Vector3(nx*cell,ny*cell,nz*cell);
 for(const g of pieces){const p=g.attributes.position.array;const cols=new Map();
  for(let i=0;i<p.length;i+=9){
   const x0=(p[i]-mn.x)/cell,y0=(p[i+1]-mn.y)/cell-.5013,z0=(p[i+2]-mn.z)/cell-.5017,x1=(p[i+3]-mn.x)/cell,y1=(p[i+4]-mn.y)/cell-.5013,z1=(p[i+5]-mn.z)/cell-.5017,x2=(p[i+6]-mn.x)/cell,y2=(p[i+7]-mn.y)/cell-.5013,z2=(p[i+8]-mn.z)/cell-.5017;
   const D=(y1-y0)*(z2-z0)-(y2-y0)*(z1-z0);if(Math.abs(D)<1e-9)continue;
   const ya=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),yb=Math.min(ny-1,Math.floor(Math.max(y0,y1,y2))),za=Math.max(0,Math.ceil(Math.min(z0,z1,z2))),zb=Math.min(nz-1,Math.floor(Math.max(z0,z1,z2)));
   for(let y=ya;y<=yb;y++)for(let z=za;z<=zb;z++){const u=((y-y0)*(z2-z0)-(y2-y0)*(z-z0))/D,v=((y1-y0)*(z-z0)-(y-y0)*(z1-z0))/D;if(u<0||v<0||u+v>1)continue;
    const k=z*ny+y,x=x0+u*(x1-x0)+v*(x2-x0),l=cols.get(k);l?l.push(x):cols.set(k,[x])}}
  for(const[k,l]of cols){if(l.length&1)continue;l.sort((q,r)=>q-r);const y=k%ny,z=(k-y)/ny,b=(z*ny+y)*nx;
   for(let i=0;i<l.length;i+=2){const xa=Math.max(0,l[i]),xb=Math.min(nx,l[i+1]);for(let x=Math.floor(xa);x<xb;x++){const c=Math.min(xb,x+1)-Math.max(xa,x);if(c>a[b+x])a[b+x]=c}}}}
 /* two box blurs per axis are close to a soft round one */
 const line=new Float32Array(Math.max(nx,ny,nz)),blur=(n,st,m1,s1,m2,s2)=>{for(let i=0;i<m1;i++)for(let j=0;j<m2;j++){const o=i*s1+j*s2;for(let r=0;r<2;r++){for(let k=0;k<n;k++)line[k]=a[o+k*st];for(let k=0;k<n;k++)a[o+k*st]=((k?line[k-1]:0)+line[k]+(k<n-1?line[k+1]:0))/3}}};
 blur(nx,1,ny,nx,nz,nx*ny);blur(ny,nx,nx,1,nz,nx*ny);blur(nz,nx*ny,nx,1,ny,nx);
 const d=new Uint8Array(a.length);for(let i=0;i<d.length;i++)d[i]=Math.min(255,a[i]*255);
 let tex=null;if(want3D&&renderer.capabilities.isWebGL2){tex=new THREE.DataTexture3D(d,nx,ny,nz);tex.format=THREE.RedFormat;tex.type=THREE.UnsignedByteType;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true}
 return want3D?{mn,size,tex}:{mn,size,d,nx,ny,nz,cell}}

/* ---------- surface patterns in one texture: r smudges, g scratches, b grip stipple, a wood grain ---------- */
const PATT=(()=>{const N=256,sm=fbm(N,6,3,411),fi=fbm(N,64,1,412),w=fbm(N,4,2,413),d=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,cx=x%32-16,cy=(y+((x>>5)&1)*16)%32-16,dot=Math.max(0,1-Math.hypot(cx,cy)/13);
  d[i*4]=clamp(sm[i],0,1)*255;d[i*4+1]=clamp(fi[(y*N)+(x>>3)]*1.1,0,1)*255;d[i*4+2]=Math.min(1,dot*1.6)*255;
  const gr=.5+.5*Math.sin((y/N*14+w[i]*3.2)*Math.PI*2);d[i*4+3]=clamp(.25+gr*.55+(fi[y*N+(x>>4)]-.5)*.5,0,1)*255}
 const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();

/* ---------- the paint ---------- */
/* the studio light round the guns (see studioEnv in gunmodels.js) as a formula: sky-to-floor colours plus four soft lamps.
   It stands in for about 16 picture lookups per pixel, which was the slowest part of drawing a gun. */
const STUDIO=`
vec3 stSky(float y){return y>0.?mix(vec3(.70,.64,.55),vec3(.87,.89,.92),pow(y,.6)):mix(vec3(.70,.64,.55),vec3(.15,.13,.115),min(1.,-y*3.));}
vec3 studio(vec3 r,float ro){
 vec4 d=vec4(dot(r,vec3(-.319,.894,-.319)),dot(r,vec3(.932,.311,-.186)),dot(r,vec3(.119,.296,-.948)),dot(r,vec3(-.843,.241,-.482)));
 float s=mix(26.,2.2,sqrt(ro));vec4 l=exp((d-1.)*s*vec4(1.2,1.,1.3,2.));
 vec3 g=mix(stSky(r.y),vec3(.6,.565,.52)+vec3(.30,.33,.36)*r.y,ro*.85);
 return g+vec3(1.,1.,.97)*dot(l,vec4(1.9,1.35,.95,.6))*mix(1.,.34,ro);}
`;
const V_PARS='attribute vec4 aC;attribute vec4 aM;attribute vec3 aP;varying vec4 vC;varying vec4 vM;varying vec3 vP;varying vec3 vN0;\n',V_MAIN='\nvC=aC;vM=aM;vP=aP;vN0=normal;\n';
function patch(mat,F,low){
 if(low){ /* Low graphics: colour, worn edges and contact shadows are worked out per corner, so a pixel costs no more than plain paint */
  mat.onBeforeCompile=sh=>{if(F.tex)sh.uniforms.gF={value:F.tex};sh.uniforms.gSz={value:F.size};
   sh.vertexShader='attribute vec4 aC;attribute vec4 aM;attribute vec3 aP;varying vec3 vC;uniform vec3 gSz;\n'+(F.tex?'uniform mediump sampler3D gF;\n':'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat gao='+(F.tex?'1.-smoothstep(.06,.66,texture(gF,aP+normal*.022/gSz).r)':'1.')+';vC=aC.rgb*mix(.86,1.05,smoothstep(.1,.75,aP.y));vC=mix(vC,vC*1.3+.09,aC.a*aM.z*.75)*mix(.35,1.,gao);\n');
   sh.fragmentShader='varying vec3 vC;\n'+sh.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vC;')};
  mat.customProgramCacheKey=()=>'gunfinishL'+(F.tex?1:0);return mat}
 mat.onBeforeCompile=sh=>{
  sh.uniforms.gSz={value:F.size};sh.uniforms.gT={value:PATT};if(F.tex)sh.uniforms.gF={value:F.tex};
  sh.vertexShader=V_PARS+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+V_MAIN);
  let f=sh.fragmentShader;
  f='varying vec4 vC;varying vec4 vM;varying vec3 vP;varying vec3 vN0;uniform vec3 gSz;uniform sampler2D gT;\n'+(F.tex?'uniform mediump sampler3D gF;\n':'')+f;
  f=f.replace('#include <color_fragment>',`
 vec3 gn=normalize(vN0),gab=abs(gn),gp=vP*gSz;
 ${F.tex?'float gao=1.-smoothstep(.06,.66,texture(gF,vP+gn*.022/gSz).r);':'float gao=1.;'}
 vec2 guv=gab.x>.6?gp.zy:gab.y>.6?gp.zx:gp.xy;
 float gE=vC.a*vM.z,gGrip=step(.2,vM.w)*step(vM.w,.5),gWood=step(.5,vM.w)*step(vM.w,.8);
 vec4 gt1=texture2D(gT,guv*(gGrip>.5?17.:2.7)); /* one lookup holds every pattern; grips read it smaller */
 vec3 gc=vC.rgb*(.93+.14*gt1.r);
 gc*=mix(1.,mix(.62,1.16,gt1.b),gGrip)*mix(1.,mix(.6,1.14,gt1.a),gWood);
 gc*=mix(.86,1.05,smoothstep(.1,.75,vP.y));
 gc=mix(gc,gc*1.3+.09,gE*(.55+.45*gt1.g));
 diffuseColor.rgb*=gc*mix(.3,1.,gao);
`);
   f=f.replace('void main() {',STUDIO+'void main() {')
    .replace('#include <lights_fragment_maps>',`
 vec3 wn=inverseTransformDirection(normal,viewMatrix);iblIrradiance+=PI*(vec3(.6,.565,.52)+vec3(.30,.33,.36)*wn.y);
 radiance+=studio(inverseTransformDirection(reflect(-geometry.viewDir,normal),viewMatrix),material.specularRoughness);
`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vM.y+(gt1.r-.5)*.2+gGrip*(.5-gt1.b)*.2-gE*.06,.08,1.);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.x;')
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular*=gao;reflectedLight.indirectDiffuse*=mix(.72,1.,gao);reflectedLight.directSpecular*=mix(.35,1.,gao);');
  f=f.replace('#include <tonemapping_fragment>','#include <tonemapping_fragment>\n{vec3 g=gl_FragColor.rgb;float t=max(g.r,max(g.g,g.b));if(t>.66){float q=.66+.34*(1.-exp((.66-t)/.34));g*=q/t;g=mix(g,vec3(q),clamp((t-1.)*.16,0.,.3));gl_FragColor.rgb=g;}}');
  sh.fragmentShader=f};
 mat.customProgramCacheKey=()=>'gunfinishH'+(F.tex?1:0);
 return mat}
function finishMat(F){const m=patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:1,envMap:G.ENV,envMapIntensity:1}),F,false);m.userData.fin=F;return m}
/* the Low graphics version: same colours and contact shadows, cheaper light */
G.finishLow=m=>patch(new THREE.MeshLambertMaterial({color:0xffffff}),m.userData.fin,true);

/* ---------- finish a model: groups = every group that shares one gun space (body and moving parts at rest) ----------
   Each group ends up with one painted mesh plus one mesh per special material (glow, glass, decals). */
G.kit={crease,field,PATT}; /* shared with the enemy models */
const canPaint=m=>!m.userData.fin&&m.isMeshStandardMaterial&&!m.transparent&&!m.map&&m.emissive.getHex()===0;
G.finish=function(groups,space){
 const all=[],bx=new THREE.Box3(),solid=[],m4=new THREE.Matrix4(),v=new THREE.Vector3();space.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(space.matrixWorld).invert();
 for(const gr of groups){const gi=new THREE.Matrix4().copy(gr.matrixWorld).invert(),list=[];
  gr.traverse(o=>{if(!o.isMesh||!canPaint(o.material))return;const type=o.geometry.type;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   g.applyMatrix4(m4.multiplyMatrices(inv,o.matrixWorld));if(!OPEN[type]){crease(g);solid.push(g)}g.computeBoundingBox();bx.union(g.boundingBox);list.push({o,g})});
  all.push({gr,list,back:new THREE.Matrix4().multiplyMatrices(gi,space.matrixWorld)})}
 if(!solid.length&&bx.isEmpty()){for(const{gr}of all)G.bake(gr);return null}
 /* wide thin arms (crossbow limbs) would waste the grid */
 bx.min.x=Math.max(bx.min.x,-.22);bx.max.x=Math.min(bx.max.x,.22);
 const F=field(solid,bx),mat=finishMat(F),c=new THREE.Color();
 for(const{gr,list,back}of all){if(!list.length){G.bake(gr);continue}
  let n=0;for(const{g}of list)n+=g.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),aC=new Uint8Array(n*4),aM=new Uint8Array(n*4),aP=new Float32Array(n*3);let k=0;
  for(const{o,g}of list){const m=o.material,u=m.userData,q=g.attributes.position.array,cnt=q.length/3,e=g.attributes.aE,col=m.vertexColors&&g.attributes.color;
   pos.set(q,k*3);nor.set(g.attributes.normal.array,k*3);c.copy(m.color);
   const M0=Math.round(m.metalness*255),M1=Math.round(m.roughness*255),M2=Math.round((u.wear===undefined?.6:u.wear)*255),M3=Math.round((PAT[u.pat]||0)*255);
   for(let i=0;i<cnt;i++){const j=k+i;aP[j*3]=(q[i*3]-F.mn.x)/F.size.x;aP[j*3+1]=(q[i*3+1]-F.mn.y)/F.size.y;aP[j*3+2]=(q[i*3+2]-F.mn.z)/F.size.z;
    aC[j*4]=Math.min(255,c.r*(col?col.getX(i):1)*255);aC[j*4+1]=Math.min(255,c.g*(col?col.getY(i):1)*255);aC[j*4+2]=Math.min(255,c.b*(col?col.getZ(i):1)*255);aC[j*4+3]=e?e.getX(i)*255:0;
    aM[j*4]=M0;aM[j*4+1]=M1;aM[j*4+2]=M2;aM[j*4+3]=M3}
   k+=cnt;g.dispose();o.parent.remove(o);o.geometry.dispose()}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  g.setAttribute('aC',new THREE.BufferAttribute(aC,4,true));g.setAttribute('aM',new THREE.BufferAttribute(aM,4,true));g.setAttribute('aP',new THREE.BufferAttribute(aP,3));
  const pos0=pos.slice();g.applyMatrix4(back);g=weld(g);nearFirst(pos0,g.index.array);g.computeBoundingSphere();
  G.bake(gr); /* whatever is left: glow, glass, decals */
  const me=new THREE.Mesh(g,mat);me.renderOrder=-.8;gr.add(me)}
 return mat};
})();
