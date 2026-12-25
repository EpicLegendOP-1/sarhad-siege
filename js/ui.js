/* Sarhad Siege · UI: screens, HUD, menus, armory, settings, login, leaderboard, touch controls */
const MODE={cur:'intro',setBack:'menu'};
const SCREENS=['intro','load','login','menu','arm','lb','set','pause','over','hud','admin','ctl'];
function show(id){for(const s of SCREENS)$(s).classList.toggle('on',s===id);$('tc').classList.toggle('on',id==='hud'&&!!SETTINGS.touch)}
const num=n=>Math.round(+n||0).toLocaleString('en-US'),money=n=>'$'+num(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function feed(t){const d=document.createElement('div');d.textContent=t;$('feed').prepend(d);setTimeout(()=>d.remove(),1600)}
let msgT=0;function bigMsg(t,s){const m=$('msg');m.textContent=t;if(s){const sm=document.createElement('small');sm.textContent=s;m.appendChild(sm)}m.style.opacity=1;msgT=2.2}
function hudHp(){$('hHpN').textContent=Math.ceil(P.hp);$('hHpB').style.width=(P.hp/P.maxHp*100)+'%'}
function hudAmmo(){const w=cw(),a=P.ammo[w.id];if(!a)return;if(w.infinite){$('hWep').textContent=w.name;$('tAim').textContent='AIM';hudHeat(w,1);return}$('hWep').textContent=w.name;$('hAmmo').textContent=a.mag;$('hRes').textContent='/ '+a.res;$('tAim').textContent=w.fan?'FAN':w.scope?'SCOPE':'AIM';$('hRl').textContent=P.rl>0?'Reloading':a.mag===0?(a.res?'Press R':(SETTINGS.touch?'Out of ammo: pause to buy ($'+AMMO_REFILL+')':'Out of ammo: press B to buy ($'+AMMO_REFILL+')')):a.res===0?'Low ammo: B buys more':''}
let heatSig='';
function hudHeat(w,force){const h=Math.round((P.heat||0)*20),sig=w.id+h+(P.vent>0);if(!force&&sig===heatSig)return;heatSig=sig;
 $('hAmmo').textContent='\u221e';$('hRes').innerHTML='<i class="heat'+(P.vent>0?' hot':'')+'"><b style="width:'+(P.vent>0?100:h*5)+'%"></b></i>';$('hRl').textContent=P.vent>0?'Overheated: cooling down':''}
function hudTop(){if(!MATCH.map)return;$('hMap').textContent=MATCH.map.name;$('hWave').textContent=MATCH.state==='done'?'Border secured':'Wave '+Math.max(1,MATCH.wave)+' of '+WAVES+' · '+(ENEMIES.length+MATCH.queue.length)+' left';$('hScore').textContent=num(MATCH.score);$('hCashN').textContent='+'+money(MATCH.cash);
 const w=Math.max(1,MATCH.wave),done=MATCH.state==='done'||MATCH.state==='break'&&MATCH.wave>0,p=$('hPips').children;for(let i=0;i<p.length;i++)p[i].className=i<w-1||done&&i<w?'on':i===w-1&&!done?'now':''}
let bossSig='';
function hudBoss(){const bs=ENEMIES.filter(e=>e.boss);const sig=bs.map(e=>e.type+Math.ceil(e.hp)+'/'+Math.ceil(e.shield||0)).join();if(sig===bossSig)return;bossSig=sig;
 $('boss').innerHTML=bs.map(e=>'<div class="bb"><span>'+esc(e.T.name)+'</span>'+(e.shMax?'<div class="bar sh"><i style="width:'+Math.max(0,e.shield/e.shMax*100)+'%"></i></div>':'')+'<div class="bar"><i style="width:'+Math.max(0,e.hp/e.max*100)+'%"></i></div><b class="bhp">'+(e.shMax?'Shield '+Math.ceil(e.shield)+' · ':'')+Math.max(0,Math.ceil(e.hp))+' / '+e.max+' HP</b></div>').join('')}

/* ---------- flow ---------- */
function loading(title,sub,tips,dur,mid,done){
 MODE.cur='load';show('load');$('lmap').textContent=title;$('lsub').textContent=sub;$('ltip').textContent=pick(tips);renderKeys();
 const lm=MAPS.find(m=>title.startsWith(m.name))||MAPS.find(m=>title.includes(m.name));$('lpic').style.backgroundImage=lm?'url(images/maps/'+lm.id+'.jpg)':'';
 const t0=performance.now();let midDone=false;
 (function step(){const k=Math.min(1,(performance.now()-t0)/dur),e=1-Math.pow(1-k,2);$('lbar').style.width=(e*100)+'%';$('lpct').textContent=Math.round(e*100)+'%';
  if(k>.45&&!midDone){midDone=true;mid&&mid()}if(k<1)setTimeout(step,40);else setTimeout(done,200)})();
}
function startRun(m){
 loadout={pri:AUTH.save.pri,sec:AUTH.save.sec,mel:AUTH.save.mel||'fists',utl:AUTH.save.utl||'grenade'};
 loading(m.name,m.side,m.tips.concat(GENERAL_TIPS),1700,()=>{clearActors();buildMap(m);applyQuality();if(window.GUNUI)for(const k in loadout)GUNUI.icon(loadout[k])},()=>{
  MATCH.start(m);STRIKE.cd=0;if(STRIKE.active){scene.remove(STRIKE.active.g);STRIKE.active=null}bossSig='';$('boss').innerHTML='';MODE.cur='play';show('hud');hudHp();hudAmmo();hudTop();bigMsg(m.name,m.side);
 });
}
let nextIsNew=false;
function endScreen(t,s,btn,won){MODE.cur='over';nextIsNew=won;try{document.exitPointerLock()}catch(e){}mouseL=mouseR=false;$('oT').textContent=t;$('oS').textContent=s;
 {const w=MATCH.mode!=='duel',o=$('oStats');o.hidden=!w;$('over').classList.toggle('won',w&&won);$('over').classList.toggle('lost',w&&!won);
  if(w)o.innerHTML=[['Score',num(MATCH.score)],['Kills',num(MATCH.kills)],['Damage',num(MATCH.dmg)],['Cash earned','+'+money(MATCH.cash),'money']].map(([k,v,c])=>'<div'+(c?' class="'+c+'"':'')+'><b>'+v+'</b><span>'+k+'</span></div>').join('')}
 $('oNext').textContent=btn;show('over');for(const k in VM)VM[k].visible=false}
function pauseGame(){if(MODE.cur!=='play')return;MODE.cur='pause';mouseL=mouseR=false;try{document.exitPointerLock()}catch(e){}renderPauseInfo();show('pause')}
function renderPauseInfo(){$('pInfo').textContent=MATCH.map.name+', wave '+MATCH.wave+' of '+WAVES+'. Score '+num(MATCH.score)+'. You have '+money(cashAvail())+'.';$('pAmmo').textContent='Buy spare ammo for '+money(AMMO_REFILL);$('pAmmo').disabled=cashAvail()<AMMO_REFILL}
function resume(){MODE.cur='play';show('hud');if(!SETTINGS.touch)tryLock();initAudio()}
function toMenu(){MATCH.quit();AUTH.loadMotd();AUTH.syncGifts();clearActors();MODE.cur='menu';show('menu');renderMenu();for(const k in VM)VM[k].visible=false;camera.fov=70;camera.updateProjectionMatrix();camera.rotation.set(0,0,0);camera.position.set(0,0,0);menuCycleT=0}
function toLogin(){MODE.cur='login';show('login');$('lMsg').textContent='';$('cs').hidden=true;
 $('gClaude').disabled=true;$('onlineBox').hidden=true;$('localTag').textContent=AUTH.online?'Online account':'Account';if(AUTH.banned){$('lMsg').textContent='This account is banned from Sarhad Siege.';['gClaude','lIn','lNew','csGo'].forEach(i=>$(i).disabled=true)}
 $('dbNote').textContent=AUTH.online?'Connected to the game server. Your account, progress and scores are saved online, so you can sign in from any device. New here? Type a username and password, then press Create account.':'The game server could not be reached, so your account, progress and scores are saved on this device only.'}

/* ---------- login ---------- */
async function busy(btn,fn){const all=[$('gClaude'),$('lIn'),$('lNew'),$('csGo')],was=all.map(b=>b.disabled);all.forEach(b=>b.disabled=true);$('lMsg').textContent='Working…';
 try{await fn();$('lMsg').textContent='';afterLogin()}catch(e){$('lMsg').textContent=e.message||'Something went wrong. Try again.'}finally{all.forEach((b,i)=>b.disabled=was[i])}}
function afterLogin(){if(AUTH.banned){AUTH.logout();toLogin();return}loadout={pri:AUTH.save.pri,sec:AUTH.save.sec,mel:AUTH.save.mel||'fists',utl:AUTH.save.utl||'grenade'};AUTH.submitScore();toMenu()}
$('lf').addEventListener('submit',e=>{e.preventDefault();busy($('lIn'),()=>AUTH.login($('lu').value,$('lp').value))});
$('lNew').onclick=()=>busy($('lNew'),()=>AUTH.register($('lu').value,$('lp').value));
$('gClaude').onclick=async()=>{initAudio();$('lMsg').textContent='Checking your profile…';let p=null;try{p=await AUTH.claudeProfile()}catch(e){}
 if(p){busy($('gClaude'),()=>AUTH.loginClaude())}else{$('lMsg').textContent='';$('cs').hidden=false;$('csName').focus()}};
$('csGo').onclick=()=>busy($('csGo'),()=>AUTH.loginClaude($('csName').value));

/* ---------- menus ---------- */
function renderMenu(){const s=AUTH.save;$('bAdmin').hidden=!AUTH.isOwner;{const t=[AUTH.motd,AUTH.giftNote].filter(Boolean).join(' · ');$('motd').hidden=!t;$('motd').textContent=t}$('mWho').textContent=AUTH.name;$('mWho').title=AUTH.rec&&AUTH.rec.admin?(AUTH.kind==='online'?'Owner account, online':'Admin test account, saved on this device'):AUTH.kind==='online'?'Online account':'Account saved on this device only';
 $('mCash').textContent=money(s.cash);
 $('mProg').innerHTML='<div class="cnums">'+[['Best score',s.best],['Kills',s.kills],['Wins',s.maps||0]].map(([k,v])=>'<div><b>'+num(v)+'</b><span>'+k+'</span></div>').join('')+'</div><div class="cmaps">'+MAPS.map(m=>'<i title="'+esc(m.name)+'"'+(s.cleared.includes(m.id)?' class="ok"':'')+' style="background-image:url(images/maps/'+m.id+'.jpg)"></i>').join('')+'</div><p>'+s.cleared.length+' of '+MAPS.length+' borders secured</p>';
 renderKeys();renderLobbyArt()}
/* the four things you carry, plus the pictures on the Weapons and Skins tiles */
let artSig='';
function renderLobbyArt(){const s=AUTH.save,U=window.GUNUI,skin=window.SKINS?SKINS.mine():'',sig=[s.pri,s.sec,s.mel,s.utl,skin].join();if(!U||sig===artSig)return;artSig=sig;
 $('mLoad').innerHTML=['pri','sec','mel','utl'].map(k=>{const w=W(s[k]);return w?'<button type="button" class="lslot" data-slot="'+k+'" title="Change it on the Weapons screen"><img alt="" src="'+U.icon(w.id)+'"><span>'+esc(w.name)+'</span></button>':''}).join('');
 $('mArtGun').src=U.icon(s.pri);$('mArtGun').hidden=false;
 if(skin&&SKINS.face){$('mArtSkin').src=SKINS.face(skin);$('mArtSkin').hidden=false}}
$('mLoad').addEventListener('click',e=>{const b=e.target.closest('.lslot');if(!b)return;$('bArm').click();const t=document.querySelector('#wTabs [data-wt="'+b.dataset.slot+'"]');if(t)t.click()});
/* key hints on the loading screen and the pause menu */
function renderKeys(){const k=(t,...a)=>'<span>'+a.map(x=>'<kbd>'+esc(x)+'</kbd>').join('')+t+'</span>',b=a=>BINDS[a]?keyName(BINDS[a]):'none';
 const h=SETTINGS.touch?'<span>Left side of the screen moves, right side looks around.</span>':k('Move',b('fwd'),b('left'),b('back'),b('right'))+k('Sprint',b('sprint'))+k('Slide',b('crouch'))+k('Jump',b('jump'))+k('Reload',b('reload'))+k('Weapons',b('pri'),b('sec'),b('mel'),b('utl'))+k('Quick melee',b('qmel'))+k('Quick utility',b('qutl'))+k('Drone strike',b('strike'))+k('Buy ammo',b('ammo'))+k('Chat in Duels',b('chat'))+k('Aim or skill','Right click');
 $('mCtl').innerHTML=h;$('pKeys').innerHTML=h}
function renderArmory(){
 const s=AUTH.save;$('aCash').textContent='Cash $'+s.cash;
 for(const slot of['pri','sec'])$(slot==='pri'?'aPri':'aSec').innerHTML=WEAPONS.filter(w=>w.slot===slot).map(w=>{const own=s.owned.includes(w.id),eq=s[slot]===w.id;
  const b=eq?'<span class="cash" style="font-size:18px">Equipped</span>':own?'<button class="btn sm" data-eq="'+w.id+'">Equip</button>':'<button class="btn sm'+(s.cash>=w.price?' pri':'')+'" data-buy="'+w.id+'"'+(s.cash>=w.price?'':' disabled')+'>$'+w.price+'</button>';
  return '<div class="w'+(eq?' eq':'')+'"><b>'+w.name+'</b><div class="act">'+b+'</div><span class="st">'+w.type+' · '+w.info+' · Dmg '+w.dmg+(w.pellets>1?'×'+w.pellets:'')+(w.burst?'×'+w.burst:'')+' · Mag '+w.mag+'</span></div>'}).join('');
 {const l=AUTH.save.ammoLvl||0;$('aUpInfo').textContent='Level '+l+' of '+AMMO_UP.length+' · spare ammo +'+(l*50)+'%'+(l<AMMO_UP.length?' → +'+((l+1)*50)+'%':' (max)');$('aUp').textContent=l<AMMO_UP.length?'$'+AMMO_UP[l]:'Maxed';$('aUp').disabled=l>=AMMO_UP.length||AUTH.save.cash<AMMO_UP[l];$('aUp').classList.toggle('pri',!$('aUp').disabled)}
 {const l=AUTH.save.strike||0,cost=l===0?STRIKE_PRICE:l===1?STRIKE_UP:0;$('aStrikeInfo').textContent=l===0?'Calls a drone onto your crosshair: 120 damage, 30 s cooldown':l===1?'Owned · upgrade: 1.5x faster (20 s cooldown), 1.5x damage (180) and 1.5x blast size':'Upgraded · 180 damage, 20 s cooldown, big blast';$('aStrike').textContent=cost?'$'+cost:'Maxed';$('aStrike').disabled=!cost||AUTH.save.cash<cost;$('aStrike').classList.toggle('pri',!$('aStrike').disabled)}
 $('aNote').textContent=AUTH.rec&&AUTH.rec.admin?'Admin test account: everything is unlocked. Admin scores stay off the leaderboard.':'Bosses wear armor: they take 25% less from bullets, except Spray, explosives, fire and Sniper or Crossbow headshots.';
}
$('arm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.id==='aBack')return;const s=AUTH.save;
 if(b.dataset.buy){const w=W(b.dataset.buy);if(s.cash>=w.price&&!s.owned.includes(w.id)){s.cash-=w.price;s.owned.push(w.id);s[w.slot]=w.id;SFX.pick();AUTH.persist()}}
 if(b.dataset.eq){const w=W(b.dataset.eq);s[w.slot]=w.id;AUTH.persist()}renderArmory()});
