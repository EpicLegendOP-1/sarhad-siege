document.getElementById('y').textContent = new Date().getFullYear();

/* Each download button turns on by itself once its file is in the downloads/ folder. */
document.querySelectorAll('.card[data-file]').forEach(function (card) {
  var btn = card.querySelector('.btn');
  fetch(card.getAttribute('data-file'), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
    var type = r.headers.get('content-type') || '';
    if (!r.ok || type.indexOf('text/html') === 0) return; // missing file (some hosts answer with an HTML page)
    card.classList.add('live');
    btn.classList.remove('disabled'); btn.classList.add('primary');
    btn.removeAttribute('aria-disabled');
    btn.textContent = btn.getAttribute('data-label');
    var size = Number(r.headers.get('content-length'));
    if (size) card.querySelector('.meta').textContent += ' · ' + (size / 1048576).toFixed(1) + ' MB';
  }).catch(function () {});
});
