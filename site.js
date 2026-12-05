// hyunjun yi — one script for every page. every part is optional:
// the pages read the same with it switched off.
//   1. shared: reveals, clock, copy button, counts
//   2. search: one box that reaches every page, section and paper
//   3. research page: filter, titles-only view, section rail, copyable links
//   4. homepage: the hero figure, filmed

// ── 1. shared ────────────────────────────────────────────────────────────
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // reveal each block once as it arrives. siblings that enter on the same
  // frame stagger, so a section lands as a sequence rather than a slab.
  var sel = '.kicker, .num, .eyebrow, .lede, h2, h3.sub, .item, .links, .page-title, .poster, .rows, .facts, .feature, .poster-sub, .hero-cta, .hero-at, .nf-fig, .foot-in, .foot-big, .r-map';
  document.querySelectorAll('.poster, .page-title').forEach(function (h) {
    h.querySelectorAll('.w').forEach(function (w, k) { w.style.setProperty('--k', k); });
  });
  var nodes = Array.prototype.slice.call(document.querySelectorAll(sel));
  // blocks already in the first viewport show at once; the observer takes the rest.
  var vh0 = window.innerHeight;
  nodes = nodes.filter(function (n) {
    if (n.getBoundingClientRect().top < vh0 * 0.9) { n.classList.add('in'); return false; }
    return true;
  });
  if (reduce || !('IntersectionObserver' in window)) {
    nodes.forEach(function (n) { n.classList.add('in'); });
  } else {
    var lastBand = -999, run = 0;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var band = Math.round(e.boundingClientRect.top / 40);
        run = (band === lastBand) ? run + 1 : 0;
        lastBand = band;
        e.target.style.setProperty('--d', Math.min(run, 4) * 70 + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  // a light follows the pointer across the drafting paper of a figure.
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var host = e.target.closest && e.target.closest('.card, .rows.pics a');
      var fig = host && host.querySelector('.fig');
      if (!fig) return;
      var r = fig.getBoundingClientRect();
      fig.style.setProperty('--mx', (e.clientX - r.left) + 'px'); fig.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  // the bar draws in to a capsule once the page has moved.
  var moved = false;
  function onScroll() { var y = window.scrollY > 24; if (y !== moved) { moved = y; root.classList.toggle('scrolled', y); } }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // the footer shows the local time in seoul; without js it just says "seoul".
  var clocks = document.querySelectorAll('.clock');
  if (clocks.length && window.Intl && Intl.DateTimeFormat) {
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: clocks[0].getAttribute('data-tz'), hour: '2-digit', minute: '2-digit' });
    var tick = function () { var now = 'Seoul ' + fmt.format(new Date()); Array.prototype.forEach.call(clocks, function (c) { c.textContent = now; }); };
    tick(); setInterval(tick, 30000);
  }

  // contact: a button that puts the address on the clipboard, where that is possible.
  var cp = document.querySelector('.copy');
  if (cp && navigator.clipboard && navigator.clipboard.writeText) {
    cp.hidden = false;
    cp.addEventListener('click', function () {
      navigator.clipboard.writeText(cp.getAttribute('data-copy')).then(function () {
        cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy address'; }, 1600);
      }, function () {});
    });
  }

  // 404: name the address that was asked for.
  var nf = document.querySelector('.nf-path');
  if (nf) { nf.textContent = 'No page at ' + location.pathname.slice(0, 80); nf.hidden = false; }

  // counts tick up from zero the first time they are seen. a sign or unit
  // around the number ($, +, k) stays put while the digits run.
  if (!reduce && 'IntersectionObserver' in window) {
    var cells = [];
    document.querySelectorAll('.facts dd').forEach(function (dd) {
      var el = dd.children.length === 1 && dd.children[0].tagName === 'A' ? dd.children[0] : dd;
      var m = !el.children.length && /^(\D{0,2})(\d{1,3}(?:,\d{3})+|\d+)(\D{0,3})$/.exec(el.textContent.trim());
      if (!m) return;
      cells.push({ box: dd, el: el, to: +m[2].replace(/,/g, ''), pre: m[1], post: m[3], comma: m[2].indexOf(',') > -1, end: el.textContent });
    });
    var countText = function (c, n) { return c.pre + (c.comma ? n.toLocaleString('en-US') : n) + c.post; };
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var c = cells.filter(function (x) { return x.box === e.target; })[0], t0 = performance.now(), dur = 700 + Math.min(c.to, 40) * 12;
        (function step(now) {
          var u = Math.min((now - t0) / dur, 1), v = 1 - Math.pow(1 - u, 3);
          c.el.textContent = countText(c, Math.round(c.to * v));
          if (u < 1) requestAnimationFrame(step); else c.el.textContent = c.end;
        })(t0);
      });
    }, { threshold: 0.6 });
    cells.forEach(function (c) { cio.observe(c.box); });
  }
})();

