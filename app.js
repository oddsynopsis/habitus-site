/* Habitus pitch site: interactions. Plain JS, no dependencies.
   The page reads in full without this file. Every effect has a static fallback. */
(function () {
  'use strict';

  var d = document, root = d.documentElement;
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var raf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(f, 16); };

  /* ---------------------------------------------------------------
     1. Tailoring: {{company}}, {{segment}}, {{sites}}, {{pain}}
     --------------------------------------------------------------- */
  var DEF = { company: 'your warehouse', segment: '3PL', sites: 3, pain: 'order and shipment exceptions' };
  var CFG = {};
  var k;
  for (k in DEF) CFG[k] = DEF[k];
  var userCfg = window.HABITUS_CONFIG || {};
  for (k in userCfg) CFG[k] = userCfg[k];

  var PAINS = [
    'order and shipment exceptions',
    'ASN and receiving discrepancies',
    'client status requests',
    'carrier delays and POD chasing',
    'returns backlog',
    'billing and freight invoice errors'
  ];
  var PAIN_KEYS = { exceptions: 0, asn: 1, status: 2, carrier: 3, returns: 4, billing: 5 };
  var SEG_PHRASE = { automotive: 'automotive', retail: 'retail and e-commerce', general: 'general warehousing' };
  var SEG_ALIAS = { automotive: 'automotive', retail: 'retail', ecommerce: 'retail', 'e-commerce': 'retail', 'retail and e-commerce': 'retail', general: 'general', warehousing: 'general', 'general warehousing': 'general' };

  function cleanCompany(v) {
    if (typeof v !== 'string') return null;
    var s;
    try { s = v.replace(/[^\p{L}\p{N} .,&'\u2019()\/-]/gu, ''); }
    catch (e) { s = v.replace(/[^A-Za-z0-9 .,&'()\/-]/g, ''); }
    s = s.replace(/\s+/g, ' ').trim().slice(0, 60);
    return s || null;
  }
  function pickPain(v) {
    if (typeof v !== 'string') return null;
    var s = v.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(PAIN_KEYS, s)) return PAINS[PAIN_KEYS[s]];
    for (var i = 0; i < PAINS.length; i++) if (PAINS[i].toLowerCase() === s) return PAINS[i];
    return null;
  }
  function pickSegment(v) {
    if (typeof v !== 'string') return null;
    var s = v.trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(SEG_ALIAS, s) ? SEG_ALIAS[s] : null;
  }
  function pickSites(v) {
    var n = parseInt(v, 10);
    return isFinite(n) && n >= 1 && n <= 99 ? n : null;
  }

  var state = {
    company: cleanCompany(CFG.company) || DEF.company,
    seg: pickSegment(CFG.segment),
    sites: pickSites(CFG.sites) || DEF.sites,
    pain: pickPain(CFG.pain) || PAINS[0]
  };
  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }
  var personalised = false;
  if (params) {
    var pv;
    if ((pv = cleanCompany(params.get('company')))) { state.company = pv; personalised = true; }
    if ((pv = pickSegment(params.get('segment')))) { state.seg = pv; personalised = true; }
    if ((pv = pickSites(params.get('sites')))) { state.sites = pv; personalised = true; }
    if ((pv = pickPain(params.get('pain')))) { state.pain = pv; personalised = true; }
    if (params.get('calc')) personalised = true;
  }
  if (personalised) {
    var meta = d.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    d.head.appendChild(meta);
  }

  function applyPlaceholders() {
    $$('[data-ph]').forEach(function (el) {
      var key = el.getAttribute('data-ph'), t;
      if (key === 'company') {
        t = state.company;
        if (el.hasAttribute('data-cap') && t === DEF.company) t = t.charAt(0).toUpperCase() + t.slice(1);
      } else if (key === 'pain') t = state.pain;
      else if (key === 'segment-phrase') t = state.seg ? SEG_PHRASE[state.seg] : DEF.segment;
      if (t) el.textContent = t;
    });
    var fp = $('#f-pain'); if (fp) fp.value = state.pain;
    var fs = $('#f-sites'); if (fs) fs.value = state.sites;
    var fc = $('#f-company'); if (fc && state.company !== DEF.company) fc.value = state.company;
    var cs = $('#c-sites'); if (cs) cs.value = state.sites;

    // Supplied details (config.js). A booking URL sends the primary buttons there.
    var book = typeof CFG.bookingUrl === 'string' && /^https:\/\/[^\s"'<>]+$/.test(CFG.bookingUrl) ? CFG.bookingUrl : '';
    if (book) {
      $$('[data-cta]').forEach(function (el) { el.href = book; el.rel = 'noopener'; });
    }
  }

  /* ---------------------------------------------------------------
     2. Generic tabs (ARIA tabs pattern, arrow keys, Home/End)
     --------------------------------------------------------------- */
  function Tabs(rootEl, onChange) {
    var tabs = $$('[role="tab"]', rootEl);
    var panels = tabs.map(function (t) { return d.getElementById(t.getAttribute('aria-controls')); });
    function select(i, focus, silent) {
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      if (onChange && !silent) onChange(i);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });
    var start = 0;
    tabs.forEach(function (t, i) { if (t.getAttribute('aria-selected') === 'true') start = i; });
    select(start, false, true);
    return { select: select, tabs: tabs, panels: panels };
  }

  /* ---------------------------------------------------------------
     3. Navigation
     --------------------------------------------------------------- */
  function initNav() {
    var nav = $('#nav'), toggle = $('#nav-toggle'), links = $('#nav-links'), cta = $('.cta-row');
    var ticking = false;
    function update() {
      ticking = false;
      nav.classList.toggle('scrolled', window.scrollY > 12);
      var past = cta ? cta.getBoundingClientRect().bottom < 0 : window.scrollY > 500;
      nav.classList.toggle('show-cta', past);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(update); } }, { passive: true });
    update();
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      links.classList.toggle('open', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
    });
    if ('IntersectionObserver' in window) {
      var map = {};
      $$('a', links).forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && map[e.target.id]) {
            Object.keys(map).forEach(function (id) { map[id].removeAttribute('aria-current'); });
            map[e.target.id].setAttribute('aria-current', 'true');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var s = d.getElementById(id); if (s) io.observe(s); });
    }
  }

  /* ---------------------------------------------------------------
     4. Scroll ease-in from a visible resting state (never hidden)
     --------------------------------------------------------------- */
  function initReveal() {
    if (RM || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    var first = true;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (first && e.boundingClientRect.top < window.innerHeight * 0.9) return; // already on screen at load
        var sibs = $$('.reveal', e.target.parentNode);
        var delay = Math.min(sibs.indexOf(e.target), 4) * 70;
        e.target.animate(
          [{ opacity: 0.4, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
          { duration: 700, delay: delay, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }
        );
      });
      first = false;
    }, { rootMargin: '0px 0px 14% 0px', threshold: 0.01 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------------
     5. Effect 1: split-flap headline
     --------------------------------------------------------------- */
  function initFlap() {
    var word = $('#flap');
    if (!word || RM || !Element.prototype.animate) return;
    var words = ['cut-offs', 'carriers', 'clients', 'exceptions', 'warehouse'];
    var N = 10, final = 'warehouse';
    var wrap = d.createElement('span');
    wrap.className = 'flap'; wrap.setAttribute('aria-hidden', 'true');
    var cells = [];
    for (var i = 0; i < N; i++) {
      var c = d.createElement('span'), s = d.createElement('span');
      c.className = 'cell'; s.textContent = final.charAt(i) || '\u00a0';
      c._c = final.charAt(i); c.appendChild(s); wrap.appendChild(c); cells.push(c);
    }
    word.parentNode.insertBefore(wrap, word);
    word.classList.add('sr-only'); // the real word stays in the DOM for screen readers and search

    function flip(cell, ch, delay) {
      if (cell._c === ch) return;
      cell._c = ch;
      var s = cell.firstChild;
      var a = s.animate(
        [{ transform: 'perspective(160px) rotateX(0deg)', opacity: 1 }, { transform: 'perspective(160px) rotateX(-90deg)', opacity: 0.3 }],
        { duration: 420, delay: delay, easing: 'ease-in', fill: 'forwards' }
      );
      a.onfinish = function () {
        a.cancel();
        s.textContent = ch || '\u00a0';
        s.animate(
          [{ transform: 'perspective(160px) rotateX(90deg)', opacity: 0.3 }, { transform: 'perspective(160px) rotateX(0deg)', opacity: 1 }],
          { duration: 500, easing: 'ease-out' }
        );
      };
    }
    var step = 0;
    function next() {
      var w = words[step];
      for (var i = 0; i < N; i++) flip(cells[i], w.charAt(i), i * 70);
      step++;
      if (step < words.length) setTimeout(next, 2000);
      else setTimeout(function () { cells[N - 1].classList.add('gone'); }, 1300);
    }
    setTimeout(next, 1000);
  }

  /* ---------------------------------------------------------------
     6. SLA clocks (tick once a second; static under reduced motion)
     --------------------------------------------------------------- */
  function initClocks() {
    var C = 2 * Math.PI * 7.5;
    var clocks = $$('.clk').map(function (el) {
      var secs = parseInt(el.getAttribute('data-secs'), 10), total = parseInt(el.getAttribute('data-total'), 10) || 14400;
      el.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle class="rb" cx="10" cy="10" r="7.5"/><circle class="rf" cx="10" cy="10" r="7.5" stroke-dasharray="' + C.toFixed(2) + '"/></svg><span class="tx"></span>';
      var o = { el: el, secs: secs, total: total, tx: $('.tx', el), rf: $('.rf', el) };
      paint(o); return o;
    });
    function paint(o) {
      var s = Math.max(0, o.secs), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      o.tx.textContent = h + ':' + (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
      o.rf.setAttribute('stroke-dashoffset', (C * (1 - clamp(s / o.total, 0, 1))).toFixed(2));
    }
    if (RM) return;
    setInterval(function () {
      if (d.hidden) return;
      clocks.forEach(function (o) { if (o.secs > 0) { o.secs--; paint(o); } });
    }, 1000);
  }

  /* ---------------------------------------------------------------
     7. Effect 2: before/after desk
     --------------------------------------------------------------- */
  function initDesk() {
    var desk = $('#desk'), stage = $('#desk-stage'), div = $('#divider');
    if (!desk) return;
    var pos = 35, dragging = false;
    desk.setAttribute('data-view', 'after');
    function set(p) {
      pos = clamp(p, 0, 100);
      stage.style.setProperty('--pos', pos + '%');
      div.setAttribute('aria-valuenow', String(Math.round(pos)));
      div.setAttribute('aria-valuetext', Math.round(pos) + '% before, ' + Math.round(100 - pos) + '% after');
      if (!RM) {
        var kk = (pos - 50) / 50; // light parallax between the two layers while dragging
        stage.style.setProperty('--sa', (kk * -9).toFixed(1) + 'px');
        stage.style.setProperty('--sb', (kk * 9).toFixed(1) + 'px');
      }
    }
    function fromEvent(e) {
      var r = stage.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }
    div.addEventListener('pointerdown', function (e) {
      dragging = true; div.classList.add('drag');
      try { div.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      fromEvent(e); e.preventDefault();
    });
    div.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    function end() { dragging = false; div.classList.remove('drag'); }
    div.addEventListener('pointerup', end);
    div.addEventListener('pointercancel', end);
    div.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 15 : 5, handled = true;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') set(pos - step);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') set(pos + step);
      else if (e.key === 'PageDown') set(pos - 20);
      else if (e.key === 'PageUp') set(pos + 20);
      else if (e.key === 'Home') set(0);
      else if (e.key === 'End') set(100);
      else handled = false;
      if (handled) e.preventDefault();
    });
    set(35);
    // small screens: labelled toggle instead of the slider
    $$('#desk-toggle button').forEach(function (b) {
      b.addEventListener('click', function () {
        desk.setAttribute('data-view', b.getAttribute('data-view'));
        $$('#desk-toggle button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
  }

  /* ---------------------------------------------------------------
     8. Effect 3: spotlight reveal
     --------------------------------------------------------------- */
  function initSpot() {
    var spot = $('#spot'), btn = $('#spot-reveal');
    if (!spot) return;
    var ring = d.createElement('div'); ring.className = 'spot-ring'; spot.appendChild(ring);
    var R = 0, target = 0, running = false, fade = 0;
    var radius = function () { return spot.clientWidth < 560 ? 105 : 150; };
    function loop() {
      R += (target - R) * 0.22;
      if (Math.abs(target - R) < 0.6) R = target;
      spot.style.setProperty('--r', R + 'px');
      var rr = Math.max(0, R - 22) * 2;
      ring.style.width = ring.style.height = rr + 'px';
      if (R !== target) raf(loop); else running = false;
    }
    function kick() { if (!running) { running = true; raf(loop); } }
    function move(e) {
      if (spot.classList.contains('revealed')) return;
      var r = spot.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      spot.style.setProperty('--mx', x + 'px'); spot.style.setProperty('--my', y + 'px');
      ring.style.left = x + 'px'; ring.style.top = y + 'px';
      clearTimeout(fade); target = radius(); spot.classList.add('lit'); kick();
    }
    function leave() { target = 0; spot.classList.remove('lit'); kick(); }
    spot.addEventListener('pointermove', move);
    spot.addEventListener('pointerdown', move);
    spot.addEventListener('pointerleave', leave);
    spot.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') { fade = setTimeout(leave, 900); } });
    spot.addEventListener('pointercancel', leave);
    function setRevealed(on) {
      spot.classList.toggle('revealed', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'Hide' : 'Reveal';
      if (on) leave();
    }
    btn.addEventListener('click', function () { setRevealed(!spot.classList.contains('revealed')); });
    if (RM) setRevealed(true);
  }

  /* ---------------------------------------------------------------
     9. Mock buttons (Approve, Edit, Reject ...). Nothing is sent.
     --------------------------------------------------------------- */
  function initMocks() {
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.mbtn[data-act]');
      if (!b) return;
      var card = b.closest('.mock-card'), st = card && $('.mstatus', card);
      if (st) st.textContent = b.getAttribute('data-act');
    });
  }

  /* ---------------------------------------------------------------
     10. Effect 4: exploded view, loaded lazily
     --------------------------------------------------------------- */
  function initXV() {
    var xv = $('#xv');
    if (!xv || RM || !(window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d'))) return;
    var loaded = false;
    function load() {
      if (loaded) return; loaded = true;
      var s = d.createElement('script'); s.src = 'explode.js'; s.async = true; d.body.appendChild(s);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); load(); }
      }, { rootMargin: '900px 0px' });
      io.observe(xv);
    } else load();
  }

  /* ---------------------------------------------------------------
     11. Demo timelines, segment tabs
     --------------------------------------------------------------- */
  var SCN = {
    A: { title: 'Retail order at risk of missing cut-off', result: 'Cut-off met, client told before asking, two approvals from one supervisor.' },
    B: { title: 'Automotive inbound ASN discrepancy', result: 'Discrepancy documented and communicated within six minutes of the scan, before the line was at risk.',
      steps: [
        ['habitus', '06:10', 'Habitus', 'Receipt scanned: 18 containers of a JIT part. The ASN says 20. The packing slip says 20.'],
        ['habitus', '06:11', 'Habitus', 'Compares against tomorrow\u2019s call-off. The shortfall covers four hours of line-side demand.'],
        ['habitus', '06:13', 'Habitus', 'Prepares a discrepancy report with ASN, slip, count and dock photos, and a proposal: receive 18, notify supplier and client planner, flag premium freight risk.'],
        ['supervisor', '06:15', 'Supervisor', 'Approves the receipt and the notices.'],
        ['habitus', '06:16', 'Habitus', 'Sends the report to the supplier and the client\u2019s planner, in the format your team uses for this OEM programme.'],
        ['client', '07:02', 'Client', 'Planner confirms a top-up delivery for 14:00.'],
        ['habitus', '07:03', 'Habitus', 'Updates the receipt notes and sets a check for the 14:00 arrival.']
      ] },
    C: { title: 'Client asks \u201cwhere is my shipment?\u201d', result: 'Answered in three minutes with facts, and no escalation.',
      steps: [
        ['client', '09:05', 'Client', 'Emails the shared inbox: \u201cWhere is PO 77120? It was due yesterday.\u201d'],
        ['habitus', '09:05', 'Habitus', 'Reads the mail. Finds the shipment in the WMS: shipped two days ago. Finds the carrier status: delayed at a hub, new ETA tomorrow 11:00.'],
        ['habitus', '09:06', 'Habitus', 'Drafts a reply in your account manager\u2019s usual style, with the tracking reference and new ETA, and offers a call.'],
        ['manager', '09:08', 'Account manager', 'Edits one sentence and approves.'],
        ['habitus', '09:08', 'Habitus', 'Sends the reply. Learns the edit. Sets a check for tomorrow 11:00.'],
        ['habitus', 'Next day 11:20', 'Habitus', 'Delivery confirmed. Drafts a closing note and requests the POD.']
      ] }
  };
  var SCN_KEYS = ['A', 'B', 'C'];

  function initDemo() {
    // Any client mix: highlight the tailored vertical (the others stay shallow, by design)
    $$('.mix [data-seg]').forEach(function (li) { li.classList.toggle('lead', !!state.seg && li.getAttribute('data-seg') === state.seg); });
    var scnRoot = $('#scenarios');
    if (!scnRoot) return;
    var scnIdx = { automotive: 1, retail: 0, general: 2 };
    var timer = null, current = scnIdx[state.seg] !== undefined ? scnIdx[state.seg] : 0, idx = 0, paused = false;
    var steps = [], res = null, started = false;
    var pauseBtn = $('#demo-pause'), ctrls = $('#demo-controls');
    var tabEls = $$('[role="tab"]', scnRoot), panel = $('#scp'), titleEl = $('#scn-title'), listEl = $('#scn-steps');
    SCN.A.steps = $$('.step', listEl).map(function (li) {
      return [li.getAttribute('data-who'), $('.t', li).textContent, $('.who', li).textContent, $('p', li).textContent];
    });
    res = $('#scn-result');

    function render(i) {
      var sc = SCN[SCN_KEYS[i]];
      titleEl.textContent = sc.title;
      listEl.textContent = '';
      sc.steps.forEach(function (st) {
        var li = d.createElement('li'); li.className = 'step'; li.setAttribute('data-who', st[0]);
        var t = d.createElement('span'); t.className = 't'; t.textContent = st[1];
        var w = d.createElement('span'); w.className = 'who'; w.textContent = st[2];
        var p = d.createElement('p'); p.textContent = st[3];
        li.appendChild(t); li.appendChild(w); li.appendChild(p); listEl.appendChild(li);
      });
      res.textContent = '';
      var b = d.createElement('b'); b.textContent = 'Result'; res.appendChild(b); res.appendChild(d.createTextNode(' ' + sc.result));
      steps = $$('.step', listEl);
      panel.setAttribute('aria-labelledby', tabEls[i].id);
    }
    function select(i, focus, silent) {
      tabEls.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
      if (focus) tabEls[i].focus();
      render(i);
      if (!silent) play(i);
    }
    tabEls.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var n = tabEls.length, j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });

    function mark() { steps.forEach(function (s, i) { s.classList.toggle('now', i === idx - 1 && idx <= steps.length); }); }
    function showAll() {
      clearTimeout(timer);
      steps.forEach(function (s) { s.classList.add('done'); s.classList.remove('now'); });
      if (res) res.classList.add('done');
      idx = steps.length;
    }
    function next() {
      if (paused) return;
      if (idx >= steps.length) {
        steps.forEach(function (s) { s.classList.remove('now'); });
        if (res) res.classList.add('done');
        return;
      }
      steps[idx].classList.add('done'); idx++; mark();
      timer = setTimeout(next, 1100);
    }
    function play(i) {
      clearTimeout(timer);
      current = i; started = true;
      steps = $$('.step', listEl);
      steps.forEach(function (s) { s.classList.remove('done', 'now'); });
      if (res) res.classList.remove('done');
      idx = 0; paused = false;
      pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.textContent = 'Pause';
      if (RM) { showAll(); return; }
      timer = setTimeout(next, 350);
    }
    select(current, false, true);

    if (RM) {
      var all = function () { $$('.step,.result', panel).forEach(function (el) { el.classList.add('done'); }); };
      all();
      ctrls.hidden = true;
      tabEls.forEach(function (t) { t.addEventListener('click', all); t.addEventListener('keydown', function () { setTimeout(all, 0); }); });
      return;
    }
    pauseBtn.addEventListener('click', function () {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.textContent = paused ? 'Play' : 'Pause';
      if (!paused) next(); else clearTimeout(timer);
    });
    $('#demo-replay').addEventListener('click', function () { play(current); });
    $('#demo-all').addEventListener('click', function () { paused = false; pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.textContent = 'Pause'; showAll(); });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !started) play(current);
      }, { threshold: 0.3 });
      io.observe($('#demo .tabpanels'));
    } else play(current);
  }

  /* ---------------------------------------------------------------
     12. Margin calculator and bridge
     --------------------------------------------------------------- */
  function initCalc() {
    var form = $('#calc-form');
    if (!form) return;
    var ids = ['sites', 'exc', 'min', 'share', 'labour', 'pen', 'avoid', 'bill', 'unbilled', 'rev', 'margin'];
    var el = {};
    ids.forEach(function (id) { el[id] = $('#c-' + id); });
    var cur = $('#c-cur');
    var fmtCache = {};
    function fmt(x, dec) {
      dec = dec || 0;
      if (!fmtCache[dec]) { try { fmtCache[dec] = new Intl.NumberFormat(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }); } catch (e) { fmtCache[dec] = { format: function (v) { return v.toFixed(dec); } }; } }
      return fmtCache[dec].format(x);
    }
    function money(x) { return cur.value + fmt(Math.round(x)); }
    function num(id) { var v = parseFloat(el[id].value); return isFinite(v) && v > 0 ? v : 0; }
    function pct(id) { return clamp(num(id), 0, 100) / 100; }

    // restore numbers from a shared link
    if (params && params.get('calc')) {
      var parts = params.get('calc').split(',');
      if (parts.length === ids.length) {
        ids.forEach(function (id, i) {
          var t = parts[i].trim();
          if (t === '') { el[id].value = ''; return; }
          var v = parseFloat(t);
          if (isFinite(v) && v >= 0 && v < 1e13) el[id].value = String(v);
        });
      }
      var cv = params.get('cur');
      if (cv && ['€', '£', '$'].indexOf(cv) > -1) cur.value = cv;
    }

    var bridge = $('#bridge'), rowsEl = $('#br-rows'), note = $('#br-note'), wait = $('#bridge-wait');
    var rowDefs = [
      { label: 'Current margin', end: true }, { label: 'Hours returned' }, { label: 'Penalties and expedites avoided' },
      { label: 'Revenue recovered' }, { label: 'Estimated margin', end: true }
    ];
    var rows = rowDefs.map(function (r) {
      var row = d.createElement('div'); row.className = 'br-row' + (r.end ? ' end' : '');
      var l = d.createElement('span'); l.textContent = r.label;
      var tr = d.createElement('div'); tr.className = 'br-track';
      var bar = d.createElement('div'); bar.className = 'br-bar'; tr.appendChild(bar);
      var v = d.createElement('b');
      row.appendChild(l); row.appendChild(tr); row.appendChild(v); rowsEl.appendChild(row);
      return { bar: bar, v: v };
    });

    function update() {
      var hours = num('sites') * num('exc') * num('min') * pct('share') / 60 * 52;
      var labour = hours * num('labour');
      var pen = num('pen') * pct('avoid');
      var rec = num('bill') * pct('unbilled');
      var total = labour + pen + rec;
      var fte = hours / 1800;
      $('#o-hours').textContent = fmt(Math.round(hours));
      $('#o-total').textContent = money(total);
      $('#o-fte').innerHTML = fmt(fte, 1) + ' <small>FTE</small>';
      $('#o-labour').textContent = money(labour);
      $('#o-pen').textContent = money(pen);
      $('#o-rec').textContent = money(rec);

      var rev = num('rev'), mgRaw = el.margin.value, mg = parseFloat(mgRaw);
      var ok = rev > 0 && mgRaw !== '' && isFinite(mg);
      bridge.hidden = !ok; wait.hidden = ok;
      if (!ok) return;
      var p1 = labour / rev * 100, p2 = pen / rev * 100, p3 = rec / rev * 100;
      var est = mg + p1 + p2 + p3, scale = Math.max(est, mg, 0.0001);
      var w = function (x) { return (Math.max(0, x) / scale * 100).toFixed(2) + '%'; };
      var set = function (i, left, width, text) { rows[i].bar.style.left = left; rows[i].bar.style.width = width; rows[i].v.textContent = text; };
      var pts = function (x) { return '+' + fmt(x, 2) + ' pts'; };
      set(0, '0%', w(mg), fmt(mg, 1) + '%');
      set(1, w(mg), w(p1), pts(p1));
      set(2, w(mg + p1), w(p2), pts(p2));
      set(3, w(mg + p1 + p2), w(p3), pts(p3));
      set(4, '0%', w(est), fmt(est, 1) + '%');
      var profit = rev * mg / 100;
      note.textContent = profit > 0
        ? 'Margin points = total value / annual revenue x 100. Together the levers equal about ' + fmt(total / profit * 100) + '% of your current net profit. An estimate.'
        : 'Margin points = total value / annual revenue x 100. An estimate.';
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    update();

    var shareBtn = $('#calc-share'), status = $('#share-status');
    shareBtn.addEventListener('click', function () {
      var base = location.href.split('#')[0].split('?')[0];
      var q = new URLSearchParams(location.search);
      q.set('calc', ids.map(function (id) { return el[id].value.trim(); }).join(','));
      if (cur.value) q.set('cur', cur.value); else q.delete('cur');
      var url = base + '?' + q.toString() + '#margin';
      function done(ok) { status.textContent = ok ? 'Link copied.' : url; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  }

  /* ---------------------------------------------------------------
     13. Tilt on agent cards and approval cards
     --------------------------------------------------------------- */
  function initTilt() {
    if (RM || (window.matchMedia && matchMedia('(pointer: coarse)').matches)) return;
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('is-tilting');
        el.style.transform = 'perspective(900px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { el.classList.remove('is-tilting'); el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------------
     14. Contact form. Sends to contactEmail unless formEndpoint is set.
     --------------------------------------------------------------- */
  function initForm() {
    var form = $('#contact-form'), msg = $('#form-msg');
    if (!form) return;
    function say(text, extra) {
      msg.textContent = text;
      if (extra) msg.appendChild(extra);
    }
    function summary(data) {
      return ['Habitus scoping call request', 'Name: ' + data.name, 'Email: ' + data.email, 'Company: ' + data.company, 'Role: ' + data.role, 'Sites: ' + data.sites, 'Pain: ' + data.pain, 'Start: ' + data.start].join('\n');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, company = form.elements.company, email = form.elements.email, bad = null, badEmail = false;
      [name, email, company].forEach(function (f) {
        var v = f.value.trim();
        var invalid = !v || (f === email && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v));
        f.classList.toggle('invalid', invalid); f.setAttribute('aria-invalid', invalid ? 'true' : 'false');
        if (invalid && !bad) { bad = f; badEmail = f === email && !!v; }
      });
      if (bad) { say(badEmail ? 'Please enter a valid email address so we can reply.' : 'Please add your name, work email and company.'); bad.focus(); return; }
      var data = {
        name: name.value.trim().slice(0, 120), email: email.value.trim().slice(0, 160), company: company.value.trim().slice(0, 120),
        role: form.elements.role.value.trim().slice(0, 120), sites: form.elements.sites.value.trim().slice(0, 6),
        pain: form.elements.pain.value.trim().slice(0, 500), start: (form.querySelector('input[name="start"]:checked') || {}).value || ''
      };
      var endpoint = typeof CFG.formEndpoint === 'string' && /^https:\/\//.test(CFG.formEndpoint) ? CFG.formEndpoint : '';
      if (endpoint && window.fetch) {
        var payload = data;
        if (/formspree\.io/.test(endpoint)) {
          payload = {
            name: data.name, email: data.email, company: data.company, role: data.role, sites: data.sites, pain: data.pain, start: data.start,
            _subject: 'Habitus scoping call: ' + data.company
          };
        }
        var btn = $('#form-submit');
        if (btn) btn.disabled = true;
        say('Sending...');
        // Form-encoded body keeps this a CORS "simple request" (no preflight), which most form services expect from a browser.
        var body = new URLSearchParams();
        Object.keys(payload).forEach(function (k) { body.append(k, payload[k]); });
        fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: body })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (body) {
              if (!r.ok || body.success === false || body.success === 'false') {
                var note = body && body.message ? String(body.message) : '';
                if (/activat/i.test(note)) throw new Error('activate');
                throw new Error('status');
              }
              say('Thank you. Your details were sent.');
            });
          })
          .catch(function (err) {
            if (err && err.message === 'activate') say('The form still needs to be activated by the site owner. Nothing was sent.');
            else say('This did not send. Please try again later.');
          })
          .then(function () { if (btn) btn.disabled = false; });
        return;
      }
      var copy = d.createElement('button');
      copy.type = 'button'; copy.className = 'btn ghost small'; copy.textContent = 'Copy my details';
      copy.addEventListener('click', function () {
        var t = summary(data);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { copy.textContent = 'Copied'; });
      });
      msg.textContent = 'This form is not connected yet, so nothing has been sent. ';
      msg.appendChild(d.createElement('br')); msg.appendChild(copy);
    });
  }

  /* ---------------------------------------------------------------
     Boot
     --------------------------------------------------------------- */
  function boot() {
    applyPlaceholders();
    initNav();
    initReveal();
    initClocks();
    initDesk();
    initSpot();
    initMocks();
    Tabs($('#stepper'));
    initDemo();
    initCalc();
    initTilt();
    initForm();
    initFlap();
    initXV();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
