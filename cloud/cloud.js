/* 雲端備份（遊戲端）：大人開啟之後才會上傳。每台裝置保留最近 14 個遊玩日＋一份最高進度。
 * 還原：電視顯示 QR Code → 手機掃描選一份 → 電視自動收到。需先載入 savekeep.js、db.js、qrcode.js */
(function () {
  'use strict';
  var KEY = 'bpmf-cloud-v1', DB = window.BraveDB, BK = window.BraveKeep, U = BK.ui, SLOTS = 14, busy = false, timer = 0, sent = '';
  function st() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && DB.clean(s.k) ? s : null; } catch (e) { return null; } }
  function set(s) { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {} }
  function fresh(k) { return { v: 1, k: k, dev: DB.rnd(6).toLowerCase(), n: 0, day: '', last: 0, best: 0, at: 0 }; }
  function page(h) { return new URL((window.BRAVE_CLOUD_DIR || 'cloud/') + 'index.html' + (window.BRAVE_CLOUD_TEST ? '?t=1' : '') + h, location.href).href; }
  function up(force, keep) {
    var s = st(), d = s && BK.snap(); if (!s || !d || (busy && !force)) return Promise.resolve(false);
    var t = JSON.stringify(d.data); if (t === sent && !force) return Promise.resolve(true);
    var c = d.hero.correct || 0, day = BK.day(Date.now());
    if (s.day && (s.day !== day || c < s.last)) s.n = (s.n + 1) % SLOTS; // 進度變少：換一格，不蓋掉舊的
    s.day = day; s.last = c; var w = [s.dev + '-' + s.n]; if (c >= s.best) { w.push(s.dev + '-best'); s.best = c; }
    set(s); busy = true;
    return DB.put(s.k, w, { g: d.hero.gold || 0, m: Object.keys(d.hero.mons).length, c: c, t: DB.kind() }, t, keep && t.length < 20000).then(function () { busy = false; sent = t; var n = st(); if (n && n.k === s.k) { n.at = Date.now(); set(n); } return true; }, function (e) { busy = false; if (force) throw e; return false; });
  }
  function qr(t) { var q = qrcode(0, 'M'); q.addData(t); q.make(); return '<div class="bk-qr">' + q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }) + '</div>'; }
  function stop() { clearTimeout(timer); timer = 0; }
  function screen(html, back) { stop(); var c = U.el(html); U.on(c, '.bk-back', function () { stop(); (back || U.close)(); }); return c; }
  function wait(t) { screen('<h2>雲端備份</h2><p>' + t + '</p><button type="button" class="bk-back">返回</button>'); U.first(document.getElementById('bk'), '.bk-back'); }
  function menu(msg) {
    var s = st(), c;
    if (!s) {
      c = screen('<h2>雲端備份</h2><p>就算電視重設、換電視，進度也找得回來。<br>只會存遊戲進度，不會存名字、照片或錄音。</p>' + (msg ? '<p class="bk-err">' + msg + '</p>' : '') + '<button type="button" class="bk-go">開啟雲端備份</button><button type="button" class="bk-pull">從雲端找回</button><button type="button" class="bk-back">返回</button>');
      U.on(c, '.bk-go', function () {
        if (!BK.snap()) { menu('還沒有進度可以備份，先玩一下再來。'); return; }
        set(fresh(DB.rnd(16))); wait('正在備份，請等一下…');
        up(true).then(function () { bind(true); }, function () { set(null); menu('沒有成功，請確認網路之後再試一次。'); });
      });
    } else {
      c = screen('<h2>雲端備份</h2><p>' + (msg || '已開啟，玩的時候會自動備份。') + '</p><div class="bk-now">' + (s.at ? '上次備份：' + U.when({ at: s.at }) : '還沒有備份成功') + '</div><button type="button" class="bk-go">馬上備份</button><button type="button" class="bk-phone">顯示手機 QR Code</button><button type="button" class="bk-pull">從雲端找回</button><button type="button" class="bk-off">關閉雲端備份</button><button type="button" class="bk-back">返回</button>');
      U.on(c, '.bk-go', function () { wait('正在備份，請等一下…'); up(true).then(function (r) { menu(r ? '備份好了！' : '現在沒有進度可以備份。'); }, function () { menu('沒有成功，請確認網路之後再試一次。'); }); });
      U.on(c, '.bk-phone', function () { bind(); });
      U.on(c, '.bk-off', function () { var o = screen('<h2>要關閉嗎？</h2><p>之後不會再備份到雲端。<br>已經存的備份還在，要用還原碼才找得回來：<br><b>' + DB.show(s.k) + '</b></p><div class="bk-two"><button type="button" class="bk-back">先不要</button><button type="button" class="bk-go">關閉</button></div>', function () { menu(); }); U.on(o, '.bk-go', function () { set(null); sent = ''; menu(); }); U.first(o, '.bk-back'); });
    }
    U.on(c, '.bk-pull', function () { pull(); }); U.first(c, '.bk-go');
  }
  function bind(first) {
    var s = st(), c = screen('<h2>' + (first ? '備份好了！請用手機掃描' : '用手機掃描') + '</h2>' + qr(page('#k=' + s.k)) + '<p>掃描後請在手機上<b>截圖保存</b>，以後靠它找回進度。<br>還原碼：<b>' + DB.show(s.k) + '</b></p><button type="button" class="bk-back">' + (first ? '保存好了' : '返回') + '</button>', function () { menu(); });
    U.first(c, '.bk-back');
  }
  function pull() {
    var p = DB.rnd(20), end = Date.now() + 6e5, c = screen('<h2>從雲端找回</h2>' + qr(page('#p=' + p)) + '<p>用<b>手機</b>掃描，在手機上選一份進度。<br><span class="bk-st">等待手機中…</span></p><button type="button" class="bk-back">返回</button>');
    U.first(c, '.bk-back');
    var say = function (t) { var e = c.querySelector('.bk-st'); if (e) e.textContent = t; };
    (function loop() {
      timer = setTimeout(function () {
        var mine = timer;
        if (Date.now() > end) { pull(); return; }
        DB.pair(p).then(function (r) {
          if (timer !== mine) return; if (!r) { say('等待手機中…'); loop(); return; }
          say('收到了，正在下載…'); DB.unpair(p).catch(function () {});
          return DB.get(r.k, r.d).then(function (x) { if (timer !== mine) return; got(r, x); });
        }).catch(function () { if (timer === mine) { say('連不上網路，會再試一次…'); loop(); } });
      }, 2500);
    })();
  }
  function got(r, x) {
    var d = null; try { d = BK.check(JSON.parse(x.data)); } catch (e) {}
    if (!d) { menu('這份備份讀不出來，請再選另一份。'); return; }
    var item = { at: x.at, data: d }, c = screen('<h2>找回這份進度嗎？</h2><p><b>' + U.when(item) + '</b>' + (x.on ? '　' + x.on : '') + '<br>' + U.info(d) + '</p><p>現在的進度也會先備份在這台裝置。</p><div class="bk-two"><button type="button" class="bk-back">先不要</button><button type="button" class="bk-go">找回這份</button></div>');
    U.on(c, '.bk-go', function () { var o = st(); if (!o || o.k !== r.k) set(fresh(r.k)); if (!BK.restore(item)) { set(o); c.querySelector('h2').textContent = '沒有成功，進度沒有改變'; } }); U.first(c, '.bk-back');
  }
  window.BraveCloud = { open: function () { BK.gate(function () { menu(); }, '雲端備份設定'); }, pull: pull, up: up, on: function () { return !!st(); } };
  setTimeout(up, 15000); setInterval(up, 300000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') up(false, true); });
})();
