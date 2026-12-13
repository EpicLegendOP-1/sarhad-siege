/* Sarhad Siege · close-up detail on enemies (looks only). Their suits get a woven fabric and their armour and steel
   get fine scratches and wear, drawn straight onto the model from all three sides (no seams), fading out with
   distance so far enemies look exactly as before. Medium and up; Low keeps the plain look. */
'use strict';
(function(){
/* one small tiling picture: green = scratches and scuffs (hard parts), blue = fabric weave (soft parts) */
const TEX=(()=>{const N=256,g=fbm(N,4,5,121),f=fbm(N,32,2,122),c=document.createElement('canvas');c.width=c.height=N;
 const x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data,scr=new Float32Array(N*N),r=gRand(123);
 for(let k=0;k<70;k++){let px=r()*N,py=r()*N;const a=r()*Math.PI,len=6+r()*34,v=(r()<.7?.55:-.35)*(.4+r()*.6);
  for(let t=0;t<len;t++){const i=((py|0)%N+N)%N*N+((px|0)%N+N)%N;scr[i]+=v;px+=Math.cos(a);py+=Math.sin(a)}}
 const W=N/12;
 for(let y=0;y<N;y++)for(let X=0;X<N;X++){const i=y*N+X,cx=X/W|0,cy=y/W|0,u=(X%W)/W,v=(y%W)/W,t=(cx+cy)%2?Math.sin(u*Math.PI):Math.sin(v*Math.PI);
  d[i*4]=128;
  d[i*4+1]=clamp(.62+(g[i]-.5)*.5+(f[i]-.5)*.06+scr[i]*.5,0,1)*255;
  d[i*4+2]=clamp(.55+(t-.5)*.16+(g[i]-.5)*.5+(f[i]-.5)*.05,0,1)*255;d[i*4+3]=255}
 x.putImageData(im,0,0);const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return T})();
function detail(m){
 if(m.userData.edet||!m.isMeshStandardMaterial||m.transparent||m.userData.glow)return;m.userData.edet=1;
 const fast=!!gq().lam;
 m.onBeforeCompile=sh=>{sh.uniforms.tEDet={value:TEX};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tEDet;varying vec3 vOP;varying vec3 vON;')
   .replace('#include <map_fragment>','#include <map_fragment>\n'+
    'float eF=1.0-smoothstep(6.0,26.0,1.0/gl_FragCoord.w);float eV=0.54;'+
    (fast
     ?'if(eF>0.001){vec3 aN=abs(vON);vec2 eUV=aN.x>aN.y&&aN.x>aN.z?vOP.yz:aN.y>aN.z?vOP.xz:vOP.xy;vec4 eT=texture2D(tEDet,eUV*1.6);eV=mix(eT.b,eT.g,smoothstep(0.08,0.25,metalness));}'
     :'if(eF>0.001){vec3 eW=pow(abs(normalize(vON)),vec3(4.0));eW/=eW.x+eW.y+eW.z;vec3 eP=vOP*1.6;vec4 eT=texture2D(tEDet,eP.yz)*eW.x+texture2D(tEDet,eP.xz)*eW.y+texture2D(tEDet,eP.xy)*eW.z;eV=mix(eT.b,eT.g,smoothstep(0.08,0.25,metalness));}')+
    'diffuseColor.rgb*=mix(1.0,0.62+0.7*eV,eF*0.7);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.0,0.85+0.3*eV,eF),0.04,1.0);');};
 m.customProgramCacheKey=()=>fast?'ssedet1':'ssedet';m.needsUpdate=true}
function dressDetail(e){if(!e||!e.g||!gq().pbr)return;e.g.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material))detail(o.material)})}
const _me=makeEnemy;makeEnemy=function(type,x,z){const e=_me(type,x,z);try{dressDetail(e)}catch(err){console.warn('enemy detail',err)}return e};
window.EDETAIL={detail,dressDetail};
})();
