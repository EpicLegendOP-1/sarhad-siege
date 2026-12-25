/* Sarhad Siege · blocky players and skins.
   In a Duel the other player is drawn as a blocky character (cube head, block body, block arms and legs) wearing
   their chosen skin. Skins are pixel pictures painted in code onto one small texture per skin, so they cost one
   material and look sharp up close. The old body stays hidden underneath as the hitbox, so aim and damage are
   exactly the same as before. The Skins tab on the main menu shows every skin on a spinning model. All skins are free,
   except exclusive skins (owner:'Name'), which only that account can wear. Other players' games check with the server
   that the rival really is that account before they show an exclusive skin (supabase/skins.sql). */
'use strict';
(function(){
if(typeof DUEL==='undefined')return;
/* ---------- the skins (all original designs) ---------- */
const LIST=[
 {id:'recruit',name:'Recruit',info:'Khaki shirt, blue jeans',skin:0xc98d64,hair:0x3b2a1c,hairCut:'short',shirt:0xb39a6b,trim:0x8c774f,pants:0x34507a,shoe:0x2a2420,pat:'pocket'},
 {id:'ranger',name:'Ranger',info:'Woodland camo and cap',skin:0xa8714c,hair:0x1e1a16,hairCut:'cap',hat:0x4a5a32,shirt:0x55663a,trim:0x3d4a2a,pants:0x4a5636,shoe:0x2a2318,pat:'camo',camo:[0x3a4a28,0x6b7a48,0x2a2a1e]},
 {id:'dune',name:'Dune Scout',info:'Desert scarf and goggles',skin:0x8d5a3a,hair:0x2a1d14,hairCut:'wrap',hat:0xd9c08c,shirt:0xc8ad7a,trim:0x9a7f52,pants:0xa88d5e,shoe:0x5a4030,pat:'scarf',goggles:0x5fd0ff},
 {id:'nightops',name:'Night Ops',info:'Black suit, cyan visor',skin:0x1e2226,hair:0x15181b,hairCut:'helmet',hat:0x22272c,shirt:0x24292f,trim:0x15181b,pants:0x1c2024,shoe:0x101214,pat:'vest',visor:0x50e0ff},
 {id:'medic',name:'Field Medic',info:'White coat with a red cross',skin:0xe0b08a,hair:0x6b4a2a,hairCut:'side',shirt:0xeef0f2,trim:0xc8ccd0,pants:0x5a6470,shoe:0x2e3238,pat:'cross',mark:0xd83a3a},
 {id:'striker',name:'Striker',info:'Red and white sports kit',skin:0xb57b52,hair:0x111111,hairCut:'spike',shirt:0xd8343a,trim:0xf4f4f4,pants:0xf0f0f0,shoe:0x1a1a1a,pat:'stripe',num:'9'},
 {id:'frost',name:'Frost',info:'Ice blue jacket and beanie',skin:0xf0c8a8,hair:0xe8d27a,hairCut:'beanie',hat:0x2f7fd0,shirt:0x7ec8f0,trim:0xffffff,pants:0x2e4f7a,shoe:0xe8eef4,pat:'zip'},
 {id:'lava',name:'Magma',info:'Glowing cracks, made of rock',skin:0x2b2624,hair:0x2b2624,hairCut:'none',shirt:0x332c28,trim:0x1d1917,pants:0x2b2624,shoe:0x1a1614,pat:'cracks',glow:0xff7a1a,eyes:0xffb020},
 {id:'robot',name:'Unit 7',info:'Steel robot with a screen face',skin:0x9aa3ab,hair:0x9aa3ab,hairCut:'none',shirt:0x7d868e,trim:0x5a6168,pants:0x6c747b,shoe:0x3e444a,pat:'panel',screen:0x3dff9a},
 {id:'royal',name:'Royal Guard',info:'Purple coat with gold trim',skin:0xd29a72,hair:0x2a1a10,hairCut:'short',hat:0xf2c440,crown:1,shirt:0x5a2a8a,trim:0xf2c440,pants:0x2a1a44,shoe:0x1a1022,pat:'royal'},
 {id:'shadow',name:'Shadow',info:'Dark hood, red eyes',skin:0x1a1a1f,hair:0x26262e,hairCut:'hood',shirt:0x26262e,trim:0x3a3a46,pants:0x1e1e24,shoe:0x121216,pat:'hoodie',eyes:0xff3a3a},
 {id:'gold',name:'Golden Hero',info:'Shiny gold armour',skin:0xd9a54a,hair:0xb88a2e,hairCut:'helmet',hat:0xe8b84a,shirt:0xe2b046,trim:0xa87a22,pants:0xc8962e,shoe:0x8a6418,pat:'armor',visor:0x2a2a2a,shine:1},
 /* exclusive: only the account EpicLegendOP can wear it. All black, gold crown with gems (a real 3D crown, see crown()),
    white eyes, red drip, glowing green EL on the chest, red shoes */
 {id:'epiclegend',name:'EpicLegend',info:'Black king with a gold crown',owner:'EpicLegendOP',skin:0x1b1b1f,hair:0x1b1b1f,hairCut:'none',shirt:0x1d1d21,trim:0x121215,pants:0x18181c,shoe:0xd42222,pat:'el',mark:0x14d838,eyes:0xffffff,drip:0xd42222,lit:[0x14d838,0xffffff],crown3d:1}
];
const BY={};for(const s of LIST)BY[s.id]=s;
/* ---------- part sizes in pixels (1 px = 6.25 cm). Legs are a bit longer than the arms so the head lines up with the hitbox ---------- */
const PX=.0625,PART={head:[8,8,8],body:[8,12,4],arm:[4,12,4],leg:[4,14,4]};
/* each part's six faces get a spot in a 64 x 64 picture */
const FACES=['r','l','t','b','f','k']; /* the order three.js uses for box faces: +x, -x, +y, -y, +z (front), -z (back) */
const LAYOUT={};{let x=0,y=0,rowH=0;const put=(key,w,h)=>{if(x+w>64){x=0;y+=rowH;rowH=0}LAYOUT[key]=[x,y,w,h];x+=w;rowH=Math.max(rowH,h)};
 for(const p of['head','body','arm','leg']){const[w,h,d]=PART[p];put(p+'f',w,h);put(p+'k',w,h);put(p+'r',d,h);put(p+'l',d,h);put(p+'t',w,d);put(p+'b',w,d)}}
/* a tiny repeatable "random" number per pixel, for cloth and rock grain */
const hash=(a,b,c)=>{let h=(a*374761393+b*668265263+c*2147483647)>>>0;h=(h^(h>>>13))*1274126177>>>0;return((h^(h>>>16))>>>0)/4294967295};
const shade=(c,k)=>{const r=(c>>16)&255,g=(c>>8)&255,b=c&255,f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return(f(r)<<16)|(f(g)<<8)|f(b)};
const mix=(a,b,t)=>{const f=s=>((a>>s)&255)*(1-t)+((b>>s)&255)*t;return(Math.round(f(16))<<16)|(Math.round(f(8))<<8)|Math.round(f(0))};
/* ---------- painting: what colour is pixel (x, y) on face F of part P ---------- */
function px(S,P,F,x,y,w,h){
 const n=hash(x+(P.length*17),y+F.charCodeAt(0)*7,S.id.length),grain=.93+n*.12;
 if(P==='head'){
  const cut=S.hairCut,hairC=S.hair,hat=S.hat||S.hair;
  if(F==='t')return shade(cut==='none'?S.skin:(cut==='cap'||cut==='beanie'||cut==='helmet'||cut==='wrap'||cut==='hood')?hat:hairC,grain);
  if(F==='b')return shade(S.skin,.8);
  const front=F==='f',back=F==='k';
  /* hair, hats and helmets */
  if(S.crown&&y<2){if(y===0)return x%2?shade(S.hat,1.05):shade(hairC,grain);return front&&(x===3||x===4)?0xd83a3a:shade(S.hat,grain)}
  if(cut==='helmet'){if(y<3||(!front&&y<6)||(!front&&(x===0||x===w-1)&&y<7))return shade(hat,grain*(y===2?.85:1));}
  if(cut==='beanie'){if(y<2)return shade(hat,grain*(x%2?.9:1));if(y===2)return shade(S.trim,grain);if(!front&&y<5)return shade(hairC,grain)}
  if(cut==='cap'){if(y<2)return shade(hat,grain);if(front&&y===2)return shade(shade(hat,.75),grain);if(!front&&y<4)return shade(hairC,grain)}
  if(cut==='wrap'){if(y<2||(!front&&y<7))return shade(hat,grain*((x+y)%3?1:.9));if(front&&y>=5)return shade(hat,grain*((x+y)%3?.95:.85))}
  if(cut==='hood'){if(y<2||(!front&&y<8)||(front&&(x===0||x===w-1)))return shade(hairC,grain*(y===1?.85:1));}
  if(cut==='short'||cut==='side'){if(y<2||(!front&&y<4)||(front&&y===2&&(cut==='side'?x<5:(x===0||x===w-1))))return shade(hairC,grain)}
  if(cut==='spike'){if(y<2||(front&&y===2&&x%2===0)||(!front&&y<4))return shade(hairC,grain*(x%2?.85:1))}
  if(!front)return shade(S.skin,grain*(F==='k'?.92:.96));
  /* the face */
  if(S.pat==='el'){if(y===3&&(x===1||x===2||x===5||x===6))return S.eyes;if(x===5&&y>=4&&y<=6)return y===6?shade(S.drip,.72):S.drip;return shade(S.skin,grain)}
  if(S.screen){if(x===0||x===w-1||y===1||y===7)return shade(0x3e444a,grain);if(y===3&&(x===2||x===5))return S.screen;if(y===5&&x>=2&&x<=5)return mix(S.screen,0x0a2a1a,.35);return 0x0d1a14}
  if(S.visor&&y>=3&&y<=4)return y===3?S.visor:shade(S.visor,.7);
  if(S.goggles&&y===3&&x>=1&&x<=6)return x===1||x===6||x===3||x===4?0x2a2a2a:S.goggles;
  if(S.pat==='cracks'){if(y===3&&(x===2||x===5))return S.eyes;if((x+y*3)%7===0)return S.glow;return shade(S.skin,grain)}
  if(S.eyes&&y===3&&(x===2||x===5))return S.eyes;
  if(y===3&&(x===1||x===6))return 0xf4f4f4;
  if(y===3&&(x===2||x===5))return 0x2a3a5a;
  if(y===2&&(x>=1&&x<=2||x>=5&&x<=6)&&S.hairCut!=='helmet')return shade(S.hair,.9);
  if(y===5&&(x===3||x===4))return shade(S.skin,.78);
  if(y===6&&x>=2&&x<=5)return x===2||x===5?shade(S.skin,.82):0x7a3a32;
  return shade(S.skin,grain);
 }
 if(P==='leg'){
  if(F==='b')return shade(S.shoe,.8);if(F==='t')return shade(S.pants,.8);
  if(y>=h-(S.pat==='el'?3:2))return shade(y===h-1?shade(S.shoe,.8):S.shoe,grain);
  let c=S.pants;
  if(S.pat==='camo')c=S.camo[Math.floor(hash(Math.floor(x/2),Math.floor((y+F.charCodeAt(0))/2),3)*3)];
  if(S.pat==='cracks'&&(x*5+y*3+F.length)%9===0)return S.glow;
  if(S.pat==='panel'&&(y===4||y===9))return shade(c,.7);
  if(S.pat==='stripe'&&(F==='r'||F==='l')&&x===1)return S.shirt;
  if(S.pat==='royal'&&(F==='r'||F==='l')&&x===1)return S.trim;
  if(y===0)return shade(c,.8);
  if((y===6||y===7)&&F==='f'&&S.pat!=='panel')return shade(c,.9);
  return shade(c,grain);
 }
 if(P==='arm'){
  if(F==='b')return shade(S.skin,.85);
  const sleeve=S.pat==='el'||S.pat==='vest'||S.pat==='armor'||S.pat==='panel'||S.pat==='hoodie'||S.pat==='cracks'?12:S.pat==='stripe'?5:7;
  if(y>=h-2)return S.pat==='armor'||S.pat==='vest'?shade(S.trim,grain):shade(S.skin,grain*(y===h-1?.9:1));
  if(y<sleeve||F==='t'){let c=S.shirt;
   if(S.pat==='camo')c=S.camo[Math.floor(hash(Math.floor(x/2),Math.floor(y/2)+F.length,5)*3)];
   if(S.pat==='cracks'&&(x*3+y*5)%8===0)return S.glow;
   if(S.pat==='panel'&&(y===3||y===8))return shade(c,.7);
   if((S.pat==='royal'||S.pat==='zip')&&y===sleeve-1)return S.trim;
   if(S.pat==='stripe'&&y===sleeve-1)return S.trim;
   if(S.pat==='cross'&&y===2)return S.mark;
   if(S.pat==='armor'&&(y===0||y===5))return shade(S.trim,grain);
   return shade(c,grain*(y===sleeve-1?.88:1))}
  return shade(S.skin,grain);
 }
 /* body */
 if(F==='t'||F==='b')return shade(F==='b'?S.pants:S.shirt,.82);
 let c=S.shirt;const mid=w/2,front=F==='f';
 if(S.pat==='camo')c=S.camo[Math.floor(hash(Math.floor(x/2),Math.floor(y/2)+F.length,7)*3)];
 if(S.pat==='el'){if(y>=h-2)return shade(S.pants,grain);if(front&&((x===1&&y>=1&&y<=5)||((y===1||y===5)&&x>=1&&x<=3)||(y===3&&x>=1&&x<=2)||(x===5&&y>=4&&y<=9)||(y===9&&x>=5&&x<=7)))return S.mark;return shade(c,grain)}
 if(y>=h-2){if(y===h-2&&(S.pat!=='hoodie'))return front&&(x===3||x===4)?0xb8b0a0:shade(0x2a2420,grain);return shade(S.pants,grain)}
 switch(S.pat){
  case'pocket':if(front&&y>=3&&y<=4&&(x===1||x===2||x===5||x===6))return shade(S.trim,grain);if(front&&y===0&&x>=3&&x<=4)return shade(S.skin,grain);break;
  case'camo':if(front&&y===0&&x>=2&&x<=5)return shade(S.skin,grain);break;
  case'scarf':if(y<3)return shade(S.hat,grain*((x+y)%2?1:.9));if(front&&y===3&&(x===5||x===6))return shade(S.hat,grain*.9);if(front&&y===7&&x>0&&x<w-1)return shade(S.trim,grain);break;
  case'vest':if(front&&y>=1&&y<=7&&x>=1&&x<=6){if(y===3&&x%2)return 0x3a4048;return shade(S.trim,grain)}if(front&&y===2&&x===6)return S.visor;break;
  case'cross':if(front&&(((x===3||x===4)&&y>=2&&y<=7)||((y===4||y===5)&&x>=1&&x<=6)))return S.mark;if(front&&(x===0||x===w-1))return shade(S.trim,grain);break;
  case'stripe':if(front&&y===0)return S.trim;if(front&&y>=2&&y<=6&&x>=3&&x<=4)return S.trim;if(F==='k'&&y>=2&&y<=7&&((x===2||x===5)||(y===2||y===7)&&x>=2&&x<=5))return S.trim;if((F==='r'||F==='l')&&x===1)return S.trim;break;
  case'zip':if(front&&x===3)return 0xd8dde2;if(front&&y===0)return S.trim;if(front&&y===5&&(x===1||x===6))return shade(c,.8);break;
  case'cracks':if((x*7+y*3+F.length*5)%11===0||(front&&y===5&&x>=2&&x<=5))return S.glow;break;
  case'panel':if(front&&y>=2&&y<=6&&x>=2&&x<=5)return y===4&&x===3?S.screen:shade(0x3e444a,grain);if(x===0||x===w-1)return shade(c,.75);break;
  case'royal':if(front&&(x===3||x===4))return S.trim;if(front&&y%3===1&&(x===2||x===5))return S.trim;if(y===0)return S.trim;break;
  case'hoodie':if(front&&y>=6&&y<=8&&x>=1&&x<=6)return shade(c,.8);if(front&&y<=4&&(x===3||x===4)&&y>0)return 0xb8b8c0;break;
  case'armor':if(front&&y>=1&&y<=5&&x>=1&&x<=6)return shade(S.trim,grain*(y===1||x===1||x===6?.9:1.05));if(front&&y>=6&&y%2===0)return shade(S.trim,grain);break;
 }
 return shade(c,grain);
}
/* the texture for one skin: each design pixel becomes 2 x 2 texture pixels with a little grain, and the edges of
   every block are a shade darker, so the blocks read clearly. 128 x 128, drawn crisp (no blur when scaled up) */
const TEXC={},K=2,AT=64*K,ATC={};
/* the colours that glow a little (eyes, visors, lava cracks, screens, letters) */
const litKeys=S=>[S.glow,S.screen,S.visor,S.eyes,...(S.lit||[])].filter(Boolean);
function atlas(S){if(ATC[S.id])return ATC[S.id];const c=document.createElement('canvas');c.width=c.height=AT;const g=c.getContext('2d'),im=g.createImageData(AT,AT),d=im.data;
 const glow=litKeys(S);
 for(const p in PART)for(const F of FACES){const[ox,oy,w,h]=LAYOUT[p+F];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const base=px(S,p,F,x,y,w,h),lit=glow.includes(base);
  for(let sy=0;sy<K;sy++)for(let sx=0;sx<K;sx++){const X=x*K+sx,Y=y*K+sy;let col=base;
   if(!lit){let k=.95+hash(X+ox*K,Y+oy*K,9)*.1;if(X===0||Y===0||X===w*K-1||Y===h*K-1)k*=.86;if(S.shine&&(X+Y)%7===0)k*=1.14;col=shade(col,k)}
   const i=((oy*K+Y)*AT+ox*K+X)*4;d[i]=(col>>16)&255;d[i+1]=(col>>8)&255;d[i+2]=col&255;d[i+3]=255}}}
 g.putImageData(im,0,0);return ATC[S.id]=c}
function tex(S){if(TEXC[S.id])return TEXC[S.id];const t=new THREE.CanvasTexture(atlas(S));t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;t.anisotropy=1; /* anisotropic filtering would smear the pixels */
 return TEXC[S.id]=t}
const MATC={};
function skinMat(S){if(MATC[S.id])return MATC[S.id];const glow=litKeys(S).length;
 const m=new THREE.MeshStandardMaterial({map:tex(S),color:0xd4d4d4,roughness:S.shine?.35:S.screen?.45:.85,metalness:S.shine?.55:S.screen?.35:0});
 if(glow){m.emissive=new THREE.Color(0xffffff);m.emissiveMap=glowTex(S);m.emissiveIntensity=.9}
 return MATC[S.id]=m}
/* only the glowing pixels (eyes, visors, lava cracks, screens) light up */
function glowTex(S){const src=atlas(S),c=document.createElement('canvas');c.width=c.height=AT;const g=c.getContext('2d'),a=src.getContext('2d').getImageData(0,0,AT,AT),d=a.data;
 const keys=litKeys(S);
 for(let i=0;i<d.length;i+=4){const col=(d[i]<<16)|(d[i+1]<<8)|d[i+2];if(!keys.includes(col)){d[i]=d[i+1]=d[i+2]=0}}
 g.putImageData(a,0,0);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t}
/* a box with each face pointing at its spot in the skin picture */
const GEOC={};
function partGeo(p){if(GEOC[p])return GEOC[p];const[w,h,d]=PART[p],g=new THREE.BoxGeometry(w*PX,h*PX,d*PX),uv=g.attributes.uv;
 FACES.forEach((F,fi)=>{const[ox,oy,fw,fh]=LAYOUT[p+F];for(let k=0;k<4;k++){const i=fi*4+k,u=uv.getX(i),v=uv.getY(i);uv.setXY(i,(ox+u*fw)/64,1-(oy+(1-v)*fh)/64)}});
 uv.needsUpdate=true;return GEOC[p]=g}
/* ---------- the 3D crown: a gold band around the top of the head with a row of points and coloured gems.
   All gold blocks are joined into one mesh and all gems into another, so the crown costs two draw calls ---------- */
const CROWN={};
function joinBoxes(list){/* list of [w,h,d, x,y,z, colour] in pixels -> one geometry with vertex colours */
 const pos=[],nor=[],col=[],c=new THREE.Color();
 for(const[w,h,d,x,y,z,hex]of list){const g=new THREE.BoxGeometry(w*PX,h*PX,d*PX).toNonIndexed();g.translate(x*PX,y*PX,z*PX);
  const p=g.attributes.position,n=g.attributes.normal;c.setHex(hex);
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b)}g.dispose()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
function crown(){if(CROWN.gold)return CROWN;
 const gold=[],gems=[],G1=0xf2c230,G2=0xd9a520,GEM=[0xe8283a,0x2f6dff,0x9a3cff,0x2fd85a],R=4.5,T=.5;
 /* band: 2 px tall, sitting from 1 px below the top of the head to 1 px above it */
 gold.push([R*2,2,T,0,0,R-T/2,G1],[R*2,2,T,0,0,-R+T/2,G1],[T,2,R*2-T*2,R-T/2,0,0,G1],[T,2,R*2-T*2,-R+T/2,0,0,G1]);
 /* points: one block every other pixel along each side, corners always get one */
 for(let i=0;i<5;i++){const a=-4+i*2;
  gold.push([1,1,T,a,1.5,R-T/2,i%2?G2:G1],[1,1,T,a,1.5,-R+T/2,i%2?G2:G1],[T,1,1,R-T/2,1.5,a,i%2?G2:G1],[T,1,1,-R+T/2,1.5,a,i%2?G2:G1])}
 /* gems on all four sides, sticking out a little */
 for(let i=0;i<4;i++){const a=-3+i*2,k=GEM[i],k2=GEM[(i+2)%4];
  gems.push([1,1,.3,a,0,R+.1,k],[1,1,.3,-a,0,-R-.1,k2],[.3,1,1,R+.1,0,-a,k2],[.3,1,1,-R-.1,0,a,k])}
 CROWN.gold=joinBoxes(gold);CROWN.gems=joinBoxes(gems);
 CROWN.goldMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.75,roughness:.32,emissive:new THREE.Color(0x3a2a00),emissiveIntensity:.6});
 CROWN.gemMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.25});CROWN.gemMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("vec3 totalEmissiveRadiance = emissive;","vec3 totalEmissiveRadiance = emissive + vColor * .45;")}; /* gems glow in their own colour */
 return CROWN}