function renderLB(rows,err){
 const body=$('lbBody');if(!rows){$('lbNote').textContent=err||'Loading…';if(err)body.innerHTML='';return}
 const by=LB_BY,names={best:'best score',dmg:'total damage',kills:'total kills',maps:'wins (maps cleared)',cash:'money in the bank right now'};
 $('lbNote').textContent=(AUTH.online?'Live: top 10 by ':'Players on this device: top 10 by ')+names[by]+'.';
 document.querySelectorAll('#lbTable th[data-c]').forEach(th=>th.classList.toggle('hl',th.dataset.c===by));
 if(!rows.length){body.innerHTML='<tr><td colspan="7">No players yet. Finish a match to get on the board.</td></tr>';return}
 const me=AUTH.kind==='online'?AUTH.uid:AUTH.key;
 body.innerHTML=rows.map((r,i)=>'<tr'+(r.id===me?' class="me"':'')+'><td>'+(i+1)+'</td><td>'+esc(r.name||'Player')+'</td>'+['best','dmg','kills','maps','cash'].map(k=>'<td'+(k===by?' class="hl"':'')+'>'+(k==='cash'?'$':'')+(Math.round(+r[k]||0)).toLocaleString()+'</td>').join('')+'</tr>').join('');
}
/* a row of buttons in front of each short <select>; the select keeps the value and fires the change */
for(const sel of document.querySelectorAll('#set select')){const g=document.createElement('div');g.className='seg';g.setAttribute('role','group');g.setAttribute('aria-label',sel.getAttribute('aria-label')||'');
 for(const o of sel.options){const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.dataset.v=o.value;g.appendChild(b)}
 g.onclick=e=>{const b=e.target.closest('button');if(!b||sel.value===b.dataset.v)return;sel.value=b.dataset.v;sel.dispatchEvent(new Event('change',{bubbles:true}));syncSegs()};sel.before(g)}
