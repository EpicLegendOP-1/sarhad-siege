/* Sarhad Siege · match chat for Duels (1v1, 2v2, 3v3, 1v1v1).
   T opens it (changeable in Settings > Controls), Enter sends, Esc closes, Up/Down bring back your own messages,
   the wheel or PageUp/PageDown scroll. New messages show for 10 s, then fade.
   Messages use the same link as the match (DUEL.tx, message type 'c'). Text from other players is only ever put on the page
   with textContent, never as HTML. Loaded before duel.js, so its key handler runs before the other ones. */
const CHAT_MAX=256,CHAT_KEEP=100,CHAT_SHOW=10000;
if(SETTINGS.chat===undefined)SETTINGS.chat=true;
const CHAT={open:false,closedAt:-1e9,sent:[],histI:0,draft:'',holdKey:'',mine:[],from:{},hintT:-1e9,
 /* a match with other players is on (from the map vote to the last round) */
 inMatch(){return !!(DUEL.net&&DUEL.net.open&&(DUEL.voting||(DUEL.active&&DUEL.state!=='done')))},
 canOpen(){return SETTINGS.chat&&this.inMatch()&&['play','dvote','dpick'].includes(MODE.cur)},
 /* one line of plain text: no control characters, no invisible or direction-changing ones */
 clean(s){return String(s).slice(0,CHAT_MAX*2).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g,' ').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').replace(/\s+/g,' ').trim().slice(0,CHAT_MAX)},
 /* true while fewer than max messages were noted in the last 10 s */
 allow(times,max){const t=performance.now();while(times.length&&t-times[0]>10000)times.shift();if(times.length>=max)return false;times.push(t);return true},
 show(){if(this.open||!this.canOpen())return;this.open=true;this.histI=this.sent.length;this.draft='';
  for(const k in K)K[k]=false;spaceHeld=false;mouseL=mouseR=false;TOUCH.fire=TOUCH.aim=TOUCH.crouch=TOUCH.sprint=false;TOUCH.mx=TOUCH.my=0;
  $('chat').classList.add('open');$('chatIn').value='';$('chatIn').placeholder=SETTINGS.touch?'Say something':'Say something. Enter sends, Esc closes';this.bottom();
  try{document.exitPointerLock()}catch(e){}
  $('chatIn').focus({preventScroll:true})},
 /* quiet: the match is ending, so leave the mouse free */
 close(quiet){if(!this.open)return;this.open=false;this.closedAt=performance.now();this.holdKey='';
  $('chat').classList.remove('open');$('chatIn').blur();this.bottom();
  if(quiet||MODE.cur!=='play'||SETTINGS.touch)return;
  tryLock();setTimeout(()=>{if(!locked&&!this.open&&MODE.cur==='play')feed('Click to aim')},800)},
 submit(){const t=this.clean($('chatIn').value);
  if(t){if(!this.inMatch()){this.note('The match is over, so that was not sent.');this.close();return}
   if(!this.allow(this.mine,6)){this.note('Slow down a little, then press Enter again.');return}
   DUEL.tx({t:'c',m:t},true);this.add(AUTH.name,'me',t);
   if(this.sent[this.sent.length-1]!==t){this.sent.push(t);if(this.sent.length>50)this.sent.shift()}}
  this.close()},
 /* a message from another player; p is their entry in DUEL.players (or the opponent in 1v1) */
 recv(m,p){if(!SETTINGS.chat||!p||typeof m.m!=='string')return;
  if(!this.allow(this.from[p.uid]||(this.from[p.uid]=[]),10))return;
  const t=this.clean(m.m);if(!t)return;this.add(p.name,DUEL.sideClass(p),t);if(AC)tone(1150,.06,'sine',.035,1000)},
 note(t){this.add('','',t)},
 add(name,side,text){const log=$('chatLog'),stay=this.open&&log.scrollHeight-log.scrollTop-log.clientHeight>30,d=document.createElement('div');
  if(name){const b=document.createElement('b');b.className=side;b.textContent='<'+name+'>';d.append(b,' ')}else d.className='sys';
  d.append(text);log.append(d);while(log.children.length>CHAT_KEEP)log.firstChild.remove();
  setTimeout(()=>d.classList.add('old'),CHAT_SHOW-600);setTimeout(()=>d.classList.add('gone'),CHAT_SHOW);
  if(!stay)this.bottom()},
 bottom(){const l=$('chatLog');l.scrollTop=l.scrollHeight},
 clear(){this.close(true);$('chatLog').textContent='';this.from={}},
 recall(step){const n=clamp(this.histI+step,0,this.sent.length),el=$('chatIn');if(n===this.histI)return;
  if(this.histI===this.sent.length)this.draft=el.value;this.histI=n;el.value=n===this.sent.length?this.draft:this.sent[n];el.setSelectionRange(el.value.length,el.value.length)},
 scroll(px){$('chatLog').scrollTop+=px}
};
/* While the chat is open, keys, clicks and the wheel belong to it: nothing reaches the game. Typing still works, because
   stopping an event does not cancel what the browser does with it. */
