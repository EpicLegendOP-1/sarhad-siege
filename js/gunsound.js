/* Sarhad Siege · gun sounds made in code (no sound files): each shot mixes a sharp crack, a filtered body, a low thump,
   a mechanical click and a short echo tail; reloads get clicks, slides and rattles. A few variations per sound so
   fast fire does not sound like a loop. Sounds are built a little at a time after the first click, so nothing stalls. */
'use strict';
(function(){
const G=window.GUN=window.GUN||{};
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
/* ---------- tiny DSP helpers (work on plain arrays) ---------- */
function lp(a,fc,sr){const k=1-Math.exp(-2*Math.PI*fc/sr);let y=0;for(let i=0;i<a.length;i++){y+=k*(a[i]-y);a[i]=y}return a}
function hp(a,fc,sr){const k=Math.exp(-2*Math.PI*fc/sr);let y=0,x0=0;for(let i=0;i<a.length;i++){const x=a[i];y=k*(y+x-x0);x0=x;a[i]=y}return a}
function bp(a,f,q,sr){const w=2*Math.PI*f/sr,al=Math.sin(w)/(2*q),c=Math.cos(w),a0=1+al,b0=al/a0,b2=-al/a0,a1=-2*c/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;
 for(let i=0;i<a.length;i++){const x=a[i],y=b0*x+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;a[i]=y}return a}
function noise(n,r){const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=r()*2-1;return a}
function add(dst,src,g,at=0){for(let i=0;i<src.length&&i+at<dst.length;i++)dst[i+at]+=src[i]*g}
function decay(a,sr,tau,att=0){const ta=att*sr;for(let i=0;i<a.length;i++){const t=i/sr;a[i]*=Math.exp(-t/tau)*(ta>0&&i<ta?i/ta:1)}return a}
/* metal click: a few ringing frequencies that die fast */
function ring(n,sr,fs,tau,r){const a=new Float32Array(n);for(const f of fs){const ph=r()*6,ff=f*(.96+r()*.08),tt=tau*(.7+r()*.6);for(let i=0;i<n;i++){const t=i/sr;a[i]+=Math.sin(ph+6.283*ff*t)*Math.exp(-t/tt)}}return a}
function sweep(n,sr,f0,f1,tau){const a=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/sr,f=f1+(f0-f1)*Math.exp(-t/(tau*.5));ph+=6.283*f/sr;a[i]=Math.sin(ph)*Math.exp(-t/tau)}return a}
function norm(a,peak){let m=0;for(const v of a)m=Math.max(m,Math.abs(v));if(m>0){const k=peak/m;for(let i=0;i<a.length;i++)a[i]*=k}return a}
function drive(a,d){const k=Math.tanh(d);for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*d)/k;return a}
function fade(a,sr,ms=8){const n=Math.min(a.length,Math.floor(sr*ms/1000));for(let i=0;i<n;i++)a[a.length-1-i]*=i/n;return a}

/* ---------- gunshot recipe ----------
   c crack, b [gain, decay s, low-pass Hz], t thump [gain, f start, f end, decay], tail [gain, decay, low-pass], e echo [delay s, gain], m mech click [at s, gain, Hz list], d drive */