// ── 2. search ────────────────────────────────────────────────────────────
// opens from the bar, with cmd/ctrl + k, or with / on pages that have no filter
// of their own. the paper list is read from the research page itself, so there
// is no second index to keep in step.
(function () {
  var links = document.querySelector('.bar-links');
  if (!links || !window.URL || !window.DOMParser) return;
  var me = document.querySelector('script[src*="site.js"]');
  var base = me ? me.src : location.href;
  function at(p) { return new URL(p, base).href; }

  var fixed = [
    ['Home', 'Page', at('./')],
    ['Research: every paper and its status', 'Page', at('research.html')],
    ['Peer-reviewed and accepted', 'Research', at('research.html#accepted')],
    ['Open problems table', 'Research', at('research.html#open-problems')],
    ['GitHub', 'Elsewhere', 'https://github.com/hjyi2027'],
    ['ORCID', 'Elsewhere', 'https://orcid.org/0009-0006-1197-0063'],
    ['LinkedIn', 'Elsewhere', 'https://www.linkedin.com/in/hyunjun-yi-3424573a0/'],
    ['Email', 'Elsewhere', 'mailto:hjyi2027@gmail.com']
  ].map(function (e) { return { t: e[0], k: e[1], u: e[2], x: (e[0] + ' ' + e[1]).toLowerCase() }; });
  var papers = null, loading = false;
  var names = { accepted: 'Accepted', 'in-review': 'In review', mathematics: 'Mathematics' };

  // the venue and authorship of a paper, without its date or its links
  var SKIP = /^(((january|february|march|april|may|june|july|august|september|october|november|december) )?\d{4}|pdf|openreview|code|doi|zenodo|review thread|arxiv:\S+|earlier version, doi)$/i;
  function brief(m) {
    if (!m) return '';
    var c = m.cloneNode(true), b = c.querySelector('.badge'); if (b) b.parentNode.removeChild(b);
    return c.textContent.split('\u00b7').map(function (p) { return p.replace(/\s+/g, ' ').trim(); })
      .filter(function (p) { return p && !SKIP.test(p); }).join(' \u00b7 ');
  }
  function read(doc) {
    var out = [], sec = '', main = doc.getElementById('main');
    if (!main) return out;
    Array.prototype.forEach.call(main.children, function (k) {
      if (k.tagName === 'H2') sec = names[k.id] || '';
      else if (k.classList.contains('item') && k.id) {
        var h = k.querySelector('h3'), m = k.querySelector('.meta');
        if (!h) return;
        var t = h.textContent.trim();
        out.push({ t: t, k: sec, s: brief(m), u: at('research.html#' + k.id), x: (t + ' ' + (m ? m.textContent : '') + ' ' + sec).toLowerCase() });
      }
    });
    return out;
  }
  function load() {
    if (papers || loading) return;
    if (document.getElementById('accepted') && document.querySelector('.item[id]')) { papers = read(document); return; }
    loading = true;
    fetch(at('research.html')).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      papers = read(new DOMParser().parseFromString(html, 'text/html')); loading = false; if (!pal.hidden) draw();
    }, function () { papers = []; loading = false; });
  }

  var pal = document.createElement('div'); pal.className = 'pal'; pal.hidden = true;
  pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', 'Search this site');
  var LENS = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2 17 17"/></svg>';
  pal.innerHTML = '<div class="pal-box"><div class="pal-in">' + LENS + '<input type="search" placeholder="Search papers, venues and pages" autocomplete="off" spellcheck="false" ' +
    'role="combobox" aria-expanded="true" aria-controls="pal-list" aria-label="Search this site"><kbd>esc</kbd></div>' +
    '<ol id="pal-list" role="listbox"></ol><p class="pal-foot"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> to move</span><span><kbd>&crarr;</kbd> to open</span><span class="pal-n"></span></p></div>';
  document.body.appendChild(pal);
  var input = pal.querySelector('input'), list = pal.querySelector('ol'), count = pal.querySelector('.pal-n'), shown = [], cur = 0, back = null;

  var GLYPH = { Page: '\u2192', Home: '#', Research: '#', Elsewhere: '\u2197' };
  var HEAD = { Page: 'Pages', Home: 'On the homepage', Research: 'On the research page', Elsewhere: 'Elsewhere' };
  var rows = [];
  // the title, with each matched word marked
  function marked(el, text, words) {
    var low = text.toLowerCase(), i = 0;
    while (words.length && i < text.length) {
      var at0 = -1, len = 0;
      words.forEach(function (w) { var p = low.indexOf(w, i); if (p > -1 && (at0 < 0 || p < at0)) { at0 = p; len = w.length; } });
      if (at0 < 0) break;
      if (at0 > i) el.appendChild(document.createTextNode(text.slice(i, at0)));
      var m = document.createElement('mark'); m.textContent = text.slice(at0, at0 + len); el.appendChild(m);
      i = at0 + len;
    }
    if (i < text.length) el.appendChild(document.createTextNode(text.slice(i)));
  }
  function draw() {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean), pool = fixed.concat(papers || []);
    if (words.length) {
      shown = pool.filter(function (e) { return words.every(function (w) { return e.x.indexOf(w) > -1; }); });
      // a hit in the title outranks a hit in the venue line
      var inTitle = function (e) { return words.every(function (w) { return e.t.toLowerCase().indexOf(w) > -1; }) ? 0 : 1; };
      shown = shown.map(function (e, i) { return [inTitle(e), i, e]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (a) { return a[2]; });
    } else shown = fixed.slice();
    var total = shown.length; shown = shown.slice(0, 40); cur = Math.min(cur, Math.max(shown.length - 1, 0));
    list.textContent = ''; rows = [];
    var lastKind = null;
    shown.forEach(function (e, i) {
      if (!words.length && e.k !== lastKind) {                 // with nothing typed, the list is a map of the site
        lastKind = e.k;
        var hd = document.createElement('li'); hd.className = 'pal-h'; hd.setAttribute('role', 'presentation'); hd.textContent = HEAD[e.k] || e.k; list.appendChild(hd);
      }
      var li = document.createElement('li'), g = document.createElement('span'), body = document.createElement('span'), b = document.createElement('b');
      li.id = 'pal-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === cur ? 'true' : 'false');
      g.className = 'pal-g'; g.setAttribute('aria-hidden', 'true'); g.textContent = GLYPH[e.k] || '\u00b6';
      body.className = 'pal-b'; marked(b, e.t, words); body.appendChild(b);
      if (e.s) { var sm = document.createElement('small'); sm.textContent = e.s; body.appendChild(sm); }
      li.appendChild(g); li.appendChild(body);
      if (words.length || !HEAD[e.k]) { var k = document.createElement('i'); k.textContent = e.k; li.appendChild(k); }
      li.addEventListener('click', function () { go(e); });
      li.addEventListener('pointermove', function () { if (cur !== i) { cur = i; mark(); } });
      list.appendChild(li); rows.push(li);
    });
    if (!shown.length) { var n = document.createElement('li'); n.className = 'pal-none'; n.textContent = loading ? 'Reading the research page' : 'Nothing matches'; list.appendChild(n); }
    input.setAttribute('aria-activedescendant', shown.length ? 'pal-' + cur : '');
    count.textContent = words.length ? total + (total === 1 ? ' match' : ' matches') : (papers ? papers.length + ' papers indexed' : '');
  }
  function mark() {
    rows.forEach(function (li, i) { li.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', 'pal-' + cur);
    var el = rows[cur]; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    if (!pal.hidden) return;
    back = document.activeElement; load(); pal.hidden = false; document.documentElement.classList.add('pal-open');
    input.value = ''; cur = 0; draw(); input.focus();
  }
  function close() {
    if (pal.hidden) return;
    pal.hidden = true; document.documentElement.classList.remove('pal-open');
    if (back && back.focus) back.focus({ preventScroll: true });
  }
  function go(e) {
    var to = new URL(e.u, location.href), same = to.origin === location.origin && to.pathname === location.pathname && to.hash;
    close();
    if (!same) { location.href = e.u; return; }
    var el = document.getElementById(to.hash.slice(1));
    if (el && el.hidden && window.__showAll) window.__showAll();
    if (location.hash === to.hash && el) el.scrollIntoView(); else location.hash = to.hash;
  }
  input.addEventListener('input', function () { cur = 0; draw(); });
  pal.addEventListener('click', function (e) { if (e.target === pal) close(); });
  pal.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[cur]) go(shown[cur]); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') e.preventDefault();          // one control in the dialog; focus stays on it
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (pal.hidden) open(); else close(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('.filter')) { e.preventDefault(); open(); }
  });

  var btn = document.createElement('button'); btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-label', 'Search this site');
  btn.innerHTML = LENS + 'Search<kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform || '') ? '&#8984;K' : 'Ctrl K') + '</kbd>';
  btn.addEventListener('click', open);
  btn.addEventListener('pointerenter', load);                // warm the index before the click
  links.appendChild(btn);

  // phones: the links fold into a full-screen menu behind one button.
  var barIn = document.querySelector('.bar-in'), root = document.documentElement;
  if (barIn) {
    var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'menu-btn';
    mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-controls', 'menu');
    mb.innerHTML = '<span class="menu-w">Menu</span><span class="menu-i" aria-hidden="true"><i></i><i></i></span>';
    var menu = document.createElement('div'); menu.id = 'menu'; menu.className = 'menu'; menu.hidden = true;
    var here = location.pathname.replace(/index\.html$/, '');
    var big = [['Home', at('./')], ['Research', at('research.html')]];
    var small = [['GitHub', 'https://github.com/hjyi2027'], ['ORCID', 'https://orcid.org/0009-0006-1197-0063'], ['LinkedIn', 'https://www.linkedin.com/in/hyunjun-yi-3424573a0/']];
    menu.innerHTML = '<nav aria-label="Menu"><ul class="menu-big">' + big.map(function (e, i) {
      var cur = new URL(e[1]).pathname.replace(/index\.html$/, '') === here ? ' aria-current="page"' : '';
      return '<li style="--k:' + i + '"><a href="' + e[1] + '"' + cur + '><span>0' + (i + 1) + '</span>' + e[0] + '</a></li>';
    }).join('') + '</ul><ul class="menu-small">' + small.map(function (e) { return '<li><a href="' + e[1] + '">' + e[0] + '</a></li>'; }).join('') +
      '</ul></nav><a class="pill" href="mailto:hjyi2027@gmail.com">hjyi2027@gmail.com<span class="pill-dot" aria-hidden="true">&rarr;</span></a>';
    var setMenu = function (open, refocus) {
      menu.hidden = !open; mb.setAttribute('aria-expanded', open ? 'true' : 'false');
      mb.firstChild.textContent = open ? 'Close' : 'Menu';
      root.classList.toggle('menu-open', open);
      if (open) { var first = menu.querySelector('a'); if (first) first.focus(); } else if (refocus) mb.focus({ preventScroll: true });
    };
    mb.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (!a) return;
      var away = /^https?:$/.test(a.protocol) && !a.target && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey &&
        !(a.hash && a.pathname === location.pathname && a.search === location.search);
      if (!away) setMenu(false);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted && !menu.hidden) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 761px)'), shut = function () { if (wide.matches && !menu.hidden) setMenu(false); };
      if (wide.addEventListener) wide.addEventListener('change', shut); else if (wide.addListener) wide.addListener(shut);
    }
    barIn.appendChild(mb); document.body.appendChild(menu); root.classList.add('has-menu');
  }
})();