function syncSegs(){for(const g of document.querySelectorAll('.seg')){const v=g.nextElementSibling.value;for(const b of g.children){const on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}}
const SETS=[['sSens','oSens','sens',v=>v.toFixed(1)+'×'],['sFov','oFov','fov',v=>v+'°'],['sVol','oVol','vol',v=>Math.round(v*100)+'%']];
/* GUI size: scales every menu and the HUD (not the touch buttons, which have their own layout editor) */
function guiScale(){const g=SETTINGS.gui||'auto';if(g!=='auto')return +g;const m=Math.min(innerWidth,innerHeight);return m<420?.85:innerWidth>1700&&m>900?1.2:1}
function applyGui(){const g=guiScale(),w=innerWidth/g,h=innerHeight/g,c=document.body.classList;document.documentElement.style.setProperty('--gui',g);
 /* layout classes follow the size of the screen in GUI units, so a big GUI on a small window gets the compact layout too */
 const narrow=innerWidth<760&&h>w;c.toggle('vnarrow',narrow);c.toggle('vshort',!narrow&&(h<620||w<1080))}
addEventListener('resize',applyGui);applyGui();
$('sGui').onchange=()=>{SETTINGS.gui=$('sGui').value;saveSettings();applyGui()};
function renderSettings(){for(const[i,o,k,f]of SETS){$(i).value=SETTINGS[k];$(o).textContent=f(+SETTINGS[k])}$('sQ').value=SETTINGS.gfx;$('sGui').value=String(SETTINGS.gui||'auto');$('sTouch').checked=!!SETTINGS.touch;$('sAA').checked=!!SETTINGS.aimAssist}
for(const[i,o,k,f]of SETS)$(i).addEventListener('input',()=>{SETTINGS[k]=+$(i).value;$(o).textContent=f(SETTINGS[k]);if(MG)MG.gain.value=SETTINGS.vol;saveSettings()});
$('sQ').onchange=()=>setGfx($('sQ').value);
$('sAA').onchange=()=>{SETTINGS.aimAssist=$('sAA').checked;saveSettings()};
$('sTouch').onchange=()=>{SETTINGS.touch=$('sTouch').checked;TOUCH.on=SETTINGS.touch;saveSettings();renderMenu()};
$('bPlay').onclick=()=>{initAudio();SFX.click();if(!SETTINGS.touch)tryLock();startRun(pickMap())};
$('bArm').onclick=()=>{renderArmory();show('arm')};
let LB_BY='best';
$('bLb').onclick=()=>{renderLB(LB_ROWS);show('lb');AUTH.watchLeaderboard(renderLB,LB_BY)};
$('lbTabs').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.by===LB_BY)return;LB_BY=b.dataset.by;document.querySelectorAll('#lbTabs button').forEach(x=>x.classList.toggle('on',x===b));LB_ROWS=null;renderLB(null);AUTH.watchLeaderboard(renderLB,LB_BY)};
$('bSet').onclick=()=>{MODE.setBack='menu';renderSettings();show('set')};
$('bAdmin').onclick=()=>ADMIN.open();
$('bOut').onclick=()=>{AUTH.logout();toLogin()};
$('aBack').onclick=$('lbBack').onclick=()=>{renderMenu();show('menu')};
$('sBack').onclick=()=>{if(MODE.setBack==='pause')show('pause');else{renderMenu();show('menu')}};
$('pRes').onclick=resume;$('pAmmo').onclick=()=>{buyAmmo();renderPauseInfo()};
$('aStrike').onclick=()=>{const s=AUTH.save,l=s.strike||0;const cost=l===0?STRIKE_PRICE:l===1?STRIKE_UP:0;if(!cost||s.cash<cost)return;s.cash-=cost;s.strike=l+1;SFX.pick();AUTH.persist();renderArmory()};
$('aUp').onclick=()=>{const s=AUTH.save,l=s.ammoLvl||0;if(l>=AMMO_UP.length)return;if(s.cash<AMMO_UP[l])return;s.cash-=AMMO_UP[l];s.ammoLvl=l+1;SFX.pick();AUTH.persist();renderArmory()};$('pSet').onclick=()=>{MODE.setBack='pause';renderSettings();show('set')};
$('pQuit').onclick=toMenu;
$('oNext').onclick=()=>{initAudio();if(!SETTINGS.touch)tryLock();startRun(nextIsNew?pickMap():MATCH.map)};
$('oMenu').onclick=toMenu;
document.addEventListener('pointerdown',initAudio,{once:true});