const SHOT={
 ar:{len:.8,c:1.15,b:[1.15,.046,4200],t:[.95,165,52,.065],tail:[.36,.24,1550],e:[.085,.25],m:[.028,.24,[2400,4100,6400]],d:2.6},
 carbine:{len:.78,c:1.15,b:[1.1,.038,4700],t:[.82,185,58,.052],tail:[.32,.21,1750],e:[.08,.22],m:[.026,.22,[2600,4400,6900]],d:2.5},
 smg:{len:.56,c:.95,b:[1.1,.028,5100],t:[.62,205,68,.04],tail:[.25,.16,1950],e:[.07,.19],m:[.02,.18,[2900,4800,7200]],d:2.3},
 pistol:{len:.62,c:1.18,b:[1.08,.034,4800],t:[.72,190,62,.052],tail:[.28,.19,1850],e:[.08,.22],m:[.032,.24,[2700,4300,6100]],d:2.6},
 spray:{len:.56,c:1.05,b:[1.08,.028,5400],t:[.6,215,72,.04],tail:[.23,.15,2050],e:[.07,.18],m:[.028,.2,[3000,4700,6700]],d:2.3},
 revolver:{len:1.2,c:1.4,b:[1.22,.075,2900],t:[1.35,128,38,.105],tail:[.48,.42,1200],e:[.11,.32],m:[.055,.16,[1900,3300,5100]],d:3.3},
 shotgun:{len:1.3,c:1.25,b:[1.35,.095,3000],t:[1.2,135,40,.115],tail:[.52,.46,1000],e:[.12,.34],m:[.048,.14,[1600,2800]],d:3.5},
 sniper:{len:1.65,c:1.55,b:[1.35,.085,3900],t:[1.25,135,38,.125],tail:[.58,.68,1150],e:[.15,.38],m:[.065,.14,[1800,3100,4900]],d:3.5},
 gl:{len:1.18,c:.45,b:[1.15,.075,1350],t:[1.55,104,34,.16],tail:[.34,.36,620],e:[.1,.25],m:[.018,.38,[1350,2400,3900]],d:2.2},
 wildcat:{len:.52,c:1.05,b:[1.12,.025,5600],t:[.58,225,74,.036],tail:[.24,.14,2150],e:[.065,.17],m:[.018,.2,[3100,5100,7600]],d:2.4},
 flare:{len:1.15,c:.65,b:[.95,.055,2200],t:[1.05,148,46,.085],tail:[.24,.28,980],e:[.09,.2],m:[.014,.25,[2000,3500]],d:2.1,hiss:[.45,.5,5400]},
};
function mkShot(o,seed,sr){const r=rng(seed),n=Math.ceil(o.len*sr),a=new Float32Array(n);
 /* supersonic crack + sharp transient */
 const cn=Math.floor(sr*.007),c=noise(cn,r);hp(c,1050,sr);lp(c,8200,sr);for(let i=0;i<cn;i++)c[i]*=Math.pow(1-i/cn,1.3);add(a,c,o.c*1.85);
 /* dense mid-range gunshot body */
 const b=decay(noise(Math.floor(sr*o.b[1]*6),r),sr,o.b[1]*(.9+r()*.2),.0012),bf=o.b[2]*(.92+r()*.16);lp(b,bf,sr);lp(b,bf,sr);lp(b,bf*1.5,sr);add(a,b,o.b[0]*3.4);
 /* punchy chest sub-bass thump */
 add(a,sweep(Math.floor(sr*o.t[3]*6),sr,o.t[1]*(.95+r()*.1),o.t[2],o.t[3]),o.t[0]*1.35); /* punchier chest thump */
 add(a,sweep(Math.floor(sr*o.t[3]*4),sr,o.t[1]*.65,Math.max(28,o.t[2]*.65),o.t[3]*.7),o.t[0]*.45);
 /* outdoor reverb tail and slapback echo */
 const tl=decay(noise(n,r),sr,o.tail[1],.01);lp(tl,o.tail[2],sr);lp(tl,o.tail[2],sr);lp(tl,o.tail[2]*1.4,sr);add(a,tl,o.tail[0]*3.1);
 if(o.e){const at=Math.floor(sr*o.e[0]*(.9+r()*.2)),echo=a.slice(0,n-at);lp(echo,1900,sr);add(a,echo,o.e[1],at)}
 if(o.hiss){const h=decay(noise(n,r),sr,o.hiss[1],.02);hp(h,o.hiss[2]*.6,sr);add(a,h,o.hiss[0])}
 norm(a,1);drive(a,o.d*.58);
 if(o.m){const m=ring(Math.floor(sr*.08),sr,o.m[2],.013,r);add(a,m,o.m[1]*.95,Math.floor(sr*o.m[0]))}
 return fade(norm(a,.96),sr)}
