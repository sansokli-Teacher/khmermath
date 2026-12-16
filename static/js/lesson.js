/* Textbook lessons: maths and the "in this lesson" menu. */
(function () {
  'use strict';
  var paper = document.querySelector('.ls-paper') || document.querySelector('.legend');
  if (window.renderMathInElement && paper) {
    window.renderMathInElement(paper, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
      ],
      macros: { '\\arc': '\\overset{\\frown}{#1}', '\\overparen': '\\overset{\\frown}{#1}' },
      throwOnError: false,
      strict: 'ignore',
    });
  }

  
  // Toggle answer/solution details summary between «មើល...» and «លាក់...»
  function updateAnsSummary(d) {
    var s = d.querySelector('summary');
    if (!s) return;
    var base = s.getAttribute('data-base-label');
    if (!base) {
      base = s.textContent.trim();
      s.setAttribute('data-base-label', base);
    }
    var isSolution = base.indexOf('ដំណោះស្រាយ') !== -1;
    var openLabel = isSolution ? 'លាក់ដំណោះស្រាយ' : 'លាក់ចម្លើយ';
    var closeLabel = isSolution ? 'មើលដំណោះស្រាយ' : 'មើលចម្លើយ';

    s.textContent = d.open ? openLabel : closeLabel;
  }

  function initAnsToggles() {
    document.querySelectorAll('details.ans').forEach(updateAnsSummary);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnsToggles);
  } else {
    initAnsToggles();
  }

  document.addEventListener('toggle', function (e) {
    var target = e.target;
    if (target && target.matches && target.matches('details.ans')) {
      updateAnsSummary(target);
    }
  }, true);

  // the parts of a section (1.1, 1.2 ...): an id each and a line in the menu under their section,
  // so a long lesson can be read part by part
  var toc = document.querySelector('.ls-toc');
  if (paper && toc) {
    var inMenu = {};
    Array.prototype.forEach.call(toc.querySelectorAll('a[href^="#"]'), function (a) { inMenu[a.getAttribute('href').slice(1)] = a.parentNode; });
    var after = null, np = 0;
    Array.prototype.forEach.call(paper.querySelectorAll('h3[id], h4'), function (h) {
      if (h.tagName === 'H3') { after = inMenu[h.id] || null; return; }
      if (!after || h.closest('.bx, details, .calc-wrapper') || !/^[0-9០-៩]+\s*\.\s*[0-9០-៩]+/.test(h.textContent.trim())) return;
      if (!h.id) h.id = 'p' + (++np);
      var li = document.createElement('li'), a = document.createElement('a');
      li.className = 'sub2'; a.href = '#' + h.id; a.textContent = h.textContent.trim();
      li.appendChild(a); after.parentNode.insertBefore(li, after.nextSibling); after = li;
    });
  }

  // one part at a time: the lesson shows one part (or, in a long part, one sub-part 1.1, 1.2 ...) with
  // "next" and "before" buttons and a row of part buttons at the top; "show the whole lesson" gives the full page back.
  // Nothing is moved: blocks of the other parts only get the class km-off. Without this script the page is whole.
  var parts = null;
  (function () {
    if (!paper || !paper.classList.contains('ls-paper')) return;
    var kids = Array.prototype.slice.call(paper.children);
    // Grades 7-10: a part is <h3 id="uN"> (the exercises after it are an <h2>); Grades 11-12 Science: every part is <h2 id="sN">
    var byH3 = kids.filter(function (k) { return k.tagName === 'H3' && /^u\d+$/.test(k.id); }).length >= 2;
    var isHead = byH3 ? function (k) { return k.tagName === 'H3' && /^u\d+$/.test(k.id); } : function (k) { return k.tagName === 'H2' && /^s\d+$/.test(k.id); };
    if (kids.filter(isHead).length < 2) return;
    var subTag = byH3 ? 'H4' : 'H3', NUM = /^[0-9០-៩]+\s*\./;
    var KH = '០១២៣៤៥៦៧៨៩', kh = function (n) { return String(n).replace(/\d/g, function (d) { return KH[d]; }); };
    var title = function (h) { return h.textContent.trim().replace(/\s+/g, ' '); };
    var tail = function (k) { return k.matches('aside.report, nav.ls-pager, p.ls-copy, script'); };

    // the parts: blocks before the first section go with part 1; each <h3 id="uN"> starts a part; an <h2> (the exercises) starts the last
    var groups = [], cur = { head: null, els: [] }, pre = [];
    kids.forEach(function (k) {
      if (tail(k)) return;
      if (isHead(k) || (byH3 && k.tagName === 'H2' && groups.length + (cur.head ? 1 : 0) > 0)) {
        if (cur.head) groups.push(cur); else pre = cur.els;
        cur = { head: k, els: [k], sec: byH3 && k.tagName === 'H3' ? k.id : null, num: NUM.test(k.textContent.trim()) };
      } else cur.els.push(k);
    });
    if (cur.head) groups.push(cur);
    groups[0].els = pre.concat(groups[0].els);

    // a long part (more than about five screens) is read sub-part by sub-part, at its numbered headings 1.1, 1.2 ...
    var screen = Math.max(window.innerHeight || 700, 600), steps = [];
    groups.forEach(function (g, gi) {
      var cuts = [];
      g.els.forEach(function (k, i) { if (k.tagName === subTag && /^[0-9០-៩]+\s*\.\s*[0-9០-៩]+/.test(k.textContent.trim())) cuts.push(i); });
      var last = g.els[g.els.length - 1], h = last.offsetTop + last.offsetHeight - g.els[0].offsetTop;
      if (cuts.length < 2 || h < screen * 5) cuts = [];
      var bounds = [0].concat(cuts.slice(1)).concat([g.els.length]);
      for (var s = 0; s + 1 < bounds.length; s++) {
        var els = g.els.slice(bounds[s], bounds[s + 1]);
        steps.push({ g: gi, sub: s, subs: bounds.length - 1, els: els,
                     label: cuts.length && s > 0 ? title(g.els[cuts[s]]) : title(g.head) });
      }
    });
    steps.forEach(function (st, i) { st.els.forEach(function (k) { k.kmStep = i; }); });

    var rel = location.pathname, KEY = 'km_part_v1', store = {};
    try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
    var whole = false;
    try { whole = localStorage.getItem('km_part_mode') === 'all'; } catch (e) { /* private mode */ }

    // the bar at the top: one button per part, where you are, and "whole lesson"
    var nav = document.createElement('nav');
    nav.className = 'km-parts'; nav.setAttribute('aria-label', 'ផ្នែកនៃមេរៀន');
    nav.innerHTML = '<div class="km-parts-row"></div><div class="km-parts-meta"><span class="km-parts-now"></span>' +
      '<button type="button" class="km-parts-all"></button></div>';
    var row = nav.querySelector('.km-parts-row');
    groups.forEach(function (g, gi) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'km-part' + (g.num ? '' : ' km-part-ex'); b.title = title(g.head);
      b.innerHTML = g.num ? '<b>' + kh(title(g.head).match(/^[0-9០-៩]+(?:\s*\.\s*[0-9០-៩]+)*/)[0].replace(/\s+/g, '')) + '</b>' : (/លំហាត់/.test(title(g.head)) ? '<b>✎</b>' : '') + '<span>' + title(g.head) + '</span>';
      b.addEventListener('click', function () { for (var i = 0; i < steps.length; i++) if (steps[i].g === gi) { go(i, true); break; } });
      row.appendChild(b);
    });
    paper.insertBefore(nav, paper.firstChild);
    var now = nav.querySelector('.km-parts-now'), allBtn = nav.querySelector('.km-parts-all');

    // the buttons at the bottom
    var foot = document.createElement('nav');
    foot.className = 'km-partnav'; foot.setAttribute('aria-label', 'ទៅផ្នែកផ្សេង');
    foot.innerHTML = '<button type="button" class="km-pn-prev"></button><button type="button" class="km-pn-next"></button>';
    var after = kids.filter(tail)[0];
    paper.insertBefore(foot, after || null);
    var prevB = foot.querySelector('.km-pn-prev'), nextB = foot.querySelector('.km-pn-next');
    prevB.addEventListener('click', function () { go(idx - 1, true); });
    nextB.addEventListener('click', function () { go(idx + 1, true); });
    var pager = paper.querySelector('nav.ls-pager');

    // a part is "done" when every question of its self-check is answered (or, without a check, once it was opened)
    function quizDone(sec) {
      var node = document.getElementById('qz-data'), qs, ans;
      if (!node) return null;
      try { qs = JSON.parse(node.textContent).filter(function (q) { return q.sec === sec; }); ans = JSON.parse(localStorage.getItem('qz:' + location.pathname) || '{}'); } catch (e) { return null; }
      if (!qs.length) return null;
      var box = document.getElementById('qz-' + sec), want = Math.min(qs.length, parseInt((box && box.getAttribute('data-draw')) || '0', 10) || qs.length);
      return qs.filter(function (q) { return ans[q.no]; }).length >= want;
    }
    function marks() {
      var seen = (store[rel] && store[rel].seen) || {};
      Array.prototype.forEach.call(row.children, function (b, gi) {
        var g = groups[gi], q = g.sec ? quizDone(g.sec) : quizDone('final');
        b.classList.toggle('done', q === null ? !!seen[gi] : q);
      });
    }

    var idx = 0;
    function paint() {
      var st = steps[idx], g = groups[st.g];
      steps.forEach(function (s, i) { s.els.forEach(function (k) { k.classList.toggle('km-off', !whole && i !== idx); }); });
      Array.prototype.forEach.call(row.children, function (b, gi) { b.classList.toggle('here', !whole && gi === st.g); b.setAttribute('aria-current', !whole && gi === st.g ? 'step' : 'false'); });
      paper.classList.toggle('km-oneat', !whole);
      now.textContent = whole ? 'កំពុងបង្ហាញមេរៀនទាំងមូល' :
        (g.num ? 'ផ្នែកទី ' + kh(groups.filter(function (x, i) { return x.num && i <= st.g; }).length) + ' នៃ ' + kh(groups.filter(function (x) { return x.num; }).length) : title(g.head)) +
        (st.subs > 1 ? ' · ' + kh(st.sub + 1) + '/' + kh(st.subs) : '');
      allBtn.textContent = whole ? '☰ មើលម្តងមួយផ្នែក' : '☰ មើលមេរៀនទាំងមូល';
      foot.hidden = whole;
      prevB.hidden = idx === 0;
      prevB.innerHTML = idx > 0 ? '← <span>' + steps[idx - 1].label + '</span>' : '';
      var nx = steps[idx + 1];
      nextB.hidden = !nx;
      if (nx) nextB.innerHTML = '<small>' + (nx.g !== st.g ? (groups[nx.g].num ? 'ផ្នែកបន្ទាប់' : 'បន្ទាប់') : 'បន្ត') + '</small><span>' + nx.label + ' →</span>';
      if (pager) pager.classList.toggle('km-off', !whole && !!nx);
      if (!whole) {
        store[rel] = store[rel] || { seen: {} };
        store[rel].at = idx; store[rel].seen[st.g] = 1;
        try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ }
      }
      marks();
      parts.idx = idx; parts.whole = whole;
      try { window.dispatchEvent(new Event('scroll')); } catch (e) { /* old browser */ }
    }
    function go(i, scroll) {
      if (i < 0 || i >= steps.length) return;
      idx = i; paint();
      if (scroll) nav.scrollIntoView({ block: 'start' });
    }
    allBtn.addEventListener('click', function () {
      whole = !whole;
      try { localStorage.setItem('km_part_mode', whole ? 'all' : 'one'); } catch (e) { /* private mode */ }
      paint(); nav.scrollIntoView({ block: 'start' });
    });

    // a link to something in another part (the menu, the steps at the top, a figure) opens that part first
    function stepOf(el) {
      while (el && el.parentNode !== paper) el = el.parentNode;
      return el && typeof el.kmStep === 'number' ? el.kmStep : -1;
    }
    function reveal(id) {
      var t = id && document.getElementById(id);
      if (!t || whole) return false;
      var s = stepOf(t);
      if (s < 0 || s === idx) return false;
      idx = s; paint(); return true;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (reveal(id)) {                       // the browser then scrolls to it as usual; make sure it does once the part is shown
        var t = document.getElementById(id);
        setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 0);
      }
    }, true);
    window.addEventListener('hashchange', function () { var id = decodeURIComponent(location.hash.slice(1)); if (reveal(id)) document.getElementById(id).scrollIntoView({ block: 'start' }); });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.qz-go, .qz-reset')) setTimeout(marks, 50); });
    window.addEventListener('km-mastery', marks);

    parts = { n: steps.length, idx: 0, whole: whole };
    var start = decodeURIComponent(location.hash.slice(1)), first = start ? stepOf(document.getElementById(start)) : -1;
    if (first < 0 && store[rel] && store[rel].at < steps.length) first = store[rel].at;
    idx = Math.max(0, first); paint();
    if (start && first >= 0) { var t0 = document.getElementById(start); setTimeout(function () { t0.scrollIntoView({ block: 'start' }); }, 0); }
  })();

  // on a phone the menu stays at the top of the page: a button that follows the reader opens it anywhere,
  // and a thin bar shows how much of the lesson is read
  var jump = null, jumpLabel = null;
  if (paper && toc) {
    var bar = document.createElement('div'); bar.className = 'km-readbar'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    jump = document.createElement('div'); jump.className = 'km-jump';
    jump.innerHTML = '<button type="button" class="km-jump-btn" aria-expanded="false"><span class="km-jump-ic">☰</span><span class="km-jump-t">មាតិកា</span></button>' +
      '<div class="km-jump-panel" hidden><div class="km-jump-h"><b>ក្នុងមេរៀននេះ</b><button type="button" class="km-jump-x" aria-label="បិទ">✕</button></div>' +
      '<ol></ol><a class="km-jump-top" href="#top">↑ ទៅខាងលើ</a></div>';
    var olist = jump.querySelector('ol');
    Array.prototype.forEach.call(toc.querySelectorAll('li'), function (li) { olist.appendChild(li.cloneNode(true)); });
    document.body.appendChild(jump);
    jumpLabel = jump.querySelector('.km-jump-t');
    var btn = jump.querySelector('.km-jump-btn'), panel = jump.querySelector('.km-jump-panel');
    var setOpen = function (open) { panel.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); jump.classList.toggle('open', open); };
    btn.addEventListener('click', function () { setOpen(panel.hidden); });
    jump.querySelector('.km-jump-x').addEventListener('click', function () { setOpen(false); });
    panel.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      setOpen(false);
      if (a.classList.contains('km-jump-top')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !jump.contains(e.target)) setOpen(false); });
    var side = document.querySelector('.ls-side'), ticking = false;
    var onScroll = function () {
      ticking = false;
      var r = paper.getBoundingClientRect(), total = r.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      if (parts && !parts.whole) done = (parts.idx + done) / parts.n;     // one part at a time: the bar counts the parts
      bar.style.transform = 'scaleX(' + done.toFixed(4) + ')';
      var past = side ? side.getBoundingClientRect().bottom < 0 : window.scrollY > 600;
      jump.classList.toggle('show', past);
      var cur = null, line = window.innerHeight * 0.3;        // the part being read: the last heading above a third of the screen
      for (var i = 0; i < marks.length; i++) {
        if (marks[i].h.offsetParent === null) continue;      // a heading of a part that is not shown
        if (marks[i].h.getBoundingClientRect().top < line) cur = marks[i].a; else break;
      }
      if (cur && cur !== shown) { shown = cur; onHere(cur); }
    };
    var shown = null, marks = [];
    Array.prototype.forEach.call(toc.querySelectorAll('a[href^="#"]'), function (a) {
      var h = document.getElementById(a.getAttribute('href').slice(1)); if (h) marks.push({ h: h, a: a });
    });
    marks.sort(function (x, y) { return x.h.compareDocumentPosition(y.h) & 2 ? 1 : -1; });
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }
  function onHere(a) {
    if (!jump) return;
    jumpLabel.textContent = a.textContent;
    var href = a.getAttribute('href');
    Array.prototype.forEach.call(jump.querySelectorAll('ol a'), function (b) { b.classList.toggle('here', b.getAttribute('href') === href); });
  }

  // mark the section being read, and keep it visible in the menu without moving the page
  var links = Array.prototype.slice.call(document.querySelectorAll('.ls-toc a'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var heads = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting || !byId[en.target.id]) return;
      links.forEach(function (a) { a.classList.remove('here'); });
      var a = byId[en.target.id];
      a.classList.add('here');
      onHere(a);
      var list = a.closest('.ls-toc');
      if (window.matchMedia('(max-width: 960px)').matches) {
        var li = a.parentNode;                       // the parts (1.1, 1.2 ...) are not in the row on a phone: show their section
        while (li && li.offsetParent === null) li = li.previousElementSibling;
        if (li) list.scrollLeft = li.offsetLeft - 12;
      } else {
        var box = a.closest('.ls-side-box');
        if (a.offsetTop < box.scrollTop || a.offsetTop + a.offsetHeight > box.scrollTop + box.clientHeight) {
          box.scrollTop = a.offsetTop - box.clientHeight / 2;
        }
      }
    });
  }, { rootMargin: '-15% 0px -75% 0px' });
  heads.forEach(function (h) { obs.observe(h); });

  /* -------------------------------------------------- Interactive Calculator -- */
  function initCalculator() {
    var calcEl = document.querySelector('.calc-device');
    if (!calcEl) return;

    var disp = document.getElementById('calc-disp');
    var hist = document.getElementById('calc-hist');
    var guideText = document.getElementById('calc-guide-text');
    var guideBar = document.getElementById('calc-guide-bar');
    var sampleBtns = document.querySelectorAll('.calc-sample-btn');

    var currentInput = '0';
    var prevInput = '';
    var operator = null;
    var justCalculated = false;
    var currentExpr = '';
    var isRunningDemo = false;
    var demoTimer = null;

    // Web Audio API click tone for tactile feel
    var audioCtx = null;
    function playClickSound() {
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(650, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.04);
      } catch (e) {
        // audio context failed or not allowed, ignore gracefully
      }
    }

    function updateDisplay() {
      if (!disp) return;
      disp.textContent = currentInput;
      if (hist) {
        hist.textContent = currentExpr;
      }
    }

    function setGuide(msg, isSuccess) {
      if (!guideText) return;
      guideText.innerHTML = msg;
      if (guideBar) {
        if (isSuccess) {
          guideBar.classList.add('success');
        } else {
          guideBar.classList.remove('success');
        }
      }
    }

    function flashKey(keyName) {
      var btn = calcEl.querySelector('[data-key="' + keyName + '"]');
      if (btn) {
        btn.classList.add('key-active');
        setTimeout(function () {
          btn.classList.remove('key-active');
        }, 150);
      }
    }

    function handleNumber(num) {
      if (justCalculated) {
        currentInput = num;
        currentExpr = '';
        justCalculated = false;
      } else if (currentInput === '0') {
        currentInput = num;
      } else {
        if (currentInput.length < 15) {
          currentInput += num;
        }
      }
      updateDisplay();
    }

    function handleDot() {
      if (justCalculated) {
        currentInput = '0.';
        currentExpr = '';
        justCalculated = false;
      } else if (currentInput.indexOf('.') === -1) {
        currentInput += '.';
      }
      updateDisplay();
    }

    function handleOperator(op) {
      var opSymbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
      var sym = opSymbols[op] || op;

      if (operator && !justCalculated) {
        calculate(false);
      }
      prevInput = currentInput;
      operator = op;
      currentExpr = prevInput + ' ' + sym;
      justCalculated = true;
      updateDisplay();
    }

    function calculate(isFinal) {
      if (!operator || prevInput === '') return;
      var a = parseFloat(prevInput);
      var b = parseFloat(currentInput);
      var res = 0;

      if (operator === '+') res = a + b;
      else if (operator === '-') res = a - b;
      else if (operator === '*') res = a * b;
      else if (operator === '/') {
        if (b === 0) {
          currentInput = 'Error';
          currentExpr = '';
          operator = null;
          prevInput = '';
          justCalculated = true;
          updateDisplay();
          setGuide('⚠️ មិនអាចចែកនឹងសូន្យ (Division by Zero) បានទេ!', false);
          return;
        }
        res = a / b;
      }

      // Round floating point inaccuracies e.g. 0.1 + 0.2
      res = Math.round(res * 1e10) / 1e10;

      var opSymbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
      var sym = opSymbols[operator] || operator;

      if (isFinal) {
        currentExpr = prevInput + ' ' + sym + ' ' + currentInput + ' =';
        operator = null;
        prevInput = '';
      } else {
        prevInput = String(res);
        currentExpr = prevInput;
      }

      currentInput = String(res);
      justCalculated = true;
      updateDisplay();
    }

    function handleClear() {
      currentInput = '0';
      prevInput = '';
      operator = null;
      currentExpr = '';
      justCalculated = false;
      updateDisplay();
      setGuide('បានលុបទាំងអស់ (AC) ។ ចុចលេខដើម្បីចាប់ផ្តើមគណនាថ្មី ។', false);
    }

    function handleDelete() {
      if (justCalculated || currentInput === 'Error') {
        handleClear();
        return;
      }
      if (currentInput.length > 1) {
        currentInput = currentInput.slice(0, -1);
      } else {
        currentInput = '0';
      }
      updateDisplay();
    }

    function handleSqrt() {
      var val = parseFloat(currentInput);
      if (isNaN(val) || val < 0) {
        currentInput = 'Error';
        currentExpr = '';
        justCalculated = true;
        updateDisplay();
        setGuide('⚠️ មិនអាចរកឫសការ៉េនៃចំនួនអវិជ្ជមានបានទេ!', false);
        return;
      }
      var res = Math.sqrt(val);
      res = Math.round(res * 1e10) / 1e10;
      currentExpr = '√(' + currentInput + ') =';
      currentInput = String(res);
      justCalculated = true;
      updateDisplay();
      setGuide('√' + val + ' = <b>' + res + '</b> (ព្រោះ ' + res + '² = ' + val + ')', true);
    }

    function handleSquare() {
      var val = parseFloat(currentInput);
      if (isNaN(val)) return;
      var res = val * val;
      res = Math.round(res * 1e10) / 1e10;
      currentExpr = 'sqr(' + currentInput + ') =';
      currentInput = String(res);
      justCalculated = true;
      updateDisplay();
      setGuide(val + '² = <b>' + res + '</b> (ព្រោះ ' + val + ' × ' + val + ' = ' + res + ')', true);
    }

    function handleCube() {
      var val = parseFloat(currentInput);
      if (isNaN(val)) return;
      var res = val * val * val;
      res = Math.round(res * 1e10) / 1e10;
      currentExpr = 'cube(' + currentInput + ') =';
      currentInput = String(res);
      justCalculated = true;
      updateDisplay();
      setGuide(val + '³ = <b>' + res + '</b> (ព្រោះ ' + val + ' × ' + val + ' × ' + val + ' = ' + res + ')', true);
    }

    function handlePlusMinus() {
      var val = parseFloat(currentInput);
      if (isNaN(val) || val === 0) return;
      currentInput = String(-val);
      updateDisplay();
    }

    function onKeyAction(key) {
      playClickSound();
      flashKey(key);

      if (key >= '0' && key <= '9') {
        handleNumber(key);
      } else if (key === '.') {
        handleDot();
      } else if (key === '+' || key === '-' || key === '*' || key === '/') {
        handleOperator(key);
      } else if (key === '=') {
        calculate(true);
      } else if (key === 'clear') {
        handleClear();
      } else if (key === 'del') {
        handleDelete();
      } else if (key === 'sqrt') {
        handleSqrt();
      } else if (key === 'sqr') {
        handleSquare();
      } else if (key === 'cube') {
        handleCube();
      } else if (key === 'pm') {
        handlePlusMinus();
      }
    }

    // Attach click events on calculator keypad
    calcEl.querySelectorAll('.calc-key').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRunningDemo) {
          clearTimeout(demoTimer);
          isRunningDemo = false;
        }
        var k = btn.getAttribute('data-key');
        onKeyAction(k);
      });
    });

    // Run interactive animated demo for sample problems
    function runDemo(keys, guideMsg) {
      if (isRunningDemo) {
        clearTimeout(demoTimer);
      }
      isRunningDemo = true;
      handleClear();
      setGuide('កំពុងបង្ហាញការចុច ៖ ' + guideMsg, false);

      var idx = 0;
      function step() {
        if (!isRunningDemo || idx >= keys.length) {
          isRunningDemo = false;
          setGuide('✓ ' + guideMsg, true);
          return;
        }
        var k = keys[idx++];
        onKeyAction(k);
        demoTimer = setTimeout(step, 200);
      }
      demoTimer = setTimeout(step, 300);
    }

    // Sample example buttons
    sampleBtns.forEach(function (sBtn) {
      sBtn.addEventListener('click', function () {
        sampleBtns.forEach(function (b) { b.classList.remove('active'); });
        sBtn.classList.add('active');

        var action = sBtn.getAttribute('data-action');
        var expr = sBtn.getAttribute('data-expr');
        var label = sBtn.getAttribute('data-label');

        if (action === 'sqrt') {
          var keys = expr.split('').concat(['sqrt']);
          runDemo(keys, '<b>គំរូ គ ៖</b> ចុច 625 រួចចុចប៊ូតុង [√] ➔ ទទួលបានលទ្ធផល <b>25</b>');
        } else if (action === 'sqr') {
          var keys = expr.split('').concat(['sqr']);
          runDemo(keys, '<b>គំរូ ឃ ៖</b> ចុច 9 រួចចុចប៊ូតុង [x²] ➔ ទទួលបានលទ្ធផល <b>81</b>');
        } else if (action === 'cube') {
          var keys = expr.split('').concat(['cube']);
          runDemo(keys, '<b>គំរូ ង ៖</b> ចុច 11 រួចចុចប៊ូតុង [x³] ➔ ទទួលបានលទ្ធផល <b>1331</b>');
        } else if (expr) {
          var keySeq = [];
          for (var i = 0; i < expr.length; i++) {
            keySeq.push(expr[i]);
          }
          keySeq.push('=');
          if (expr.indexOf('4027') !== -1) {
            runDemo(keySeq, '<b>គំរូ ក ៖</b> ចុច 321 [+] 4027 [−] 2902 [=] ➔ ទទួលបានលទ្ធផល <b>1446</b>');
          } else if (expr.indexOf('150') !== -1) {
            runDemo(keySeq, '<b>គំរូ ខ ៖</b> ចុច 150 [×] 12 [÷] 18 [=] ➔ ទទួលបានលទ្ធផល <b>100</b>');
          } else {
            runDemo(keySeq, '<b>' + label + '</b>');
          }
        }
      });
    });

    // Keyboard support when focused on calculator or mouse inside
    window.addEventListener('keydown', function (e) {
      if (!calcEl.matches(':hover') && document.activeElement !== calcEl && !calcEl.contains(document.activeElement)) {
        return;
      }
      var k = e.key;
      if (k >= '0' && k <= '9') {
        e.preventDefault();
        onKeyAction(k);
      } else if (k === '+' || k === '-' || k === '*' || k === '/') {
        e.preventDefault();
        onKeyAction(k);
      } else if (k === 'Enter' || k === '=') {
        e.preventDefault();
        onKeyAction('=');
      } else if (k === 'Backspace') {
        e.preventDefault();
        onKeyAction('del');
      } else if (k === 'Escape' || k === 'c' || k === 'C') {
        e.preventDefault();
        onKeyAction('clear');
      } else if (k === '.') {
        e.preventDefault();
        onKeyAction('.');
      }
    });

    updateDisplay();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCalculator);
  } else {
    initCalculator();
  }


  // an app in the lesson (<iframe class="app-inline">) tells its height
  window.addEventListener('message', function (e) {
    if (!e.data || typeof e.data.kmFrameH !== 'number') return;
    var fs = document.querySelectorAll('iframe.app-inline');
    for (var k = 0; k < fs.length; k++) {
      if (fs[k].contentWindow === e.source) fs[k].style.height = Math.min(Math.max(e.data.kmFrameH, 240), 3000) + 'px';
    }
  });

})();