/* ---------- touch controls ---------- */
const tc=$('tc'),stick=$('stick'),tIds={},tBtn={tFire:'fire',tSlide:'crouch',tAlt:'alt'};
tc.addEventListener('touchstart',e=>{if(document.body.classList.contains('hudedit'))return;e.preventDefault();
 for(const t of e.changedTouches){const el=t.target.closest&&t.target.closest('.tb');
  if(el){el.classList.add('dn');tIds[t.identifier]={btn:el.id};if(tBtn[el.id])TOUCH[tBtn[el.id]]=true;
   if(el.id==='tJump')doJump();if(el.id==='tSlide')crouchPress();if(el.id==='tRel')startReload();if(el.id==='tStrike')droneStrike();if(el.id==='tSwap')swapTo(quickSwap());if(el.id==='tMel')swapTo(P.cur==='mel'?(P.lastGun||'pri'):'mel');if(el.id==='tUtl')swapTo(P.cur==='utl'?(P.lastGun||'pri'):'utl');if(el.id==='tPause')pauseGame();if(el.id==='tAim')TOUCH.aim=!TOUCH.aim;continue}
  if(t.clientX<innerWidth*.45&&!Object.values(tIds).some(v=>v.stick)){tIds[t.identifier]={stick:1,x:t.clientX,y:t.clientY};stick.style.display='block';stick.style.left=(t.clientX-55)+'px';stick.style.top=(t.clientY-55)+'px'}
  else tIds[t.identifier]={look:1,x:t.clientX,y:t.clientY};
 }},{passive:false});