/* bow: a plucked string, a thump and a whoosh */
function mkBow(seed,sr){const r=rng(seed),n=Math.ceil(.7*sr),a=new Float32Array(n),P=Math.floor(sr/(95+r()*15)),ks=noise(P,r);
 for(let i=0;i<n;i++){const j=i%P,prev=ks[(j+P-1)%P];ks[j]=(ks[j]+prev)*.5*.996;a[i]=ks[j]*Math.exp(-i/sr/.18)}
 add(a,sweep(Math.floor(sr*.2),sr,220,70,.04),.9);const w=decay(noise(Math.floor(sr*.25),r),sr,.07,.01);bp(w,1800,.8,sr);add(a,w,.7);
 const c=ring(Math.floor(sr*.05),sr,[1900,3500],.008,r);add(a,c,.6);return fade(norm(a,.85),sr)}
/* thrown knife: a quick rising whoosh with a light metal ring */
function mkThrow(seed,sr){const r=rng(seed),n=Math.ceil(.3*sr),a=noise(n,r);let ph=0;
 const o=new Float32Array(n),st={x1:0,x2:0,y1:0,y2:0};for(let i=0;i<n;i++){const t=i/n;const env=Math.sin(Math.PI*Math.min(1,t*1.3))**2;o[i]=a[i]*env}
 bp(o,2400,1.2,sr);const m=ring(Math.floor(sr*.2),sr,[5200,7600],.06,r);add(o,m,.08);return fade(norm(o,.55),sr)}
/* energy pistol: a bright falling zap, a second detuned zap, a crackle and a soft low pulse */
function mkZap(seed,sr){const r=rng(seed),n=Math.ceil(.32*sr),a=new Float32Array(n);
 for(const[f0,f1,g,tau]of[[2600+r()*300,260,1,.07],[1900+r()*200,180,.6,.09]]){let ph=0;for(let i=0;i<n;i++){const t=i/sr,f=f1+(f0-f1)*Math.exp(-t/.035);ph+=6.283*f/sr;const v=Math.sin(ph)+.35*Math.sin(ph*2.01)+.18*Math.sign(Math.sin(ph));a[i]+=v*g*Math.exp(-t/tau)}}
 const c=decay(noise(Math.floor(sr*.03),r),sr,.008);hp(c,2500,sr);add(a,c,.8);
 add(a,sweep(Math.floor(sr*.12),sr,160,60,.03),.6);return fade(norm(a,.8),sr)}
/* explosion: crack, deep rumble and falling debris */
function mkBoom(seed,sr){const r=rng(seed),n=Math.ceil(1.8*sr),a=new Float32Array(n);
 const c=decay(noise(Math.floor(sr*.05),r),sr,.012);hp(c,800,sr);add(a,c,1.6);
 const b=decay(noise(n,r),sr,.35,.004);lp(b,900,sr);lp(b,900,sr);lp(b,1300,sr);add(a,b,5);
 add(a,sweep(Math.floor(sr*1),sr,90,35,.35),.8);
 const d=decay(noise(n,r),sr,.6,.15);lp(d,2600,sr);hp(d,600,sr);for(let i=0;i<n;i++)d[i]*=r()<.002?6:1;add(a,d,.4);
 norm(a,1);drive(a,1.3);return fade(norm(a,.95),sr)}