function addCrown(parent,y,out,castShadow){const C=crown();for(const[g,m]of[[C.gold,C.goldMat],[C.gems,C.gemMat]]){const o=new THREE.Mesh(g,m);o.position.set(0,y,0);o.castShadow=castShadow;o.userData.blocky=1;o.userData.crown=1;parent.add(o);out.push(o)}}
/* ---------- build the blocky body onto an enemy entry (the rival) ---------- */
function dress(e,id){const S=BY[id]||LIST[0],M=skinMat(S);
 if(e._blk){for(const m of e._blk)m.parent&&m.parent.remove(m)}
 /* hide the old soldier look (it keeps doing the hit tests), but not the gun the rival holds */
 if(!e._hid){e._hid=1;const keep=new Set();if(e._tg)e._tg.traverse(o=>keep.add(o));e.g.traverse(o=>{if((o.isMesh&&!keep.has(o))||(o.isSprite&&o.position.y<2.3))o.visible=false});delete e._lodNear}
 const out=[],add=(parent,p,x,y,z)=>{const m=new THREE.Mesh(partGeo(p),M);m.position.set(x,y,z);m.castShadow=!e.preview;m.receiveShadow=true;m.userData.blocky=1;parent.add(m);out.push(m);return m};
 const L=PART.leg[1]*PX,B=PART.body[1]*PX,H=PART.head[1]*PX; /* legs .875, body .75, head .5 */
 add(e.body,'body',0,L+B/2,0);add(e.body,'head',0,L+B+H/2,0);
 if(S.crown3d)addCrown(e.body,L+B+H,out,!e.preview);
 /* old pivots: legs at x +-.15, y .85; arms at x +-.42, y 1.55. The blocks are nudged so they meet the body */
 e.legs.forEach((g,i)=>{g.position.y=L;add(g,'leg',(i?-1:1)*.025,-L/2,0)});
 e.arms.forEach((g,i)=>{add(g,'arm',(i?-1:1)*.045,-.3,0)});
 e._blk=out;e._skin=S.id;return e}