tc.addEventListener('touchmove',e=>{if(document.body.classList.contains('hudedit'))return;e.preventDefault();
 for(const t of e.changedTouches){const s=tIds[t.identifier];if(!s)continue;
  if(s.stick){let dx=t.clientX-s.x,dy=t.clientY-s.y;const l=Math.hypot(dx,dy),m=Math.min(l,55);if(l>0){dx=dx/l*m;dy=dy/l*m}stick.firstElementChild.style.transform='translate('+dx+'px,'+dy+'px)';TOUCH.mx=dx/55;TOUCH.my=-dy/55;TOUCH.sprint=m>50}
  if(s.look){look((t.clientX-s.x)*1.6,(t.clientY-s.y)*1.6);s.x=t.clientX;s.y=t.clientY}}},{passive:false});
function tEnd(e){for(const t of e.changedTouches){const s=tIds[t.identifier];if(!s)continue;
 if(s.stick){stick.style.display='none';stick.firstElementChild.style.transform='';TOUCH.mx=TOUCH.my=0;TOUCH.sprint=false}
 if(s.btn){$(s.btn).classList.remove('dn');if(tBtn[s.btn])TOUCH[tBtn[s.btn]]=false}delete tIds[t.identifier]}}
tc.addEventListener('touchend',tEnd);tc.addEventListener('touchcancel',tEnd);
