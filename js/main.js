/* Sarhad Siege · boot: intro (Epic Studios → SS → Sarhad Siege), menu scene that changes every 5 s, main loop */
const clock=new THREE.Clock();let menuA=0,menuCycleT=0,menuIdx=0;
function cycleMenuMap(){const f=$('fade');f.style.opacity=1;setTimeout(()=>{if(MODE.cur==='intro'||MODE.cur==='play'||MODE.cur==='load'){f.style.opacity=0;return}menuIdx=(menuIdx+1)%MAPS.length;buildMap(MAPS[menuIdx]);applyQuality();showMapName();menuA=Math.random()*6;f.style.opacity=0},460)}
function showMapName(){if(!MAP)return;$('mapName').innerHTML=esc(MAP.name)+'<small>'+esc(MAP.side.toUpperCase())+'</small>'}
function loop(){
 requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);
 try{
  if(MODE.cur==='play'){
   updatePlayer(dt);updateEnemies(dt);updateShots(dt);updatePlayerProjectiles(dt);updatePicks(dt);updateStrike(dt);updateDmgNums(dt);MATCH.tick(dt);
   if(hmT>0){hmT-=dt;if(hmT<=0)$('hm').style.opacity=0}
   if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
   if(Math.random()<.06)hudTop();hudBoss();$('hSpr').textContent=P.sprintOn?'Sprint on':'';
  }else if(MODE.cur!=='pause'&&MODE.cur!=='over'&&MAP){
   menuA+=dt*.07;const R=Math.min(MAP.bx,MAP.bz)*.9,x=Math.cos(menuA)*R,z=Math.sin(menuA)*R;
   rig.position.set(x,9,z);rig.rotation.set(0,Math.atan2(x,z),0);pitchO.rotation.x=-.28;
   if(MODE.cur==='menu'||MODE.cur==='login'||MODE.cur==='lb'||MODE.cur==='arm'||MODE.cur==='set'){menuCycleT+=dt;if(menuCycleT>=5){menuCycleT=0;cycleMenuMap()}}
  }
  updateFX(dt);
 }catch(err){console.error(err)}
 if(MAP&&MODE.cur!=='intro')renderer.render(scene,camera);
}
/* intro */
applyQuality();
let introSkip=false,initDone=false,animDone=false,progress=0;
function setLoad(k,t){progress=Math.max(progress,k);$('ibar').style.width=(progress*100)+'%';if(t)$('istat').textContent=t}
function maybeFinishIntro(){if(!(initDone&&(animDone||introSkip))||MODE.cur!=='intro')return;
 MODE.cur='boot';$('intro').classList.remove('on');showMapName();
 if(AUTH.key){afterLogin()}else toLogin();
}
async function boot(){
 setLoad(.1,'Loading the frontier');
 menuIdx=Math.floor(Math.random()*MAPS.length);buildMap(MAPS[menuIdx]);applyQuality();setLoad(.35,'Connecting to the database');
 await AUTH.init();setLoad(.75,AUTH.online?'Database connected':'Ready');
 await AUTH.restore();setLoad(1,'Ready');initDone=true;setTimeout(maybeFinishIntro,250);
}
/* Each step waits for the one before it, so a slow start delays the intro but can't cut it off half way */
const introWait=ms=>new Promise(r=>setTimeout(r,ms));
function introPair(){ /* where the two S stand while they are the short "SS" logo */
 const L=$('logo'),mid=L.offsetWidth/2,w=L.querySelector('.s').offsetWidth*1.5;
 L.querySelectorAll('.s').forEach((s,i)=>s.style.setProperty('--dx',Math.round(mid+(i?.5:-.5)*w-(s.offsetLeft-L.offsetLeft+s.offsetWidth/2))+'px'));
}
async function introPlay(){
 const L=$('logo');await introWait(150);
 await Promise.race([document.fonts?document.fonts.load('80px Lalezar').catch(()=>{}):0,introWait(1500)]);
 if(introSkip)return;$('studio').classList.add('on');await introWait(1350);
 if(introSkip)return;$('studio').classList.remove('on');await introWait(500);
 if(introSkip)return;L.classList.add('now');introPair();void L.offsetWidth;L.classList.remove('now');L.classList.add('show');$('iload').classList.add('show');await introWait(800);
 if(introSkip)return;L.classList.add('open');$('intro').classList.add('shake');SFX.intro();await introWait(2000);
 animDone=true;maybeFinishIntro();
}
$('intro').addEventListener('click',()=>{initAudio();if(introSkip)return;$('studio').classList.remove('on');$('logo').classList.add('now','show','open');$('iload').classList.add('show');introSkip=true;maybeFinishIntro()});
introPlay();
boot();loop();
/* installable app: register the service worker (only on the real website, not inside other pages) */
if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window)navigator.serviceWorker.register('/sw.js').catch(()=>{});
