(function () {
  var cfg = window.APP || {};
  var LS = 'll:' + (cfg.id || 'app');
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { saved = {}; }
  var state = { learned: saved.learned || {}, days: saved.days || [], voice: saved.voice || '' };
  var items = [];
  var kind = 'w', status = 'all', topic = 'all', mode = 'card', idx = 0, listShown = 0;
  var voices = [];

  function $(id) { return document.getElementById(id); }
  function save() { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function touchDay() {
    var t = ymd(new Date());
    if (state.days.indexOf(t) === -1) { state.days.push(t); save(); }
  }
  function streak() {
    var set = {};
    state.days.forEach(function (d) { set[d] = 1; });
    var d = new Date();
    if (!set[ymd(d)]) { d.setDate(d.getDate() - 1); if (!set[ymd(d)]) return 0; }
    var n = 0;
    while (set[ymd(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function voiceList() {
    var all = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    var pre = (cfg.lang || '').split('-')[0].toLowerCase();
    var match = all.filter(function (v) { return (v.lang || '').toLowerCase().indexOf(pre) === 0; });
    return { all: all, match: match, list: match.length ? match : all };
  }
  function fillVoices() {
    voices = voiceList();
    var sel = $('voice');
    if (!sel) return;
    sel.innerHTML = '';
    voices.list.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = v.name + ' · ' + v.lang;
      sel.appendChild(o);
    });
    if (!voices.list.length) {
      var o2 = document.createElement('option');
      o2.value = 'default';
      o2.textContent = 'Phone default voice';
      sel.appendChild(o2);
    }
    var warn = $('voiceWarn');
    if (warn) warn.hidden = voices.match.length > 0;
  }
  function speak(text, rate) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = cfg.lang || 'en-IN';
      var want = state.voice;
      var v = null;
      for (var i = 0; i < voices.list.length; i++) { if (voices.list[i].voiceURI === want) v = voices.list[i]; }
      if (v) { u.voice = v; u.lang = v.lang || u.lang; }
      u.rate = rate || 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function buildItems() {
    var data = window.APP_DATA || { groups: [] };
    (data.groups || []).forEach(function (g) {
      (g.items || []).forEach(function (it) {
        items.push({
          kind: g.kind || 'w',
          topic: g.topic,
          main: it.t !== undefined ? it.t : it.w,
          sub: it.r !== undefined ? it.r : (it.ipa || ''),
          en: it.e || '',
          f: it.f || '',
          tip: it.tip || g.tip || ''
        });
      });
    });
  }
  function view() {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.kind !== kind) continue;
      if (topic !== 'all' && it.topic !== topic) continue;
      var l = !!state.learned[i];
      if (status === 'todo' && l) continue;
      if (status === 'done' && !l) continue;
      out.push(i);
    }
    return out;
  }
  function countLearned() {
    var n = 0;
    items.forEach(function (it, i) { if (it.kind === kind && state.learned[i]) n++; });
    return n;
  }
  function countKind() { var n = 0; items.forEach(function (it) { if (it.kind === kind) n++; }); return n; }

  function renderStats() {
    var l = $('learnedN'), t = $('totalN'), st = $('streakN'), bar = $('bar');
    var n = countLearned(), total = countKind();
    if (l) l.textContent = n;
    if (t) t.textContent = total;
    if (st) st.textContent = streak();
    if (bar) bar.style.width = (total ? Math.round((n / total) * 100) : 0) + '%';
  }
  function renderTopics() {
    var sel = $('topic');
    if (!sel) return;
    var seen = [];
    items.forEach(function (it) { if (it.kind === kind && seen.indexOf(it.topic) === -1) seen.push(it.topic); });
    sel.innerHTML = '<option value="all">All topics</option>';
    seen.forEach(function (t) {
      var o = document.createElement('option');
      o.value = t; o.textContent = t;
      sel.appendChild(o);
    });
    sel.value = topic;
  }
  function renderCard() {
    var v = view();
    var box = $('cardBody');
    if (!box) return;
    if (!v.length) { box.innerHTML = '<div class="empty">Nothing here. Change the filter.</div>'; $('counter').textContent = ''; return; }
    if (idx >= v.length) idx = 0;
    var it = items[v[idx]];
    var html = '<div class="topic">' + esc(it.topic) + '</div><div class="script">' + esc(it.main) + '</div>';
    if (it.sub) html += '<div class="rom">' + esc(it.sub) + '</div>';
    if (it.f) html += '<div class="rom fem">♀ ' + esc(it.f) + '</div>';
    if (it.en) html += '<div class="en">' + esc(it.en) + '</div>';
    if (it.tip) html += '<div class="tip">' + esc(it.tip) + '</div>';
    box.innerHTML = html;
    box.classList.remove('anim'); void box.offsetWidth; box.classList.add('anim');
    $('counter').textContent = (idx + 1) + ' / ' + v.length;
    var lb = $('learnBtn');
    var on = !!state.learned[v[idx]];
    lb.setAttribute('aria-pressed', on ? 'true' : 'false');
    lb.textContent = on ? 'Learned ✓' : 'Mark learned';
  }
  function renderList(reset) {
    var ul = $('list');
    if (!ul) return;
    var v = view();
    if (reset) { ul.innerHTML = ''; listShown = 0; }
    var end = Math.min(v.length, listShown + 60);
    var frag = document.createDocumentFragment();
    for (var k = listShown; k < end; k++) {
      var i = v[k], it = items[i], on = !!state.learned[i];
      var li = document.createElement('li');
      li.innerHTML = '<div class="txt"><div class="m">' + esc(it.main) + '</div><div class="s">' + esc(it.sub) + (it.en ? ' · ' + esc(it.en) : '') + '</div></div>';
      var pb = document.createElement('button');
      pb.type = 'button'; pb.textContent = 'Play'; pb.className = 'mini';
      pb.addEventListener('click', (function (t) { return function () { speak(t, 1); }; })(it.main));
      var mb = document.createElement('button');
      mb.type = 'button'; mb.className = 'mini' + (on ? ' on' : ''); mb.textContent = on ? '✓' : '○';
      mb.addEventListener('click', (function (n, btn) {
        return function () {
          if (state.learned[n]) { delete state.learned[n]; } else { state.learned[n] = 1; touchDay(); }
          save(); btn.textContent = state.learned[n] ? '✓' : '○'; btn.className = 'mini' + (state.learned[n] ? ' on' : '');
          renderStats();
        };
      })(i, mb));
      li.appendChild(pb); li.appendChild(mb);
      frag.appendChild(li);
    }
    ul.appendChild(frag);
    listShown = end;
    var more = $('moreBtn');
    if (more) more.hidden = listShown >= v.length;
  }
  function refresh() { renderTopics(); renderCard(); renderList(true); renderStats(); }

  function wire() {
    var testBtn = $('testBtn');
    if (testBtn) testBtn.addEventListener('click', function () {
      var sel = $('voice');
      state.voice = sel ? sel.value : '';
      save();
      speak(cfg.sample || 'Hello', 1);
    });
    var startBtn = $('startBtn');
    if (startBtn) startBtn.addEventListener('click', function () {
      var sel = $('voice');
      state.voice = (sel && sel.value) || 'default';
      save();
      $('setup').hidden = true;
      $('app').hidden = false;
      refresh();
    });
    var voiceBtn = $('voiceBtn');
    if (voiceBtn) voiceBtn.addEventListener('click', function () {
      $('setup').hidden = false; $('app').hidden = true; fillVoices();
    });
    var kindBtns = document.querySelectorAll('[data-kind]');
    Array.prototype.forEach.call(kindBtns, function (b) {
      b.addEventListener('click', function () {
        kind = b.getAttribute('data-kind'); status = 'all'; topic = 'all'; idx = 0;
        Array.prototype.forEach.call(kindBtns, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        var sb = document.querySelector('[data-status="all"]');
        if (sb) { status = 'all'; Array.prototype.forEach.call(document.querySelectorAll('[data-status]'), function (o) { o.setAttribute('aria-pressed', o === sb ? 'true' : 'false'); }); }
        refresh();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-status]'), function (b) {
      b.addEventListener('click', function () {
        status = b.getAttribute('data-status'); idx = 0;
        Array.prototype.forEach.call(document.querySelectorAll('[data-status]'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        refresh();
      });
    });
    var topicSel = $('topic');
    if (topicSel) topicSel.addEventListener('change', function () { topic = topicSel.value; idx = 0; refresh(); });
    var play = $('playBtn');
    if (play) play.addEventListener('click', function () { var v = view(); if (v.length) speak(items[v[Math.min(idx, v.length - 1)]].main, 1); });
    var slow = $('slowBtn');
    if (slow) slow.addEventListener('click', function () { var v = view(); if (v.length) speak(items[v[Math.min(idx, v.length - 1)]].main, 0.55); });
    var learn = $('learnBtn');
    if (learn) learn.addEventListener('click', function () {
      var v = view(); if (!v.length) return;
      var i = v[Math.min(idx, v.length - 1)];
      var wasOn = !!state.learned[i];
      if (wasOn) { delete state.learned[i]; } else { state.learned[i] = 1; touchDay(); }
      save(); renderStats();
      if (!wasOn) {
        var v2 = view();
        if (v2.length > 1) { idx = (Math.min(idx, v2.length - 1) + 1) % v2.length; }
        setTimeout(function () { renderCard(); }, 180);
        if (status !== 'all') { renderList(true); }
      } else { renderCard(); if (status !== 'all') { renderList(true); } }
    });
    var prev = $('prevBtn');
    if (prev) prev.addEventListener('click', function () { var v = view(); if (!v.length) return; idx = (Math.min(idx, v.length - 1) - 1 + v.length) % v.length; renderCard(); });
    var next = $('nextBtn');
    if (next) next.addEventListener('click', function () { var v = view(); if (!v.length) return; idx = (Math.min(idx, v.length - 1) + 1) % v.length; renderCard(); });
    var more = $('moreBtn');
    if (more) more.addEventListener('click', function () { renderList(false); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-view');
        Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        $('card').hidden = mode !== 'card';
        $('listWrap').hidden = mode !== 'list';
        if (mode === 'list') renderList(true);
      });
    });
    if (window.speechSynthesis) window.speechSynthesis.addEventListener('voiceschanged', fillVoices);
  }

  function boot() {
    buildItems();
    fillVoices();
    wire();
    if (state.voice) { $('setup').hidden = true; $('app').hidden = false; }
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
