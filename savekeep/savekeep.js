/* 進度保護：每天自動備份（保留 7 天）、清除前備份、找回進度、大人解鎖
 * 在遊戲主程式之前載入。備份另存 bpmf-backup-v1，不改任何原有存檔的格式。
 * 對外：window.BraveKeep = { open, gate(fn, 標題), before(原因), has, list } */
(function () {
  'use strict';
  var BK = 'bpmf-backup-v1', HERO = 'bpmf-hero-v2', DAYS = 7, SAFE = 6, frozen = false;
  // 不列入備份：備份本身、家長題庫與設定、靜音、測試網址專用紀錄
  function mine(k) { return /^bpmf-/.test(k) && !/^bpmf-(backup-|bank-|pref-|mute$|preview-|cloud-)/.test(k); }
  function parse(t) { try { return JSON.parse(t); } catch (e) { return null; } }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function heroOf(d) { var h = d && parse(d[HERO] || 'null'); return h && h.v === 2 && h.lead && h.mons ? h : null; }
  function snap() { var d = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (mine(k)) d[k] = localStorage.getItem(k); } } catch (e) {} return d; }
  function load() { var b = parse(get(BK) || 'null'); if (!b || !(b.list instanceof Array)) b = { v: 1, list: [] }; b.list = b.list.filter(function (x) { return x && heroOf(x.data); }); return b; }
  function trim(b) {
    b.list.sort(function (a, c) { return c.at - a.at; }); var n = { day: 0, safe: 0 };
    b.list = b.list.filter(function (x) { return ++n[x.kind] <= (x.kind === 'day' ? DAYS : SAFE); });
  }
  function store(b) { trim(b); for (;;) { try { localStorage.setItem(BK, JSON.stringify(b)); return true; } catch (e) { if (b.list.length < 2) return false; b.list.pop(); } } } // 空間不夠：先丟最舊的
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function same(a, b) { var x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every(function (k) { return a[k] === b[k]; }); }
  function trivial(h) { return !h.correct && !h.wins && Object.keys(h.mons).length < 2 && !(h.gold > 50); }
  // 平常的自動備份：同一天更新同一份；答對數或勝場變少＝不是同一份進度，舊的另外留著
  function tick() {
    if (frozen) return; var d = snap(), h = heroOf(d); if (!h) return;
    var b = load(), now = Date.now(), last = b.list.filter(function (x) { return x.kind === 'day'; }).sort(function (a, c) { return c.at - a.at; })[0];
    if (last && same(last.data, d) && last.day === day(now) && !b.cleared) return;
    if (last) { var o = heroOf(last.data); if ((h.correct || 0) < (o.correct || 0) || (h.wins || 0) < (o.wins || 0)) { if (trivial(o)) b.list.splice(b.list.indexOf(last), 1); else { last.kind = 'safe'; last.why = last.why || 'drop'; } } }
    b.list = b.list.filter(function (x) { return !(x.kind === 'day' && x.day === day(now)); });
    b.list.push({ kind: 'day', day: day(now), at: now, data: d }); b.cleared = false; store(b);
  }
  // 清除或還原之前：把現在的進度另外留一份
  function before(why) {
    var d = snap(), h = heroOf(d), b = load(), now = Date.now(); if (why === 'reset') b.cleared = true;
    if (h && !trivial(h)) {
      b.list = b.list.filter(function (x) { return !(x.kind === 'day' && x.day === day(now)) && !same(x.data, d); });
      b.list.push({ kind: 'safe', why: why, day: day(now), at: now, data: d });
    }
    return store(b);
  }
  function restore(x) {
    before('restore'); var keep = snap(), ok = true; frozen = true;
    try {
      Object.keys(keep).forEach(function (k) { if (!(k in x.data)) localStorage.removeItem(k); });
      Object.keys(x.data).forEach(function (k) { localStorage.setItem(k, x.data[k]); });
    } catch (e) { ok = false; try { Object.keys(x.data).forEach(function (k) { if (!(k in keep)) localStorage.removeItem(k); }); Object.keys(keep).forEach(function (k) { localStorage.setItem(k, keep[k]); }); } catch (e2) {} }
    if (!ok) { frozen = false; return false; }
    try { Storage.prototype.setItem = function () {}; Storage.prototype.removeItem = function () {}; } catch (e) {} // 重新載入前，不讓舊畫面把存檔寫回去
    location.reload(); return true;
  }

  /* ---------- 畫面（遙控器、觸控都能用） ---------- */
  var root = null, from = null, stack = [];
  function el(html) {
    if (!root) { root = document.createElement('div'); root.id = 'bk'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); document.body.appendChild(root); from = document.activeElement; }
    root.innerHTML = '<div class="bk-card">' + html + '</div>'; return root.firstChild;
  }
  function close() { if (!root) return; root.remove(); root = null; stack = []; try { from && from.isConnected && from.focus({ preventScroll: true }); } catch (e) {} }
  function on(c, sel, fn) { [].forEach.call(c.querySelectorAll(sel), function (b, i) { b.addEventListener('click', function () { fn(b, i); }); }); }
  function first(c, sel) { var b = c.querySelector(sel); if (b) b.focus({ preventScroll: true }); }
  // 大人解鎖：兩位數乘法，用畫面上的數字鍵輸入
  function gate(ok, title) {
    var a = 12 + Math.floor(Math.random() * 8), m = 3 + Math.floor(Math.random() * 7), v = '';
    var c = el('<h2>請大人來幫忙</h2><p>' + (title || '') + '</p><div class="bk-q">' + a + ' × ' + m + ' = <b id="bk-v">？</b></div><div class="bk-pad">' +
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '清掉', '0', '確定'].map(function (x) { return '<button type="button" data-k="' + x + '"' + (x === '確定' ? ' class="bk-go"' : '') + '>' + x + '</button>'; }).join('') + '</div><button type="button" class="bk-back">返回</button>');
    function put(k) {
      if (k === '清掉') v = ''; else if (k === '確定') { if (!v) return; if (+v === a * m) { close(); ok(); return; } gate(ok, title); root.querySelector('p').textContent = '答案不對，換一題試試看'; return; }
      else if (v.length < 3) v += k;
      c.querySelector('#bk-v').textContent = v || '？';
    }
    root._put = put; on(c, '[data-k]', function (b) { put(b.dataset.k); }); on(c, '.bk-back', close); first(c, '.bk-back');
  }
  var W = '日一二三四五六';
  function when(x) { var d = new Date(x.at), t = Date.now(), n = day(t) === day(x.at) ? '今天' : day(t - 864e5) === day(x.at) ? '昨天' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + W[d.getDay()] + '）'; return n + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function info(h) { return '🪙 ' + (h.gold || 0) + '　🐾 ' + Object.keys(h.mons).length + ' 隻　✅ 答對 ' + (h.correct || 0) + ' 題'; }
  var WHY = { reset: '重新開始之前', restore: '找回進度之前', drop: '之前的進度' };
  function list(lost) {
    tick(); var l = load().list.sort(function (a, b) { return b.at - a.at; }), h = heroOf(snap());
    var c = el('<h2>' + (lost ? '進度好像不見了！' : '找回進度') + '</h2><p>' + (l.length ? '選一份備份，就能回到那個時候。' : '還沒有備份。玩一下之後就會自動備份。') + '</p>' + (h ? '<div class="bk-now">現在：' + info(h) + '</div>' : '') +
      '<div class="bk-list">' + l.map(function (x) { return '<button type="button" class="bk-row"><b>' + when(x) + '</b>' + (x.kind === 'safe' ? '<i>' + (WHY[x.why] || WHY.drop) + '</i>' : '') + '<span>' + info(heroOf(x.data)) + '</span></button>'; }).join('') + '</div>' + (window.BraveCloud ? '<button type="button" class="bk-pull">從雲端找回</button>' : '') + '<button type="button" class="bk-back">' + (lost ? '先不要' : '返回') + '</button>');
    root._put = null; on(c, '.bk-row', function (b, i) { ask(l[i], lost); }); on(c, '.bk-pull', function () { window.BraveCloud.pull(); }); on(c, '.bk-back', close); first(c, l.length ? '.bk-row' : window.BraveCloud ? '.bk-pull' : '.bk-back');
  }
  function ask(x, lost) {
    var c = el('<h2>回到這份進度嗎？</h2><p><b>' + when(x) + '</b><br>' + info(heroOf(x.data)) + '</p><p>現在的進度也會先備份，之後還可以換回來。</p><div class="bk-two"><button type="button" class="bk-back">先不要</button><button type="button" class="bk-go">找回這份</button></div>');
    on(c, '.bk-back', function () { list(lost); }); on(c, '.bk-go', function () { if (!restore(x)) c.querySelector('h2').textContent = '沒有成功，進度沒有改變'; }); first(c, '.bk-back');
  }
  function open(lost) { gate(function () { list(lost === true); }, lost === true ? '進度好像不見了，有備份可以找回來。' : '要找回之前的進度'); }
  // 開著的時候：方向鍵選按鈕、數字鍵直接輸入，不讓後面的遊戲收到
  window.addEventListener('keydown', function (e) {
    if (!root) return; e.stopImmediatePropagation(); var k = e.key;
    if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack') { e.preventDefault(); var b = root.querySelector('.bk-back'); if (b) b.click(); return; }
    if (root._put && /^\d$/.test(k)) { e.preventDefault(); root._put(k); return; }
    if (root._put && k === 'Backspace') { e.preventDefault(); root._put('清掉'); return; }
    var bs = [].slice.call(root.querySelectorAll('button')), cur = document.activeElement;
    if (bs.indexOf(cur) < 0) { e.preventDefault(); bs[0].focus(); return; }
    var D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (!D) { if (k === 'Tab') { e.preventDefault(); bs[(bs.indexOf(cur) + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus(); } return; }
    e.preventDefault(); var r = cur.getBoundingClientRect(), best = null, bd = 1e9;
    bs.forEach(function (o) { if (o === cur) return; var q = o.getBoundingClientRect(), dx = q.left + q.width / 2 - r.left - r.width / 2, dy = q.top + q.height / 2 - r.top - r.height / 2, m = dx * D[0] + dy * D[1], s = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (m > 4 && m + s * 2 < bd && (D[1] || s < m)) { bd = m + s * 2; best = o; } });
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); }
  }, true);
  window.addEventListener('keyup', function (e) { if (root) e.stopImmediatePropagation(); }, true);

  /* ---------- 啟動 ---------- */
  var b0 = load(), lost0 = !heroOf(snap()) && b0.list.length > 0 && !b0.cleared && !get('bpmf-save-v1');
  if (!lost0) tick();
  window.BraveKeep = { open: open, gate: gate, before: before, has: function () { return load().list.length > 0 || !!window.BraveCloud; }, list: function () { return load().list; }, _tick: tick,
    // 給雲端備份用
    day: day, restore: restore, snap: function () { var d = snap(), h = heroOf(d); return h && !trivial(h) && !frozen ? { data: d, hero: h } : null; },
    check: function (d) { var o = {}; Object.keys(d).forEach(function (k) { if (mine(k) && typeof d[k] === 'string') o[k] = d[k]; }); return heroOf(o) ? o : null; },
    ui: { el: function (h) { var c = el(h); root._put = null; return c; }, on: on, first: first, close: close, when: when, info: function (d) { return info(heroOf(d)); } } };
  setInterval(tick, 60000);
  window.addEventListener('pagehide', tick);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') tick(); });
  if (lost0) window.addEventListener('load', function () { setTimeout(function () { open(true); }, 1500); });
  // 請瀏覽器盡量不要自動清掉這個網站的資料（Firefox 會跳詢問視窗，所以略過）
  try { if (navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(function () {}); } catch (e) {}
})();