/* ---------- my skin ---------- */
/* can this account wear the skin? Exclusive skins need the signed-in online account with that name */
const canWear=S=>!!S&&(!S.owner||(AUTH.kind==='online'&&String(AUTH.name||'').toLowerCase()===S.owner.toLowerCase()));
const SK={list:LIST,by:BY,mat:skinMat,atlas,dress,canWear,
 mine(){const s=AUTH.save&&AUTH.save.skin;if(canWear(BY[s]))return s;try{const l=localStorage.getItem('ss_skin');if(canWear(BY[l]))return l}catch(e){}return 'recruit'},
 set(id){if(!canWear(BY[id]))return;try{localStorage.setItem('ss_skin',id)}catch(e){}if(AUTH.save&&AUTH.key){AUTH.save.skin=id;AUTH.persist()}}};
window.SKINS=SK;SK.face=id=>{const S=BY[id]||BY.recruit;return S._img||(S._img=flat(S))};
/* the rival in a duel wears the skin they picked */
const _mk=DUEL.makeRival.bind(DUEL);
DUEL.makeRival=function(p){const e=_mk(p),o=p||this.opp;try{const id=o&&o.skin,S=BY[id];
 /* an exclusive skin is only shown once the server confirms the rival really is that account; until then they look like a Recruit */
 if(S&&S.owner){if(!this.isMulti||!this.isMulti()){if(OK[this.id]!==id){dress(e,'recruit');verify(this,e,S)}else dress(e,id)}else dress(e,String(o.name||'').toLowerCase()===S.owner.toLowerCase()?id:'recruit')}
 else dress(e,id)}catch(err){console.warn('blocky rival',err)}return e};
