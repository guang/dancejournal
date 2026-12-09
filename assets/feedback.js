// Feature requests page: a read-only mirror of the app's board. Titles go in with textContent only.
(function () {
  // Switch to '/api/feedback' (share.dancejournal.app rewrite) once hosting is deployed.
  var FEEDBACK_URL = 'https://us-central1-dance-notes.cloudfunctions.net/feedbackBoard';

  var statusEl = document.getElementById('fb-status');
  var listEl = document.getElementById('fb-list');
  var SVG = 'http://www.w3.org/2000/svg';

  function icon(pathD) {
    var s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 256 256');
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', pathD);
    p.setAttribute('fill', 'currentColor');
    s.appendChild(p);
    return s;
  }
  // Solid up triangle for the vote box; outline chat bubble (Phosphor "chat-circle", regular) for replies.
  function upIcon() { return icon('M128 40 232 208H24Z'); }
  function chatIcon() {
    return icon('M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z');
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function chipLabel(p) {
    if (p.status === 'shipped') return p.shippedIn ? 'Shipped in ' + p.shippedIn : 'Shipped';
    if (p.status === 'closed') return 'Closed';
    return ''; // Open has no chip.
  }

  function row(p) {
    var li = el('li', 'fb-row');
    var vote = el('div', 'fb-vote');
    var votes = p.voteCount || 0;
    vote.appendChild(upIcon());
    var n = el('span', '', String(votes));
    n.setAttribute('aria-hidden', 'true');
    vote.appendChild(n);
    vote.appendChild(el('span', 'fb-sr', votes + (votes === 1 ? ' vote' : ' votes')));
    var body = el('div', 'fb-body');
    body.appendChild(el('p', 'fb-title', p.title || ''));
    var meta = el('div', 'fb-meta');
    var label = chipLabel(p);
    if (label) meta.appendChild(el('span', 'fb-chip', label));
    if (p.replyCount > 0) {
      var r = el('span', 'fb-replies');
      r.appendChild(chatIcon());
      var rn = el('span', '', String(p.replyCount));
      rn.setAttribute('aria-hidden', 'true');
      r.appendChild(rn);
      r.appendChild(el('span', 'fb-sr', p.replyCount + (p.replyCount === 1 ? ' reply' : ' replies')));
      meta.appendChild(r);
    }
    body.appendChild(meta);
    li.appendChild(vote);
    li.appendChild(body);
    return li;
  }

  function time(p) { var t = Date.parse(p.createdAt); return isNaN(t) ? 0 : t; }

  function showSkeleton() {
    listEl.hidden = false;
    for (var i = 0; i < 4; i++) listEl.appendChild(el('li', 'fb-skel'));
  }

  function message(text) {
    listEl.hidden = true;
    listEl.textContent = '';
    statusEl.hidden = false;
    statusEl.textContent = text;
  }

  function render(posts) {
    if (!posts.length) { message('No requests yet. Add the first one in the app.'); return; }
    // Top first, then newest.
    posts.sort(function (a, b) { return (b.voteCount || 0) - (a.voteCount || 0) || time(b) - time(a); });
    listEl.textContent = '';
    statusEl.hidden = true;
    listEl.hidden = false;
    posts.forEach(function (p) { listEl.appendChild(row(p)); });
  }

  showSkeleton();
  // A slow or hung endpoint must reach the error state, not pulse forever.
  var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
  fetch(FEEDBACK_URL, { headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
    .then(function (res) { clearTimeout(timer); if (!res.ok) throw new Error('http ' + res.status); return res.json(); })
    .then(function (data) {
      if (!data || !Array.isArray(data.posts)) throw new Error('bad shape');
      render(data.posts);
    })
    .catch(function (e) {
      clearTimeout(timer);
      if (window.console) console.error('feature requests:', e);
      message("Couldn't load feature requests.");
    });
})();
