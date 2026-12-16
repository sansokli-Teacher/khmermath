/* "Test yourself" boxes on a lesson page: questions come from the JSON in #qz-data. */
(function () {
  'use strict';
  var node = document.getElementById('qz-data');
  var boxes = document.querySelectorAll('.qz');
  if (!node || !boxes.length) return;
  var data;
  try { data = JSON.parse(node.textContent); } catch (e) { return; }
  var KH = '០១២៣៤៥៦៧៨៩';
  var LEVEL = { easy: 'ងាយ', medium: 'មធ្យម', hard: 'ពិបាក', pisa: 'PISA' };
  var store = {};
  var key = 'qz:' + location.pathname;
  try { store = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(key, JSON.stringify(store)); } catch (e) { /* private mode: fine */ } }
  function kh(n) { return String(n).replace(/\d/g, function (d) { return KH[d]; }); }
  // inside \( ... \) a '<' is maths, not the start of a tag (\(a<b\) would otherwise swallow the text after it)
  function tex(s) { return String(s).replace(/\\\(([\s\S]*?)\\\)/g, function (m) { return m.replace(/</g, '&lt;'); }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function digits(s) {                       // "1 190", "1,190", "១១៩០ ក្បាល" -> 1190; "0.75", "-2.5" keep their decimals
    s = String(s).replace(/[០-៩]/g, function (d) { return KH.indexOf(d); });
    var neg = /^\s*[-−–]/.test(s);
    s = s.replace(/[^0-9.]/g, '').replace(/\.$/, '');
    if (s === '' || s === '.' || (s.match(/\./g) || []).length > 1) return null;
    return (neg ? -1 : 1) * parseFloat(s);
  }
  function math(root) {
    if (window.renderMathInElement) {
      window.renderMathInElement(root, { delimiters: [{ left: '\\(', right: '\\)', display: false }], throwOnError: false, strict: 'ignore' });
    }
  }


  // Mastery: 80% or more of all the lesson's check questions unlocks the next lesson.
  var PASS = 0.8;
  var root = (function () { try { return new URL('../../', document.currentScript.src).pathname; } catch (e) { return '/'; } })();
  var rel = (location.pathname.indexOf(root) === 0 ? location.pathname.slice(root.length) : location.pathname.replace(/^\//, '')).replace(/index\.html$/, '');
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ORDER = { easy: 0, medium: 1, hard: 2, pisa: 3 };
  // A question pool (data-draw on the box): n questions per attempt, about 40% easy, 40% medium, 20% hard, shown easiest first.
  // The drawn set is kept with the answers; "ធ្វើឡើងវិញ" draws a fresh one, so a retry is not the same paper.
  function drawn(sec, n) {
    var all = data.filter(function (q) { return q.sec === sec; }), ids = store['__draw_' + sec], set;
    if (ids && ids.length === Math.min(n, all.length)) {
      set = ids.map(function (no) { return all.filter(function (q) { return q.no === no; })[0]; }).filter(Boolean);   // keep the drawn order
      if (set.length === ids.length) return set;
    }
    var hard = Math.ceil(n * 0.2), easy = Math.round(n * 0.4), med = n - hard - easy, want = { easy: easy, medium: med, hard: hard };
    var by = { easy: [], medium: [], hard: [], pisa: [] };
    shuffle(all.slice()).forEach(function (q) { (by[q.level] || by.medium).push(q); });
    set = [];
    ['easy', 'medium', 'hard'].forEach(function (l) { set = set.concat(by[l].splice(0, want[l])); });
    var rest = shuffle([].concat(by.easy, by.medium, by.hard, by.pisa));
    while (set.length < Math.min(n, all.length) && rest.length) set.push(rest.pop());
    set.sort(function (x, y) { return (ORDER[x.level] - ORDER[y.level]) || (x.no - y.no); });
    store['__draw_' + sec] = set.map(function (q) { return q.no; });
    save();
    return set;
  }
  function boxQuestions(box) {
    var sec = box.getAttribute('data-sec'), n = parseInt(box.getAttribute('data-draw') || '0', 10);
    return n ? drawn(sec, n) : data.filter(function (q) { return q.sec === sec; });
  }
  // the trophy counts every question shown on the page (each box's drawn set), so one lucky answer is not "mastered"
  var scope = [];
  Array.prototype.forEach.call(document.querySelectorAll('.qz[data-sec]'), function (box) { scope = scope.concat(boxQuestions(box)); });
  if (!scope.length) scope = data;
  function mastery() {
    var ok = 0, done = 0;
    scope.forEach(function (q) { var s = store[q.no]; if (s) { done++; if (s.ok) ok++; } });
    var pct = scope.length ? ok / scope.length : 0;
    var banner = document.getElementById('qz-mastery');
    if (done === scope.length && scope.length) {
      var all = {};
      try { all = JSON.parse(localStorage.getItem('km_mastery_v1') || '{}'); } catch (e) { all = {}; }
      if (!all[rel] || pct >= all[rel].pct) all[rel] = { pct: pct, ok: ok, total: scope.length, at: Date.now() };   // keep the best attempt
      try { localStorage.setItem('km_mastery_v1', JSON.stringify(all)); } catch (e) { /* private mode: fine */ }
      try { window.dispatchEvent(new CustomEvent('km-mastery')); } catch (e) { /* old browser */ }
    }
    if (banner) {
      var need = Math.ceil(scope.length * PASS - 1e-9);
      banner.className = 'qz-mastery' + (done === scope.length && pct >= PASS ? ' qz-mastery-ok' : '');
      banner.textContent = done < scope.length
        ? 'ឆ្លើយឱ្យត្រូវយ៉ាងតិច ' + kh(need) + ' / ' + kh(scope.length) + ' (80%) ដើម្បីបំពេញមេរៀននេះ'
        : pct >= PASS ? '🏆 បំពេញមេរៀនហើយ! ' + kh(ok) + ' / ' + kh(scope.length) + ' (' + kh(Math.round(pct * 100)) + '%) · អាចបន្តមេរៀនបន្ទាប់'
                      : 'បានត្រឹម ' + kh(ok) + ' / ' + kh(scope.length) + ' (' + kh(Math.round(pct * 100)) + '%) · ត្រូវការ ' + kh(need) + ' ឡើងទៅ។ ចុច «ធ្វើម្ដងទៀត» លើសំណួរខុស';
    }
  }

  function build(box) {
    var sec = box.getAttribute('data-sec');
    var qs = boxQuestions(box);
    var list = box.querySelector('.qz-list');
    var score = box.querySelector('.qz-score');
    function tally() {
      var ok = 0, done = 0;
      qs.forEach(function (q) { var s = store[q.no]; if (s) { done++; if (s.ok) ok++; } });
      score.textContent = 'ត្រឹមត្រូវ ' + kh(ok) + ' / ' + kh(qs.length) + (done < qs.length ? ' · បានធ្វើ ' + kh(done) : ' ✓');
      mastery();
    }
    qs.forEach(function (q, i) {
      var item = el('div', 'qz-q');
      item.appendChild(el('div', 'qz-top', '<span class="qz-n">' + kh(i + 1) + '</span><span class="qz-lv qz-lv-' + q.level + '">' + LEVEL[q.level] + '</span>'));
      item.appendChild(el('p', 'qz-stem', tex(q.stem)));
      var body = el('div', 'qz-body');
      var input = null, choice = null;
      if (q.type === 'num') {
        var row = el('div', 'qz-row');
        input = el('input', 'qz-in'); input.type = 'text'; input.setAttribute('inputmode', q.answer < 0 ? 'text' : 'decimal');   // phone keypads: 'numeric' has no '.' and no '−' input.setAttribute('autocomplete', 'off');
        input.setAttribute('aria-label', 'ចម្លើយ'); input.placeholder = 'វាយចម្លើយ';
        row.appendChild(input);
        if (q.unit) row.appendChild(el('span', 'qz-unit', q.unit));
        body.appendChild(row);
      } else {
        var opts = q.type === 'tf' ? ['ពិត', 'មិនពិត'] : q.options;
        var grp = el('div', 'qz-opts'); grp.setAttribute('role', 'radiogroup');
        opts.forEach(function (t, k) {
          var lab = el('label', 'qz-opt');
          var r = el('input'); r.type = 'radio'; r.name = 'qz' + q.no; r.value = k;
          r.addEventListener('change', function () { choice = k; });
          lab.appendChild(r); lab.appendChild(el('span', 'qz-ot', tex(t)));
          grp.appendChild(lab);
        });
        body.appendChild(grp);
      }
      item.appendChild(body);
      var bar = el('div', 'qz-bar');
      var check = el('button', 'qz-btn qz-go', 'ពិនិត្យ'); check.type = 'button';
      var hintB = el('button', 'qz-btn qz-ghost', 'គន្លឹះ'); hintB.type = 'button';
      var retry = el('button', 'qz-btn qz-ghost', 'ធ្វើម្ដងទៀត'); retry.type = 'button'; retry.hidden = true;
      bar.appendChild(check); bar.appendChild(hintB); bar.appendChild(retry);
      item.appendChild(bar);
      var hint = el('div', 'qz-hint', '<b>គន្លឹះ៖</b> ' + tex(q.hint)); hint.hidden = true;
      var fb = el('div', 'qz-fb'); fb.hidden = true; fb.setAttribute('aria-live', 'polite');
      item.appendChild(hint); item.appendChild(fb);

      function lock(on) {
        item.querySelectorAll('input').forEach(function (x) { x.disabled = on; });
        check.hidden = on; retry.hidden = !on;
      }
      function show(ok) {
        item.classList.toggle('qz-ok', ok); item.classList.toggle('qz-bad', !ok);
        fb.innerHTML = '<b>' + (ok ? '✓ ត្រឹមត្រូវ' : '✗ មិនត្រឹមត្រូវ') + '</b>' +
          (ok ? '' : (q.type === 'num' ? ' · ចម្លើយ៖ <b>' + q.answer.toLocaleString('en').replace(/,/g, ' ') + (q.unit ? ' ' + q.unit : '') + '</b>' : '')) +
          '<div class="qz-sol"><b>ដំណោះស្រាយ៖</b> ' + tex(q.sol) + '</div>';
        fb.hidden = false; math(fb);
        lock(true);
      }
      function mark(opt) {   // after a choice, show which option was right
        var labs = item.querySelectorAll('.qz-opt');
        labs.forEach(function (l, k) { l.classList.toggle('qz-right', k === opt); });
      }
      check.addEventListener('click', function () {
        var ok;
        if (q.type === 'num') {
          var v = digits(input.value);
          if (v === null) { input.focus(); return; }
          ok = Math.abs(v - q.answer) < 1e-9;
          store[q.no] = { ok: ok, v: input.value };
        } else {
          if (choice === null) return;
          var right = q.type === 'tf' ? (q.answer ? 0 : 1) : q.answer;
          ok = choice === right;
          mark(right);
          store[q.no] = { ok: ok, c: choice };
        }
        save(); show(ok); tally();
      });
      if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check.click(); });
      hintB.addEventListener('click', function () { hint.hidden = !hint.hidden; });
      retry.addEventListener('click', function () {
        delete store[q.no]; save();
        item.classList.remove('qz-ok', 'qz-bad'); fb.hidden = true; lock(false);
        item.querySelectorAll('.qz-opt').forEach(function (l) { l.classList.remove('qz-right'); l.querySelector('input').checked = false; });
        choice = null; if (input) { input.value = ''; input.focus(); }
        tally();
      });
      // restore an earlier answer
      var s = store[q.no];
      if (s) {
        if (q.type === 'num') input.value = s.v || '';
        else { var rs = item.querySelectorAll('.qz-opt input'); if (rs[s.c]) rs[s.c].checked = true; choice = s.c; mark(q.type === 'tf' ? (q.answer ? 0 : 1) : q.answer); }
        show(s.ok);
      }
      list.appendChild(item);
    });
    var reset = box.querySelector('.qz-reset');
    if (reset && !box.__reset) {
      box.__reset = true;
      reset.addEventListener('click', function () {
        qs.forEach(function (q) { delete store[q.no]; });
        if (box.getAttribute('data-draw')) {
          delete store['__draw_' + sec];
          qs = boxQuestions(box);
          if (box === scopeBox) scope = qs;
        }
        save();
        list.innerHTML = ''; build(box);
      });
    }
    tally();
    math(list);
  }
  boxes.forEach(build);
})();