// ── 3. research page ─────────────────────────────────────────────────────
(function () {
  var main = document.getElementById('main');
  if (!main) return;
  var items = Array.prototype.slice.call(main.querySelectorAll('.item[id]'));
  if (items.length < 8) return;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  // each entry remembers its section and its own lower-cased text
  var sec = '', heads = [];
  Array.prototype.forEach.call(main.children, function (k) {
    if (k.tagName === 'H2') { sec = k.id || ''; heads.push(k); }
    else if (k.tagName === 'H3' && k.classList.contains('sub')) heads.push(k);
    else if (k.classList.contains('item')) {
      var m = k.querySelector('.meta');
      k._sec = sec; k._meta = (m ? m.textContent : '').toLowerCase(); k._text = k.textContent.toLowerCase();
    }
  });
  heads.forEach(function (h) {
    h._label = h.textContent.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
    h._count = document.createElement('span'); h._count.className = 'h-n'; h.appendChild(h._count);
  });

  // a map of the page beside the lede: one square a paper, grouped by status.
  // hovering a square names the paper; choosing one goes to it.
  var mapBox = main.querySelector('.r-map');
  if (mapBox) {
    var CLS = { accepted: 'accepted', 'in-review': 'review', solved: 'solved', 'new-records': 'records', 'new-discoveries': 'discoveries', 'in-revision': 'revision' };
    var NAME = { accepted: 'Accepted', 'in-review': 'In review' };
    var groups = [], g = null;
    Array.prototype.forEach.call(main.children, function (k) {
      var head = k.tagName === 'H2' || (k.tagName === 'H3' && k.classList.contains('sub'));
      if (head && CLS[k.id]) { g = { id: k.id, name: NAME[k.id] || k.textContent.trim(), list: [] }; groups.push(g); }
      else if (head) g = null;
      else if (g && k.classList.contains('item') && k.id) g.list.push(k);
    });
    var capIdle = '<b>' + items.length + ' papers</b>Choose a square to see which paper it is.';
    var gs = document.createElement('div'); gs.className = 'map-gs';
    var cap = document.createElement('p'); cap.className = 'map-cap'; cap.setAttribute('aria-live', 'polite'); cap.innerHTML = capIdle;
    var n = 0;
    groups.forEach(function (gr) {
      if (!gr.list.length) return;
      var wrap = document.createElement('div'); wrap.className = 'map-g ' + CLS[gr.id];
      var lab = document.createElement('span'); lab.className = 'map-l'; lab.textContent = gr.name;
      var num = document.createElement('b'); num.textContent = gr.list.length; lab.appendChild(num);
      var cells = document.createElement('div'); cells.className = 'map-c';
      gr.list.forEach(function (it) {
        n++;
        var a = document.createElement('a'), h = it.querySelector('h3'), title = h ? h.textContent.trim() : it.id, no = (n < 10 ? '0' : '') + n;
        a.href = '#' + it.id; a.setAttribute('aria-label', title);
        var say = function () {
          cap.textContent = '';
          var b = document.createElement('b'); b.textContent = title; cap.appendChild(b);
          cap.appendChild(document.createTextNode(no + ' \u00b7 ' + gr.name));
        };
        a.addEventListener('pointerenter', say); a.addEventListener('focus', say);
        a.addEventListener('click', function () { if (it.hidden && window.__showAll) window.__showAll(); });
        cells.appendChild(a);
      });
      wrap.appendChild(lab); wrap.appendChild(cells); gs.appendChild(wrap);
    });
    gs.addEventListener('pointerleave', function () { cap.innerHTML = capIdle; });
    var mh = document.createElement('p'); mh.className = 'map-h'; mh.innerHTML = 'Every paper on this page<span>one square each</span>';
    mapBox.appendChild(mh); mapBox.appendChild(gs); mapBox.appendChild(cap); mapBox.hidden = false;
  }

  // the table's status cells become small tags.
  Array.prototype.forEach.call(document.querySelectorAll('table.problems tbody td:last-child'), function (td) {
    var parts = td.textContent.split('\u00b7').map(function (p) { return p.trim(); }).filter(Boolean);
    td.textContent = '';
    parts.forEach(function (p) { var t = document.createElement('span'); t.className = 'tag' + (/^jmm /i.test(p) ? ' on' : ''); t.textContent = p; td.appendChild(t); });
  });

  // each entry is written as a title, one record line and an abstract. here the
  // record line is laid out in parts: status above the title, authorship under
  // it, and the links as buttons after the abstract. the written line stays in
  // the page, hidden, so the filter, the search box and a script-free reader
  // all still use it. an entry that has a highlight card borrows its figure.
  var WHEN = /^((january|february|march|april|may|june|july|august|september|october|november|december) )?\d{4}$/;
  var LINK = /^(pdf|openreview|code|doi|zenodo|review thread|arxiv:\S+|earlier version, doi)$/;
  var WHO = /^(sole author|first author|co-first author|with )/;
  var figs = {};
  Array.prototype.forEach.call(document.querySelectorAll('.feature .card'), function (c) {
    var f = c.querySelector('.fig'); if (f) figs[(c.getAttribute('href') || '').slice(1)] = f;
  });
  function make(tag, cls) { var e = document.createElement(tag); e.className = cls; return e; }
  items.forEach(function (it) {
    var meta = it.querySelector('.meta'), h = it.querySelector('h3');
    if (!meta || !h) return;
    var segs = [[]], top = make('p', 'm-top'), by = make('p', 'm-by'), act = make('p', 'm-act'), when = '';
    Array.prototype.forEach.call(meta.childNodes, function (n) {
      if (n.nodeType === 1 && n.classList.contains('badge')) { top.appendChild(n.cloneNode(true)); return; }
      if (n.nodeType !== 3) { segs[segs.length - 1].push(n.cloneNode(true)); return; }
      n.nodeValue.split('·').forEach(function (part, i) {
        if (i) segs.push([]);
        if (part) segs[segs.length - 1].push(document.createTextNode(part));
      });
    });
    segs.forEach(function (seg) {
      var text = seg.map(function (n) { return n.textContent; }).join('').replace(/\s+/g, ' ').trim();
      if (!text) return;
      while (seg.length && seg[0].nodeType === 3 && !seg[0].nodeValue.trim()) seg.shift();
      while (seg.length && seg[seg.length - 1].nodeType === 3 && !seg[seg.length - 1].nodeValue.trim()) seg.pop();
      var low = text.toLowerCase(), first = seg[0], last = seg[seg.length - 1];
      if (first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^\s+/, '');
      if (last.nodeType === 3) last.nodeValue = last.nodeValue.replace(/\s+$/, '');
      var link = seg.filter(function (n) { return n.nodeType === 1 && n.tagName === 'A'; })[0];
      if (WHEN.test(low)) when = text;
      else if (link && LINK.test(low)) { link.className = 'act'; link.textContent = text; act.appendChild(link); }
      else if (WHO.test(low)) { if (by.childNodes.length) by.appendChild(document.createTextNode(' · ')); seg.forEach(function (n) { by.appendChild(n); }); }
      else {
        var st = make('span', 'm-st');
        if (first.nodeType === 1 && first.tagName === 'A' && /^accepted$/i.test(first.textContent)) first.className = 'chip';
        else if (first.nodeType === 3 && /^Accepted\b/.test(first.nodeValue)) {
          var chip = make('span', 'chip'); chip.textContent = 'Accepted'; st.appendChild(chip);
          first.nodeValue = first.nodeValue.slice(8);
        }
        seg.forEach(function (n) { st.appendChild(n); });
        // "accepted, venue" reads as chip then venue; drop the comma that joined them
        var after = st.firstChild && st.firstChild.nextSibling;
        if (st.firstChild.className === 'chip' && after && after.nodeType === 3) after.nodeValue = after.nodeValue.replace(/^,?\s*/, '');
        top.appendChild(st);
      }
    });
    if (when) { var d = make('span', 'm-date'); d.textContent = when; top.appendChild(d); }
    it.insertBefore(top, h);
    if (by.childNodes.length) it.insertBefore(by, h.nextSibling);
    if (act.childNodes.length) it.appendChild(act);
    meta.hidden = true; it.classList.add('rich');
    if (figs[it.id]) { var t = figs[it.id].cloneNode(true); t.classList.add('thumb'); it.insertBefore(t, top); it.classList.add('has-fig'); }
  });

  items.forEach(function (it) {
    // a copyable link under the entry number
    var a = document.createElement('a'); a.className = 'pl'; a.href = '#' + it.id; a.textContent = 'Link';
    a.setAttribute('aria-label', 'Copy a link to this entry');
    a.addEventListener('click', function (e) {
      if (!navigator.clipboard || !navigator.clipboard.writeText) return;   // falls back to a plain anchor jump
      e.preventDefault();
      navigator.clipboard.writeText(location.origin + location.pathname + '#' + it.id).then(function () {
        a.textContent = 'Copied'; a.classList.add('done');
        setTimeout(function () { a.textContent = 'Link'; a.classList.remove('done'); }, 1400);
      }, function () { location.hash = it.id; });
    });
    it.appendChild(a);
    // in the titles-only view, each entry opens its own abstract (if it has one yet)
    if (!it.querySelector(':scope > p:not([class])')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ex'; b.textContent = 'Abstract'; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () { unfold(it, !it.classList.contains('open')); });
    it._ex = b; it.appendChild(b);
  });
  function unfold(it, yes) { it.classList.toggle('open', yes); it._ex.setAttribute('aria-expanded', yes ? 'true' : 'false'); it._ex.textContent = yes ? 'Close' : 'Abstract'; }

  // filter: one free-text box, one row of venue chips, one view switch
  var chips = [
    ['All', function () { return true; }],
    ['NeurIPS', function (i) { return /neurips/.test(i._meta); }],
    ['WACV', function (i) { return /wacv/.test(i._meta); }],
    ['CoRL', function (i) { return /corl/.test(i._meta); }],
    ['AAAI', function (i) { return /aaai/.test(i._meta); }],
    ['JMM', function (i) { return /jmm/.test(i._meta); }],
    ['Mathematics', function (i) { return i._sec === 'mathematics'; }],
    ['Sole author', function (i) { return /sole author/.test(i._meta); }],
    ['First author', function (i) { return /first author/.test(i._meta); }]
  ];
  var box = document.createElement('div'); box.className = 'filter'; box.setAttribute('role', 'search');
  box.innerHTML = '<div class="f-field"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2 17 17"/></svg>' +
    '<input type="search" placeholder="Filter by title, venue or any word" autocomplete="off" spellcheck="false" aria-label="Filter the entries">' +
    '<span class="f-where" aria-hidden="true"></span><kbd class="f-key">/</kbd><button type="button" class="f-clear" aria-label="Clear the filter" hidden>&times;</button></div>' +
    '<p class="f-n" aria-live="polite"></p>' +
    '<div class="f-view" role="group" aria-label="How much of each entry to show"><button type="button" aria-pressed="true">Full</button><button type="button" aria-pressed="false">Titles</button></div>' +
    '<div class="f-chips" role="group" aria-label="Filter by venue or authorship"></div>' +
    '<span class="f-meter" aria-hidden="true"><i></i></span>';
  var input = box.querySelector('input'), row = box.querySelector('.f-chips'), note = box.querySelector('.f-n'), cur = 0;
  var views = box.querySelectorAll('.f-view button'), wipe = box.querySelector('.f-clear'), meter = box.querySelector('.f-meter i');
  chips.forEach(function (c, k) {
    var n = items.filter(c[1]).length; if (!n) return;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', k ? 'false' : 'true');
    b.innerHTML = c[0] + '<i>' + n + '</i>';
    b.addEventListener('click', function () { cur = k; apply(); });
    c[2] = b; row.appendChild(b);
  });
  // a count that names a venue sets that venue's chip on the way to the list
  Array.prototype.forEach.call(main.querySelectorAll('[data-chip]'), function (a) {
    a.addEventListener('click', function () {
      for (var k = 0; k < chips.length; k++) if (chips[k][0] === a.getAttribute('data-chip') && chips[k][2]) { cur = k; input.value = ''; apply(); }
    });
  });
  var anchor = main.querySelector('.jump') || main.querySelector('.facts');
  if (anchor) anchor.parentNode.insertBefore(box, anchor.nextSibling);

  // matched words are tinted where they stand, without touching the page's markup
  var paint = window.CSS && CSS.highlights && window.Highlight && document.createTreeWalker;
  function tint(words) {
    if (!paint) return;
    CSS.highlights.delete('find');
    if (!words.length) return;
    var ranges = [];
    items.forEach(function (it) {
      if (it.hidden || ranges.length > 1500) return;
      Array.prototype.forEach.call(it.querySelectorAll('h3, p:not(.meta)'), function (el) {
        var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), node;
        while ((node = walk.nextNode())) {
          var low = node.nodeValue.toLowerCase();
          words.forEach(function (w) {
            for (var p = low.indexOf(w); p > -1; p = low.indexOf(w, p + w.length)) {
              var r = document.createRange(); r.setStart(node, p); r.setEnd(node, p + w.length); ranges.push(r);
            }
          });
        }
      });
    });
    if (ranges.length) CSS.highlights.set('find', new (Function.prototype.bind.apply(Highlight, [null].concat(ranges)))());
  }
  var keys = window.matchMedia('(hover: hover)').matches;
  function apply() {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean), active = !!words.length || cur !== 0, n = 0;
    var hit = function (it) { return words.every(function (w) { return it._text.indexOf(w) > -1; }); };
    chips.forEach(function (c, k) {
      if (!c[2]) return;
      c[2].setAttribute('aria-pressed', k === cur ? 'true' : 'false');
      var m = items.filter(function (it) { return c[1](it) && hit(it); }).length;        // each chip counts what it would show now
      c[2].lastChild.textContent = m; c[2].classList.toggle('none', !m);
    });
    main.classList.toggle('filtering', active);
    items.forEach(function (it) {
      var ok = chips[cur][1](it) && hit(it);
      it.hidden = !ok; if (ok) { n++; if (active) it.classList.add('in'); }
    });
    // a heading stays only while something under it does, and carries the count
    var h2 = null, h3 = null;
    Array.prototype.forEach.call(main.children, function (k) {
      if (k.tagName === 'H2') { h2 = k; h3 = null; k._n = 0; }
      else if (k.tagName === 'H3' && k.classList.contains('sub')) { h3 = k; k._n = 0; }
      else if (k.classList.contains('item') && !k.hidden) { if (h2) h2._n++; if (h3) h3._n++; }
    });
    heads.forEach(function (h) { h.hidden = active && !h._n; if (active) h.classList.add('in'); if (h._count) h._count.textContent = h._n; });
    note.innerHTML = active
      ? '<b>' + n + '</b> of ' + items.length + (n ? '' : ', nothing matches') + '<button type="button">Clear</button>'
      : '<b>' + items.length + '</b> entries';
    var clr = note.querySelector('button');
    if (clr) clr.addEventListener('click', function () { showAll(); focusBox(); });
    wipe.hidden = !input.value; box.querySelector('.f-key').hidden = !keys || !!input.value;
    meter.style.setProperty('--f', n / items.length); box.classList.toggle('on', active);
    tint(words);
  }
  // focus the field; scroll to it only if it is off screen (it sits inside the scroll padding)
  function focusBox() { var q = input.getBoundingClientRect(); input.focus({ preventScroll: q.top >= 0 && q.bottom <= window.innerHeight }); }
  wipe.addEventListener('click', function () { input.value = ''; apply(); focusBox(); });
  function showAll() { input.value = ''; cur = 0; apply(); }
  window.__showAll = showAll;                                 // the search box calls this before jumping to a hidden entry
  input.addEventListener('input', apply);
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); focusBox(); input.select(); }
    else if (e.key === 'Escape' && t === input) { showAll(); input.blur(); }
  });
  apply();

  // titles only: remembered between visits; an entry linked by its #id arrives open
  function compact(yes) {
    main.classList.toggle('compact', yes);
    views[0].setAttribute('aria-pressed', yes ? 'false' : 'true'); views[1].setAttribute('aria-pressed', yes ? 'true' : 'false');
    if (!yes) items.forEach(function (it) { if (it.classList.contains('open')) unfold(it, false); });
    else aim();
  }
  function aim() {
    var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el && el._ex && main.classList.contains('compact')) unfold(el, true);
  }
  Array.prototype.forEach.call(views, function (b, k) {
    b.addEventListener('click', function () { compact(k === 1); store.set('hy:view', k === 1 ? 'compact' : 'full'); });
  });
  // on wide screens the toolbar follows the reader down the list
  var pinned = false, pinQ = false;
  function pin() {
    pinQ = false;
    var y = getComputedStyle(box).position === 'sticky' && box.getBoundingClientRect().top <= parseFloat(getComputedStyle(box).top) + 1 && window.scrollY > 40;
    if (y !== pinned) { pinned = y; box.classList.toggle('stuck', y); }
  }
  window.addEventListener('scroll', function () { if (!pinQ) { pinQ = true; requestAnimationFrame(pin); } }, { passive: true });
  pin();
  window.addEventListener('hashchange', aim);
  if (store.get('hy:view') === 'compact') compact(true);

  // section rail: marks the section in view
  var marks = heads.filter(function (h) { return h.id; });
  if (marks.length < 3) return;
  var rail = document.createElement('div'); rail.className = 'rail'; rail.setAttribute('role', 'navigation'); rail.setAttribute('aria-label', 'Sections of this page');
  var short = { accepted: 'Accepted', mathematics: 'Mathematics' }, where = box.querySelector('.f-where');
  var links = marks.map(function (h) {
    var a = document.createElement('a'); a.href = '#' + h.id; a.textContent = short[h.id] || h._label;
    if (h.tagName === 'H3') a.className = 'sub';
    rail.appendChild(a); return a;
  });
  document.body.appendChild(rail);
  var queued = false;
  function spy() {
    queued = false; var on = -1;
    for (var k = 0; k < marks.length; k++) { if (!marks[k].hidden && marks[k].getBoundingClientRect().top < 260) on = k; }
    where.textContent = on > -1 ? links[on].textContent : '';
    links.forEach(function (a, k) { a.classList.toggle('on', k === on); if (k === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
})();

// ── 4. homepage ──────────────────────────────────────────────────────────
// the hero figure, filmed. the object is the largest isosceles set in nine
// dimensions: the 45 edge midpoints of a regular simplex with ten vertices, and
// its centroid, 46 points. any three of them form an isosceles triangle, and one
// such triangle is lit at a time. what is drawn is an orthogonal shadow of the
// set in three dimensions (the ten vertices fall on two regular pentagons, one
// turned 18 degrees against the other, so no two of the 46 points coincide),
// seen through a lens: every point is a light, sharp where the focus lies and a
// soft disc away from it.
// at rest the focus lies on the lit triangle, and is pulled slowly to each new
// one; the rest of the object falls away into soft discs (upright ovals, as an
// anamorphic lens draws them) and the drawing's three labels stay up, dimmed.
// the pointer is attention: near the object the lens stops down, everything
// comes sharp, and the labels come up in full. a drag turns it; a press pushes
// the nearest points away for a moment and sends one wave of light through the
// set. as the page scrolls away the camera moves in while the picture dims, and
// the labels go with it. hand-written webgl, no library. with reduced motion it
// draws one still frame; without webgl (or without script) the stylesheet shows a
// still of the same picture.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('home')) return;
  var cv = document.querySelector('canvas.field');
  if (!cv) return;
  root.classList.add('filmed');
  var fig = cv.parentNode, hero = cv.closest('.hero') || fig, inner = hero.querySelector('.hero-in') || hero;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = null;
  try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false }); } catch (err) {}
  if (!gl) { hero.classList.add('flat'); return; }             // no webgl: the stylesheet shows a still of the figure

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  // a seeded generator, so the triangles come in the same order on every visit
  var seed = 20261205;
  function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  // the object. points 0 to 44 are the edge midpoints, 45 is the centroid, 46 to 55
  // are the ten vertices of the simplex, which are scaffolding and not in the set.
  var N = 56, SET = 46;
  var PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N), EI = [], EJ = [];
  (function () {
    var vx = [], vy = [], vz = [], a, i, j, k, n = 0, h = Math.SQRT1_2;
    for (k = 0; k < 5; k++) {
      a = k * Math.PI * 0.4 + 0.3; vx[k] = Math.cos(a); vy[k] = h; vz[k] = Math.sin(a);
      a += Math.PI / 10; vx[k + 5] = Math.cos(a); vy[k + 5] = -h; vz[k + 5] = Math.sin(a);
    }
    for (i = 0; i < 10; i++) for (j = i + 1; j < 10; j++) { PX[n] = (vx[i] + vx[j]) / 2; PY[n] = (vy[i] + vy[j]) / 2; PZ[n] = (vz[i] + vz[j]) / 2; EI[n] = i; EJ[n] = j; n++; }
    for (i = 0; i < 10; i++) { PX[46 + i] = vx[i]; PY[46 + i] = vy[i]; PZ[46 + i] = vz[i]; }
  })();
  // squared distance in nine dimensions between two points of the set, for a simplex of
  // edge length root 2: 0.4 to the centroid, 0.5 between midpoints of edges that share
  // a vertex, 1 between midpoints of edges that do not. so every midpoint is as far from
  // the centroid as every other, and three midpoints have only two lengths to share
  // among three sides: any three points of the set have two equal sides.
  function far(a, b) { if (a === 45 || b === 45) return 0.4; return (EI[a] === EI[b] || EI[a] === EJ[b] || EJ[a] === EI[b] || EJ[a] === EJ[b]) ? 0.5 : 1; }

  // webgl: one batch of quads, drawn additively. a quad is a light (a soft core or a
  // disc of confusion), a line with a soft profile, or a flat fill.
  var MAXQ = 420, data = new Float32Array(MAXQ * 32), nq = 0, prog, buf, ibuf, uRes, uSize, uFade, ready = false;
  var VS = 'attribute vec2 p;attribute vec2 q;attribute vec4 c;uniform vec2 r;varying vec2 u;varying vec4 k;void main(){u=q;k=c;gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);}';
  var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 u;varying vec4 k;uniform vec2 s;uniform float f;void main(){' +
    'float d=length(u);' +
    'float g=exp(-d*d*3.4)*(1.-smoothstep(.55,1.,d));' +                        // a soft core
    'float o=1.-smoothstep(.6,1.,d);' +                                      // a disc of confusion, flat with a soft edge
    'float m=mix(g,o,clamp(k.a,0.,1.));' +
    'vec2 x=gl_FragCoord.xy;' +
    'float v=smoothstep(0.,f,x.y)*smoothstep(0.,f,x.x)*smoothstep(0.,f,s.x-x.x);' +   // the light dies away before the sides and the foot of the canvas
    'float n=fract(sin(dot(x,vec2(12.9898,78.233)))*43758.5453)-.5;' +     // the haze is dithered so it cannot band
    'gl_FragColor=vec4(k.rgb*m*v+step(k.a,-.5)*n/255.,1.);}';
  function setup() {
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS), idx, l, i;
    if (!a || !b) return false;
    prog = gl.createProgram(); gl.attachShader(prog, a); gl.attachShader(prog, b);
    gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(prog, 1, 'q'); gl.bindAttribLocation(prog, 2, 'c');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog); uRes = gl.getUniformLocation(prog, 'r'); uSize = gl.getUniformLocation(prog, 's'); uFade = gl.getUniformLocation(prog, 'f');
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
    idx = new Uint16Array(MAXQ * 6);
    for (i = 0; i < MAXQ; i++) { l = i * 4; idx[i * 6] = l; idx[i * 6 + 1] = l + 1; idx[i * 6 + 2] = l + 2; idx[i * 6 + 3] = l + 2; idx[i * 6 + 4] = l + 1; idx[i * 6 + 5] = l + 3; }
    ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    return true;
  }
  function vert(o, x, y, u, v, r, g, b, a) { data[o] = x; data[o + 1] = y; data[o + 2] = u; data[o + 3] = v; data[o + 4] = r; data[o + 5] = g; data[o + 6] = b; data[o + 7] = a; }
  function oval(x, y, rx, ry, r, g, b, a) {
    if (nq >= MAXQ) return;
    var o = nq * 32;
    vert(o, x - rx, y - ry, -1, -1, r, g, b, a); vert(o + 8, x + rx, y - ry, 1, -1, r, g, b, a);
    vert(o + 16, x - rx, y + ry, -1, 1, r, g, b, a); vert(o + 24, x + rx, y + ry, 1, 1, r, g, b, a);
    nq++;
  }
  function disc(x, y, rad, r, g, b, a) { oval(x, y, rad, rad, r, g, b, a); }
  // a line from a to b with half-widths wa and wb and brightness ia and ib at its ends
  function seg(ax, ay, bx, by, wa, wb, col, ia, ib, a) {
    if (nq >= MAXQ) return;
    var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy);
    if (l < 0.5) return;
    var nx = -dy / l, ny = dx / l, o = nq * 32;
    vert(o, ax + nx * wa, ay + ny * wa, 0, -1, col[0] * ia, col[1] * ia, col[2] * ia, a); vert(o + 8, bx + nx * wb, by + ny * wb, 0, -1, col[0] * ib, col[1] * ib, col[2] * ib, a);
    vert(o + 16, ax - nx * wa, ay - ny * wa, 0, 1, col[0] * ia, col[1] * ia, col[2] * ia, a); vert(o + 24, bx - nx * wb, by - ny * wb, 0, 1, col[0] * ib, col[1] * ib, col[2] * ib, a);
    nq++;
  }
  // a line as the lens sees it: a hairline in focus, wider and fainter with the circle of confusion at each end
  function line(a, b, col, I) {
    var w = 1.35 * dpr, ca = SC[a], cb = SC[b];
    seg(SX[a], SY[a], SX[b], SY[b], w + ca * 0.9, w + cb * 0.9, col, I * SF[a] * w / (w + ca * 0.9), I * SF[b] * w / (w + cb * 0.9), clamp((ca + cb) / (10 * dpr), 0, 1) * 0.7);
  }
  // a point light of core radius r0 seen with a circle of confusion c. it holds its
  // brightness while the disc is small, then thins out as the disc grows.
  function light(x, y, r0, c, col, I, hdr) {
    var rr = r0 * r0 + c * c, gain = Math.min(1, hdr * r0 * r0 / rr) * I;
    if (gain < 0.004) return;
    var a = clamp((c - 0.5 * r0) / (2.2 * r0), 0, 1), R = Math.sqrt(rr) * (2.3 - 1.25 * a);
    // a point in focus stays round; a disc of confusion is drawn as an upright oval
    oval(x, y, R * (1 - 0.22 * a), R, col[0] * gain, col[1] * gain, col[2] * gain, a);
  }

  // state
  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, kx = 0, ky = 0, unit = 100, band = false, bg = [0.035, 0.039, 0.047];
  var D0 = 3.2, TILT = 0.5, ROLL = 0.3, TURN = 0.05, HOLD = 8;
  var SX = new Float32Array(N), SY = new Float32Array(N), SC = new Float32Array(N), SS = new Float32Array(N), SF = new Float32Array(N);
  var WX = new Float32Array(N), WY = new Float32Array(N), WZ = new Float32Array(N);
  var clock = 0, started = false, quick = false, yaw = 0.62, vyaw = 0, pitch = 0, panX = 0, panY = 0, aimX = 0, aimY = 0;
  var att = 0, lab = 0, out = 0, pz = 0, scrollAtt = 0, zf = 0.5, near = false, held = false, lit = false, up = false, away = false;
  var pulses = [], tri = null, triT = 0, triA = 0, hist = [], lastX = 0, lastY = 0, pid = null, touch = false, travel = 0, downT = 0;
  var lead = [0, 0, -1, 0, 0], lead2 = [0, 0, -1, 0, 0], labels = [], LB = [], COL = [0, 0, 0];
  // a press displaces the points near it; each springs back to its place
  var OX = new Float32Array(N), OY = new Float32Array(N), OZ = new Float32Array(N), UX = new Float32Array(N), UY = new Float32Array(N), UZ = new Float32Array(N);
  var zeta = 1, resp = 0.5;

  // any three points of the set. the first one returned is the apex, where the two equal sides meet.
  function three() {
    var a = Math.floor(rnd() * SET), b, c, ab, bc, ca;
    do { b = Math.floor(rnd() * SET); } while (b === a);
    do { c = Math.floor(rnd() * SET); } while (c === a || c === b);
    ab = far(a, b); bc = far(b, c); ca = far(c, a);
    return ab === ca ? [a, b, c, ab === bc] : ab === bc ? [b, c, a, false] : [c, a, b, false];
  }
  // where point i is drawn with the object turned to yw, up to scale (enough for a ratio of lengths)
  var VW = [0, 0];
  function view(i, yw) {
    var cw = Math.cos(yw), sw = Math.sin(yw), ct = Math.cos(TILT + pitch + panY), st = Math.sin(TILT + pitch + panY), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
    var x1 = cw * PX[i] + sw * PZ[i], z1 = cw * PZ[i] - sw * PX[i], y2 = ct * PY[i] - st * z1, z2 = st * PY[i] + ct * z1, s = 1 / (D0 - z2);
    VW[0] = (x1 * cr - y2 * sr) * s; VW[1] = (x1 * sr + y2 * cr) * s;
    return VW;
  }
  // how far a triple's ticked sides are from equal as drawn (0 is equal) at the turn yw:
  // the two sides at the apex, or for three equal sides the longest against the shortest
  function skew(t, yw) {
    var a = view(t[0], yw), ax = a[0], ay = a[1], b = view(t[1], yw), bx = b[0], by = b[1], c = view(t[2], yw);
    var p = Math.hypot(bx - ax, by - ay), q = Math.hypot(c[0] - ax, c[1] - ay), r = Math.hypot(c[0] - bx, c[1] - by);
    var hi = Math.max(p, q), lo = Math.min(p, q);
    if (t[3]) { hi = Math.max(hi, r); lo = Math.min(lo, r); }
    return 1 - lo / (hi || 1);
  }
  // of eighty such triples, light one whose equal sides look equal from now to the end of its
  // hold as the object turns, with an apex angle between about 35 and 110 degrees, and of a
  // middling size from here: not a sliver, not the whole figure
  function pick() {
    var best = null, miss = 1e9, want = 0.9 * unit * unit, yw = yaw + panX, t, ux, uy, vx, vy, ar, g, n, k, sk;
    for (n = 0; n < 80; n++) {
      t = three();
      ux = SX[t[1]] - SX[t[0]]; uy = SY[t[1]] - SY[t[0]]; vx = SX[t[2]] - SX[t[0]]; vy = SY[t[2]] - SY[t[0]];
      ar = Math.abs(ux * vy - uy * vx);
      g = Math.acos(clamp((ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1), -1, 1)) * 57.3;
      for (sk = 0, k = 0; k <= 4; k++) sk = Math.max(sk, skew(t, yw + TURN * HOLD * k / 4));
      ar = Math.abs(ar - want) / want + 16 * Math.max(0, sk - 0.05) + 4 * (Math.max(0, 35 - g) / 35 + Math.max(0, g - 110) / 70);
      if (ar < miss) { miss = ar; best = t; }
    }
    return best;
  }

  // the drawing's labels are real text over the canvas; their leaders are drawn with the lights
  ['Centroid', 'Edge midpoint, 1 of 45', 'Regular simplex in nine dimensions'].forEach(function (text, n) {
    var s = document.createElement('span'); s.className = 'fig-l'; s.setAttribute('aria-hidden', 'true'); s.textContent = text;
    fig.appendChild(s); labels.push(s);
  });

  // the right edge of the hero's words, as drawn (line by line, so a short line does not count as wide)
  function wordsRight() {
    var m = 0, rg = document.createRange();
    Array.prototype.forEach.call(hero.querySelectorAll('.hero-text > *'), function (el) {
      rg.selectNodeContents(el);
      Array.prototype.forEach.call(rg.getClientRects(), function (q) { if (q.width > 1 && q.right > m) m = q.right; });
    });
    return m;
  }
  function size() {
    var r = cv.getBoundingClientRect(), hi = inner.getBoundingClientRect(), hr = hero.getBoundingClientRect(), fr, m, sx, sy, sw, sh, small, at, tl, tr, tx;
    // at most about 3.4 million pixels, however large and dense the screen
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / Math.max(1, r.width * r.height)));
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    // the stage is where the drawing sat: beside the text on a wide screen, the band under it on a narrow one
    band = getComputedStyle(fig).position === 'static';
    if (band) { fr = fig.getBoundingClientRect(); sx = fr.left - r.left; sy = fr.top - r.top; sw = fr.width; sh = fr.height; }
    else { sx = hi.left + hi.width * 0.45 - r.left; sy = hi.top - r.top; sw = hi.width * 0.55; sh = Math.min(hi.height, Math.max(200, document.documentElement.clientHeight - (hi.top + window.scrollY))); }
    cx = (sx + sw * (band ? 0.5 : 0.53)) * dpr; cy = (sy + sh / 2) * dpr;
    unit = Math.min(sw, sh) * (band ? 0.31 : 0.3) * dpr;
    if (!band) {
      // beside the text the object keeps clear of the words. at rest it reaches about 1.32
      // units from its middle, so it gets the room between the last letter and the edge of
      // the frame: smaller where the headline is wide, moved right where there is space
      tl = wordsRight() - r.left + 44; tr = Math.min(hi.right - r.left + 40, r.width - 64);
      unit = Math.min(unit, Math.max(0, tr - tl) / 2.64 * dpr);
      cx = clamp(cx, tl * dpr + 1.32 * unit, tr * dpr - 1.32 * unit);
    }
    m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(getComputedStyle(document.body).backgroundColor);
    if (m) bg = [m[1] / 255, m[2] / 255, m[3] / 255];
    // the labels keep the places they had in the drawing
    small = sw < 480;
    at = small ? [[0.70, 0.14], [0.04, 0.88], null] : [[0.78, 0.14], [0.06, 0.88], [0.04, 0.10]];
    labels[1].textContent = small ? 'Edge midpoint' : 'Edge midpoint, 1 of 45';
    tx = band && hero.querySelector('.hero-text') ? hero.querySelector('.hero-text').getBoundingClientRect().left - r.left : 0;
    labels.forEach(function (s, n) {
      s.hidden = !at[n]; if (!at[n]) { LB[n] = null; return; }
      var x = sx + sw * at[n][0], y = sy + sh * at[n][1];
      if (band && n) x = Math.max(x, tx);
      s.style.transform = 'translate(' + Math.round(x + r.left - hr.left) + 'px,' + Math.round(y + r.top - hr.top - 6) + 'px)';
      LB[n] = [x * dpr, y * dpr, s.offsetWidth * dpr];
    });
    if (ready) { gl.viewport(0, 0, W, H); gl.uniform2f(uRes, W, H); gl.uniform2f(uSize, W, H); gl.uniform1f(uFade, 80 * dpr); }
  }

  function spring(dt) {
    var w = 6.2832 / resp, k = w * w, c = 2 * zeta * w, i, sum = 0;
    for (i = 0; i < N; i++) {
      UX[i] += (-k * OX[i] - c * UX[i]) * dt; UY[i] += (-k * OY[i] - c * UY[i]) * dt; UZ[i] += (-k * OZ[i] - c * UZ[i]) * dt;
      OX[i] += UX[i] * dt; OY[i] += UY[i] * dt; OZ[i] += UZ[i] * dt;
      sum += Math.abs(OX[i]) + Math.abs(OY[i]) + Math.abs(OZ[i]) + 0.1 * (Math.abs(UX[i]) + Math.abs(UY[i]) + Math.abs(UZ[i]));
    }
    if (sum < 0.002) { zeta = 1; resp = 0.5; }
  }
  // a press at (ax, ay), in units of the object: the points near it are pushed away and spring back
  function poke(ax, ay, power) {
    var i, dx, dy, dz, d, f;
    for (i = 0; i < N; i++) {
      dx = WX[i] - ax; dy = WY[i] - ay; dz = WZ[i]; d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001;
      f = power * 2.6 * Math.exp(-d * d / 0.72) / d;
      UX[i] += dx * f; UY[i] += dy * f; UZ[i] += dz * f * 0.6;
    }
    zeta = 0.5; resp = 0.62;
  }
  function update(dt) {
    clock += dt;
    var want = (near || held) ? 1 : scrollAtt, t, i;
    att += (want - att) * (1 - Math.exp(-dt / (want > att ? 0.3 : 0.75)));
    // once the picture is up the labels stay, dimmed; attention brings them up in full
    if (!up && clock > 2.6) { up = true; hero.classList.add('up'); }
    lab += ((lit ? 1 : up ? 0.66 : 0) - lab) * (1 - Math.exp(-dt / (lit ? 0.25 : 0.45)));
    spring(dt);
    if (!held) {
      yaw += (TURN + vyaw) * dt;
      vyaw *= Math.exp(-dt / 1.1);                               // the turn it was given runs down
      pitch -= pitch * (1 - Math.exp(-dt / 1.5));                // and it tips back to its mark
    }
    panX += (aimX - panX) * (1 - Math.exp(-dt / 0.6)); panY += (aimY - panY) * (1 - Math.exp(-dt / 0.6));
    for (i = pulses.length - 1; i >= 0; i--) { pulses[i].t += dt; if (pulses[i].t > 1.7) pulses.splice(i, 1); }
    // one isosceles triangle at a time, each held for eight seconds between two slow dissolves
    if (clock > 2.2) {
      if (!tri) tri = pick();
      triT += dt; t = triT / HOLD;
      triA = smooth(0, 0.17, t) * (1 - smooth(0.82, 1, t));
      if (t >= 1) { triT = 0; tri = pick(); }
    }
    // the focus follows the lit triangle: a slow pull each time a new one comes up
    zf += (mark() - zf) * (1 - Math.exp(-dt / 1.2));
  }
  // a leader's end [x, y, point, offset x, offset y]: on its point, plus what is left of the slide from the last one
  function follow(L, i) {
    if (L[2] !== i) { if (L[2] >= 0) { L[3] = L[0] - SX[i]; L[4] = L[1] - SY[i]; } L[2] = i; }
    L[3] *= 0.94; L[4] *= 0.94; L[0] = SX[i] + L[3]; L[1] = SY[i] + L[4];
  }
  // of the points a to b, the one drawn nearest (x, y)
  function nearest(a, b, x, y) { var at = a, m = 1e12, i, d; for (i = a; i < b; i++) { d = (SX[i] - x) * (SX[i] - x) + (SY[i] - y) * (SY[i] - y); if (d < m) { m = d; at = i; } } return at; }
  // the focus mark: the depth of the lit triangle, kept off the two ends of the object
  function mark() { return tri ? clamp((WZ[tri[0]] + WZ[tri[1]] + WZ[tri[2]]) / 3, -0.25, 0.75) : 0.5; }

  var WARM = [1, 0.88, 0.7], AMBER = [1, 0.64, 0.25], COOL = [0.5, 0.64, 0.8], HAZE = [0.44, 0.56, 0.7];
  function draw() {
    var i, j, x, y, z, x1, z1, y2, z2, d, s, a, b, q, I, c, glow, col, pu, dd, big, lo, hi, mx, my, nx, ny, l, w, ex, n, L;
    nq = 0;
    // the opening: the exposure comes up, the lens pulls from far out of focus to its resting focus, the camera pushes in.
    // the picture is exposed by 1.4 s and in focus by 2.4 s; the push keeps going, slower, to 9 s.
    // as the hero scrolls away the camera moves in again (pz) while the picture dims (out)
    var o = clock - (quick ? 4.6 : 0), open = quick ? 0 : 1 - smooth(0.3, 2.4, clock), push = quick ? 0 : 1 - smooth(0, 9, clock);
    var expo = quick ? smooth(0, 1.1, o) : smooth(0.1, 1.4, clock), hz = quick ? smooth(0, 1.4, o) : smooth(0.2, 2.5, clock), hdr = 9 - 5.2 * att + 8.8 * open + 8 * out;
    var D = Math.max(1.7, D0 + 0.8 * push * push - 1.1 * pz), F = D - (zf * (1 - att) + 2.3 * open + 1.5 * out), A = ((28 - 5 * open) * (1 - 0.7911 * att) + 6 * out) * dpr;
    // the camera moves in on a point off the object's middle, on the side away from the text,
    // so the object grows into the empty part of the frame (right on a wide screen, down in the band)
    kx = Math.max(0, D0 / D - 1) * 1.6 * unit; ky = band ? kx : 0; if (band) kx = 0;
    var e = expo * (1 - 0.92 * out) * (1 + 0.12 * att), f = unit * D0;
    var cw = Math.cos(yaw + panX), sw = Math.sin(yaw + panX), ct = Math.cos(TILT + pitch + panY), st = Math.sin(TILT + pitch + panY), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
    for (i = 0; i < N; i++) {
      x = PX[i]; y = PY[i]; z = PZ[i];
      x1 = cw * x + sw * z; z1 = cw * z - sw * x; y2 = ct * y - st * z1; z2 = st * y + ct * z1;     // turn, then tip the top toward the camera
      x = x1 * cr - y2 * sr; y2 = x1 * sr + y2 * cr; x1 = x;                                        // and lean its axis a little
      x1 += OX[i]; y2 += OY[i]; z2 += OZ[i];                                                          // where a press has pushed it
      WX[i] = x1; WY[i] = y2; WZ[i] = z2;
      d = D - z2; s = f / d; SS[i] = s; SX[i] = cx + kx + x1 * s; SY[i] = cy + ky - y2 * s;
      SC[i] = Math.min(60 * dpr, A * Math.abs(1 - F / d));
      SF[i] = 0.4 + 0.6 * smooth(-1.1, 1.1, z2);                                                      // lights on the far side are dimmer
    }
    // the lit triangle is the subject: its three points stay sharp wherever they lie
    if (tri && triA > 0) for (j = 0; j < 3; j++) SC[tri[j]] *= 1 - 0.85 * triA;
    // a low haze of light behind the object: the light that comes up behind the title
    I = 0.1 * hz * (1 - 0.9 * out);
    if (I > 0.001) oval(cx + kx + 0.1 * unit, cy + ky - 0.12 * unit, 3.0 * unit, 2.0 * unit, HAZE[0] * I, HAZE[1] * I, HAZE[2] * I, -1);
    // the simplex: its 45 edges, each with a point of the set at its middle
    I = 0.06 * e;
    for (i = 0; i < 45; i++) line(46 + EI[i], 46 + EJ[i], COOL, I);
    // the lit triangle: its two equal sides bright, each with the geometer's tick, the third side fainter
    if (tri && triA > 0.01) {
      I = triA * e;
      for (j = 0; j < 3; j++) {
        a = tri[j]; b = tri[(j + 1) % 3]; q = j !== 1 || tri[3];
        line(a, b, AMBER, I * (q ? 0.62 : 0.3));
        if (q) {
          mx = (SX[a] + SX[b]) / 2; my = (SY[a] + SY[b]) / 2; nx = SY[a] - SY[b]; ny = SX[b] - SX[a]; l = Math.sqrt(nx * nx + ny * ny) || 1; nx *= 5 * dpr / l; ny *= 5 * dpr / l;
          c = (SC[a] + SC[b]) / 2; w = 1.35 * dpr;
          seg(mx - nx, my - ny, mx + nx, my + ny, w + c * 0.9, w + c * 0.9, AMBER, I * 0.62 * w / (w + c * 0.9), I * 0.62 * w / (w + c * 0.9), 0);
        }
      }
      if (nq < MAXQ) {                                                                             // and a breath of light inside it
        n = nq * 32; I *= 0.012; a = tri[0]; b = tri[1]; c = tri[2];
        vert(n, SX[a], SY[a], 0, 0, AMBER[0] * I, AMBER[1] * I, AMBER[2] * I, 0); vert(n + 8, SX[b], SY[b], 0, 0, AMBER[0] * I, AMBER[1] * I, AMBER[2] * I, 0);
        vert(n + 16, SX[c], SY[c], 0, 0, AMBER[0] * I, AMBER[1] * I, AMBER[2] * I, 0); vert(n + 24, SX[c], SY[c], 0, 0, AMBER[0] * I, AMBER[1] * I, AMBER[2] * I, 0);
        nq++;
      }
    }
    for (i = 0; i < N; i++) {
      big = Math.pow(SS[i] / unit, 1.3); glow = 0;
      for (n = 0; n < pulses.length; n++) { pu = pulses[n]; dd = Math.sqrt((WX[i] - pu.x) * (WX[i] - pu.x) + (WY[i] - pu.y) * (WY[i] - pu.y) + WZ[i] * WZ[i]) - pu.t * 1.9; glow += Math.exp(-dd * dd / 0.07) * (1 - pu.t / 1.7) * (1 - pu.t / 1.7); }
      if (i >= SET) {
        light(SX[i], SY[i], 1.05 * dpr * big, SC[i], COOL, (0.36 + 0.3 * att + 0.8 * glow) * e * SF[i], 3);
      } else {
        q = tri && (i === tri[0] || i === tri[1] || i === tri[2]) ? triA : 0;
        col = COL; col[0] = WARM[0] + (AMBER[0] - WARM[0]) * q; col[1] = WARM[1] + (AMBER[1] - WARM[1]) * q; col[2] = WARM[2] + (AMBER[2] - WARM[2]) * q;
        c = i === 45 ? 1.45 : 1;
        light(SX[i], SY[i], (1.5 + 0.45 * q + 0.3 * glow) * c * dpr * big, SC[i], col, (0.92 + 1.3 * glow) * e * SF[i], hdr);
        I = 0.07 * e * SF[i] * (1 + 2 * q + 1.5 * glow) / (1 + SC[i] * SC[i] / (9 * dpr * dpr));   // halation round a light that is in focus
        if (I > 0.004) disc(SX[i], SY[i], 12 * c * dpr * big, col[0] * I, col[1] * I, col[2] * I, 0);
      }
    }
    // the labels' leaders: to the centroid, and to the edge midpoint and the vertex of the simplex nearest their labels
    lo = LB[1] ? nearest(0, 45, LB[1][0] + LB[1][2], LB[1][1]) : 0;
    hi = LB[2] ? nearest(SET, N, LB[2][0] + LB[2][2], LB[2][1]) : SET;
    follow(lead, lo); follow(lead2, hi);
    if (lab > 0.01 && LB[2]) light(SX[hi], SY[hi], 1.3 * dpr * Math.pow(SS[hi] / unit, 1.3), Math.min(SC[hi], 2 * dpr), COOL, 0.5 * lab * e / (1 + Math.abs(lead2[3]) + Math.abs(lead2[4])), 3);
    if (lab > 0.01) for (n = 0; n < 3; n++) {
      L = LB[n]; if (!L) continue;
      x = n === 0 ? SX[45] : n === 1 ? lead[0] : lead2[0]; y = n === 0 ? SY[45] : n === 1 ? lead[1] : lead2[1];
      ex = n ? L[0] + L[2] + 7 * dpr : L[0] - 7 * dpr;                     // the centroid's label stands right of the object, the other two left of it
      seg(x, y, ex, L[1], 1.2 * dpr, 1.2 * dpr, WARM, 0.2 * lab * e, 0.2 * lab * e, 0);
    }
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, nq * 32));
    gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0);
  }

  // where the object is on the screen decides two things: it dims and loses focus as it
  // leaves by the top, and on a narrow screen (no pointer to bring near) it has the
  // reader's attention while it sits in the middle of the screen.
  function place() {
    var vh = window.innerHeight || 800, c = cv.getBoundingClientRect().top + cy / dpr, on;
    out = smooth(0.3 * vh, -0.12 * vh, c);
    pz = smooth(0.45 * vh, -0.12 * vh, c);
    scrollAtt = band ? smooth(0.8 * vh, 0.64 * vh, c) * smooth(0.14 * vh, 0.3 * vh, c) : 0;
    on = near || held || scrollAtt > 0.5;
    if (on !== lit) { lit = on; hero.classList.toggle('lit', on); }
    if ((out > 0.5) !== away) { away = out > 0.5; hero.classList.toggle('away', away); }
  }

  var raf = 0, last = 0, seen = true, shown = !document.hidden, menuUp = false;
  function frame(now) {
    raf = 0;
    if (!ready) return;
    if (!started) {
      // hold on black until the title sequence starts (the inline script in <head> sets .go)
      if (root.classList.contains('js-reveal') && !root.classList.contains('go')) { gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); kick(); return; }
      started = true; quick = root.classList.contains('seen'); clock = quick ? 4.6 : 0; last = 0;
    }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, n = Math.max(1, Math.ceil(dt / 0.017)), m;
    last = now;
    place();
    for (m = 0; m < n; m++) update(dt / n);
    draw();
    kick();
  }
  function kick() { if (!raf && ready && seen && shown && !still && !menuUp) raf = requestAnimationFrame(frame); }
  // the still frame: the settled picture, a triangle lit, in or out of attention
  function once() {
    if (!ready) return;
    lead = [0, 0, -1, 0, 0]; lead2 = [0, 0, -1, 0, 0];
    clock = 60; out = 0; pz = 0; scrollAtt = 0; att = near ? 1 : 0; lab = near ? 1 : 0.66; triA = 1;
    if (!up) { up = true; hero.classList.add('up'); }
    if (lit !== near) { lit = near; hero.classList.toggle('lit', near); }
    draw(); if (!tri) tri = pick();
    zf = mark(); draw();
  }

  // hands
  function over(e) {
    var r = cv.getBoundingClientRect(), dx = e.clientX - r.left - (cx + kx) / dpr, dy = e.clientY - r.top - (cy + ky) / dpr, rho = unit / dpr * 1.35;
    return dx * dx + dy * dy < rho * rho;
  }
  function setNear(y) { if (y === near) return; near = y; hero.classList.toggle('near', y); if (still) once(); else kick(); }
  hero.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = hero.getBoundingClientRect();
    aimX = ((e.clientX - r.left) / r.width - 0.5) * 0.1; aimY = ((e.clientY - r.top) / r.height - 0.5) * 0.06;
    setNear(over(e));
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { aimX = 0; aimY = 0; if (!held) setNear(false); });
  // a pointer's place, in units of the object
  function hx(e, r) { return ((e.clientX - r.left) * dpr - cx - kx) / unit; }
  function hy(e, r) { return -((e.clientY - r.top) * dpr - cy - ky) / unit; }
  cv.addEventListener('pointerdown', function (e) {
    if (e.button || still || held || !ready || !over(e)) return;    // one hand at a time: a second finger does nothing
    if (e.pointerType !== 'touch') e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    var r = cv.getBoundingClientRect(), x = hx(e, r), y = hy(e, r);
    held = true; pid = e.pointerId; touch = e.pointerType === 'touch'; travel = 0; downT = e.timeStamp;
    vyaw = 0; lastX = e.clientX; lastY = e.clientY; hist = [[e.timeStamp, e.clientX]];
    hero.classList.add('held');
    // a mouse or pen press lights and pushes the points under it at once. a finger waits
    // for the release, since a touch that turns into a scroll should leave the object alone
    if (!touch) { pulses.push({ x: x, y: y, t: 0 }); if (pulses.length > 3) pulses.shift(); poke(x, y, 0.5); }
    kick();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!held || e.pointerId !== pid) return;
    var rho = unit / dpr;
    travel += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
    yaw += (e.clientX - lastX) / rho * 0.9; pitch = clamp(pitch + (e.clientY - lastY) / rho * 0.6, -0.45, 0.6);
    lastX = e.clientX; lastY = e.clientY;
    hist.push([e.timeStamp, e.clientX]); if (hist.length > 8) hist.shift();
  });
  function release(e) {
    if (!held || e.pointerId !== pid) return;
    held = false; pid = null; hero.classList.remove('held');
    var n = hist.length, a, b, dt, i, r, x, y;
    if (n > 1 && e.timeStamp - hist[n - 1][0] < 60) {
      b = hist[n - 1]; a = hist[0];
      for (i = n - 2; i >= 0; i--) if (b[0] - hist[i][0] > 100) break; else a = hist[i];
      dt = (b[0] - a[0]) / 1000;
      if (dt > 0.008) vyaw = clamp((b[1] - a[1]) / dt / (unit / dpr) * 0.9, -3, 3);
    }
    // a tap: a finger that lifted where it landed, soon after
    if (touch && e.type === 'pointerup' && travel < 8 && e.timeStamp - downT < 400) {
      r = cv.getBoundingClientRect(); x = hx(e, r); y = hy(e, r);
      pulses.push({ x: x, y: y, t: 0 }); if (pulses.length > 3) pulses.shift(); poke(x, y, 0.7);
    }
    if (e.pointerType === 'touch') setNear(false);
    kick();
  }
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release); cv.addEventListener('lostpointercapture', release);
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { cv.style.touchAction = visualViewport.scale > 1.01 ? 'auto' : ''; });

  // start
  // no picture to draw (no webgl, or the context is lost): the stylesheet's still takes its place
  function flat() { cv.style.visibility = 'hidden'; hero.classList.add('flat'); }
  function begin() {
    ready = setup();
    if (!ready) { flat(); return; }
    cv.style.visibility = ''; hero.classList.remove('flat');
    size();
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (still) once(); else { last = 0; kick(); }
  }
  function resize() { size(); if (still) once(); else kick(); }
  cv.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); ready = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    held = false; near = false; lit = false; up = false; pid = null;
    hero.classList.remove('held', 'near', 'lit', 'up');
    flat();
  });
  cv.addEventListener('webglcontextrestored', begin);
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  document.addEventListener('visibilitychange', function () { shown = !document.hidden; last = 0; kick(); });
  // off screen, the loop stops. the strip behind the bar counts as off screen
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; last = 0; kick(); }, { rootMargin: '-96px 0px 0px 0px' }).observe(cv);
  if (window.MutationObserver) new MutationObserver(function () { var m = root.classList.contains('menu-open'); if (m !== menuUp) { menuUp = m; last = 0; kick(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
  begin();
})();
