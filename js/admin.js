/* Sarhad Siege · owner control panel. Only shows for the artifact's owner (checked by Claude's user service, not a password).
   Bans, score removal and the menu announcement live in the shared database; the database rules only let the owner write them. */
const ADMIN={unsubLb:null,unsubBans:null,rows:[],bans:[],arm:null,
 open(){if(!AUTH.isOwner)return;show('admin');this.render();this.listen()},
 listen(){
  if(!AUTH.online||this.unsubLb)return;
  try{this.unsubLb=AUTH.db.collection('leaderboard').orderBy('best','desc').limit(100).onSnapshot(s=>{this.rows=s.docs.map(d=>Object.assign({id:d.id},d.data()));this.render()},()=>this.msg('Could not load players.'))}catch(e){this.msg('Could not load players.')}
  try{this.unsubBans=AUTH.db.collection('bans').onSnapshot(s=>{this.bans=s.docs.map(d=>Object.assign({id:d.id},d.data()));this.render()},()=>{})}catch(e){}
 },
 msg(t){$('adMsg').textContent=t},
 confirmFirst(key,btn){if(this.arm===key){this.arm=null;return true}this.arm=key;btn.textContent='Sure?';btn.classList.add('warn');setTimeout(()=>{if(this.arm===key){this.arm=null;this.render()}},3000);return false},
 async ban(id){const r=this.rows.find(x=>x.id===id)||{};try{await AUTH.db.doc('bans/'+id).set({name:r.name||'Player',best:+r.best||0,t:Date.now()});await AUTH.db.doc('leaderboard/'+id).delete();this.msg((r.name||'Player')+' is banned.')}catch(e){this.msg('Ban failed: '+(e.message||e))}},
 async unban(id){try{await AUTH.db.doc('bans/'+id).delete();this.msg('Player unbanned.')}catch(e){this.msg('Unban failed.')}},
 async del(id){try{await AUTH.db.doc('leaderboard/'+id).delete();this.msg('Score removed.')}catch(e){this.msg('Could not remove the score.')}},
 async saveMotd(clear){const text=clear?'':$('adMotd').value.trim().slice(0,200);const prev=AUTH.motd;AUTH.motd=text;try{await AUTH.db.doc('config/motd').set({text,t:Date.now()});if(clear)$('adMotd').value='';this.msg(text?'Announcement saved. Players see it on the main menu.':'Announcement cleared.')}catch(e){AUTH.motd=prev;this.msg('Could not save the announcement.')}},
 render(){
  if(!$('admin').classList.contains('on'))return;
  const rows=this.rows,banned=new Set(this.bans.map(b=>b.id));
  $('adStats').innerHTML=[['Players on board',rows.length],['Banned',this.bans.length],['Total kills',rows.reduce((a,r)=>a+(+r.kills||0),0)],['Top score',rows[0]?+rows[0].best||0:0]].map(([k,v])=>'<div class="stat"><b>'+esc(v)+'</b><span>'+k+'</span></div>').join('');
  $('adBody').innerHTML=rows.length?rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(r.name||'Player')+(r.id===AUTH.uid?' (you)':'')+'</td><td>'+(+r.best||0)+'</td><td>'+Math.round(+r.dmg||0)+'</td><td>'+(+r.kills||0)+'</td><td>'+(+r.maps||0)+'</td><td>$'+(+r.earned||0)+'</td><td class="acts">'+
   (r.id===AUTH.uid?'':'<button class="btn sm" data-del="'+esc(r.id)+'">Remove score</button><button class="btn sm" data-ban="'+esc(r.id)+'"'+(banned.has(r.id)?' disabled':'')+'>Ban</button>')+'</td></tr>').join(''):'<tr><td colspan="8">No players on the leaderboard yet.</td></tr>';
  $('adBans').innerHTML=this.bans.length?this.bans.map(b=>'<div class="w"><b>'+esc(b.name||'Player')+'</b><div class="act"><button class="btn sm" data-unban="'+esc(b.id)+'">Unban</button></div><span class="st">Banned '+new Date(+b.t||0).toLocaleDateString()+'</span></div>').join(''):'<p class="note">Nobody is banned.</p>';
  if(document.activeElement!==$('adMotd'))$('adMotd').value=AUTH.motd||'';
 }
};
$('admin').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.ban){if(ADMIN.confirmFirst('ban'+b.dataset.ban,b))ADMIN.ban(b.dataset.ban)}
 else if(b.dataset.del){if(ADMIN.confirmFirst('del'+b.dataset.del,b))ADMIN.del(b.dataset.del)}
 else if(b.dataset.unban)ADMIN.unban(b.dataset.unban);
 else if(b.id==='adSave')ADMIN.saveMotd(false);else if(b.id==='adClear')ADMIN.saveMotd(true);
 else if(b.id==='adBack'){renderMenu();show('menu')}});
