/* 勇者大冒險 天空之島第三層「英文翻翻樂」（測試版）
 * 玩法：相同卡片配對。每張卡片＝單字圖片＋英文單字，每個單字兩張完全相同的卡片。
 *   翻開兩張相同 → 配對成功（保持翻開）→ 夥伴攻擊怪獸一次
 *   翻開兩張不同 → 約 1 秒後蓋回 → 怪獸反擊一次（夥伴扣體力）
 *   這一輪全部配完、怪獸還沒倒 → 下一輪（重新發牌）
 *   怪獸 HP 0 → 沿用第二層勝利流程（獎勵、衝擊球捕捉、解鎖下一關）
 *   夥伴 HP 0 → 沿用第二層治療中心＋換夥伴重新挑戰
 * 難度：初級 3 組（6 張）／中級 4 組（8 張）／進階 5 組（10 張）；本次只啟用初級。
 * 存檔：關卡進度 bpmf-sky3-v1；HP 沿用 BraveHP(7)；學習紀錄沿用 bpmf-wordstats-v1（src: stage7）
 * 不修改原存檔結構，只用原遊戲已有的欄位（金幣、經驗、食物、衝擊球、怪獸）。
 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; };
  var A = function () { return window.__braveApi; };
  var DIR = 'stage7/img/';
  var WORD_AUDIO = 'audio/english/words/';
  var PROG_KEY = 'bpmf-sky3-v1';
  var STAGE = 7;
  var DMG = 50;          // 每配對成功一組，夥伴攻擊造成 50 傷害
  var FOE_HIT = 10;      // 配對錯誤，怪獸反擊（與原本一般戰鬥的扣血量相同）
  var FLIP_BACK = 1000;  // 不同的卡片約 1 秒後蓋回

  var DIFF = { '初級': 4, '中級': 4, '進階': 5 }; // 初級：8 張卡（4 對）
  var ACTIVE_DIFF = '初級'; // 本次只啟用初級

  // 有 Lauren 單字語音的已學單字（從原遊戲題庫 words() 中挑，不另建題庫）
  // （已移除 apple、banana、cat、dog、bird、orange；新增 lion、giraffe、egg、chicken leg、bicycle）
  var VOICED = ['ball', 'bed', 'book', 'car', 'chair', 'cup', 'ear', 'fish', 'fork', 'juice', 'milk', 'nose', 'plate', 'rabbit', 'shoes', 'socks', 'spoon', 'table', 'water'];

  var LEVELS = [
    { n: 1, hp: 150 },
    { n: 2, hp: 150 },
    { n: 3, hp: 200 },
    { n: 4, hp: 200 },
    { n: 5, hp: 250 },
    { n: 6, hp: 250 },
    { n: 7, hp: 300 }
  ];
  // 使用者 2026-12-29：天空之島第三層以後，前 4 關多 1 題、後面的關多 2 題（魔王不變）
  LEVELS.forEach(function (l) { l.hp += DMG * (l.n < 5 ? 1 : 2); });
  LEVELS.forEach(function (l) { l.diff = ACTIVE_DIFF; l.pairs = DIFF[ACTIVE_DIFF]; l.hits = Math.ceil(l.hp / DMG); });
  // 地圖上七個星星的位置（1600×900，對應地圖圖片）
  var NODES = [[172, 380], [388, 285], [737, 262], [1053, 330], [421, 605], [790, 607], [1118, 607]];

  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; return d; },
    save: function (d) { try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    allDone: function () { var d = Prog.load(); return LEVELS.every(function (l) { return d.cleared[l.n]; }); }
  };
  function worldOpen() { var k = window.BraveSky2; return !!(k && k._prog && k._prog.allDone()) || !!window.BRAVE_PREVIEW_ROUTE || /^#sky3$/i.test(location.hash); }
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function wait(ms) { return SH().wait(ms); }

  /* ---------- 單字：已學、有語音、有圖片；每局隨機 ---------- */
  function wordList() {
    var old = SH().words().filter(function (w) { return VOICED.indexOf(w.key) >= 0 && w.img && /^[a-z]+$/.test(w.key); })
      .map(function (w) { return { key: w.key, img: w.img, label: w.key.toUpperCase() }; });
    return window.BraveWordRule.pic(old.concat((window.BraveNewWords || []).map(function (w) { return { key: w.key, img: w.img, label: w.label }; })));
  }
  function pickWords(n, avoid) {
    var sh = SH().shuffle, all = wordList();
    var fresh = all.filter(function (w) { return !avoid || avoid.indexOf(w.key) < 0; });
    if (fresh.length < n) fresh = all;
    var pool = SH().Stats.pool();
    var weak = sh(fresh.filter(function (w) { return pool.indexOf(w.key) >= 0; })).slice(0, 1); // 錯題池裡的單字優先複習 1 個
    var rest = sh(fresh.filter(function (w) { return weak.indexOf(w) < 0; }));
    var R = window.BraveWordRule, nw = rest.filter(R.isFresh)[0]; if (nw && !weak.some(R.isFresh)) rest = [nw].concat(rest.filter(function (w) { return w !== nw; })); // 每局至少一個新單字
    return weak.concat(rest).slice(0, n);
  }

  /* ---------- 畫面 ---------- */
  var root, stage, S = null, isOpen = false;
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'],
    ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's7';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島第三層：英文翻翻樂');
    root.innerHTML =
      '<div id="s7-stage">' +
        '<div id="s7-map" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky3-map.webp" alt="">' +
          '<div class="s7-title">天空之島 第三層<small>英文翻翻樂</small></div>' +
          '<button class="s7-back1" id="s7-back1" type="button" aria-label="回第二層">⬅ 第二層</button>' +
          '<button class="s7-next" id="s7-next" type="button" aria-label="第四層" style="left:1420px;top:300px"><span>未開放</span></button>' +
          '<div id="s7-nodes"></div>' +
          '<div class="s7-tip" id="s7-tip"></div>' +
          '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) {
            return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="s7-play" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky3-battle.webp" alt="">' +
          '<div class="s7-hud">' +
            '<div class="s5-me"><img id="s7-me-img" alt=""><div><div class="s5-me-name" id="s7-me-name"></div>' +
              '<div class="s5-me-hp">❤ <span id="s7-hp"></span> / <span id="s7-hpmax"></span></div><div class="s5-bar"><div id="s7-hpfill"></div></div></div></div>' +
            '<div class="s7-prog"><b id="s7-lvl"></b><span id="s7-count"></span></div>' +
            '<div class="s7-foebox"><div class="s7-foe-name" id="s7-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="s7-foefill"></div></div><b id="s7-foehp"></b></div></div>' +
          '</div>' +
          '<button class="s5-potion" id="s7-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="s7-potion-n">0</b></button>' +
          '<div id="s7-hero"><img id="s7-hero-img" alt=""></div>' +
          '<div id="s7-foe"><img id="s7-foe-img" alt=""></div>' +
          '<div id="s7-cards" role="grid" aria-label="翻牌區"></div>' +
          '<button class="s5-back" id="s7-back" type="button">← 回地圖</button>' +
          '<div id="s7-msg"></div>' +
          '<div class="s7-round" id="s7-round"></div>' +
          '<div id="s7-fx"></div>' +
        '</div>' +
        '<div id="s7-result" class="s5-overlay"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s7-stage');
    $('s7-back1').addEventListener('click', function () { tap(); close(); if (window.BraveSky2) window.BraveSky2.open(); });
    $('s7-next').addEventListener('click', function () { tap(); if (Prog.allDone() && window.BraveSky4) { close(); window.BraveSky4.open(4); return; } toast(Prog.allDone() ? '天空之島第四層還在準備中，敬請期待！' : '先完成第三層的七個關卡喔！'); });
    $('s7-back').addEventListener('click', function () { tap(); showMap(); });
    $('s7-potion').addEventListener('click', drinkPotion);
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (!stage) return; stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function screen(id) { ['s7-map', 's7-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s7-result').className = 's5-overlay'; }

  /* ---------- 地圖 ---------- */
  function showMap() {
    stop(); S = null; screen('s7-map');
    var box = $('s7-nodes'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's7-node';
      var lock = isLocked(l.n), done = Prog.isCleared(l.n);
      b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.classList.add(lock ? 's7-locked' : done ? 's7-done' : 's7-open');
      b.innerHTML = '<span class="s7-tag">' + (lock ? '🔒 未開放' : done ? '⭐ 完成' : '可挑戰') + '</span>';
      b.setAttribute('aria-label', '第' + l.n + '關 ' + (lock ? '未開放' : done ? '已完成' : '可挑戰'));
      b.addEventListener('click', function () {
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關，才能挑戰第 ' + l.n + ' 關喔！' : '先完成天空之島第二層，第三層才會開放喔！'); return; }
        tap(); gated(l);
      });
      box.appendChild(b);
    });
    if (window.BraveSkyChest) window.BraveSkyChest.render(box, 3); // 地圖寶箱 ×1
    var n = LEVELS.filter(function (l) { return Prog.isCleared(l.n); }).length;
    $('s7-tip').textContent = '第三層進度 ' + n + ' / 7　翻出兩張一樣的卡片打倒怪獸！';
    $('s7-next').classList.toggle('s7-show', n === 7); $('s7-next').querySelector('span').textContent = n === 7 && window.BraveSky4 ? '第四層 ➜' : '未開放';
    var cur = box.querySelector('.s7-open') || box.querySelector('.s7-node');
    setTimeout(function () { try { cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 關卡 ---------- */
  // 進入關卡前先看一張單字魔法卡（隨機輪替；看完按 Go 才開始）
  function gated(l) { if (window.BraveHunger && window.BraveHunger.block(function () { gated(l); })) return; // 夥伴餓了先餵飽
    var wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(), H = SH().HP;
    if (H.get(STAGE).hp <= 0) H.restart(STAGE);
    var foe = window.BraveSky.foeFor(3, l.n); // 每層 3 隻新怪獸（第 1／3／5／7 關），其他關舊怪獸隨機
    S = { l: l, foe: foe, foeMax: l.hp, foeHp: l.hp, round: 0, used: [], words: [], cards: [], open: [], matched: 0,
      hits: 0, wrongs: 0, results: {}, busy: true, caught: false };
    screen('s7-play');
    var seen = {}; for (var k in s.seen) seen[k] = s.seen[k]; seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    $('s7-me-img').src = img('/game/' + s.lead + '.png'); $('s7-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('s7-hero-img').src = img('/game/' + s.lead + '.png'); $('s7-hero').className = '';
    $('s7-foe-img').src = img('/game/' + foe + '.png'); $('s7-foe-name').textContent = '野生 ' + a.kt[foe].n;
    $('s7-foe').className = 's7-enter';
    $('s7-lvl').textContent = '第 ' + l.n + ' 關（' + l.diff + '）';
    $('s7-cards').innerHTML = ''; $('s7-round').className = 's7-round';
    updateHp(); updateFoe(); updateCount();
    msg('野生 ' + a.kt[foe].n + ' 出現了！翻出一樣的卡片攻擊牠！');
    SH().sfx('bad');
    var me = S;
    wait(1300).then(function () { if (me === S) deal(); });
  }
  function updateCount() {
    var h = ''; for (var i = 0; i < S.l.hits; i++) h += '<i class="' + (i < S.hits ? 's7-ok' : i === S.hits ? 's7-now' : '') + '">★</i>';
    $('s7-count').innerHTML = '配對 ' + S.hits + ' / ' + S.l.hits + ' ' + h;
  }
  function updateFoe() { $('s7-foefill').style.width = (100 * S.foeHp / S.foeMax) + '%'; $('s7-foehp').textContent = Math.max(0, S.foeHp) + ' / ' + S.foeMax; }
  function updateHp() {
    var h = SH().HP.get(STAGE); $('s7-hp').textContent = h.hp; $('s7-hpmax').textContent = h.max;
    var f = $('s7-hpfill'), r = h.hp / h.max; f.style.width = (100 * r) + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    var pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('s7-potion');
    $('s7-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && h.hp <= h.max * 0.4);
  }
  function msg(t, bad) { var m = $('s7-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's7-show' + (bad ? ' s7-bad' : ''); }

  /* ---------- 發牌：每個單字兩張完全相同的卡片 ---------- */
  function deal() {
    S.round++;
    var words = pickWords(S.l.pairs, S.used);
    S.words = words; S.used = S.used.concat(words.map(function (w) { return w.key; }));
    S.open = []; S.matched = 0;
    SH().Voice.preload(words.map(function (w) { return WORD_AUDIO + w.key + '.mp3'; })); // 先載好，翻牌馬上有聲音
    var list = SH().shuffle(words.concat(words));
    var box = $('s7-cards'); box.innerHTML = '';
    var cols = S.l.pairs, cw = Math.min(200, Math.floor((860 - (cols - 1) * 22) / cols)), ch = Math.round(cw * 1.25);
    box.style.setProperty('--cw', cw + 'px'); box.style.setProperty('--ch', ch + 'px');
    box.style.setProperty('--fs', (cw >= 180 ? 36 : 30) + 'px');
    S.cards = list.map(function (w, i) {
      var el = document.createElement('button'); el.type = 'button'; el.className = 's7-card';
      el.style.setProperty('--cw', cw + 'px'); el.style.setProperty('--ch', ch + 'px');
      el.setAttribute('aria-label', '卡片 ' + (i + 1));
      el.innerHTML = '<div class="s7-in"><div class="s7-face s7-back"><i>✦</i><i>✦</i><i>✦</i><i>✦</i><span class="s7-rune">✧</span></div>' +
        '<div class="s7-face s7-front"><img src="' + img(w.img) + '" alt=""><b' + (w.label.length > 7 ? ' style="font-size:' + Math.round(cw / w.label.length * 1.45) + 'px"' : '') + '>' + w.label + '</b></div></div>';
      var c = { el: el, w: w, i: i, up: false, done: false };
      el.addEventListener('click', function () { flip(c); });
      box.appendChild(el);
      return c;
    });
    if (S.round > 1) { var r = $('s7-round'); r.textContent = '第 ' + S.round + ' 輪！'; r.className = 's7-round'; void r.offsetWidth; r.className = 's7-round s7-show'; setTimeout(function () { r.className = 's7-round'; }, 1200); }
    S.busy = true;
    preview();
  }
  // 開局：先讓孩子看一下卡片正面（約 1.5 秒）再翻回去；第一關第一輪先用中文語音說明玩法
  var PEEK = 1500;
  function preview() {
    var me = S, intro = S.l.n === 1 && S.round === 1;
    var talk = intro ? SH().Voice.play('audio/sky3/flip_intro_zh.mp3') : null;
    if (intro) msg('翻出兩張一樣的單字卡，就能攻擊怪獸！先記住卡片的位置喔！');
    var said = talk && talk.then ? Promise.race([talk.catch(function () {}), wait(9000)]) : wait(300);
    said.then(function () {
      if (me !== S) return;
      S.cards.forEach(function (c) { c.el.classList.add('s7-up', 's7-peek'); });
      SH().sfx('tap');
      return wait(intro ? 2500 : PEEK); // 第一關說明時配合語音「先看清楚卡片在哪裡，記住喔」
    }).then(function () {
      if (me !== S) return;
      S.cards.forEach(function (c) { c.el.classList.remove('s7-up', 's7-peek'); });
      return wait(600);
    }).then(function () {
      if (me !== S) return;
      S.busy = false; S.peekDone = S.round;
      if (intro) msg('開始翻牌吧！');
      try { S.cards[0].el.focus(); } catch (e) {}
    });
  }

  // 等語音唸完；至少 0.7 秒（翻牌動畫），靜音或音檔載不到時最多 3 秒就放行
  function hear(key) { return Promise.race([Promise.all([say(key), wait(700)]), wait(3000)]); }
  function flip(c) {
    if (!S || S.busy || c.up || c.done || S.open.length >= 2) return;
    SH().sfxUnlock();
    c.up = true; c.el.classList.add('s7-up'); c.el.setAttribute('aria-label', c.w.key);
    S.open.push(c); S.busy = true;
    var me = S, a = S.open[0], b = S.open[1], heard = hear(c.w.key); // 翻一張唸一次（Lauren），唸完才能翻下一張
    if (!b) { heard.then(function () { if (me === S && S.open.length === 1) S.busy = false; }); return; }
    if (a.w.key === b.w.key) {
      heard.then(function () { if (me === S) match(a, b); });
    } else {
      S.wrongs++;
      [a, b].forEach(function (x) { if (!S.results[x.w.key]) S.results[x.w.key] = 'retry'; }); // 翻錯的單字記為「需要再練習」
      heard.then(function () { if (me !== S) return; a.el.classList.add('s7-bad'); b.el.classList.add('s7-bad'); SH().sfx('bad'); msg('不一樣喔！再找找看', true); });
      heard.then(function () { return wait(FLIP_BACK); }).then(function () {
        if (me !== S) return;
        [a, b].forEach(function (x) { x.up = false; x.el.classList.remove('s7-up', 's7-bad'); x.el.setAttribute('aria-label', '卡片 ' + (x.i + 1)); });
        S.open = [];
        foeStrike();
      });
    }
  }

  /* ---------- 配對成功＝夥伴攻擊一次 ---------- */
  function match(c1, c2) {
    var sh = SH(), a = A(), me = S, w = c1.w;
    [c1, c2].forEach(function (c) { c.done = true; c.el.classList.add('s7-done'); c.el.disabled = false; sparkle(c.el); });
    S.open = []; S.matched++;
    var miss = S.results[w.key] === 'retry';
    sh.Stats.answer(w.key, !miss, 'stage7');
    if (!S.results[w.key]) S.results[w.key] = 'first';
    S.hits++; updateCount();
    sh.sfx('ok'); msg('配對成功！' + w.label);
    var s = a.get(), lead = a.kt[s.lead];
    wait(600).then(function () {
      if (me !== S) throw 0;
      $('s7-hero').className = 's7-attack'; a.attack();
      floatText(lead.s[S.hits % 3 === 0 ? 1 : 0] + '！', $('s7-hero'));
      return wait(450);
    }).then(function () {
      if (me !== S) throw 0;
      sh.sfx('hit'); $('s7-foe').className = 's7-hit';
      S.foeHp = Math.max(0, S.foeHp - DMG); updateFoe();
      floatText('-' + DMG, $('s7-foe'), true);
      // 經驗：原遊戲答對 +5（每配對一組算一次）
      var v = a.get(), mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 5;
      a.set(Object.assign({}, v, { correct: v.correct + 1, mons: mons }));
      return wait(800);
    }).then(function () {
      if (me !== S) throw 0;
      $('s7-hero').className = ''; $('s7-foe').className = '';
      if (S.foeHp <= 0) return win();
      if (S.matched >= S.l.pairs) { msg('全部配對完成！下一輪戰鬥！'); return wait(1000).then(function () { if (me === S) deal(); }); }
      S.busy = false;
      var nx = S.cards.filter(function (c) { return !c.done; })[0]; if (nx && document.activeElement && document.activeElement.disabled) try { nx.el.focus(); } catch (e) {}
    }).catch(function () {});
  }
  function sparkle(el) {
    var ray = document.createElement('div'); ray.className = 's7-ray'; el.appendChild(ray); setTimeout(function () { ray.remove(); }, 750);
    [[-90, -90], [90, -90], [-100, 50], [100, 50]].forEach(function (d, i) {
      var s = document.createElement('i'); s.className = 's7-star'; s.textContent = i % 2 ? '✨' : '⭐';
      s.style.setProperty('--dx', d[0] + 'px'); s.style.setProperty('--dy', d[1] + 'px');
      el.appendChild(s); setTimeout(function () { s.remove(); }, 950);
    });
  }

  /* ---------- 配對錯誤＝怪獸反擊一次 ---------- */
  function foeStrike() {
    var me = S;
    $('s7-foe').className = 's7-strike';
    wait(300).then(function () {
      if (me !== S) return;
      SH().sfx('hit'); $('s7-hero').className = 's7-hurt';
      var hit = SH().HP.damage(STAGE, FOE_HIT); updateHp();
      floatText('-' + hit.dealt, $('s7-hero'), true);
      return wait(500).then(function () {
        if (me !== S) return;
        $('s7-foe').className = ''; $('s7-hero').className = '';
        if (hit.hp <= 0) { wait(500).then(function () { if (me === S) rest(); }); return; }
        S.busy = false;
      });
    });
  }

  function win() {
    var sh = SH(), me = S;
    $('s7-foe').className = 's7-down';
    sh.Stats.endRound(S.results);
    var first = !Prog.isCleared(S.l.n);
    Prog.clear(S.l.n);
    S.unlocked = first && S.l.n < 7 ? S.l.n + 1 : null;
    var rw = reward();
    sh.sfx('win'); msg('VICTORY!');
    wait(1200).then(function () { if (me === S) result(rw); });
  }
  function reward() {
    var a = A(), v = a.get(), ball = (v.wins + 1) % 2 === 0;
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw.sky3 = (zw.sky3 || 0) + 1;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { zoneWins: zw, wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: mons })); if (window.BraveGear) window.BraveGear.win(S.foe);
    var items = [{ kind: 'coin', n: 30 }]; if (ball) items.push({ kind: 'ball', n: 1 }); items.push({ kind: 'food', n: 1 }, { kind: 'xp', n: 15 });
    a.reward(items, '關卡完成！獲得獎勵');
    return items;
  }
  // 原遊戲的獎勵彈窗（太棒了）會蓋住結果畫面，電視遙控器也按不到，所以自動關閉
  function dismissReward() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!root.contains(bs[i]) && /太棒了/.test(bs[i].textContent)) { try { bs[i].click(); } catch (e) {} }
  }
  function result(items) {
    dismissReward();
    var a = A(), v = a.get(), box = $('s7-result');
    var seenWords = {}, list = [];
    wordList().forEach(function (w) { if (S.used.indexOf(w.key) >= 0 && !seenWords[w.key] && S.results[w.key]) { seenWords[w.key] = 1; list.push(w); } });
    var got = list.map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + w.label + '</span>'; }).join('');
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">第 ' + S.l.n + ' 關完成！</div>' +
      '<div class="s5-r-t">配對 ' + S.hits + ' 組，打敗了野生 ' + a.kt[S.foe].n + '！</div>' +
      '<div class="s5-r-words">' + got + '</div>' +
      '<div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (items.length === 4 ? '　衝擊球 +1' : '') + '　翻錯 ' + S.wrongs + ' 次</div>' +
      '<div class="s5-r-msg" id="s7-r-msg">' + (S.unlocked ? '🔓 第 ' + S.unlocked + ' 關開通了！' : S.l.n === 7 ? '🎉 天空之島第三層全部完成！' : '') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s7-r-map" type="button">回地圖</button>' +
      '<button class="s5-btn s5-ball" id="s7-r-ball" type="button"' + (v.balls > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">丟衝擊球捕捉 ' + a.kt[S.foe].n + '（剩 ' + v.balls + ' 顆）</button>' +
      (S.l.n < 7 ? '<button class="s5-btn s5-go" id="s7-r-next" type="button">下一關</button>' : '') + '</div></div>';
    box.className = 's5-overlay s5-show';
    $('s7-r-map').addEventListener('click', function () { tap(); showMap(); });
    var nb = $('s7-r-next'); if (nb) nb.addEventListener('click', function () { tap(); gated(LEVELS[S.l.n]); });
    var bb = $('s7-r-ball'); bb.addEventListener('click', throwBall);
    setTimeout(function () { try { (!bb.disabled ? bb : nb || $('s7-r-map')).focus(); } catch (e) {} }, 60);
  }
  function throwBall() {
    dismissReward();
    var a = A(), v = a.get();
    if (!S || S.caught || v.balls <= 0) return;
    var foe = S.foe, first = v.mons[foe] == null;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; if (first) mons[foe] = 0;
    var seen = {}; for (var k in v.seen) seen[k] = v.seen[k]; seen[foe] = 1;
    a.set(Object.assign({}, v, { balls: v.balls - 1, mons: mons, seen: seen }));
    S.caught = true;
    if (window.__braveCatch) window.__braveCatch(foe);
    var n = (window.BraveStage4 && window.BraveStage4.catchCount(foe)) || 1;
    $('s7-r-ball').remove();
    var t = (first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！') + '　目前 ×' + n;
    var sc = window.BraveSky && window.BraveSky.catchScene;
    (sc ? sc(foe, a.kt[foe].n, $('s7-result')) : Promise.resolve()).then(function () { var m = $('s7-r-msg'); if (m) m.textContent = t; });
  }
  // 夥伴體力 0：回治療中心 → 換選一隻夥伴，這一關重新開始（與第二層相同）
  function rest() {
    if (!S) return;
    var a = A(), s = a.get(), H = SH().HP, tired = s.lead, l = S.l;
    stop(); SH().Stats.endRound(S.results); H.restart(STAGE);
    var mine = Object.keys(s.mons).filter(function (k) { return s.mons[k] != null && a.kt[k]; });
    var pick = mine.filter(function (k) { return k !== tired; }); if (!pick.length) pick = mine;
    var box = $('s7-result');
    box.innerHTML = '<div class="s5-card-big s5-rest"><div class="s5-sign">🏥 天空治療中心</div>' +
      '<div class="s5-bed"><img src="' + img('/game/' + tired + '.png') + '" alt=""><span class="s5-zz">Z z z</span><div class="s5-blanket"></div></div>' +
      '<div class="s5-r-t">' + a.kt[tired].n + ' 累倒了，在治療中心休息</div>' +
      '<div class="s5-r-note">請選一隻夥伴，第 ' + l.n + ' 關重新開始！（體力補滿 ❤ 100）</div>' +
      '<div class="s5-pick">' + pick.map(function (k) {
        return '<button class="s5-pick-mon" type="button" data-id="' + k + '"><img src="' + img('/game/' + k + '.png') + '" alt=""><span>' + a.kt[k].n + '</span><small>Lv.' + a.Kt(s.mons[k] || 0) + '</small></button>'; }).join('') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s7-rest-map" type="button">回地圖</button></div></div>';
    box.className = 's5-overlay s5-show';
    S.busy = true;
    [].forEach.call(box.querySelectorAll('.s5-pick-mon'), function (b) {
      b.addEventListener('click', function () { var v = a.get(); a.set(Object.assign({}, v, { lead: b.getAttribute('data-id') })); tap(); begin(l); });
    });
    $('s7-rest-map').addEventListener('click', function () { tap(); showMap(); });
    setTimeout(function () { var f = box.querySelector('button'); try { f.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 其他 ---------- */
  function drinkPotion() {
    var sh = SH(), h = sh.HP.get(STAGE);
    if (!S || h.hp <= 0) return; // 已經累倒要去治療中心了：不要浪費藥水
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin'); floatText('+' + Math.min(100, h.max - h.hp), $('s7-hero')); updateHp();
  }
  function floatText(t, el, bad) {
    var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t;
    f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop + 10) + 'px';
    $('s7-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }
  function say(key) { return SH().Voice.play(WORD_AUDIO + key + '.mp3'); }
  function stop() { var s = SH(); if (s) s.Voice.stop(); }
  var backTimer = null;
  function dock(label) {
    var a = A(); if (!a) return;
    SH().sfxUnlock(); close();
    var go = function () { var b = document.querySelector('.dock-btn[aria-label="' + label + '"]'); if (b) b.click(); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 300); } else go();
    clearInterval(backTimer); var t0 = Date.now();
    backTimer = setInterval(function () {
      if (isOpen) { clearInterval(backTimer); return; }
      if (Date.now() - t0 < 600) return;
      if (a.screen() === 'map' && !document.querySelector('.sheet')) { clearInterval(backTimer); open(); }
    }, 300);
  }
  // 電視遙控器 / 鍵盤：方向鍵在卡片間移動（上下換排），確認鍵翻牌
  function onKey(e) {
    if (!isOpen || window.BraveSky.popupKey(e)) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if ($('s7-play').classList.contains('s5-on')) showMap(); else close(); return; }
    if (!/Arrow/.test(k)) return;
    e.preventDefault(); e.stopPropagation();
    var t = document.activeElement, list, cols = 0;
    if ($('s7-result').classList.contains('s5-show')) list = [].slice.call($('s7-result').querySelectorAll('button:not(:disabled)'));
    else if ($('s7-play').classList.contains('s5-on')) { list = S ? S.cards.map(function (c) { return c.el; }) : []; cols = S ? S.l.pairs : 0; }
    else list = window.BraveSky.mapButtons($('s7-map'), $('s7-nodes'));
    if (!list.length) return;
    var i = list.indexOf(t), n;
    if (cols && i >= 0 && (k === 'ArrowUp' || k === 'ArrowDown')) n = list[(i + (k === 'ArrowDown' ? cols : -cols) + list.length) % list.length];
    else n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
    try { n.focus(); } catch (er) {}
  }

  function open() {
    var a = A(); if (!a || !a.get() || !SH()) return;
    if (!worldOpen()) { SH().sfx('bad'); toast('先完成天空之島第二層的七個關卡，第三層才會開放喔！'); return; }
    if (window.BraveSky && window.BraveSky.close) window.BraveSky.close();
    if (window.BraveSky2 && window.BraveSky2.close) window.BraveSky2.close();
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s7-open'); fit(); showMap();
  }
  function close() { stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); if (root) root.classList.remove('s7-open'); }

  window.BraveSky3 = { open: open, close: close, levels: LEVELS, _words: function () { return wordList(); }, diff: DIFF, allDone: function () { return Prog.allDone(); }, _state: function () { return S; }, _prog: Prog,
    _flip: function (i) { if (S && S.cards[i]) flip(S.cards[i]); } };

  function route() {
    if (!/^#sky3$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky3') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(open, 400); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