/* anyone could edit their game to send an exclusive skin's id, so ask the server who the rival is. Both players register
   the duel on the server with their real account (duel_open), and duel_who answers with the username behind that row */
const OK={};
function verify(D,e,S){const duel=D.id,o=D.opp;if(!duel||!o||!AUTH.sb||AUTH.kind!=='online')return;let n=0;
 const go=()=>{if(D.id!==duel)return;AUTH.sb.rpc('duel_who',{p_duel:duel,p_opp:o.uid}).then(r=>{if(D.id!==duel)return;
  if(r&&r.error){console.warn('duel_who',r.error.message);return}
  if(typeof r.data==='string'&&r.data.toLowerCase()===S.owner.toLowerCase()){OK[duel]=S.id;if(e._skin!==S.id){dress(e,S.id);e._fl=null}}
  else if(n<5)setTimeout(go,[1500,3000,5000,8000,12000][n++]) /* the rival's duel_open may still be on its way */},()=>{if(n<5)setTimeout(go,3000*++n)})};
 setTimeout(go,500)}
/* a hit flashes the blocks white for a moment */
const _up=DUEL.updRival.bind(DUEL);
DUEL.updRival=function(e,dt){_up(e,dt);if(e._blk){const f=e.hurt>0;if(f!==e._fl){e._fl=f;const S=BY[e._skin]||LIST[0];for(const m of e._blk)if(!m.userData.crown)m.material=f?hurtMat(S):skinMat(S)}}};
const HURT={};function hurtMat(S){return HURT[S.id]||(HURT[S.id]=(()=>{const m=skinMat(S).clone();m.emissive=new THREE.Color(0xff5040);m.emissiveMap=null;m.emissiveIntensity=.55;return m})())}

