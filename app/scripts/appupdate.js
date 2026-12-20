/* Sarhad Siege · Android app: "Update available" popup.
   The .apk is not from the Play Store, so it can't update itself. When the app opens it asks GitHub for the newest
   release; if it is newer than this app, a popup offers the new .apk (Android installs it over the old one and keeps
   the player's data, because every release is signed with the same key).
   Copyright (c) Epic Studios. All rights reserved. */
(function () {
  var REPO = 'EpicLegendOP-1/sarhad-siege';
  var APK = 'https://github.com/' + REPO + '/releases/latest/download/SarhadSiege.apk';
  var app = window.SS_APP;
  if (!app || app.platform !== 'android') return;
  function num(v) { return String(v || '').replace(/^v/, '').split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  function newer(a, b) { a = num(a); b = num(b); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; }
  function popup(ver, notes) {
    if (document.getElementById('ssUpd')) return;
    var skipped = ''; try { skipped = localStorage.getItem('ss_upd_later') || ''; } catch (e) {}
    if (skipped === ver + '@' + new Date().toDateString()) return; // "Later" hides it until tomorrow
    var d = document.createElement('div');
    d.id = 'ssUpd';
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);font-family:Inter,sans-serif';
    d.innerHTML = '<div style="max-width:420px;width:calc(100% - 40px);background:#141a21;border:1px solid rgba(255,200,90,.5);border-radius:14px;padding:22px;color:#e6ebf0;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6)">' +
      '<div style="font:600 30px/1 Teko,sans-serif;letter-spacing:.03em;color:#ffc85a">UPDATE AVAILABLE</div>' +
      '<p style="margin:10px 0 4px">Sarhad Siege <b></b> is out. You have ' + app.version + '.</p>' +
      '<p class="n" style="margin:0 0 16px;color:#9aa6b2;font-size:13px;max-height:90px;overflow:auto;white-space:pre-line"></p>' +
      '<div style="display:flex;gap:10px;justify-content:center">' +
      '<button class="l" style="flex:1;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#e6ebf0;font-weight:700">Later</button>' +
      '<button class="u" style="flex:1;padding:12px;border-radius:10px;border:0;background:linear-gradient(180deg,#ffc85a,#ff7a2f);color:#1a0f02;font-weight:700">Update</button></div>' +
      '<p style="margin:12px 0 0;color:#9aa6b2;font-size:12px">After it downloads, open the file and tap Install. Your account and progress stay.</p></div>';
    d.querySelector('b').textContent = ver;
    d.querySelector('.n').textContent = String(notes || '').slice(0, 400);
    d.querySelector('.l').onclick = function () { try { localStorage.setItem('ss_upd_later', ver + '@' + new Date().toDateString()); } catch (e) {} d.remove(); };
    d.querySelector('.u').onclick = function () { d.remove(); location.href = APK; /* the app opens other sites in the phone's browser, which downloads the file */ };
    document.body.appendChild(d);
  }
  function check() {
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rel) {
        if (!rel || !rel.tag_name || !newer(rel.tag_name, app.version)) return;
        var hasApk = (rel.assets || []).some(function (a) { return a.name === 'SarhadSiege.apk'; });
        if (hasApk) popup(rel.tag_name.replace(/^v/, ''), rel.body);
      }).catch(function () {});
  }
  setTimeout(check, 4000);
})();
