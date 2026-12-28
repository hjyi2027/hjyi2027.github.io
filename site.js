// hyunjun yi — one script in two parts: the filter on the research page, then the
// tank behind every page. both are optional: the pages read the same without them.

// ── 1. research: the filter ─────────────────────────────────────────────────
// one line that narrows the list as you type. it is written in the page, hidden,
// and shown only once this runs, so a reader without script gets the whole list.
// should it ever fail, the error is put off until the tank below has started.
try { (function () {
  var main = document.getElementById('main'), box = document.querySelector('.filter');
  if (!main || !box) return;
  var input = box.querySelector('input'), note = box.querySelector('.f-n'), wipe = box.querySelector('.f-x');
  var items = Array.prototype.slice.call(main.querySelectorAll('.e[id]'));
  var groups = Array.prototype.slice.call(main.querySelectorAll('.grp'));
  if (!input || !note || !items.length) return;
  // letters are compared without case or accents, and a curled apostrophe is the same as a
  // straight one, so "erdos" finds Erdős and "chowla's" finds Chowla’s. the folded text
  // keeps the length of the original, so a match can be marked where it stands.
  function fold(s) {
    var out = '', c, f;
    for (var i = 0; i < s.length; i++) {
      c = s.charAt(i); if (c === '\u2018' || c === '\u2019') c = "'";
      f = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      out += f.length === 1 ? f : c;
    }
    return out;
  }
  // an entry answers to its own words and to the venue it is listed under: the first
  // words of its group's heading ("Mathematics", "AAAI 2027"), not the kind that follows
  function venue(g) { var h = g && g.querySelector('h2'), t = h && h.firstChild; return t && t.nodeType === 3 ? t : null; }
  items.forEach(function (it) {
    var v = venue(it.closest('.grp'));
    it._text = fold((v ? v.nodeValue + ' ' : '') + it.textContent);
  });
  // matched words are tinted where they stand, without touching the page's markup
  var paint = window.CSS && CSS.highlights && window.Highlight;
  function tint(words) {
    if (!paint) return;
    CSS.highlights.delete('find');
    if (!words.length) return;
    var mark = new Highlight();
    function seek(node) {
      var low = fold(node.nodeValue);
      words.forEach(function (w) {
        for (var p = low.indexOf(w); p > -1; p = low.indexOf(w, p + w.length)) {
          var r = new Range(); r.setStart(node, p); r.setEnd(node, p + w.length); mark.add(r);
        }
      });
    }
    items.forEach(function (it) {
      if (it.hidden) return;
      var walk = document.createTreeWalker(it, NodeFilter.SHOW_TEXT), node;
      while ((node = walk.nextNode())) seek(node);
    });
    groups.forEach(function (g) { var v = venue(g); if (v && !g.hidden) seek(v); });
    if (mark.size) CSS.highlights.set('find', mark);
  }
  function apply() {
    // what was typed is put in composed form first (some keyboards send a letter and its
    // accent apart), characters that cannot be seen are dropped, and a repeated word counts once
    var words = fold(input.value.normalize('NFC').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')).split(/\s+/)
      .filter(function (w, i, all) { return w && all.indexOf(w) === i; }), on = !!words.length, n = 0;
    items.forEach(function (it) {
      var ok = words.every(function (w) { return it._text.indexOf(w) > -1; });
      it.hidden = !ok; if (ok) n++;
    });
    // a heading stays only while something under it does
    groups.forEach(function (g) { g.hidden = !g.querySelector('.e:not([hidden])'); });
    main.classList.toggle('filtering', on);
    // once the filter has been used, what it brings back does not rise in a second time
    if (on) main.classList.add('used');
    if (wipe) wipe.hidden = !input.value;
    // the count is written only when its words change, so it is read out once
    var said = on ? (n ? n + ' of ' + items.length : 'Nothing matches') : items.length + ' entries';
    if (note.textContent !== said) note.textContent = said;
    tint(words);
  }
  input.addEventListener('input', apply);
  // Escape empties the line, unless an input method is still putting a word together
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229 && input.value) { input.value = ''; apply(); }
  });
  if (wipe) wipe.addEventListener('click', function () { input.value = ''; apply(); input.focus(); });
  // a page brought back from history keeps what was typed
  window.addEventListener('pageshow', apply);
  box.hidden = false;
  apply();
})(); } catch (e) { setTimeout(function () { throw e; }); }

// ── 2. the tank: filmed water behind every page ─────────────────────────────
// a film the size of the window: silver jacks passing under a lamp at home and on the
// 404, one amber jellyfish behind the research list. each goes round without a seam, and
// a window that stands upright has a cut of its own. the page carries a still of the same tank
// for a reader without script, for one who asks for less motion or less data, and for
// a browser that will not start a film by itself (a phone saving power). that one
// starts when it is touched.
(function () {
  var root = document.documentElement, line = navigator.connection, inner = root.classList.contains('inner');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), tall = window.matchMedia('(max-aspect-ratio: ' + (inner ? '1/1' : '3/4') + ')');
  // the films lie beside this script, wherever the page itself is. the research page's begin with jelly-
  var home = document.currentScript.src.replace(/[^\/]*$/, 'tank/') + (inner ? 'jelly-' : '');
  var host = document.createElement('div'), film = document.createElement('video');
  host.className = 'tank'; host.setAttribute('aria-hidden', 'true');
  // a browser reads these from the markup before it lets a film start by itself
  ['muted', 'playsinline', 'loop', 'disablepictureinpicture', 'disableremoteplayback'].forEach(function (a) { film.setAttribute(a, ''); });
  film.muted = true; film.preload = 'auto'; film.tabIndex = -1; host.appendChild(film);

  function hold() { root.classList.add('held'); }
  function run() {
    if (document.hidden || calm.matches) { film.pause(); return; }
    var cut = home + (tall.matches ? 'tall' : 'wide') + '.mp4', p;
    if (film.src !== cut) { root.classList.remove('tanked'); film.src = cut; }
    p = film.play(); if (p) p.catch(function (e) { if (e.name !== 'AbortError') hold(); });
  }

  if (line && line.saveData) { hold(); return; }
  document.body.insertBefore(host, document.body.firstChild);
  film.addEventListener('playing', function () { root.classList.add('tanked'); });
  film.addEventListener('error', function () { root.classList.remove('tanked'); hold(); });
  document.addEventListener('visibilitychange', run);
  window.addEventListener('pageshow', run);
  document.addEventListener('touchend', run, { passive: true, once: true });
  [calm, tall].forEach(function (q) { if (q.addEventListener) q.addEventListener('change', run); });
  run();
})();