/* mechanical parts: [len, clicks [[at, gain, Hz list, ring s]], noise [[at, len, gain, band Hz, q]], thunk gain] */
const MECH={
 magOut:[.25,[[0,.7,[1800,3000,4700],.01]],[[0,.09,.35,2400,1.2],[.05,.12,.25,900,.8]],.2],
 magIn:[.3,[[.0,.5,[1500,2700,4100],.01],[.035,1,[1200,2300,3600],.014]],[[0,.05,.3,2000,1]],.5],
 magOutP:[.2,[[0,.6,[2200,3600,5200],.008]],[[0,.07,.3,2800,1.2]],.1],
 magInP:[.25,[[0,.9,[1700,3000,4500],.01]],[[0,.04,.3,2200,1]],.35],
 boltBack:[.22,[[.0,.5,[2100,3500],.008],[.09,.9,[1600,2800,4400],.012]],[[0,.1,.4,3000,1.5]],.15],
 boltFwd:[.22,[[.06,1,[1400,2500,3900,5600],.015]],[[0,.07,.45,2600,1.5]],.4],
 boltUp:[.12,[[0,.6,[2600,4200],.008]],[],0],boltDown:[.12,[[0,.7,[2200,3600],.008]],[],.1],
 slideFwd:[.2,[[.02,1,[1600,2800,4300],.012]],[[0,.04,.3,3000,1.5]],.3],
 pumpBack:[.2,[[.0,.4,[1400,2400],.01],[.08,.9,[1100,2000,3200],.014]],[[0,.1,.5,1600,1]],.35],
 pumpFwd:[.2,[[.07,1,[1000,1900,3000],.016]],[[0,.08,.5,1500,1]],.5],
 shellIn:[.16,[[.03,.6,[1500,2600],.01]],[[0,.05,.35,1200,1]],.25],
 grenIn:[.2,[[.05,.7,[900,1700],.014]],[[0,.07,.3,800,1]],.45],drumClose:[.2,[[.0,.8,[1200,2100,3400],.012]],[],.3],
 cylOpen:[.2,[[0,.7,[2600,4000],.008],[.05,.5,[2000,3300],.01]],[[0,.06,.2,3000,1.5]],.1],
 cylClose:[.22,[[.0,1,[1800,3000,4600],.014]],[[0,.03,.2,2500,1]],.25],
 loaderIn:[.18,[[.02,.8,[1700,2900],.012]],[[0,.06,.3,1800,1]],.2],
 breakOpen:[.25,[[0,.8,[900,1600,2500],.015]],[[0,.05,.3,1200,1]],.4],breakClose:[.25,[[0,1,[1000,1800,2800],.016]],[],.5],
 flareOut:[.25,[],[[0,.12,.4,1400,.9]],.1],flareIn:[.25,[[.08,.5,[1300,2200],.01]],[[0,.1,.4,1500,.9]],.2],
 bowDraw:[.35,[[.3,.5,[2000,3300],.008]],[[0,.3,.35,700,.7]],.1],bowClick:[.12,[[0,.9,[2600,4100],.008]],[],.1],
 xbPull:[.24,[[.03,.18,[3100,4700],.004],[.07,.2,[3000,4600],.004],[.11,.22,[3200,4800],.004],[.15,.24,[3000,4500],.004]],[[0,.17,.45,520,.8],[.02,.14,.18,1900,2.5]],0],
 xbLatch:[.3,[[0,1,[820,1550,2700],.016],[.01,.7,[2300,3700,5200],.009]],[[0,.05,.45,1300,1]],.6],
 boltOut:[.16,[[.0,.35,[2700,4100],.006]],[[0,.1,.4,3300,1.6],[.01,.06,.2,1100,1.2]],0],
 boltSlide:[.16,[],[[0,.11,.4,4300,2.2],[0,.11,.12,1500,1.5]],0],
 boltSeat:[.16,[[0,1,[2300,3800,5400],.009],[.006,.5,[1400,2400],.008]],[[0,.02,.2,3000,1]],.18],
 rattle:[.3,[[.05,.2,[2400,3800],.01],[.14,.15,[2000,3200],.01]],[[0,.28,.25,1200,.6]],0],
 draw:[.35,[[.18,.45,[1900,3200,4800],.012]],[[0,.22,.35,900,.6]],.1],
 inspect:[.3,[[.12,.25,[2300,3700],.01]],[[0,.25,.3,1000,.6]],0],inspect2:[.25,[[.06,.3,[2100,3400],.01]],[[0,.18,.25,1100,.6]],0],
 knifeDraw:[.35,[],[[0,.3,.4,4200,2.5]],0],
 tink:[.12,[[0,1,[3600,5800,8100],.03]],[],0],shellDrop:[.12,[[0,.8,[900,1700],.02]],[],.3],
 empty:[.12,[[0,1,[2400,3900,5500],.008]],[],.15],
};
function mkMech(d,seed,sr){const r=rng(seed),n=Math.ceil(d[0]*sr),a=new Float32Array(n);
 for(const[at,g,fs,tau]of d[1]){const c=ring(Math.floor(sr*tau*8),sr,fs,tau,r),cn=Math.floor(sr*.002),nz=noise(cn,r);add(c,nz,.6);add(a,c,g,Math.floor(sr*at))}
 for(const[at,len,g,f,q]of d[2]){const z=noise(Math.floor(sr*len),r),m=z.length;for(let i=0;i<m;i++)z[i]*=Math.sin(Math.PI*i/m);bp(z,f,q,sr);add(a,z,g*3,Math.floor(sr*at))}
 if(d[3]){const t=sweep(Math.floor(sr*.08),sr,240,90,.02);add(a,t,d[3])}
 return fade(norm(a,.8),sr)}