addEventListener('keydown',e=>{
 if(!CHAT.open){
  if(e.repeat||e.ctrlKey||e.metaKey||!e.code||e.code!==BINDS.chat||CTL.wait||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||''))return;
  if(CHAT.canOpen()){e.preventDefault();e.stopImmediatePropagation();CHAT.holdKey=e.code;CHAT.show()}
  else if(SETTINGS.chat&&MODE.cur==='play'&&MATCH.mode!=='duel'&&performance.now()-CHAT.hintT>3000){CHAT.hintT=performance.now();feed('Chat works in Duels')}
  return}
 e.stopImmediatePropagation();
 if(e.repeat&&e.code===CHAT.holdKey){e.preventDefault();return} /* the T that opened the chat is still held down */
 if(e.isComposing)return;
 const h=$('chatLog').clientHeight*.8;
 if(e.key==='Enter'){e.preventDefault();if(!e.repeat)CHAT.submit()}
 else if(e.key==='Escape'){e.preventDefault();CHAT.close()}
 else if(e.key==='ArrowUp'){e.preventDefault();CHAT.recall(-1)}
 else if(e.key==='ArrowDown'){e.preventDefault();CHAT.recall(1)}
 else if(e.key==='PageUp'){e.preventDefault();CHAT.scroll(-h)}
 else if(e.key==='PageDown'){e.preventDefault();CHAT.scroll(h)}
 else if(e.key==='Tab')e.preventDefault();
},true);
addEventListener('keyup',e=>{if(e.code===CHAT.holdKey)CHAT.holdKey=''},true);
/* a click or tap on the game closes the chat and goes back to playing; it does not fire a shot */
const chatOutside=e=>{if(!CHAT.open||(e.target.closest&&e.target.closest('#chat,#tChat')))return;
 /* buttons on the vote and weapon pick screens keep working with the chat open */
 if(MODE.cur!=='play')return;
 e.preventDefault();e.stopImmediatePropagation();CHAT.close()};
addEventListener('mousedown',chatOutside,true);addEventListener('touchstart',chatOutside,{capture:true,passive:false});
addEventListener('mousemove',e=>{if(CHAT.open)e.stopImmediatePropagation()},true);
addEventListener('wheel',e=>{if(!CHAT.open)return;e.stopImmediatePropagation();if(!(e.target.closest&&e.target.closest('#chatLog')))CHAT.scroll(e.deltaY)},{capture:true,passive:true});
$('chatF').addEventListener('submit',e=>{e.preventDefault();if(CHAT.open)CHAT.submit()});
$('tChat').onclick=()=>{if(document.body.classList.contains('hudedit'))return;if(CHAT.open)CHAT.close();else CHAT.show()};
/* the chat lets go of the mouse: that must not pause the game, and a new round must not take the mouse back while you type */
{const _pg=pauseGame;pauseGame=function(){if(CHAT.open||(performance.now()-CHAT.closedAt<700&&!document.pointerLockElement&&MODE.cur==='play'&&DUEL.active))return;return _pg()}}
{const _tl=tryLock;tryLock=function(){if(!CHAT.open)_tl()}}
/* the CHAT button on touch screens */
setInterval(()=>document.body.classList.toggle('canchat',CHAT.canOpen()),250);
$('sChat').onchange=()=>{SETTINGS.chat=$('sChat').checked;saveSettings();if(!SETTINGS.chat)CHAT.clear()};
{const _rs=renderSettings;renderSettings=function(){_rs();$('sChat').checked=!!SETTINGS.chat}}
