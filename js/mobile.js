/* Sarhad Siege · phone and tablet fixes: touch HUD class, Weapon Update close button, Android Back button,
   login inputs above the keyboard, and touch wording instead of mouse/keyboard wording on touch screens.
   Copyright (c) Epic Studios. All rights reserved. */
'use strict';
function isTouchUI(){return !!(SETTINGS.touch||matchMedia('(pointer:coarse)').matches||'ontouchstart' in window||navigator.maxTouchPoints>0)}
/* mouse/keyboard words -> touch button words (only on touch screens) */
function touchText(s){if(!s||!isTouchUI())return s;
 return String(s).replace(/hold left click/gi,'hold FIRE').replace(/left[- ]click/gi,'FIRE').replace(/right[- ]click or F\b/gi,'SKILL button')
  .replace(/right[- ]click/gi,'SKILL').replace(/\(key 3\)/gi,'(MELEE button)').replace(/\(key 4\)/gi,'(UTIL button)')}
(function(){
 /* ---------- touch HUD layout class ---------- */
 const syncTouch=()=>document.body.classList.toggle('touchui',!!SETTINGS.touch);
 syncTouch();
 const _sh=show;show=function(id){_sh(id);syncTouch()};
 $('sTouch').addEventListener('change',syncTouch);

 /* ---------- Weapon Update popup: a close button that is always visible ---------- */
 const pop=$('wuPop'),box=pop.querySelector('.wupop');
 if(box&&!box.querySelector('.wux')){const x=document.createElement('button');x.type='button';x.className='wux';x.id='wuX';x.setAttribute('aria-label','Close');x.textContent='\u00d7';
  x.onclick=e=>{e.stopPropagation();pop.hidden=true};box.prepend(x)}
 const head=pop.querySelector('.wuhead p'),headPC=head?head.innerHTML:'';
 const touchPop=()=>{if(head)head.innerHTML=isTouchUI()?'Two new slots join your loadout: <b>Melee</b> (MELEE button) and <b>Utility</b> (UTIL button). FIRE attacks, SKILL uses the item\'s skill. Unlock them on the Weapons screen.':headPC;
  if(isTouchUI())for(const li of pop.querySelectorAll('.wucols small'))li.textContent=touchText(li.textContent)};
 new MutationObserver(touchPop).observe($('wuMel'),{childList:true});
 new MutationObserver(touchPop).observe($('wuUtl'),{childList:true});
 touchPop();

 /* ---------- touch wording on the intro ---------- */
 if(isTouchUI())$('skip').textContent='Tap to skip';

 /* ---------- Esc goes back one screen in the menus, like the Back button ---------- */
 addEventListener('keydown',e=>{if(e.code!=='Escape'||e.repeat||e.defaultPrevented)return;
  if(!pop.hidden||document.body.classList.contains('hudedit')||['arm','skins','lb','set','ctl','admin','duel'].some(on)){e.preventDefault();window.__onAndroidBack()}});

 /* ---------- login: keep the focused box above the on-screen keyboard ---------- */
 for(const id of['lu','lp','csName'])$(id).addEventListener('focus',e=>{const el=e.target;setTimeout(()=>{try{el.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}},320)});

 /* ---------- Android Back button / back gesture ----------
    The app calls this; true = handled here, false = already on the main menu or login, so the app goes to the background. */
 const on=id=>{const el=$(id);return !!el&&el.classList.contains('on')};
 const click=id=>{const el=$(id);if(el&&!el.hidden&&!el.disabled){el.click();return true}return false};
 window.__onAndroidBack=function(){
  try{
   if(CHAT.open){CHAT.close();return true}
   if(!pop.hidden){pop.hidden=true;return true}
   if(document.body.classList.contains('hudedit')){click('edCancel');return true}
   if(!$('inv').hidden){click('invNo');return true}
   if(on('intro')||on('load'))return true;
   if(on('hud')){if(MODE.cur==='play')pauseGame();return true}
   if(on('pause')){click('pRes');return true}
   if(on('dpick')){if(DUEL.menuOpen)DUEL.closeMenu();return true}
   if(on('dvote')){click('vLeave');return true}
   if(on('duel')){if(!$('dCancel').hidden)click('dCancel');else click('dBack');return true}
   for(const[s,b]of[['arm','aBack'],['skins','skBack'],['lb','lbBack'],['set','sBack'],['ctl','ctlBack'],['admin','adBack'],['over','oMenu']])if(on(s)){click(b);return true}
   return false}catch(e){return false}};
})();
