/* 勇者大冒險 天空之島第四層「星空雲海」（測試版）
 * 第 1～6 關：與第四階段相同的題型「Find the ___」— 聽 Lauren 唸單字，射擊畫著正確物品的氣球
 *   射中正確 → 氣球破掉、夥伴攻擊怪獸；射錯 → 氣球破掉、怪獸反擊（夥伴扣體力），再聽一次
 *   怪獸 HP 0 → 沿用前幾層的勝利流程（獎勵、衝擊球捕捉、解鎖下一關）；夥伴 HP 0 → 天空治療中心
 * 第 7 關（魔王關）：大魔王「天空龍」，血量很高；氣球改成四顆水晶（藍、紫、綠、橘）
 *   射中正確 → 水晶碎裂、天空龍扣血；射錯 → 水晶碎裂、天空龍反擊，再聽一次
 *   打倒天空龍（第一次）→ 三個寶箱抽一個
 * 單字與音檔：沿用第四階段（森林）「Find the ___」的單字、圖片與 Lauren 音檔 audio/lauren/find_*.mp3
 * 存檔：關卡進度 bpmf-sky4-v1；HP 用 BraveHP(8)；學習紀錄沿用 bpmf-wordstats-v1（src: stage8）
 * 不修改原存檔結構，只用原遊戲已有的欄位（金幣、經驗、食物、衝擊球、怪獸）；紅色藥水存在 bpmf-hp-v1.items
 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; };
  var A = function () { return window.__braveApi; };
  var DIR = 'stage8/img/';
  var AUD = 'audio/sky4/';
  var PROG_KEY = 'bpmf-sky4-v1';
  var STAGE = 8;
  var DMG = 50;            // 每答對一題，夥伴攻擊 50
  var FOE_HIT = 10;        // 答錯，怪獸反擊 10（與前幾層相同）
  var BOSS_HIT = 15;       // 答錯，天空龍反擊 15
  var CHOICES = 4;         // 每題 4 個選項（4 顆氣球／4 顆水晶）
  var CRYSTALS = ['blue', 'purple', 'green', 'orange'];
  var BALLOON = ['#ff6b81', '#ffb52e', '#4fc3ff', '#7ad36a', '#b38cff'];
  var BOSS = { id: 'sky_dragon', name: '天空龍', img: DIR + 'sky_dragon.png' };

  var LEVELS = [
    { n: 1, hp: 150, foe: 'magnetic_mole' },
    { n: 2, hp: 150, foe: 'frost_ram' },
    { n: 3, hp: 200, foe: 'mist_bat' },
    { n: 4, hp: 200, foe: 'molten_salamander' },
    { n: 5, hp: 250, foe: 'vine_spider' },
    { n: 6, hp: 250, foe: 'horndino' },
    { n: 7, hp: 800, boss: true }
  ];
  LEVELS.forEach(function (l) { l.hits = Math.ceil(l.hp / DMG); });
  // 地圖上七個星星（1600×900，對應地圖圖片）
  var NODES = [[253, 645], [394, 420], [589, 618], [711, 330], [860, 508], [1207, 548], [1446, 355]];
  // 三個寶箱的禮物（打倒天空龍後抽一個）
  var PRIZES = [
    { id: 'gold_balls', gold: 200, balls: 3, potions: 0, text: '200 金幣 ＋ 3 顆衝擊球' },
    { id: 'potions_balls', gold: 0, balls: 3, potions: 5, text: '5 瓶紅色藥水 ＋ 3 顆衝擊球' },
    { id: 'gold1000', gold: 1000, balls: 0, potions: 0, text: '1000 金幣' }
  ];

  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; return d; },
    save: function (d) { try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    allDone: function () { var d = Prog.load(); return LEVELS.every(function (l) { return d.cleared[l.n]; }); },
    drawn: function () { return Prog.load().draw || null; },
    setDraw: function (p) { var d = Prog.load(); d.draw = { prize: p, at: Date.now() }; Prog.save(d); }
  };
  function worldOpen() { var k = window.BraveSky3; return !!(k && k._prog && k._prog.allDone()) || !!window.BRAVE_PREVIEW_ROUTE || /^#sky4$/i.test(location.hash); }
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function wait(ms) { return SH().wait(ms); }

  /* ---------- 單字：第四階段的單字＋「Find the ___」Lauren 音檔 ---------- */
  function wordList() { return SH().words().filter(function (w) { return w.img && w.audio; }); }
  function pickTarget(avoid) {
    var all = wordList(), sh = SH().shuffle;
    var fresh = all.filter(function (w) { return avoid.indexOf(w.key) < 0; }); if (!fresh.length) fresh = all;
    var pool = SH().Stats.pool();
    var weak = fresh.filter(function (w) { return pool.indexOf(w.key) >= 0; });
    // 錯題池裡的單字有三分之一機率優先出現
    return (weak.length && Math.random() < 0.34 ? sh(weak) : sh(fresh))[0];
  }
  function pickChoices(t) {
    var others = SH().shuffle(wordList().filter(function (w) { return w.key !== t.key; })).slice(0, CHOICES - 1);
    return SH().shuffle(others.concat([t]));
  }

  /* ---------- 畫面 ---------- */
  var root, stage, S = null, isOpen = false;
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'],
    ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  // 地圖寶箱放的位置在 skychest.js（第 4 層）
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's8';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島第四層：星空雲海');
    root.innerHTML =
      '<div id="s8-stage">' +
        '<div id="s8-map" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky4-map.jpg" alt="">' +
          '<button class="s8-back1" id="s8-back1" type="button" aria-label="回第三層">⬅ 第三層</button>' +
          '<div class="s8-mapdragon" aria-hidden="true"><img src="' + BOSS.img + '" alt=""></div>' +
          '<button class="s8-next" id="s8-next" type="button" aria-label="宇宙世界"><span>未開放</span></button>' +
          '<div id="s8-nodes"></div>' +
          '<div class="s8-tip" id="s8-tip"></div>' +
          '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) {
            return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="s8-play" class="s5-screen">' +
          '<img class="s5-bg s5-blur" src="' + DIR + 'sky4-map.jpg" alt="">' +
          '<div class="s8-hud">' +
            '<div class="s5-me"><img id="s8-me-img" alt=""><div><div class="s5-me-name" id="s8-me-name"></div>' +
              '<div class="s5-me-hp">❤ <span id="s8-hp"></span> / <span id="s8-hpmax"></span></div><div class="s5-bar"><div id="s8-hpfill"></div></div></div></div>' +
            '<div class="s8-prog"><b id="s8-lvl"></b><span id="s8-count"></span></div>' +
            '<div class="s8-foebox"><div class="s8-foe-name" id="s8-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="s8-foefill"></div></div><b id="s8-foehp"></b></div></div>' +
          '</div>' +
          '<button class="s5-potion" id="s8-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.png" alt=""><b id="s8-potion-n">0</b></button>' +
          '<div class="s8-q" id="s8-q"><button class="s8-say" id="s8-say" type="button" aria-label="再聽一次">🔊</button><span>Find the <b id="s8-word">?</b></span></div>' +
          '<div id="s8-hero"><img id="s8-hero-img" alt=""></div>' +
          '<div id="s8-foe"><img id="s8-foe-img" alt=""></div>' +
          '<div id="s8-targets" role="group" aria-label="選擇正確的圖片"></div>' +
          '<button class="s5-back" id="s8-back" type="button">← 回地圖</button>' +
          '<div id="s8-msg"></div>' +
          '<div id="s8-fx"></div>' +
        '</div>' +
        '<div id="s8-intro" aria-live="polite"><img src="' + BOSS.img + '" alt=""><div class="s8-bubble">我是天空龍！<br>來搶我的爆米花！</div><button class="s8-skip" id="s8-skip" type="button">開始戰鬥 ⚔️</button></div>' +
        '<div id="s8-result" class="s5-overlay"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s8-stage');
    $('s8-back1').addEventListener('click', function () { tap(); close(); if (window.BraveSky3) window.BraveSky3.open(); });
    $('s8-next').addEventListener('click', function () { tap(); toast(Prog.allDone() ? '宇宙世界還在準備中，敬請期待！' : '先打倒第 7 關的大魔王天空龍，才能進入宇宙世界喔！'); });
    $('s8-back').addEventListener('click', function () { tap(); showMap(); });
    $('s8-potion').addEventListener('click', drinkPotion);
    $('s8-say').addEventListener('click', function () { if (S && S.q) { SH().sfxUnlock(); say(S.q.t); } });
    $('s8-skip').addEventListener('click', function () { if (S && S.introDone) S.introDone(); });
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (!stage) return; stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function screen(id) { ['s8-map', 's8-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s8-result').className = 's5-overlay'; $('s8-intro').className = ''; }

  /* ---------- 地圖 ---------- */
  function showMap() {
    stop(); S = null; screen('s8-map');
    var box = $('s8-nodes'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's8-node' + (l.boss ? ' s8-bossnode' : '');
      var lock = isLocked(l.n), done = Prog.isCleared(l.n);
      b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.classList.add(lock ? 's8-locked' : done ? 's8-done' : 's8-open');
      var tag = l.boss ? (lock ? '🔒 魔王關' : done ? '⭐ 打倒天空龍' : '👑 魔王關') : (lock ? '🔒 未開放' : done ? '⭐ 完成' : '可挑戰');
      b.innerHTML = '<span class="s8-tag">' + tag + '</span>';
      b.setAttribute('aria-label', '第' + l.n + '關' + (l.boss ? ' 魔王關' : '') + ' ' + (lock ? '未開放' : done ? '已完成' : '可挑戰'));
      b.addEventListener('click', function () {
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關，才能挑戰第 ' + l.n + ' 關喔！' : '先完成天空之島第三層，第四層才會開放喔！'); return; }
        tap(); gated(l);
      });
      box.appendChild(b);
    });
    if (window.BraveSkyChest) window.BraveSkyChest.render(box, 4); // 地圖寶箱 ×2
    var n = LEVELS.filter(function (l) { return Prog.isCleared(l.n); }).length;
    $('s8-tip').textContent = '第四層進度 ' + n + ' / 7　聽英文，射中正確的圖片！';
    $('s8-next').classList.toggle('s8-show', n === 7);
    var cur = box.querySelector('.s8-open') || box.querySelector('.s8-node');
    setTimeout(function () { try { cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 關卡 ---------- */
  // 進入關卡前先看一張單字魔法卡（隨機輪替；看完按 Go 才開始）
  function gated(l) { var wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }
  // 關卡戰鬥：整個戰鬥型態與介面沿用森林第四階段（BraveStage4.battle），背景用第四層地圖並刷淡
  function begin(l) {
    var a = A(), H = SH().HP;
    if (H.get(STAGE).hp <= 0) H.restart(STAGE);
    var foe = l.boss ? BOSS.id : (a.kt[l.foe] ? l.foe : 'fox');
    S = { l: l, boss: !!l.boss, foe: foe, busy: true, results: {}, targets: [] };
    var me = S;
    if (S.boss) bossIntro().then(function () { if (me === S) fight(l); });
    else fight(l);
  }
  function fight(l) {
    var me = S, a = A();
    window.BraveStage4.battle({
      stage: STAGE, foe: S.foe, src: 'stage8', zone: 'sky4',
      foeImg: S.boss ? BOSS.img : null, foeName: S.boss ? '👑 大魔王 ' + BOSS.name : null, foeType: S.boss ? '魔王' : null,
      foeHp: l.hp, questions: Math.ceil(l.hp / DMG), bg: 'stage8/img/sky4-map.jpg',
      label: S.boss ? '第四層・魔王關' : '第四層 第 ' + l.n + ' 關',
      hit: S.boss ? BOSS_HIT : FOE_HIT, noCatch: !!S.boss,
      crystals: S.boss ? CRYSTALS.map(function (c) { return 'stage8/img/crystal_' + c + '.png'; }) : null,
      againLabel: l.n < 7 ? (l.n === 6 ? '挑戰魔王 👑' : '下一關 ➜') : '再挑戰一次',
      onWin: function (st, show) {
        S.results = st.results;
        var first = !Prog.isCleared(l.n);
        Prog.clear(l.n);
        var unlocked = first && l.n < 7 ? l.n + 1 : null;
        var info = { msg: unlocked ? '🔓 第四層第 ' + unlocked + ' 關開通了！' : l.boss ? '🎉 天空之島第四層全部完成！' : '' };
        if (!(l.boss && !Prog.drawn())) return info;
        // 第一次打倒天空龍：三個寶箱抽一個
        show(false); open2();
        return chestDraw().then(function (p) { $('s8-result').className = 's5-overlay'; show(true); info.note = '🎁 寶箱禮物：' + p.text; return info; });
      },
      onAgain: function () { if (l.n < 7) gated(LEVELS[l.n]); else gated(l); },
      onMap: function () { keyQuiet = Date.now() + 400; open2(); showMap(); }
    });
  }
  // 戰鬥回來時確保第四層畫面是開著的
  function open2() { build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s8-open'); fit(); }
  // 魔王登場：天空龍很大隻出現，說「我是天空龍！來搶我的爆米花！」
  function bossIntro() {
    var me = S, ov = $('s8-intro');
    ov.className = 's8-show';
    SH().sfx('bad');
    return new Promise(function (res) {
      var done = false;
      function end() { if (done) return; done = true; S && (S.introDone = null); ov.className = 's8-show s8-leave'; setTimeout(function () { if (me === S) ov.className = ''; res(); }, 500); }
      S.introDone = function () { tap(); SH().Voice.stop(); end(); };
      wait(500).then(function () {
        if (me !== S) return end();
        var p = SH().Voice.play(AUD + 'dragon_intro_zh.mp3');
        var t = setTimeout(end, 9000); // 保險：音檔有問題也會開始戰鬥
        (p && p.then ? p : Promise.resolve()).then(function () { return wait(700); }).then(function () { clearTimeout(t); if (me === S) end(); }, function () { clearTimeout(t); end(); });
      });
      setTimeout(function () { try { $('s8-skip').focus(); } catch (e) {} }, 80);
    });
  }
  function updateCount() {
    var h = '', n = S.l.hits, max = S.boss ? 0 : n;
    for (var i = 0; i < max; i++) h += '<i class="' + (i < S.hits ? 's8-ok' : i === S.hits ? 's8-now' : '') + '">★</i>';
    $('s8-count').innerHTML = (S.boss ? '命中 ' + S.hits + ' / ' + n : '答對 ' + S.hits + ' / ' + n + ' ' + h);
  }
  function updateFoe() { $('s8-foefill').style.width = (100 * S.foeHp / S.foeMax) + '%'; $('s8-foehp').textContent = Math.max(0, S.foeHp) + ' / ' + S.foeMax; }
  function updateHp() {
    var h = SH().HP.get(STAGE); $('s8-hp').textContent = h.hp; $('s8-hpmax').textContent = h.max;
    var f = $('s8-hpfill'), r = h.hp / h.max; f.style.width = (100 * r) + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    var pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('s8-potion');
    $('s8-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && h.hp <= h.max * 0.4);
  }
  function msg(t, bad) { var m = $('s8-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's8-show' + (bad ? ' s8-bad' : ''); }

  /* ---------- 出題：4 顆氣球／水晶，各一個物品圖片；播放「Find the ___」 ---------- */
  // 位置（1600×900）：英雄與怪獸中間
  var SLOTS = [[560, 440], [800, 400], [1040, 440], [800, 650]];
  var SLOTS4 = [[520, 470], [740, 400], [960, 470], [740, 660]];
  // 出題時把英文單字的字母一個一個顯示出來，加強印象（與森林第四階段相同）
  function showWord(w) {
    var el = $('s8-word'); if (!el) return;
    el.innerHTML = String(w.en || w.key).split('').map(function (ch, i) {
      return ch === ' ' ? '<i class="s8-sp"> </i>' : '<i style="animation-delay:' + (0.3 + i * 0.12).toFixed(2) + 's">' + ch + '</i>';
    }).join('');
  }
  function ask() {
    if (!S) return;
    var t = pickTarget(S.recent);
    S.recent = S.recent.concat([t.key]).slice(-6);
    S.q = { t: t, first: true, list: pickChoices(t) };
    showWord(t); $('s8-q').classList.remove('s8-solved');
    var box = $('s8-targets'); box.innerHTML = '';
    var slots = S.boss ? SLOTS4 : SLOTS;
    var cols = SH().shuffle(S.boss ? CRYSTALS.slice() : BALLOON.slice());
    S.targets = S.q.list.map(function (w, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = S.boss ? 's8-crystal s8-c-' + cols[i] : 's8-balloon';
      b.style.left = slots[i][0] + 'px'; b.style.top = slots[i][1] + 'px';
      b.style.setProperty('--d', (i * 0.37).toFixed(2) + 's');
      if (!S.boss) b.style.setProperty('--bc', cols[i]);
      b.setAttribute('aria-label', '選項 ' + (i + 1));
      b.innerHTML = S.boss
        ? '<span class="s8-bob"><img class="s8-gem" src="' + DIR + 'crystal_' + cols[i] + '.png" alt=""><span class="s8-item"><img src="' + img(w.img) + '" alt=""></span></span>'
        : '<span class="s8-bob"><span class="s8-ball"><span class="s8-item"><img src="' + img(w.img) + '" alt=""></span></span><i class="s8-knot"></i><i class="s8-string"></i></span>';
      var o = { el: b, w: w, gone: false };
      b.addEventListener('click', function () { shoot(o); });
      box.appendChild(b);
      return o;
    });
    S.busy = false;
    say(t);
    setTimeout(function () { try { S.targets[0].el.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 射擊 ---------- */
  function shoot(o) {
    if (!S || S.busy || o.gone) return;
    SH().sfxUnlock();
    S.busy = true;
    var me = S, ok = o.w.key === S.q.t.key;
    $('s8-hero').className = 's8-shoot';
    bolt(o.el);
    wait(380).then(function () {
      if (me !== S) return;
      o.gone = true; breakTarget(o.el);
      if (ok) right(o); else wrong(o);
    });
  }
  function center(el) { return [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2]; }
  function bolt(el) {
    var h = $('s8-hero'), x0 = h.offsetLeft + 150, y0 = h.offsetTop + 90, c = center(el);
    var dx = c[0] - x0, dy = c[1] - y0, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var b = document.createElement('div'); b.className = 's8-bolt' + (S && S.boss ? ' s8-bolt-boss' : '');
    b.style.left = x0 + 'px'; b.style.top = y0 + 'px'; b.style.width = len + 'px'; b.style.transform = 'rotate(' + ang + 'deg)';
    $('s8-fx').appendChild(b); setTimeout(function () { b.remove(); }, 450);
    try { SH().sfx('tap'); } catch (e) {}
  }
  function breakTarget(el) {
    var c = center(el), fx = $('s8-fx');
    el.classList.add('s8-gone');
    var crystal = el.classList.contains('s8-crystal'), n = crystal ? 8 : 6;
    var col = crystal ? getComputedStyle(el).getPropertyValue('--cc') : el.style.getPropertyValue('--bc');
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'); p.className = crystal ? 's8-shard' : 's8-bit';
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = 110 + Math.random() * 70;
      p.style.left = c[0] + 'px'; p.style.top = c[1] + 'px';
      p.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px'); p.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
      p.style.setProperty('--rot', Math.round(Math.random() * 360) + 'deg');
      if (col) p.style.background = col.trim();
      fx.appendChild(p); (function (q) { setTimeout(function () { q.remove(); }, 800); })(p);
    }
    try { SH().sfx(crystal ? 'hit' : 'tap'); } catch (e) {}
  }

  /* ---------- 答對＝夥伴攻擊 ---------- */
  function right(o) {
    var sh = SH(), a = A(), me = S, w = o.w;
    sh.Stats.answer(w.key, S.q.first, 'stage8');
    if (!S.results[w.key]) S.results[w.key] = S.q.first ? 'first' : 'retry';
    else if (!S.q.first) S.results[w.key] = 'retry';
    S.hits++; updateCount();
    $('s8-q').classList.add('s8-solved');
    sh.sfx('ok'); msg(S.q.first ? 'Great! ' + (w.en || w.key) : '答對了！' + (w.en || w.key));
    S.targets.forEach(function (t) { if (!t.gone) t.el.classList.add('s8-fade'); });
    var s = a.get(), lead = a.kt[s.lead];
    wait(350).then(function () {
      if (me !== S) throw 0;
      $('s8-hero').className = 's8-attack'; a.attack();
      floatText(lead.s[S.hits % 3 === 0 ? 1 : 0] + '！', $('s8-hero'));
      return wait(450);
    }).then(function () {
      if (me !== S) throw 0;
      sh.sfx('hit'); $('s8-foe').className = 's8-hit';
      S.foeHp = Math.max(0, S.foeHp - DMG); updateFoe();
      floatText('-' + DMG, $('s8-foe'), true);
      // 經驗：原遊戲答對 +5
      var v = a.get(), mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 5;
      a.set(Object.assign({}, v, { correct: v.correct + 1, mons: mons }));
      return wait(800);
    }).then(function () {
      if (me !== S) throw 0;
      $('s8-hero').className = ''; $('s8-foe').className = '';
      if (S.foeHp <= 0) return win();
      return wait(300).then(function () { if (me === S) ask(); });
    }).catch(function () {});
  }

  /* ---------- 答錯＝碎裂、怪獸反擊、再聽一次 ---------- */
  function wrong(o) {
    var me = S;
    S.wrongs++; S.q.first = false;
    if (S.results[S.q.t.key] !== 'first') S.results[S.q.t.key] = 'retry';
    SH().sfx('bad'); msg(S.boss ? '不是這顆水晶喔！再聽一次' : '不是這個喔！再聽一次', true);
    wait(350).then(function () {
      if (me !== S) return;
      $('s8-foe').className = 's8-strike';
      return wait(300).then(function () {
        if (me !== S) return;
        SH().sfx('hit'); $('s8-hero').className = 's8-hurt';
        var hit = SH().HP.damage(STAGE, S.boss ? BOSS_HIT : FOE_HIT); updateHp();
        floatText('-' + hit.dealt, $('s8-hero'), true);
        return wait(600).then(function () {
          if (me !== S) return;
          $('s8-foe').className = ''; $('s8-hero').className = '';
          if (hit.hp <= 0) { wait(400).then(rest); return; }
          S.busy = false;
          say(S.q.t); // 重新聽一次
          var nx = S.targets.filter(function (t) { return !t.gone; })[0]; if (nx) try { nx.el.focus(); } catch (e) {}
        });
      });
    });
  }

  function win() {
    var sh = SH(), me = S;
    $('s8-foe').className = 's8-down';
    $('s8-targets').innerHTML = '';
    sh.Stats.endRound(S.results);
    var first = !Prog.isCleared(S.l.n);
    Prog.clear(S.l.n);
    S.unlocked = first && S.l.n < 7 ? S.l.n + 1 : null;
    S.firstBoss = S.boss && !Prog.drawn();
    var rw = reward();
    sh.sfx('win'); msg(S.boss ? '打倒天空龍了！VICTORY!' : 'VICTORY!');
    wait(1400).then(function () { if (me !== S) return; if (S.firstBoss) chestDraw(); else result(rw); });
  }
  function reward() {
    var a = A(), v = a.get(), ball = (v.wins + 1) % 2 === 0;
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw.sky4 = (zw.sky4 || 0) + 1;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { zoneWins: zw, wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: mons }));
    var items = [{ kind: 'coin', n: 30 }]; if (ball) items.push({ kind: 'ball', n: 1 }); items.push({ kind: 'food', n: 1 }, { kind: 'xp', n: 15 });
    a.reward(items, '關卡完成！獲得獎勵');
    return items;
  }
  function dismissReward() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!root.contains(bs[i]) && /太棒了/.test(bs[i].textContent)) { try { bs[i].click(); } catch (e) {} }
  }
  function wordsHtml() {
    var seenW = {}, list = [];
    wordList().forEach(function (w) { if (S.results[w.key] && !seenW[w.key]) { seenW[w.key] = 1; list.push(w); } });
    return list.map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + (w.en || w.key) + '</span>'; }).join('');
  }
  function result(items) {
    dismissReward();
    var a = A(), v = a.get(), box = $('s8-result');
    var foeName = S.boss ? '大魔王 ' + BOSS.name : '野生 ' + a.kt[S.foe].n;
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">' + (S.boss ? '魔王關完成！' : '第 ' + S.l.n + ' 關完成！') + '</div>' +
      '<div class="s5-r-t">答對 ' + S.hits + ' 題，打敗了' + foeName + '！</div>' +
      '<div class="s5-r-words">' + wordsHtml() + '</div>' +
      '<div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (items && items.length === 4 ? '　衝擊球 +1' : '') + '　答錯 ' + S.wrongs + ' 次</div>' +
      (S.prizeText ? '<div class="s5-r-note s8-prizeline">🎁 寶箱禮物：' + S.prizeText + '</div>' : '') +
      '<div class="s5-r-msg" id="s8-r-msg">' + (S.unlocked ? '🔓 第 ' + S.unlocked + ' 關開通了！' : S.boss ? '🎉 天空之島第四層全部完成！' : '') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s8-r-map" type="button">回地圖</button>' +
      (S.boss ? '' : '<button class="s5-btn s5-ball" id="s8-r-ball" type="button"' + (v.balls > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">丟衝擊球捕捉 ' + a.kt[S.foe].n + '（剩 ' + v.balls + ' 顆）</button>') +
      (S.l.n < 7 ? '<button class="s5-btn s5-go" id="s8-r-next" type="button">' + (S.l.n === 6 ? '挑戰魔王 👑' : '下一關') + '</button>' : '') + '</div></div>';
    box.className = 's5-overlay s5-show';
    $('s8-r-map').addEventListener('click', function () { tap(); showMap(); });
    var nb = $('s8-r-next'); if (nb) nb.addEventListener('click', function () { tap(); gated(LEVELS[S.l.n]); });
    var bb = $('s8-r-ball'); if (bb) bb.addEventListener('click', throwBall);
    setTimeout(function () { try { (bb && !bb.disabled ? bb : nb || $('s8-r-map')).focus(); } catch (e) {} }, 60);
  }

  /* ---------- 打倒天空龍：三個寶箱抽一個（第一次打倒時） ---------- */
  function chestDraw() {
    dismissReward();
    var me = S, box = $('s8-result'), prizes = SH().shuffle(PRIZES.slice()), done;
    var out = new Promise(function (r) { done = r; });
    S.drawPrizes = prizes;
    box.innerHTML = '<div class="s5-card-big s8-draw"><div class="s5-ribbon">🎁 來抽寶箱！</div>' +
      '<div class="s5-r-t">打倒天空龍了！選一個寶箱打開吧！</div>' +
      '<div class="s8-chests">' + prizes.map(function (p, i) {
        return '<button class="s8-chest" type="button" data-i="' + i + '" aria-label="寶箱 ' + (i + 1) + '"><img src="' + img('/assets/ui/treasure/11_treasure_chest.png') + '" alt=""><span class="s8-ch-n">' + (i + 1) + '</span><span class="s8-ch-p"></span></button>';
      }).join('') + '</div>' +
      '<div class="s5-r-msg" id="s8-draw-msg"></div>' +
      '<div class="s5-row" id="s8-draw-row"></div></div>';
    box.className = 's5-overlay s5-show';
    var picked = false;
    [].forEach.call(box.querySelectorAll('.s8-chest'), function (b) {
      b.addEventListener('click', function () {
        if (picked || me !== S) return; picked = true; SH().sfxUnlock();
        var i = +b.getAttribute('data-i'), p = prizes[i];
        givePrize(p);
        b.classList.add('s8-opening'); SH().sfx('coin');
        setTimeout(function () {
          b.classList.remove('s8-opening'); b.classList.add('s8-picked');
          b.querySelector('.s8-ch-p').textContent = p.text;
          $('s8-draw-msg').textContent = '🎉 抽到了：' + p.text + '！';
          SH().sfx('win');
        }, 700);
        setTimeout(function () {
          [].forEach.call(box.querySelectorAll('.s8-chest'), function (o, j) { if (o !== b) { o.classList.add('s8-other'); o.querySelector('.s8-ch-p').textContent = prizes[j].text; } });
          $('s8-draw-row').innerHTML = '<button class="s5-btn s5-go" id="s8-draw-ok" type="button">太好了！</button>';
          $('s8-draw-ok').addEventListener('click', function () { tap(); S.prizeText = p.text; done(p); });
          try { $('s8-draw-ok').focus(); } catch (e) {}
        }, 1700);
      });
    });
    setTimeout(function () { try { box.querySelector('.s8-chest').focus(); } catch (e) {} }, 60);
    // 語音（中英文）：來抽寶箱！ Pick a treasure chest!
    var V = SH().Voice;
    V.play(AUD + 'pick_chest_zh.mp3').then(function () { if (me === S && !picked) return V.play(AUD + 'pick_chest_en.mp3'); }).catch(function () {});
    return out;
  }
  function givePrize(p) {
    var a = A(), v = a.get();
    a.set(Object.assign({}, v, { gold: v.gold + p.gold, balls: v.balls + p.balls }));
    if (p.potions && SH().HP && SH().HP.addItem) SH().HP.addItem('potion_red', p.potions);
    else if (p.potions && window.BraveHP) window.BraveHP.addItem('potion_red', p.potions);
    Prog.setDraw(p.id);
    updateHp();
  }

  function throwBall() {
    dismissReward();
    var a = A(), v = a.get();
    if (!S || S.boss || S.caught || v.balls <= 0) return;
    var foe = S.foe, first = v.mons[foe] == null;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; if (first) mons[foe] = 0;
    var seen = {}; for (var k in v.seen) seen[k] = v.seen[k]; seen[foe] = 1;
    a.set(Object.assign({}, v, { balls: v.balls - 1, mons: mons, seen: seen }));
    S.caught = true;
    if (window.__braveCatch) window.__braveCatch(foe);
    var n = (window.BraveStage4 && window.BraveStage4.catchCount(foe)) || 1;
    $('s8-r-ball').remove();
    var t = (first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！') + '　目前 ×' + n;
    var sc = window.BraveSky && window.BraveSky.catchScene;
    (sc ? sc(foe, a.kt[foe].n, $('s8-result')) : Promise.resolve()).then(function () { var m = $('s8-r-msg'); if (m) m.textContent = t; });
  }
  // 夥伴體力 0：天空治療中心 → 換選一隻夥伴，這一關重新開始（與前幾層相同）
  function rest() {
    if (!S) return;
    var a = A(), s = a.get(), H = SH().HP, tired = s.lead, l = S.l;
    stop(); SH().Stats.endRound(S.results); H.restart(STAGE);
    var mine = Object.keys(s.mons).filter(function (k) { return s.mons[k] != null && a.kt[k]; });
    var pick = mine.filter(function (k) { return k !== tired; }); if (!pick.length) pick = mine;
    var box = $('s8-result');
    box.innerHTML = '<div class="s5-card-big s5-rest"><div class="s5-sign">🏥 天空治療中心</div>' +
      '<div class="s5-bed"><img src="' + img('/game/' + tired + '.png') + '" alt=""><span class="s5-zz">Z z z</span><div class="s5-blanket"></div></div>' +
      '<div class="s5-r-t">' + a.kt[tired].n + ' 累倒了，在治療中心休息</div>' +
      '<div class="s5-r-note">請選一隻夥伴，' + (l.boss ? '魔王關' : '第 ' + l.n + ' 關') + '重新開始！（體力補滿 ❤ 100）</div>' +
      '<div class="s5-pick">' + pick.map(function (k) {
        return '<button class="s5-pick-mon" type="button" data-id="' + k + '"><img src="' + img('/game/' + k + '.png') + '" alt=""><span>' + a.kt[k].n + '</span><small>Lv.' + a.Kt(s.mons[k] || 0) + '</small></button>'; }).join('') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s8-rest-map" type="button">回地圖</button></div></div>';
    box.className = 's5-overlay s5-show';
    S.busy = true;
    [].forEach.call(box.querySelectorAll('.s5-pick-mon'), function (b) {
      b.addEventListener('click', function () { var v = a.get(); a.set(Object.assign({}, v, { lead: b.getAttribute('data-id') })); tap(); begin(l); });
    });
    $('s8-rest-map').addEventListener('click', function () { tap(); showMap(); });
    setTimeout(function () { var f = box.querySelector('button'); try { f.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 其他 ---------- */
  function drinkPotion() {
    var sh = SH(), h = sh.HP.get(STAGE);
    if (!S) return;
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin'); floatText('+' + Math.min(100, h.max - h.hp), $('s8-hero')); updateHp();
  }
  function floatText(t, el, bad) {
    var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t;
    f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop + 10) + 'px';
    $('s8-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }
  function say(w) { return SH().Voice.play(w.audio); }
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
  // 電視遙控器 / 鍵盤：方向鍵在選項間移動，確認鍵射擊
  var keyQuiet = 0;
  function onKey(e) {
    if (!isOpen || Date.now() < keyQuiet) return;
    var s4 = document.getElementById('s4'); if (s4 && s4.classList.contains('s4-open')) return; // 戰鬥畫面（第四階段樣式）自己處理按鍵
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) {
      e.preventDefault(); e.stopPropagation();
      if ($('s8-intro').classList.contains('s8-show')) return;
      if ($('s8-result').classList.contains('s5-show') && $('s8-result').querySelector('.s8-draw')) return; // 抽寶箱時不能跳過
      if ($('s8-play').classList.contains('s5-on')) showMap(); else close(); return;
    }
    if (!/Arrow/.test(k)) return;
    e.preventDefault(); e.stopPropagation();
    var t = document.activeElement, list;
    if ($('s8-result').classList.contains('s5-show')) list = [].slice.call($('s8-result').querySelectorAll('button'));
    else if ($('s8-play').classList.contains('s5-on')) list = S ? S.targets.filter(function (o) { return !o.gone; }).map(function (o) { return o.el; }).concat([$('s8-say')]) : [];
    else list = [].slice.call($('s8-nodes').querySelectorAll('button'));
    if (!list.length) return;
    var i = list.indexOf(t);
    var n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
    try { n.focus(); } catch (er) {}
  }

  function open() {
    var a = A(); if (!a || !a.get() || !SH()) return;
    if (!worldOpen()) { SH().sfx('bad'); toast('先完成天空之島第三層的七個關卡，第四層才會開放喔！'); return; }
    ['BraveSky', 'BraveSky2', 'BraveSky3'].forEach(function (k) { if (window[k] && window[k].close) window[k].close(); });
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s8-open'); fit(); showMap();
  }
  function close() { stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); if (root) root.classList.remove('s8-open'); }

  window.BraveSky4 = { open: open, close: close, levels: LEVELS, prizes: PRIZES, allDone: function () { return Prog.allDone(); }, _state: function () { return S; }, _prog: Prog,
    _begin: function (n) { begin(LEVELS[n - 1]); },
    // 測試用：在戰鬥畫面點對／錯的氣球（水晶）
    _answer: function (right) { var st = window.BraveStage4._debug.state(); if (!st || st.busy) return false; var key = st.qs[st.q].key;
      var b = [].filter.call(document.querySelectorAll('#s4-choices .s4-balloon'), function (x) { return !x.classList.contains('s4-gone') && !x.classList.contains('s4-wrong') && ((x.getAttribute('data-key') === key) === !!right); })[0];
      if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; } };

  function route() {
    if (!/^#sky4$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky4') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(open, 400); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