/* ---------- Skins tab ---------- */
SCREENS.push('skins');
let prev=null,prevSkin='',sel='';
function flat(S){/* a front view drawing for the cards */const a=atlas(S),c=document.createElement('canvas'),top=S.crown3d?3:0;c.width=16*4;c.height=(34+top)*4;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const draw=(key,x,y)=>{const[ox,oy,w,h]=LAYOUT[key];g.drawImage(a,ox*K,oy*K,w*K,h*K,x*4,(y+top)*4,w*4,h*4)};
 draw('headf',4,0);draw('bodyf',4,8);draw('armf',0,8);draw('armf',12,8);draw('legf',4,20);draw('legf',8,20);
 if(S.crown3d){const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x*4,y*4,w*4,h*4)};const gem=['#e8283a','#2f6dff','#9a3cff','#2fd85a'];
  box(3.5,1,9,2,'#f2c230');for(let i=0;i<5;i++)box(3.5+i*2,0,1,1,'#f2c230');for(let i=0;i<4;i++)box(4.5+i*2,1.5,1,1,gem[i])}
 return c.toDataURL()}
function makePreview(){const g=new THREE.Group(),fake={g,body:new THREE.Group(),legs:[],arms:[],preview:1};g.add(fake.body);
 for(const x of[-.15,.15]){const p=new THREE.Group();p.position.set(x,.85,0);fake.body.add(p);fake.legs.push(p)}
 for(const x of[-.42,.42]){const p=new THREE.Group();p.position.set(x,1.55,0);fake.body.add(p);fake.arms.push(p)}
 fake.arms[0].rotation.z=-.08;fake.arms[1].rotation.z=.08;
 /* round stand under the fighter, lobby only */
 fake.pad=new THREE.Group();for(const[r,h,y,c]of[[.86,.1,-.06,0xffc21f],[.78,.12,-.045,0xef3e2e]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),new THREE.MeshLambertMaterial({color:c}));m.position.y=y;fake.pad.add(m)}g.add(fake.pad);return fake}