/* ---------- build queue: a few sounds per tick after the first click ---------- */
const BUF={},VOL={shot:.55,mech:.42};let out=null,queue=null;
function plan(){const q=[];
 for(const id in SHOT)for(let v=0;v<3;v++)q.push(['s_'+id+v,sr=>mkShot(SHOT[id],id.length*977+v*131+7,sr)]);
 for(let v=0;v<3;v++){q.push(['s_energy'+v,sr=>mkZap(91+v,sr)]);q.push(['s_crossbow'+v,sr=>mkBow(51+v,sr)]);q.push(['s_daggers'+v,sr=>mkThrow(77+v,sr)])}
 for(const k in MECH)for(let v=0;v<2;v++)q.push(['m_'+k+v,sr=>mkMech(MECH[k],k.length*311+v*57,sr)]);
 q.push(['boom0',sr=>mkBoom(5,sr)],['boom1',sr=>mkBoom(9,sr)]);
 /* most used first */
 const cur=typeof cw==='function'?cw().id:'ar';q.sort((a,b)=>(b[0].startsWith('s_'+cur)?1:0)-(a[0].startsWith('s_'+cur)?1:0));return q}
function pump(){if(!queue||!queue.length)return;const t0=performance.now();
 while(queue.length&&performance.now()-t0<6){const[k,f]=queue.shift();try{const a=f(AC.sampleRate),b=AC.createBuffer(1,a.length,AC.sampleRate);b.getChannelData(0).set(a);BUF[k]=b}catch(e){console.warn('sound',k,e)}}
 if(queue.length)setTimeout(pump,30)}
function start(){if(out||!AC)return;try{
 const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.002;comp.release.value=.12;
 out=AC.createGain();out.gain.value=1;out.connect(comp);comp.connect(MG);queue=plan();pump()}catch(e){out=null}}
function play(key,vol,rate){const b=BUF[key];if(!b||!out)return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=vol;s.connect(g);g.connect(out);s.start();return true}
const pickV=(p,n)=>{for(let i=0;i<4;i++){const k=p+Math.floor(Math.random()*n);if(BUF[k])return k}return p+'0'};
const DEF={wildcat:'wildcat',energy:'energy',mid:'ar',light:'pistol',heavy:'revolver',shotgun:'shotgun',sniper:'sniper',launcher:'gl',bow:'crossbow',flare:'flare',throw:'daggers'};
G.sfx={
 play(name,v=1){if(!AC)return;start();play(pickV('m_'+name,2),VOL.mech*v,.96+Math.random()*.08)},
 shot(id){start();return play(pickV('s_'+id,3),VOL.shot*(id==='gl'||id==='crossbow'?.9:id==='energy'?.7:1),.96+Math.random()*.08)},
 ready:()=>!!out&&Object.keys(BUF).length>10,
 _buf:BUF,_left:()=>queue?queue.length:-1,
};
/* hook the game's sound table; the old beeps stay as a fallback until the new sounds are ready */
const old={gun:SFX.gun,empty:SFX.empty,reload:SFX.reload,boom:SFX.boom};
SFX.gun=function(k){if(!AC)return;start();const c=typeof cw==='function'?cw():null,id=c&&c.snd===k?c.id:DEF[k]||'ar';if(!G.sfx.shot(id))old.gun(k)};
SFX.empty=function(){if(!AC)return;start();if(!play(pickV('m_empty',2),VOL.mech))old.empty()};
SFX.reload=function(){if(!AC)return;start();if(!G.anim)old.reload()}; /* reload clicks now come from the animation */
SFX.boom=function(){if(!AC)return;start();if(!play(pickV('boom',2),.75,.92+Math.random()*.16))old.boom()};
addEventListener('pointerdown',()=>{if(AC)start()},{passive:true});addEventListener('keydown',()=>{if(AC)start()});
})();
