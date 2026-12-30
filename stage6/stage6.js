/* 勇者大冒險 天空之島第二層「天空字母方塊大作戰」（測試版）
 * 每關：野生怪獸出現 → Lauren 念單字 → 字母方塊從天空掉下來 → 依照順序射中字母拼出單字
 *       → 每拼完 1 個單字＝攻擊 1 次（50 傷害）→ 怪獸 HP 0 → 勝利、獎勵、衝擊球捕捉 → 解鎖下一關
 * 怪獸 HP 決定要拼幾個單字：HP ÷ 50（50→1 個、100→2 個 … 250→5 個）
 * 存檔：關卡進度 bpmf-sky2-v1；HP 沿用 BraveHP(6)；學習紀錄 / 錯題池沿用 bpmf-wordstats-v1（src: stage6）
 * 不修改原存檔結構，只用原遊戲已有的欄位（金幣、經驗、食物、衝擊球、怪獸）。
 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; };
  var A = function () { return window.__braveApi; };
  var DIR = 'stage6/img/';
  var WORD_AUDIO = 'audio/english/words/';
  var PROG_KEY = 'bpmf-sky2-v1';
  var STAGE = 6;
  var DMG = 50;              // 每完成 1 個單字對怪獸造成 50 傷害
  var WRONG_HP = 3;          // 射錯字母：夥伴只扣一點點體力（避免亂射）

  // 有 Lauren 單字語音的已學單字（從原遊戲題庫 words() 中挑，不另建題庫）
  // （已移除 apple、banana、cat、dog、orange；新增 lion、giraffe、egg。雞腿 CHICKEN LEG 有空格、10 個字母，不適合拼字）
  var VOICED = ['ball', 'bed', 'bird', 'book', 'car', 'chair', 'cup', 'ear', 'fish', 'fork', 'juice', 'milk', 'nose', 'plate', 'rabbit', 'shoes', 'socks', 'spoon', 'table', 'water'];
  var NEW_SPELL = ['lion', 'giraffe', 'egg', 'sun', 'moon', 'star', 'mouth', 'hair', 'leg', 'bear', 'duck', 'rice', 'eye', 'knife'];

  // 七關：怪獸 HP、單字長度、畫面上最多幾個方塊、掉落速度（px/秒，只微幅增加，難度主要在拼字）
  var LEVELS = [
    { n: 1, hp: 150, len: [3, 4], max: 4, speed: 46 },
    { n: 2, hp: 200, len: [3, 4], max: 4, speed: 48 },
    { n: 3, hp: 250, len: [3, 4], max: 5, speed: 50 },
    { n: 4, hp: 300, len: [4, 5], max: 5, speed: 52 },
    { n: 5, hp: 350, len: [4, 5], max: 6, speed: 54 },
    { n: 6, hp: 400, len: [5, 9], max: 6, speed: 56 },
    { n: 7, hp: 450, len: [5, 9], max: 7, speed: 58 }
  ];
  LEVELS.forEach(function (l) { l.words = Math.ceil(l.hp / DMG); });
  // 地圖上七個星星底座的位置（1600×900）
  var NODES = [[266, 560], [309, 352], [575, 300], [677, 532], [926, 384], [1097, 600], [1271, 440]];
  var COLORS = [['#ff7a8a', '#e2405a'], ['#ffb84a', '#e8861a'], ['#7ad36a', '#3fa03a'], ['#5ab8ff', '#2a7ad8'], ['#b98aff', '#7a4ad8'], ['#ff8ad8', '#d84aa8'], ['#4ad8c8', '#1fa090']];
  var ABC = 'ABCDEFGHIJKLMNOPRSTUWY';

  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; return d; },
    save: function (d) { try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    allDone: function () { var d = Prog.load(); return LEVELS.every(function (l) { return d.cleared[l.n]; }); }
  };
  function worldOpen() { var k = window.BraveSky; return !!(k && k.allDone && k.allDone()) || !!window.BRAVE_PREVIEW_ROUTE || /^#sky2$/i.test(location.hash); } // 直接網址 #sky2 可跳過第一層檢查，方便測試；第二層內部關卡仍須依序解鎖
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function wait(ms) { return SH().wait(ms); }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- 單字：已學、有語音、有圖片；依關卡長度挑選 ---------- */
  function wordList() {
    var old = SH().words().filter(function (w) { return VOICED.indexOf(w.key) >= 0 && w.img && /^[a-z]+$/.test(w.key); });
    return old.concat((window.BraveNewWords || []).filter(function (w) { return NEW_SPELL.indexOf(w.key) >= 0; }).map(function (w) { return { key: w.key, en: w.label, zh: w.zh, img: w.img }; }));
  }
  function pickWords(l) {
    var all = wordList(), fit = all.filter(function (w) { return w.key.length >= l.len[0] && w.key.length <= l.len[1]; });
    if (fit.length < l.words) fit = all;
    var pool = SH().Stats.pool(), sh = SH().shuffle;
    var weak = sh(fit.filter(function (w) { return pool.indexOf(w.key) >= 0; })).slice(0, Math.min(2, l.words - 1)); // 錯題池裡的單字優先複習
    var rest = sh(fit.filter(function (w) { return weak.indexOf(w) < 0; }));
    var R = window.BraveWordRule, nw = rest.filter(R.isFresh)[0]; if (nw && !weak.some(R.isFresh)) rest = [nw].concat(rest.filter(function (w) { return w !== nw; })); // 每關至少一個新單字
    return sh(weak.concat(rest.slice(0, l.words - weak.length)));
  }

  /* ---------- 畫面 ---------- */
  var root, stage, S = null, isOpen = false, raf = 0;
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'],
    ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's6';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島第二層：字母方塊大作戰');
    root.innerHTML =
      '<div id="s6-stage">' +
        '<div id="s6-map" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky2-map.webp" alt="">' +
          '<div class="s6-title">天空之島 第二層<small>字母方塊大作戰</small></div>' +
          '<button class="s6-back1" id="s6-back1" type="button" aria-label="回第一層">⬅ 第一層</button>' +
          '<button class="s6-next" id="s6-next" type="button" aria-label="第三層"><i class="s6-gate" aria-hidden="true"><b></b></i><span>未開放</span></button>' +
          '<div id="s6-nodes"></div>' +
          '<div class="s6-tip" id="s6-tip"></div>' +
          '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) {
            return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="s6-play" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky2-battle.webp" alt="">' +
          '<div class="s6-hud">' +
            '<div class="s5-me"><img id="s6-me-img" alt=""><div><div class="s5-me-name" id="s6-me-name"></div>' +
              '<div class="s5-me-hp">❤ <span id="s6-hp"></span> / <span id="s6-hpmax"></span></div><div class="s5-bar"><div id="s6-hpfill"></div></div></div></div>' +
            '<div class="s6-prog"><b id="s6-lvl"></b><span id="s6-count"></span></div>' +
            '<div class="s6-foebox"><div class="s6-foe-name" id="s6-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="s6-foefill"></div></div><b id="s6-foehp"></b></div></div>' +
          '</div>' +
          '<button class="s5-potion" id="s6-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="s6-potion-n">0</b></button>' +
          '<div id="s6-sky"></div>' +
          '<div id="s6-hero"><img id="s6-hero-img" alt=""></div>' +
          '<div id="s6-foe"><img id="s6-foe-img" alt=""></div>' +
          '<div id="s6-beams"></div>' +
          '<div class="s6-bottom">' +
            '<button class="s6-say" id="s6-say" type="button" aria-label="再聽一次">🔊</button>' +
            '<img class="s6-pic" id="s6-pic" alt="">' +
            '<div class="s6-target"><div id="s6-word" class="s6-word"></div><div id="s6-slots" class="s6-slots"></div></div>' +
            '<button class="s6-hint" id="s6-hint" type="button" aria-label="提示">💡<small>提示</small></button>' +
          '</div>' +
          '<button class="s5-back" id="s6-back" type="button">← 回地圖</button>' +
          '<div id="s6-msg"></div>' +
          '<div id="s6-big"></div>' +
          '<div id="s6-fx"></div>' +
        '</div>' +
        '<div id="s6-result" class="s5-overlay"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s6-stage');
    $('s6-back1').addEventListener('click', function () { tap(); close(); if (window.BraveSky) window.BraveSky.open(); });
    $('s6-next').addEventListener('click', function () { tap(); if (Prog.allDone() && window.BraveSky3) { close(); window.BraveSky3.open(); } else toast(Prog.allDone() ? '天空之島第三層還在準備中，敬請期待！' : '還差第 ' + LEVELS.filter(function (l) { return !Prog.isCleared(l.n); }).map(function (l) { return l.n; }).join('、') + ' 關，全部完成就能去第三層！'); });
    $('s6-back').addEventListener('click', function () { tap(); showMap(); });
    $('s6-say').addEventListener('click', function () { if (S && S.w) { SH().Stats.replay(S.w.key); say(); } });
    $('s6-hint').addEventListener('click', hint);
    $('s6-potion').addEventListener('click', drinkPotion);
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (!stage) return; stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function screen(id) { ['s6-map', 's6-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s6-result').className = 's5-overlay'; }

  /* ---------- 地圖 ---------- */
  function showMap() {
    stop(); S = null; screen('s6-map');
    var box = $('s6-nodes'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's6-node';
      var lock = isLocked(l.n), done = Prog.isCleared(l.n);
      b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.classList.add(lock ? 's6-locked' : done ? 's6-done' : 's6-open');
      b.innerHTML = '<span class="s6-tag">' + (lock ? '🔒 未開放' : done ? '⭐ 完成' : '可挑戰') + '</span>';
      b.setAttribute('aria-label', '第' + l.n + '關 ' + (lock ? '未開放' : done ? '已完成' : '可挑戰'));
      b.addEventListener('click', function () {
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關，才能挑戰第 ' + l.n + ' 關喔！' : '先完成天空之島第一層，第二層才會開放喔！'); return; }
        tap(); begin(l);
      });
      box.appendChild(b);
    });
    if (window.BraveSkyChest) window.BraveSkyChest.render(box, 2); // 地圖寶箱 ×1
    var n = LEVELS.filter(function (l) { return Prog.isCleared(l.n); }).length;
    $('s6-tip').textContent = '第二層進度 ' + n + ' / 7　拼出單字打倒怪獸！';
    $('s6-next').classList.toggle('s6-show', n === 7); $('s6-next').querySelector('span').textContent = n === 7 && window.BraveSky3 ? '第三層 ➜' : '未開放';
    var cur = box.querySelector('.s6-open') || (n === 7 && window.BraveSky3 && $('s6-next')) || box.querySelector('.s6-node');
    setTimeout(function () { try { cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 關卡 ---------- */
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(), H = SH().HP;
    if (H.get(STAGE).hp <= 0) H.restart(STAGE);
    var foe = window.BraveSky.foeFor(2, l.n); // 每層 3 隻新怪獸（第 1／3／5／7 關），其他關舊怪獸隨機
    S = { l: l, foe: foe, foeMax: l.hp, foeHp: l.hp, list: pickWords(l), wi: 0, w: null, idx: 0, err: false, results: {}, blocks: [], busy: true, caught: false, spawnT: 0, last: 0, wrongs: 0, done: 0 };
    screen('s6-play');
    var seen = {}; for (var k in s.seen) seen[k] = s.seen[k]; seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    $('s6-me-img').src = img('/game/' + s.lead + '.png'); $('s6-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('s6-hero-img').src = img('/game/' + s.lead + '.png'); $('s6-hero').className = '';
    $('s6-foe-img').src = img('/game/' + foe + '.png'); $('s6-foe-name').textContent = '野生 ' + a.kt[foe].n;
    $('s6-foe').className = 's6-enter';
    $('s6-lvl').textContent = '第 ' + l.n + ' 關';
    $('s6-sky').innerHTML = ''; $('s6-beams').innerHTML = ''; $('s6-big').className = '';
    updateHp(); updateFoe(); updateCount();
    msg('野生 ' + a.kt[foe].n + ' 出現了！拼出 ' + l.words + ' 個單字打倒牠！');
    SH().sfx('bad');
    var me = S;
    wait(1500).then(function () { if (me === S) nextWord(); });
  }
  function updateCount() {
    var h = ''; for (var i = 0; i < S.l.words; i++) h += '<i class="' + (i < S.done ? 's6-ok' : i === S.done ? 's6-now' : '') + '">★</i>';
    $('s6-count').innerHTML = '單字 ' + S.done + ' / ' + S.l.words + ' ' + h;
  }
  function updateFoe() { $('s6-foefill').style.width = (100 * S.foeHp / S.foeMax) + '%'; $('s6-foehp').textContent = Math.max(0, S.foeHp) + ' / ' + S.foeMax; }
  function updateHp() {
    var h = SH().HP.get(STAGE); $('s6-hp').textContent = h.hp; $('s6-hpmax').textContent = h.max;
    var f = $('s6-hpfill'), r = h.hp / h.max; f.style.width = (100 * r) + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    var pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('s6-potion');
    $('s6-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && h.hp <= h.max * 0.4);
  }
  function msg(t, bad) { var m = $('s6-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's6-show' + (bad ? ' s6-bad' : ''); }

  function nextWord() {
    if (S.wi >= S.list.length) S.list = S.list.concat(pickWords(S.l)); // 題庫不夠時才重新抽
    S.w = S.list[S.wi++]; S.idx = 0; S.err = false;
    var w = S.w, up = w.key.toUpperCase();
    $('s6-pic').src = img(w.img);
    $('s6-word').innerHTML = up.split('').map(function (c) { return '<b>' + c + '</b>'; }).join('');
    $('s6-slots').innerHTML = up.split('').map(function () { return '<i></i>'; }).join('');
    $('s6-big').className = '';
    markSlots();
    S.busy = false; S.last = 0; S.spawnT = 0;
    say();
    loop();
  }
  function need() { return S.w.key.toUpperCase().charAt(S.idx); }
  function markSlots() {
    var sl = $('s6-slots').children, wd = $('s6-word').children, up = S.w.key.toUpperCase();
    for (var i = 0; i < sl.length; i++) {
      sl[i].textContent = i < S.idx ? up.charAt(i) : '';
      sl[i].className = i < S.idx ? 's6-fill' : i === S.idx ? 's6-cur' : '';
      wd[i].className = i < S.idx ? 's6-got' : i === S.idx ? 's6-cur' : '';
    }
  }

  /* ---------- 字母方塊：從天空掉落（確保畫面上一定有下一個需要的字母） ---------- */
  var SKY = { x0: 400, x1: 1200, top: 150, bottom: 640, size: 96 };
  function loop() {
    cancelAnimationFrame(raf);
    var me = S;
    function f(t) {
      if (me !== S || !S || S.busy || !isOpen) return;
      if (!S.last) S.last = t;
      var dt = Math.min(0.12, (t - S.last) / 1000); S.last = t;
      S.spawnT -= dt;
      if (S.spawnT <= 0 && S.blocks.length < S.l.max) { spawn(); S.spawnT = 1.1 + Math.random() * 0.6; }
      S.blocks.slice().forEach(function (b) {
        b.y += S.l.speed * b.v * dt;
        b.el.style.transform = 'translate3d(' + b.x.toFixed(0) + 'px,' + b.y.toFixed(0) + 'px,0)';
        if (b.y > SKY.bottom) remove(b, 's6-fade');
      });
      raf = requestAnimationFrame(f);
    }
    raf = requestAnimationFrame(f);
  }
  function spawn() {
    var nd = need(), hasNeed = S.blocks.some(function (b) { return b.ch === nd && b.y < SKY.bottom - 180; });
    var ch = !hasNeed || Math.random() < 0.3 ? nd : rnd(ABC.split('').filter(function (c) { return c !== nd; }));
    // 找一個不和其他方塊擠在一起的位置
    var x = 0, tries = 0;
    do { x = SKY.x0 + Math.random() * (SKY.x1 - SKY.x0 - SKY.size); tries++; }
    while (tries < 12 && S.blocks.some(function (b) { return Math.abs(b.x - x) < SKY.size + 16 && b.y < SKY.top + 160; }));
    var col = rnd(COLORS), el = document.createElement('button');
    el.type = 'button'; el.className = 's6-block'; el.setAttribute('aria-label', '字母 ' + ch);
    el.style.setProperty('--c1', col[0]); el.style.setProperty('--c2', col[1]);
    el.innerHTML = '<span>' + ch + '</span>';
    var b = { el: el, ch: ch, x: x, y: SKY.top - 40, v: 0.85 + Math.random() * 0.3 };
    el.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)';
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); shoot(b); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); shoot(b); } });
    $('s6-sky').appendChild(el); S.blocks.push(b);
  }
  function remove(b, cls) {
    var i = S.blocks.indexOf(b); if (i >= 0) S.blocks.splice(i, 1);
    b.dead = true; b.el.classList.add(cls || 's6-fade'); b.el.disabled = true;
    setTimeout(function () { b.el.remove(); }, 450);
  }
  function clearBlocks() { S.blocks.slice().forEach(function (b) { remove(b, 's6-fade'); }); }

  /* ---------- 射擊 ---------- */
  function shoot(b) {
    if (!S || S.busy || b.dead) return;
    var me = S;
    SH().sfxUnlock();
    beam(b); laser(b.ch === need());
    $('s6-hero').className = ''; void $('s6-hero').offsetWidth; $('s6-hero').className = 's6-shoot';
    if (b.ch === need()) {
      SH().sfx('ok'); remove(b, 's6-pop');
      S.idx++; markSlots();
      if (S.idx >= S.w.key.length) return wordDone();
    } else {
      // 射錯：不增加進度、不扣光進度，只給提示並扣一點點體力
      S.err = true; S.wrongs++;
      SH().sfx('bad'); b.el.classList.remove('s6-no'); void b.el.offsetWidth; b.el.classList.add('s6-no');
      var hit = SH().HP.damage(STAGE, WRONG_HP); updateHp();
      floatText('-' + hit.dealt, $('s6-hero'), true);
      msg('不是 ' + b.ch + ' 喔！要找「' + need() + '」', true);
      var w = $('s6-word').children[S.idx]; if (w) { w.classList.remove('s6-flash'); void w.offsetWidth; w.classList.add('s6-flash'); }
      if (hit.hp <= 0) { S.busy = true; cancelAnimationFrame(raf); wait(800).then(function () { if (me === S) rest(); }); }
    }
  }
  // 雷射音效：用 WebAudio 即時合成（不需要額外音檔），音高由高往低快速滑落
  var actx = null;
  function laser(hit) {
    var ap = A(); if (ap && ap.muted && ap.muted()) return; // 遊戲靜音時雷射也要靜音
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      o.frequency.setValueAtTime(hit ? 1500 : 900, t); o.frequency.exponentialRampToValueAtTime(hit ? 280 : 200, t + 0.22);
      o2.frequency.setValueAtTime(hit ? 2200 : 1300, t); o2.frequency.exponentialRampToValueAtTime(hit ? 420 : 300, t + 0.22);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g); o2.connect(g); g.connect(actx.destination);
      o.start(t); o2.start(t); o.stop(t + 0.28); o2.stop(t + 0.28);
    } catch (e) {}
  }
  function beam(b) {
    var hx = 280, hy = 560, tx = b.x + SKY.size / 2, ty = b.y + SKY.size / 2;
    var d = Math.hypot(tx - hx, ty - hy), ang = Math.atan2(ty - hy, tx - hx) * 180 / Math.PI;
    var el = document.createElement('div'); el.className = 's6-beam';
    el.style.left = hx + 'px'; el.style.top = hy + 'px'; el.style.width = d + 'px'; el.style.transform = 'rotate(' + ang + 'deg)';
    $('s6-beams').appendChild(el); setTimeout(function () { el.remove(); }, 380);
  }
  function hint() {
    if (!S || S.busy || !S.w) return;
    tap(); SH().Stats.hint(S.w.key);
    var nd = need(), b = S.blocks.filter(function (x) { return x.ch === nd; })[0];
    if (!b) { spawn(); b = S.blocks[S.blocks.length - 1]; b.ch !== nd && (b = null); }
    S.blocks.forEach(function (x) { x.el.classList.remove('s6-glow'); });
    if (b) { b.el.classList.add('s6-glow'); try { b.el.focus(); } catch (e) {} }
    msg('找找看發光的「' + nd + '」！');
    say();
  }

  /* ---------- 拼完一個單字＝攻擊一次 ---------- */
  function wordDone() {
    var sh = SH(), a = A(), me = S, w = S.w;
    S.busy = true; cancelAnimationFrame(raf); clearBlocks();
    sh.Stats.answer(w.key, !S.err, 'stage6');
    S.results[w.key] = S.err ? 'retry' : 'first';
    S.done++; updateCount();
    var big = $('s6-big'); big.innerHTML = '<img src="' + img(w.img) + '" alt=""><b>' + w.key.toUpperCase() + '</b>';
    big.className = ''; void big.offsetWidth; big.className = 's6-show';
    sh.sfx('win'); say(); // 拼完後 Lauren 再念一次完整單字
    var s = a.get(), lead = a.kt[s.lead];
    wait(1100).then(function () {
      if (me !== S) throw 0;
      $('s6-hero').className = 's6-attack'; a.attack();
      floatText(lead.s[S.done % 3 === 0 ? 1 : 0] + '！', $('s6-hero'));
      return wait(450);
    }).then(function () {
      if (me !== S) throw 0;
      sh.sfx('hit'); $('s6-foe').className = 's6-hit';
      S.foeHp = Math.max(0, S.foeHp - DMG); updateFoe();
      floatText('-' + DMG, $('s6-foe'), true);
      // 經驗：原遊戲答對 +5（每拼完一個單字算一次）
      var v = a.get(), mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 5;
      a.set(Object.assign({}, v, { correct: v.correct + 1, mons: mons }));
      return wait(900);
    }).then(function () {
      if (me !== S) throw 0;
      $('s6-hero').className = ''; $('s6-foe').className = '';
      if (S.foeHp <= 0) return win();
      $('s6-big').className = '';
      nextWord();
    }).catch(function () {});
  }

  function win() {
    var sh = SH(), me = S;
    $('s6-foe').className = 's6-down';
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
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw.sky2 = (zw.sky2 || 0) + 1;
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
    var a = A(), v = a.get(), box = $('s6-result');
    var spelled = S.list.slice(0, S.wi).map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + w.key.toUpperCase() + '</span>'; }).join('');
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">第 ' + S.l.n + ' 關完成！</div>' +
      '<div class="s5-r-t">拼出 ' + S.done + ' 個單字，打敗了野生 ' + a.kt[S.foe].n + '！</div>' +
      '<div class="s5-r-words">' + spelled + '</div>' +
      '<div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (items.length === 4 ? '　衝擊球 +1' : '') + '　射錯 ' + S.wrongs + ' 次</div>' +
      '<div class="s5-r-msg" id="s6-r-msg">' + (S.unlocked ? '🔓 第 ' + S.unlocked + ' 關開通了！' : S.l.n === 7 && Prog.allDone() ? '🎉 天空之島第二層全部完成！第三層開通了！' : '') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s6-r-map" type="button">回地圖</button>' +
      '<button class="s5-btn s5-ball" id="s6-r-ball" type="button"' + (v.balls > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">丟衝擊球捕捉 ' + a.kt[S.foe].n + '（剩 ' + v.balls + ' 顆）</button>' +
      (S.l.n < 7 ? '<button class="s5-btn s5-go" id="s6-r-next" type="button">下一關</button>' : Prog.allDone() && window.BraveSky3 ? '<button class="s5-btn s5-go" id="s6-r-sky3" type="button">第三層 ➜</button>' : '') + '</div></div>';
    box.className = 's5-overlay s5-show';
    $('s6-r-map').addEventListener('click', function () { tap(); showMap(); });
    var nb = $('s6-r-next'); if (nb) nb.addEventListener('click', function () { tap(); begin(LEVELS[S.l.n]); });
    var gb = $('s6-r-sky3'); if (gb) gb.addEventListener('click', function () { tap(); close(); window.BraveSky3.open(); });
    var bb = $('s6-r-ball'); bb.addEventListener('click', throwBall);
    setTimeout(function () { try { (!bb.disabled ? bb : nb || gb || $('s6-r-map')).focus(); } catch (e) {} }, 60);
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
    $('s6-r-ball').remove();
    var t = (first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！') + '　目前 ×' + n;
    var sc = window.BraveSky && window.BraveSky.catchScene;
    (sc ? sc(foe, a.kt[foe].n, $('s6-result')) : Promise.resolve()).then(function () { var m = $('s6-r-msg'); if (m) m.textContent = t; });
  }
  // 夥伴體力 0：回治療中心 → 換選一隻夥伴，這一關重新開始
  function rest() {
    var a = A(), s = a.get(), H = SH().HP, tired = s.lead, l = S.l;
    stop(); clearBlocks(); SH().Stats.endRound(S.results); H.restart(STAGE);
    var mine = Object.keys(s.mons).filter(function (k) { return s.mons[k] != null && a.kt[k]; });
    var pick = mine.filter(function (k) { return k !== tired; }); if (!pick.length) pick = mine;
    var box = $('s6-result');
    box.innerHTML = '<div class="s5-card-big s5-rest"><div class="s5-sign">🏥 天空治療中心</div>' +
      '<div class="s5-bed"><img src="' + img('/game/' + tired + '.png') + '" alt=""><span class="s5-zz">Z z z</span><div class="s5-blanket"></div></div>' +
      '<div class="s5-r-t">' + a.kt[tired].n + ' 累倒了，在治療中心休息</div>' +
      '<div class="s5-r-note">請選一隻夥伴，第 ' + l.n + ' 關重新開始！（體力補滿 ❤ 100）</div>' +
      '<div class="s5-pick">' + pick.map(function (k) {
        return '<button class="s5-pick-mon" type="button" data-id="' + k + '"><img src="' + img('/game/' + k + '.png') + '" alt=""><span>' + a.kt[k].n + '</span><small>Lv.' + a.Kt(s.mons[k] || 0) + '</small></button>'; }).join('') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s6-rest-map" type="button">回地圖</button></div></div>';
    box.className = 's5-overlay s5-show';
    [].forEach.call(box.querySelectorAll('.s5-pick-mon'), function (b) {
      b.addEventListener('click', function () { var v = a.get(); a.set(Object.assign({}, v, { lead: b.getAttribute('data-id') })); tap(); begin(l); });
    });
    $('s6-rest-map').addEventListener('click', function () { tap(); showMap(); });
    setTimeout(function () { try { box.querySelector('button').focus(); } catch (e) {} }, 60);
  }

  /* ---------- 其他 ---------- */
  function drinkPotion() {
    var sh = SH(), h = sh.HP.get(STAGE);
    if (!S || h.hp <= 0) return; // 已經累倒要去治療中心了：不要浪費藥水
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin'); floatText('+' + Math.min(100, h.max - h.hp), $('s6-hero')); updateHp();
  }
  function floatText(t, el, bad) {
    var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t;
    f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop + 10) + 'px';
    $("s6-fx").appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }
  var voiceMissing = {};
  function say() {
    if (!S || !S.w) return Promise.resolve(false);
    var src = WORD_AUDIO + S.w.key + '.mp3', V = SH().Voice, btn = $('s6-say');
    if (voiceMissing[src]) { btn.classList.add('s5-mute'); return Promise.resolve(false); }
    return V.play(src).then(function (ok) { if (V.failed[src] === 'missing') { voiceMissing[src] = 1; btn.classList.add('s5-mute'); } return ok; });
  }
  function stop() { cancelAnimationFrame(raf); var s = SH(); if (s) s.Voice.stop(); }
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
  // 電視遙控器 / 鍵盤：左右鍵在掉落的方塊之間移動，確認鍵射擊
  function onKey(e) {
    if (!isOpen || window.BraveSky.popupKey(e)) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if ($('s6-play').classList.contains('s5-on')) showMap(); else close(); return; }
    if (!/Arrow/.test(k)) return;
    e.preventDefault(); e.stopPropagation();
    var t = document.activeElement, list;
    if ($('s6-result').classList.contains('s5-show')) list = [].slice.call($('s6-result').querySelectorAll('button:not(:disabled)'));
    else if ($('s6-play').classList.contains('s5-on')) list = S ? S.blocks.slice().sort(function (a, b) { return a.x - b.x; }).map(function (b) { return b.el; }) : [];
    else list = window.BraveSky.mapButtons($('s6-map'), $('s6-nodes'));
    if (!list.length) return;
    var i = list.indexOf(t), n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
    try { n.focus(); } catch (er) {}
  }

  function open() {
    var a = A(); if (!a || !a.get() || !SH()) return;
    if (!worldOpen()) { SH().sfx('bad'); toast('先完成天空之島第一層的七個關卡，第二層才會開放喔！'); return; }
    if (window.BraveSky && window.BraveSky.close) window.BraveSky.close();
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s6-open'); fit(); showMap();
  }
  function close() { stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); if (root) root.classList.remove('s6-open'); }

  window.BraveSky2 = { laser: laser, colors: COLORS, abc: ABC, open: open, close: close, levels: LEVELS, _words: function () { return wordList(); }, _state: function () { return S; }, _prog: Prog,
    _shoot: function (ch) { if (!S) return false; var b = S.blocks.filter(function (x) { return x.ch === ch && !x.dead; })[0]; if (!b) return false; shoot(b); return true; },
    _need: function () { return S && S.w && !S.busy ? need() : null; },
    _spawn: function (ch) { if (!S) return; spawn(); var b = S.blocks[S.blocks.length - 1]; if (ch && b.ch !== ch) { b.ch = ch; b.el.querySelector('span').textContent = ch; } } };

  function route() {
    if (!/^#sky2$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky2') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(open, 400); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