/* the preview rides along with the menu camera, standing to the right of the list */
function placePreview(){if(!prev)return;if(inLobby()){prev.g.position.set(.12,-.5,-2.6);prev.g.scale.setScalar(.56);return}const narrow=innerWidth<760,wide=camera.aspect;
 prev.g.position.set(narrow?0:Math.min(1.05,.42*wide),narrow?.02:-.66,-2.6);prev.g.scale.setScalar(narrow?.4:.64)}
/* main menu: your fighter stands in the middle of the lobby (not on upright phones, where the buttons need the room) */
const inLobby=()=>MODE.cur==='menu'&&$('menu').classList.contains('on')&&!document.body.classList.contains('vnarrow');
{const _sh=show;show=function(id){_sh(id);if(id==='menu'&&inLobby()){if(!prev)prev=makePreview();if(prev.g.parent!==camera)camera.add(prev.g);showPrev(SK.mine());placePreview()}}}
function openSkins(){initAudio&&initAudio();sel=SK.mine();render();MODE.cur='skins';show('skins');
 if(!prev){prev=makePreview();}camera.add(prev.g);showPrev(sel)}
function showPrev(id){if(!prev)return;if(prevSkin!==id){prevSkin=id;dress(prev,id);for(const m of prev.pad.children)m.visible=true}}
function render(){const mine=SK.mine();
 $('skList').innerHTML=LIST.map(S=>'<button class="skc'+(S.id===sel?' sel':'')+(S.id===mine?' on':'')+(S.owner?' excl':'')+(canWear(S)?'':' locked')+'" data-s="'+S.id+'"><img alt="" src="'+(S._img||(S._img=flat(S)))+'"><b>'+esc(S.name)+'</b><small>'+esc(S.info)+'</small>'+(S.id===mine?'<i>Wearing</i>':S.owner?'<i class="ex">'+(canWear(S)?'Yours only':'Locked')+'</i>':'')+'</button>').join('');
 const S=BY[sel],ok=canWear(S);$('skName').textContent=S.name;$('skInfo').textContent=S.owner?S.info+' · only '+S.owner+' can wear it':S.info;
 $('skWear').disabled=sel===mine||!ok;$('skWear').textContent=!ok?'Only '+S.owner+' can wear this':sel===mine?'Wearing this skin':'Wear '+S.name}
function closeSkins(){if(prev)camera.remove(prev.g);toMenu()}
$('skList').addEventListener('click',e=>{const b=e.target.closest('.skc');if(!b)return;SFX.click();sel=b.dataset.s;showPrev(sel);render()});
$('skWear').onclick=()=>{SK.set(sel);SFX.click();render()};
$('skBack').onclick=()=>{SFX.click();closeSkins()};
$('bSkin').onclick=()=>{SFX.click();openSkins()};
/* spin the preview and keep it in front of the menu camera */
let spin=0;(function tick(){requestAnimationFrame(tick);if(!prev||!prev.g.parent)return;const lob=inLobby();if(MODE.cur!=='skins'&&!lob){camera.remove(prev.g);return}
 spin+=.012;placePreview();prev.pad.visible=lob;prev.g.rotation.set(.12,lob?.1+Math.sin(spin*.7)*.3:spin,0);if(lob){const b=Math.sin(spin*2)*.05;prev.legs[0].rotation.x=prev.legs[1].rotation.x=0;prev.arms[0].rotation.x=b;prev.arms[1].rotation.x=-b;return}const sw=Math.sin(spin*3)*.25;prev.legs[0].rotation.x=sw;prev.legs[1].rotation.x=-sw;prev.arms[0].rotation.x=-sw*.8;prev.arms[1].rotation.x=sw*.8})();
})();
