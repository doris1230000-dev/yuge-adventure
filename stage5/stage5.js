/* 勇者大冒險 第五階段：天空之島 第一層「居民委託・英文送貨任務」（測試版）
 * 每關流程：遇到居民 → 5 道英文送貨題 → 野生怪獸出現 → 用英文送貨題多回合戰鬥 → 結算 → 開放下一關
 * 每題：聽 Lauren 說句子 → 看句子與物品單字 → 找出正確圖片 → 點選或拖給居民
 * 存檔：關卡進度 bpmf-stage5-v1；HP 沿用 BraveHP(5)；學習紀錄 / 錯題池沿用 bpmf-wordstats-v1（src: stage5）
 * 不修改原存檔結構，只用原遊戲已有的欄位（金幣、經驗、食物、衝擊球、怪獸）。
 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; };
  var A = function () { return window.__braveApi; };
  var DIR = 'stage5/img/';
  var AUDIO = 'audio/lauren/sky/';           // 句首：Can you bring/get me a/an/some
  var WORD_AUDIO = 'audio/english/words/';   // 接著播放原有的單字語音
  var PROG_KEY = 'bpmf-stage5-v1';
  var STAGE = 5;
  var DELIVERIES = 6;   // 每關約 6 回合（每答對一題＝一次攻擊）

  // 只用學過、冠詞是 a 的物品單字（語音只錄 "Can you bring me a" / "Can you get me a"，後面接原有單字語音）
  var ITEM = {
    cup: ['a', 'CUP', '杯子'], chair: ['a', 'CHAIR', '椅子'], spoon: ['a', 'SPOON', '湯匙'], hat: ['a', 'HAT', '帽子'],
    book: ['a', 'BOOK', '書本'], ball: ['a', 'BALL', '球'], plate: ['a', 'PLATE', '盤子'], fork: ['a', 'FORK', '叉子'],
    table: ['a', 'TABLE', '桌子'], bed: ['a', 'BED', '床'], car: ['a', 'CAR', '車子']
  };
  // 新單字（獅子、長頸鹿、雞蛋、雞腿、腳踏車）；香蕉已移除
  // 嘴巴、頭髮、腿、眼睛不能「拿給我」，也不教孩子去拿刀子，這一層不出
  (window.BraveNewWords || []).forEach(function (w) { if (['mouth', 'hair', 'leg', 'eye', 'knife'].indexOf(w.key) < 0) ITEM[w.key] = [w.article, w.label, w.zh]; });
  // 七關，每關 5 個不同物品（物品逐關增加）；戰鬥約 6 回合；第 2～7 關的第 6 回合是新單字太陽／月亮／星星
  var PLAN = [
    ['cup', 'ball', 'book', 'car', 'egg', 'duck'],
    ['chair', 'bear', 'table', 'ball', 'lion', 'sun'],
    ['spoon', 'fork', 'plate', 'rice', 'chickenleg', 'moon'],
    ['hat', 'duck', 'table', 'spoon', 'giraffe', 'star'],
    ['book', 'bed', 'bear', 'plate', 'bicycle', 'sun'],
    ['rice', 'egg', 'fork', 'car', 'lion', 'moon'],
    ['duck', 'giraffe', 'chickenleg', 'bicycle', 'bed', 'star']
  ];
  var VERB0 = ['bring', 'get', 'bring', 'get', 'bring', 'get', 'bring']; // 每關第 1 題的句型（與原題目相同）
  function makeQ(key, verb) {
    var it = ITEM[key];
    if (it[0] === 'some') return { key: key, verb: verb, word: it[1], zh: it[2], text: 'Can you ' + verb + ' me some ' + key + '?', audio: AUDIO + verb + '_some_' + key + '.mp3', word_audio: '' }; // 整句一次錄好
    return { key: key, verb: verb, word: it[1], zh: it[2], text: 'Can you ' + verb + ' me ' + it[0] + ' ' + it[1].toLowerCase() + '?', audio: AUDIO + verb + '_' + it[0] + '.mp3', word_audio: WORD_AUDIO + key + '.mp3' };
  }
  var LEVELS = PLAN.map(function (keys, i) {
    return { n: i + 1, qs: keys.map(function (k, j) { var v = j === 0 ? VERB0[i] : ((i + j) % 2 ? 'get' : 'bring'); return makeQ(k, v); }) };
  });
  var RESIDENTS = [
    { img: DIR + 'resident1.webp', name: '粉髮女孩' },
    { img: DIR + 'resident2.webp', name: '魔法長者' },
    { img: DIR + 'resident3.webp', name: '綠衣少年' }
  ];
  function resident(l) { return RESIDENTS[(l.n - 1) % 3]; }
  var NODES = [[234, 650], [602, 602], [656, 394], [885, 531], [1057, 450], [1005, 311], [799, 251]];
  // 天空之島第一層的野生怪獸：舊怪獸 + 本層新怪獸（新怪獸圖片到位後加入 NEW_FOES）
  var NEW_FOES = ['amber_beetle', 'crescent_otter', 'windbell_lizard'];
  var OLD_FOES = ['fox', 'turtle', 'rabbit', 'mouse', 'rock', 'bird', 'dino', 'cyclops', 'jelly', 'fireimp', 'rockgiant', 'frostghost', 'bee', 'octopus', 'icepenguin', 'horndino'];

  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; if (typeof d.qdone !== 'object' || !d.qdone) d.qdone = {}; return d; },
    save: function (d) { try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; d.qdone[n] = DELIVERIES; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    qdone: function (n) { return Prog.load().qdone[n] || 0; },
    setQ: function (n, k) { var d = Prog.load(); if (!d.cleared[n]) { d.qdone[n] = k; Prog.save(d); } },
    allDone: function () { var d = Prog.load(); return LEVELS.every(function (l) { return d.cleared[l.n]; }); },
    resetUnfinished: function () { var d = Prog.load(); if (d.cleared[7]) return false; d.cleared = {}; d.qdone = {}; d.restarts = (d.restarts || 0) + 1; Prog.save(d); return true; }
  };
  function worldOpen() { var s = SH(); return !!(s && s.World.has('sky')) || !!window.BRAVE_PREVIEW_ROUTE; }
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function wordImg(key) {
    if (key === 'hat') return DIR + 'hat.webp'; // 原題庫沒有 hat 圖，暫用使用者提供畫面裁切的帽子圖
    var nw = (window.BraveNewWords || []).filter(function (x) { return x.key === key; })[0];
    if (nw) return nw.img;
    var w = SH().words().filter(function (x) { return x.key === key; })[0];
    return w ? img(w.img) : '';
  }
  // 選項只用「物品」圖片（不放動物、身體部位，避免和送貨情境不符）
  function itemList() { return Object.keys(ITEM).map(function (k) { return { key: k, src: wordImg(k) }; }).filter(function (o) { return o.src; }); }
  var LOOKALIKE = { cup: ['water', 'milk', 'juice'], water: ['cup', 'milk', 'juice'], milk: ['cup', 'water', 'juice'], juice: ['cup', 'water', 'milk'], shoes: ['socks'], socks: ['shoes'], chair: ['table'], table: ['chair'], spoon: ['fork'], fork: ['spoon'], orange: ['juice'] };

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's5';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島：居民委託');
    root.innerHTML =
      '<div id="s5-stage">' +
        '<div id="s5-map" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky-map.webp" alt="">' +
          '<button class="s5-home" id="s5-home" type="button" aria-label="回第一世界"></button>' +
          '<button class="s5-next" id="s5-next" type="button" aria-label="天空之島第二層"><span id="s5-next-tag"></span></button>' +
          '<div id="s5-nodes"></div>' +
          '<div class="s5-tip" id="s5-tip"></div>' +
          '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) {
            return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="s5-play" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky-battle.webp" alt="">' +
          '<div class="s5-hud">' +
            '<div class="s5-me"><img id="s5-me-img" alt=""><div><div class="s5-me-name" id="s5-me-name"></div>' +
              '<div class="s5-me-hp">❤ <span id="s5-hp"></span> / <span id="s5-hpmax"></span></div><div class="s5-bar"><div id="s5-hpfill"></div></div></div></div>' +
            '<div class="s5-gold">🪙 <span id="s5-gold"></span></div>' +
            '<button class="s5-potion" id="s5-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="s5-potion-n">0</b></button>' +
            '<div class="s5-steps" id="s5-steps"></div>' +
            '<div class="s5-lvl">天空之島<b id="s5-lvl"></b></div>' +
          '</div>' +
          '<div class="s5-quest"><button id="s5-say" type="button" aria-label="再聽一次">🔊</button><div id="s5-sentence"></div></div>' +
          '<div class="s5-help" id="s5-help"></div>' +
          '<div id="s5-word"></div>' +
          '<div id="s5-resident"><div class="s5-bubble" id="s5-bubble">?</div><img id="s5-res-img" alt=""><div class="s5-res-name" id="s5-res-name"></div></div>' +
          '<div id="s5-hero"><img id="s5-hero-img" alt=""></div>' +
          '<div id="s5-foe"><div class="s5-foebar"><span>💀</span><div><div id="s5-foefill"></div></div><b id="s5-foehp"></b></div><img id="s5-foe-img" alt=""><div class="s5-foe-name" id="s5-foe-name"></div></div>' +
          '<div id="s5-combo"></div>' +
          '<div id="s5-cards"></div>' +
          '<button class="s5-back" id="s5-back" type="button">← 回地圖</button>' +
          '<div id="s5-fx"></div>' +
          '<div id="s5-answer"></div>' +
          '<div id="s5-banner"></div>' +
        '</div>' +
        '<div class="s5-overlay" id="s5-result"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s5-stage');
    window.addEventListener('resize', fit);
    $('s5-home').addEventListener('click', close);
    $('s5-potion').addEventListener('click', drinkPotion);
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    $('s5-next').addEventListener('click', function () { tap(); if (Prog.allDone() && window.BraveSky2) { close(); window.BraveSky2.open(); return; } toast(Prog.allDone() ? '天空之島第二層還在準備中，敬請期待！' : '先完成第一層的七個關卡，第二層才會開放喔！'); });
    $('s5-back').addEventListener('click', function () { tap(); showMap(); });
    $('s5-say').addEventListener('click', function () { if (S && !S.busy && S.q) { SH().Stats.replay(S.q.key); S.replays++; say(); } });
    document.addEventListener('keydown', onKey, true); // 換題後焦點會回到 body，所以要掛在 document（和第二～四層相同）
  }
  function fit() { if (!stage) return; stage.style.transform = 'scale(' + scale() + ')'; }
  function scale() { return Math.min(window.innerWidth / 1600, window.innerHeight / 900); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function wait(ms) { return SH().wait(ms); }
  function screen(id) { ['s5-map', 's5-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s5-result').className = 's5-overlay'; }

  /* ---------------- 地圖：七關的狀態與進度 ---------------- */
  function showMap() {
    stopVoice(); S = null; screen('s5-map');
    var box = $('s5-nodes'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's5-node';
      var lock = isLocked(l.n), done = Prog.isCleared(l.n), qd = Prog.qdone(l.n);
      var state = lock ? 'locked' : done ? 'done' : 'open';
      b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.classList.add('s5-' + state);
      b.innerHTML = '<span class="s5-badge">' + (lock ? '🔒' : done ? '⭐' : '') + '</span>' +
        '<span class="s5-prog">' + (lock ? '未開放' : done ? '完成' : qd ? '進行中 ' + qd + '/' + DELIVERIES : '可挑戰') + '</span>';
      b.setAttribute('aria-label', '第' + l.n + '關 ' + (lock ? '未開放' : done ? '已完成' : '可挑戰'));
      b.addEventListener('click', function () {
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關，才能挑戰第 ' + l.n + ' 關喔！' : '先打敗第四階段的森林龍，才能前往天空之島喔！'); return; }
        tap(); begin(l);
      });
      box.appendChild(b);
    });
    if (window.BraveSkyChest) window.BraveSkyChest.render(box, 1); // 地圖寶箱 ×1
    var all = Prog.allDone();
    $('s5-next').classList.toggle('s5-show', all);
    $('s5-next-tag').textContent = all ? (window.BraveSky2 ? '前往' : '準備中') : '';
    var n = LEVELS.filter(function (l) { return Prog.isCleared(l.n); }).length;
    $('s5-tip').textContent = all ? '🎉 第一層全部完成！' + (window.BraveSky2 ? '前往第二層吧！' : '第二層準備中') : '第一層進度 ' + n + ' / 7　點數字開始居民委託';
    var cur = box.querySelector('.s5-open') || box.querySelector('button:not(.s5-locked)');
    setTimeout(function () { try { cur && cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------------- 關卡 ---------------- */
  // 天空之島每一層開放 3 隻新怪獸（各層共用這個規則）：
  //   第 1／3／5 關 → 本層 3 隻新怪獸依序出現；第 7 關 → 本層新怪獸隨機一隻（第四層第 7 關是魔王天空龍）
  //   第 2／4／6 關 → 舊怪獸隨機（原遊戲怪獸＋前面各層已開放的新怪獸）
  var SKY_NEW = {
    1: NEW_FOES,
    2: ['stardust_crab', 'lava_pangolin', 'moss_sloth'],
    3: ['crystal_snail', 'dune_fennec', 'coral_deer'],
    4: ['magnetic_mole', 'frost_ram', 'mist_bat']
  };
  function foeFor(layer, n) {
    var a = A(), has = function (id) { return !!a.kt[id]; };
    var nw = (SKY_NEW[layer] || []).filter(has);
    if (nw.length && n % 2 === 1) return n < 7 ? nw[((n - 1) / 2) % nw.length] : nw[Math.floor(Math.random() * nw.length)];
    var old = OLD_FOES.slice();
    for (var k = 1; k < layer; k++) old = old.concat(SKY_NEW[k] || []);
    old = old.filter(has);
    return old[Math.floor(Math.random() * old.length)] || 'fox';
  }
  function pickFoe(l) { return foeFor(1, l.n); }
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(), H = SH().HP;
    if (H.get(STAGE).hp <= 0) H.restart(STAGE);
    S = { l: l, phase: 'battle', i: 0, q: null, busy: true, wrongs: 0, wrongNow: 0, replays: 0, results: {}, combo: 0, maxCombo: 0, foe: pickFoe(l), caught: false };
    screen('s5-play');
    var r = resident(l), lead = a.kt[s.lead];
    $('s5-me-img').src = img('/game/' + s.lead + '.png'); $('s5-me-name').textContent = lead.n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('s5-hero-img').src = img('/game/' + s.lead + '.png'); $('s5-hero').className = '';
    $('s5-res-img').src = r.img; $('s5-res-name').textContent = r.name;
    $('s5-foe').className = 's5-hidden';
    $('s5-resident').className = 's5-asking';
    $('s5-lvl').textContent = '第 ' + l.n + ' 關';
    $('s5-gold').textContent = s.gold;
    $('s5-combo').className = '';
    updateHp(); hideAnswer();
    startBattle();
  }
  function steps() {
    var h = '';
    for (var k = 0; k < DELIVERIES; k++) h += '<i class="' + (k < S.i ? 's5-ok' : k === S.i ? 's5-now' : '') + '">' + (k < DELIVERIES - 1 ? '📦' : '⚔️') + '</i>';
    $('s5-steps').innerHTML = h;
  }
  // 戰鬥題：從本關單字中出題，並適度加入錯題池裡的物品
  function battleQ() {
    var keys = S.l.qs.map(function (q) { return q.key; });
    var pool = SH().Stats.pool().filter(function (k) { return ITEM[k] && keys.indexOf(k) < 0; });
    if (pool.length && Math.random() < 0.35) keys = keys.concat(pool.slice(0, 2));
    var last = S.q && S.q.key, cand = keys.filter(function (k) { return k !== last; });
    var key = cand[Math.floor(Math.random() * cand.length)];
    return makeQ(key, Math.random() < 0.5 ? 'bring' : 'get');
  }
  function nextQuestion() {
    hideAnswer(); stopVoice();
    S.wrongNow = 0;
    S.q = S.i < S.l.qs.length ? S.l.qs[S.i] : battleQ();
    var q = S.q;
    $('s5-sentence').innerHTML = q.text.replace(new RegExp('\\b(' + q.word.toLowerCase() + ')\\b', 'i'), '<em>$1</em>');
    var w = $('s5-word'); w.innerHTML = q.word.split('').map(function (c, i) { return '<b style="animation-delay:' + (0.2 + i * 0.1).toFixed(2) + 's">' + c + '</b>'; }).join('');
    w.className = ''; void w.offsetWidth; w.className = 's5-show';
    $('s5-help').textContent = '第 ' + (S.i + 1) + ' 回合：把正確的物品交給居民，夥伴就會攻擊！';
    $('s5-bubble').textContent = '?';
    $('s5-resident').className = 's5-asking';
    steps(); deal();
    var me = S;
    wait(450).then(function () { if (me === S) { S.busy = false; say(); } });
  }
  function drinkPotion() {
    var sh = SH(), h = sh.HP.get(STAGE);
    if (!S || S.busy) return;
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin');
    floatText('+' + Math.min(100, h.max - h.hp), $('s5-hero')); $('s5-hero').className = 's5-heal';
    setTimeout(function () { if ($('s5-hero').className === 's5-heal') $('s5-hero').className = ''; }, 900);
    updateHp();
  }
  function updateHp() {
    var h = SH().HP.get(STAGE); $('s5-hp').textContent = h.hp; $('s5-hpmax').textContent = h.max;
    var pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('s5-potion');
    $('s5-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && h.hp <= h.max * 0.4);
    var f = $('s5-hpfill'), r = h.hp / h.max; f.style.width = (100 * r) + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
  }
  function updateFoe() { $('s5-foefill').style.width = (100 * S.foeHp / S.foeMax) + '%'; $('s5-foehp').textContent = S.foeHp + ' / ' + S.foeMax; }
  // 四張物品圖片：每次出題都重新隨機排列
  function deal() {
    var q = S.q, sh = SH().shuffle, avoid = LOOKALIKE[q.key] || [];
    var others = sh(itemList().filter(function (w) { return w.key !== q.key && avoid.indexOf(w.key) < 0; })).slice(0, 3);
    var opts = sh([{ key: q.key, src: wordImg(q.key) }].concat(others));
    var box = $('s5-cards'); box.innerHTML = '';
    opts.forEach(function (o) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 's5-card'; c.setAttribute('data-key', o.key);
      c.innerHTML = '<img src="' + o.src + '" alt="">'; c.setAttribute('aria-label', '物品圖片');
      c.addEventListener('pointerdown', function (e) { startDrag(e, c); });
      box.appendChild(c);
    });
  }
  function banner(t) { var b = $('s5-banner'); b.textContent = t; b.className = ''; void b.offsetWidth; b.className = 's5-show'; }

  /* ---------- 點選或拖曳：點一下圖片＝交給居民；也可以拖到居民身上 ---------- */
  var drag = null;
  function startDrag(e, c) {
    if (!S || S.busy || drag || c.disabled) return;
    e.preventDefault(); SH().sfxUnlock();
    var k = scale(), r = c.getBoundingClientRect();
    var ghost = c.cloneNode(true); ghost.className = 's5-card s5-ghost';
    drag = { c: c, ghost: ghost, k: k, sr: stage.getBoundingClientRect(), ox: (e.clientX - r.left) / k, oy: (e.clientY - r.top) / k, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    stage.appendChild(ghost); c.classList.add('s5-lifted');
    moveGhost(e.clientX, e.clientY);
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  }
  function moveGhost(x, y) {
    var d = drag; d.x = (x - d.sr.left) / d.k; d.y = (y - d.sr.top) / d.k;
    if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 12) d.moved = true;
    d.ghost.style.left = (d.x - d.ox) + 'px'; d.ghost.style.top = (d.y - d.oy) + 'px';
    $('s5-resident').classList.toggle('s5-target', overResident(d.x, d.y));
  }
  // 只點一下圖片：提醒要拖給居民（居民招手、手指示範）
  function dragTip() {
    var r = $('s5-resident'); r.classList.remove('s5-wave'); void r.offsetWidth; r.classList.add('s5-wave');
    floatText('拖給我喔！', r);
  }
  function overResident(x, y) { var el = $('s5-resident'); return x > el.offsetLeft - 30 && x < el.offsetLeft + el.offsetWidth + 30 && y > el.offsetTop - 30 && y < el.offsetTop + el.offsetHeight + 30; }
  function onMove(e) { if (drag && e.pointerId === drag.id) moveGhost(e.clientX, e.clientY); }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    var d = drag; drag = null; $('s5-resident').classList.remove('s5-target'); d.ghost.remove();
    if (d.moved && overResident(d.x, d.y)) return submit(d.c);  // 只有拖到居民身上才算送貨
    d.c.classList.remove('s5-lifted');                          // 點一下或拖到別處：回到原位，不算作答
    if (!d.moved) dragTip();
  }
  // 遙控器共用（第一～四層）：獎勵視窗開著時，按鍵只作用在視窗的按鈕上；處理掉就回傳 true
  function popupKey(e) {
    var wc = document.querySelector('#wc-root.wc-open'); // 單字魔法卡開著：交給字卡自己處理，不能動到後面的地圖
    if (wc) {
      if (!wc.contains(document.activeElement)) { e.preventDefault(); e.stopPropagation(); var wb = wc.querySelector(wc.classList.contains('wc-go-ready') ? '#wc-go' : '#wc-replay'); try { wb && wb.focus(); } catch (er) {} }
      return true;
    }
    var ov = document.querySelector('.reward-overlay'); if (!ov) return false;
    var k = e.key, b = ov.querySelector('button'); if (!b) return false;
    var back = k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461, enter = k === 'Enter' || k === ' ';
    if (!back && !enter && !/Arrow/.test(k)) return true;
    if (enter && document.activeElement === b) return true; // 按鈕自己會處理
    e.preventDefault(); e.stopPropagation();
    if (back || enter) b.click(); else try { b.focus(); } catch (er) {}
    return true;
  }
  // 遙控器共用：地圖上可以選到的按鈕（關卡、寶箱在前，接著是上一層／下一層、功能列）
  function mapButtons(map, nodes) {
    var a = [].slice.call(nodes.querySelectorAll('button'));
    return a.concat([].slice.call(map.querySelectorAll('button')).filter(function (b) { return a.indexOf(b) < 0; })).filter(function (b) { return !b.disabled && b.offsetParent; });
  }
  function onKey(e) {
    if (!isOpen || popupKey(e)) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if ($('s5-play').classList.contains('s5-on')) showMap(); else close(); return; }
    var t = document.activeElement;
    if ((k === 'Enter' || k === ' ') && t && t.classList && t.classList.contains('s5-card')) { e.preventDefault(); e.stopPropagation(); if (S && !S.busy) submit(t); return; }
    if (/Arrow/.test(k)) {
      var scope = $('s5-result').classList.contains('s5-show') ? $('s5-result') : $('s5-play').classList.contains('s5-on') ? $('s5-cards') : null;
      var list = scope ? [].slice.call(scope.querySelectorAll('button')).filter(function (b) { return !b.disabled; }) : mapButtons($('s5-map'), $('s5-nodes')); // 停用的圖片不能取得焦點，要跳過
      var i = list.indexOf(t); e.preventDefault(); e.stopPropagation();
      var n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
      if (n) n.focus();
    }
  }

  /* ---------- 作答（每題只算一次有效提交，作答中鎖住） ---------- */
  function submit(c) {
    if (!S || S.busy) return;
    S.busy = true;
    var ok = c.getAttribute('data-key') === S.q.key;
    SH().Stats.answer(S.q.key, ok, 'stage5');
    if (!S.results[S.q.key]) S.results[S.q.key] = ok && !S.wrongNow ? 'first' : 'retry';
    if (!ok) S.results[S.q.key] = 'retry';
    if (ok) right(c); else wrong(c);
  }
  function right(c) {
    var sh = SH(), me = S;
    c.classList.add('s5-given');
    sh.sfx('ok');
    S.combo = S.wrongNow ? 0 : S.combo + 1; S.maxCombo = Math.max(S.maxCombo, S.combo);
    $('s5-bubble').innerHTML = '<img src="' + wordImg(S.q.key) + '" alt="">';
    $('s5-resident').className = 's5-happy';
    floatText('Thank you!', $('s5-resident'));
    S.i++; Prog.setQ(S.l.n, Math.min(S.i, DELIVERIES));
    wait(700).then(function () { if (me === S) attack(); });
  }
  // 答錯：第一次只給溫和提示（不扣血）；同一題再答錯才依 HP 規則扣血
  function wrong(c) {
    var sh = SH(), me = S, q = S.q;
    S.wrongs++; S.wrongNow++; S.combo = 0;
    c.classList.add('s5-no');
    sh.sfx('bad');
    $('s5-resident').className = 's5-wait'; $('s5-bubble').textContent = '…?';
    // 每次答錯都扣 10 HP（避免亂按）；第一次給提示，第二次直接顯示答案
    var hit = sh.HP.damage(STAGE, sh.HP.damageTable.normal);
    $('s5-hero').className = 's5-hurt'; floatText('-' + hit.dealt, $('s5-hero'), true); updateHp();
    if (hit.revived) toast('✨ 復活石發光了！夥伴恢復了精神！');
    var dead = hit.hp <= 0;
    if (S.wrongNow >= 2) showAnswer(q); else hint(q);
    c.classList.remove('s5-lifted'); c.disabled = true;
    if (dead) { wait(900).then(function () { if (me === S) rest(); }); return; }
    S.busy = false;   // 其他圖片馬上可以繼續拖
    say();
    wait(1200).then(function () {
      if (me !== S || S.q !== q || S.busy) return; // 已經馬上答對了：不要把居民和夥伴的動作蓋掉
      $('s5-hero').className = '';
      $('s5-resident').className = 's5-asking'; $('s5-bubble').textContent = '?';
    });
  }
  function hint(q) {
    var el = $('s5-answer');
    el.innerHTML = '<div class="s5-ans-t">再聽一次喔！找找看</div><div class="s5-ans-en">' + q.word + '</div><div class="s5-ans-zh">' + q.zh + '</div>';
    el.className = 's5-show s5-hint';
    var w = $('s5-word'); w.className = ''; void w.offsetWidth; w.className = 's5-show s5-flash';
  }
  function showAnswer(q) {
    var el = $('s5-answer');
    el.innerHTML = '<div class="s5-ans-t">正確答案是</div><img src="' + wordImg(q.key) + '" alt=""><div class="s5-ans-en">' + q.word + '</div><div class="s5-ans-zh">' + q.zh + '</div>';
    el.className = 's5-show';
  }
  function hideAnswer() { $('s5-answer').className = ''; }
  function floatText(t, el, bad) {
    var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t;
    f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop + 10) + 'px';
    $('s5-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }

  /* ---------- 野生怪獸：多回合戰鬥（原公式 Vc / gg / pg） ---------- */
  var ROUNDS = 6;     // 約 6 回合打贏
  function foeHpFor(a, s) {
    var lead = a.kt[s.lead], xp = s.mons[s.lead] || 0, sum = 0, last = 0;
    for (var k = 1; k <= ROUNDS; k++) {
      var crit = a.Kt(xp) >= 3 && (s.correct + k) % 3 === 0, d = a.gg(lead, xp, crit);
      if (k >= 2) d = Math.round(d * Math.min(1.6, 1 + 0.15 * (k - 1)));
      if (k < ROUNDS) sum += d; else last = d; xp += 5;
    }
    return sum + Math.max(1, Math.ceil(last / 2));
  }
  function startBattle() {
    var a = A(), s = a.get(), foe = S.foe;
    var seen = {}; for (var k in s.seen) seen[k] = s.seen[k]; seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    S.foeMax = foeHpFor(a, a.get()); S.foeHp = S.foeMax;
    S.phase = 'battle'; S.turn = 0;
    $('s5-foe-img').src = img('/game/' + foe + '.png'); $('s5-foe-name').textContent = '野生 ' + a.kt[foe].n;
    $('s5-foe').className = 's5-enter'; updateFoe();
    banner('野生 ' + a.kt[foe].n + ' 出現了！幫居民送貨來打倒牠！');
    SH().sfx('bad');
    var me = S;
    wait(1400).then(function () { if (me === S) nextQuestion(); });
  }
  function attack() {
    var sh = SH(), a = A(), me = S, s = a.get(), lead = a.kt[s.lead], xp = s.mons[s.lead] || 0;
    S.turn++;
    // 原 Gg()：答對 correct+1、主力夥伴 +5 經驗；第 3 題倍數且 Lv.3 以上為大招
    var crit = a.Kt(xp) >= 3 && (s.correct + 1) % 3 === 0;
    var dmg = a.gg(lead, xp, crit);
    if (S.combo >= 2) dmg = Math.round(dmg * Math.min(1.6, 1 + 0.15 * (S.combo - 1))); // 連續答對：額外傷害
    var mons = {}; for (var m in s.mons) mons[m] = s.mons[m]; mons[s.lead] = xp + 5;
    a.set(Object.assign({}, s, { correct: s.correct + 1, mons: mons }));
    var skill = lead.s[crit ? 1 : 0];
    $('s5-hero').className = 's5-attack'; a.attack();
    if (S.combo >= 2) { var cb = $('s5-combo'); cb.textContent = S.combo + ' COMBO!'; cb.className = ''; void cb.offsetWidth; cb.className = 's5-show'; }
    floatText(skill + '！', $('s5-hero'));
    wait(450).then(function () {
      if (me !== S) throw 0;
      sh.sfx('hit'); $('s5-foe').className = 's5-hit';
      S.foeHp = Math.max(0, S.foeHp - dmg); updateFoe();
      floatText('-' + dmg, $('s5-foe'), true);
      return wait(700);
    }).then(function () {
      if (me !== S) throw 0;
      $('s5-hero').className = '';
      if (S.foeHp <= 0) return win();
      // 怪獸反擊（原 pg()）
      $('s5-foe').className = 's5-strike';
      return wait(350).then(function () {
        if (me !== S) throw 0;
        var hit = sh.HP.damage(STAGE, a.pg(0));
        $('s5-hero').className = 's5-hurt'; sh.sfx('hit'); floatText('-' + hit.dealt, $('s5-hero'), true); updateHp();
        if (hit.revived) toast('✨ 復活石發光了！夥伴恢復了精神！');
        return wait(700).then(function () {
          if (me !== S) throw 0;
          $('s5-hero').className = ''; $('s5-foe').className = '';
          if (hit.hp <= 0) return rest();
          nextQuestion();
        });
      });
    }).catch(function () {});
  }
  function win() {
    var sh = SH(), me = S;
    $('s5-foe').className = 's5-down';
    sh.Stats.endRound(S.results);
    var first = !Prog.isCleared(S.l.n);
    Prog.clear(S.l.n);
    S.unlocked = first && S.l.n < 7 ? S.l.n + 1 : null;
    var heal = sh.HP.heal(STAGE, 30); // 居民的謝禮：恢復 30 HP（下一關才不會一開始就體力不足）
    var rw = reward();
    sh.sfx('win'); banner('VICTORY!');
    wait(1200).then(function () { if (me === S) result(rw, heal); });
  }
  // 原遊戲勝利獎勵（與野生怪獸戰鬥 qg() / 第四階段相同數值）
  function reward() {
    var a = A(), v = a.get(), ball = (v.wins + 1) % 2 === 0;
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw.sky = (zw.sky || 0) + 1;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { zoneWins: zw, wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: mons })); if (window.BraveGear) window.BraveGear.win(S.foe);
    var items = [{ kind: 'coin', n: 30 }]; if (ball) items.push({ kind: 'ball', n: 1 }); items.push({ kind: 'food', n: 1 }, { kind: 'xp', n: 15 });
    a.reward(items, '關卡完成！獲得獎勵');
    $('s5-gold').textContent = a.get().gold;
    return items;
  }

  /* ---------- 語音：Lauren 句子音檔（尚未製作時安靜，不用瀏覽器語音；載入失敗不會卡住） ---------- */
  var voiceMissing = {}, sayTok = 0;
  function say() {
    if (!S || !S.q) return Promise.resolve();
    var tok = ++sayTok; // 重播時，前一次的「句首 → 單字」要作廢，不然幾秒後單字會多唸一次
    var q = S.q, btn = $('s5-say'), V = SH().Voice;
    var miss = function (src) { return voiceMissing[src] || V.failed[src] === 'missing'; };
    if (miss(q.audio) && miss(q.word_audio)) { btn.classList.add('s5-mute'); return Promise.resolve(false); }
    btn.classList.remove('s5-mute');
    // 句首 + 單字，兩段接著播；中途換題就不再播第二段
    return V.play(q.audio).then(function () {
      if (miss(q.audio)) voiceMissing[q.audio] = 1;
      if (!S || S.q !== q || tok !== sayTok) return false;
      return V.play(q.word_audio).then(function (ok) { if (miss(q.word_audio)) voiceMissing[q.word_audio] = 1; return ok; });
    });
  }
  function stopVoice() { var s = SH(); if (s) s.Voice.stop(); }

  /* ---------- 結算（可丟衝擊球捕捉怪獸） ---------- */
  // 原遊戲的獎勵彈窗（太棒了）會蓋住結果畫面，電視遙控器也按不到，所以自動關閉
  function dismissReward() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!root.contains(bs[i]) && /太棒了/.test(bs[i].textContent)) { try { bs[i].click(); } catch (e) {} }
  }
  function result(items, hp) {
    dismissReward();
    var a = A(), v = a.get(), box = $('s5-result');
    var canCatch = S.foe !== 'magicdragon';
    var words = S.l.qs.map(function (q) { return '<span class="' + (S.results[q.key] === 'first' ? '' : 's5-miss') + '"><img src="' + wordImg(q.key) + '" alt="">' + q.word + '</span>'; }).join('');
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">第 ' + S.l.n + ' 關完成！</div>' +
      '<div class="s5-r-t">打敗了野生 ' + a.kt[S.foe].n + '！' + resident(S.l).name + '：Thank you!</div>' +
      '<div class="s5-r-words">' + words + '</div>' +
      '<div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (items.length === 4 ? '　衝擊球 +1' : '') + '　居民謝禮 ❤ +30（目前 ' + hp + '）　最高 COMBO ' + S.maxCombo + '</div>' +
      '<div class="s5-r-msg" id="s5-r-msg">' + (S.unlocked ? '🔓 第 ' + S.unlocked + ' 關開通了！' : S.l.n === 7 ? '🎉 天空之島第一層全部完成！' : '') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s5-r-map" type="button">回地圖</button>' +
      (canCatch ? '<button class="s5-btn s5-ball" id="s5-r-ball" type="button"' + (v.balls > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">丟衝擊球捕捉 ' + a.kt[S.foe].n + '（剩 ' + v.balls + ' 顆）</button>' : '') +
      (S.l.n < 7 ? '<button class="s5-btn s5-go" id="s5-r-next" type="button">下一關</button>' : '') + '</div></div>';
    box.className = 's5-overlay s5-show';
    $('s5-r-map').addEventListener('click', function () { tap(); showMap(); });
    var nb = $('s5-r-next'); if (nb) nb.addEventListener('click', function () { tap(); begin(LEVELS[S.l.n]); });
    var bb = $('s5-r-ball'); if (bb) bb.addEventListener('click', throwBall);
    setTimeout(function () { try { (bb && !bb.disabled ? bb : nb || $('s5-r-map')).focus(); } catch (e) {} }, 60);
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
    $('s5-r-ball').remove();
    var msg = (first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！') + '　目前 ×' + n;
    catchScene(foe, a.kt[foe].n).then(function () { var m = $('s5-r-msg'); if (m) m.textContent = msg; });
  }
  // 衝擊球捕捉畫面：丟球 → 怪獸被吸進球裡 → 球搖晃三下 → 收服成功（點一下可略過）
  function catchScene(foe, name, box) {
    var ov = document.createElement('div'); ov.id = 's5-catch';
    ov.innerHTML = '<div class="s5-c-foe"><img src="' + img('/game/' + foe + '.png') + '" alt=""></div>' +
      '<div class="s5-c-flash"></div><img class="s5-c-ball" src="' + img('/game/ball-shock.png') + '" alt="">' +
      '<div class="s5-c-stars">★ ★ ★</div><div class="s5-c-text">丟出衝擊球！</div>';
    (box || $('s5-result')).appendChild(ov);
    var sh = SH(), t = ov.querySelector('.s5-c-text');
    var step = function (ms, cls, txt, sfx) { return wait(ms).then(function () { ov.className = cls; if (txt) t.textContent = txt; if (sfx) sh.sfx(sfx); }); };
    return new Promise(function (resolve) {
      var done = false, end = function () { if (done) return; done = true; ov.remove(); resolve(); };
      ov.addEventListener('click', end);
      step(30, 's5-c-throw', '丟出衝擊球！')
        .then(function () { return step(700, 's5-c-throw s5-c-suck', '', 'hit'); })
        .then(function () { return step(700, 's5-c-throw s5-c-suck s5-c-shake', '…', ''); })
        .then(function () { return step(1800, 's5-c-throw s5-c-suck s5-c-done', '收服成功！' + name, 'catch'); })
        .then(function () { return wait(1600); }).then(end);
    });
  }
  // HP 歸零：夥伴回治療中心休息 → 本層未完成進度歸零、HP 補滿、從第 1 關重來（學習紀錄保留）
  // 夥伴 HP 歸零：回治療中心休息 → 換選一隻夥伴，這一關重新開始（學習紀錄保留）
  function rest() {
    var a = A(), s = a.get(), H = SH().HP, tired = s.lead, l = S.l;
    hideAnswer(); stopVoice();
    SH().Stats.endRound(S.results);
    Prog.setQ(l.n, 0); H.restart(STAGE);
    var mine = Object.keys(s.mons).filter(function (k) { return s.mons[k] != null && a.kt[k]; });
    var pick = mine.filter(function (k) { return k !== tired; }); if (!pick.length) pick = mine;
    var box = $('s5-result');
    box.innerHTML = '<div class="s5-card-big s5-rest"><div class="s5-sign">🏥 天空治療中心</div>' +
      '<div class="s5-bed"><img src="' + img('/game/' + tired + '.png') + '" alt=""><span class="s5-zz">Z z z</span><div class="s5-blanket"></div></div>' +
      '<div class="s5-r-t">' + a.kt[tired].n + ' 累倒了，在治療中心休息</div>' +
      '<div class="s5-r-note">請選一隻夥伴，第 ' + l.n + ' 關重新開始！（體力補滿 ❤ 100）</div>' +
      '<div class="s5-pick">' + pick.map(function (k) {
        return '<button class="s5-pick-mon" type="button" data-id="' + k + '"><img src="' + img('/game/' + k + '.png') + '" alt=""><span>' + a.kt[k].n + '</span><small>Lv.' + a.Kt(s.mons[k] || 0) + '</small></button>'; }).join('') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s5-rest-map" type="button">回地圖</button></div></div>';
    box.className = 's5-overlay s5-show';
    [].forEach.call(box.querySelectorAll('.s5-pick-mon'), function (b) {
      b.addEventListener('click', function () { var v = a.get(); a.set(Object.assign({}, v, { lead: b.getAttribute('data-id') })); tap(); begin(l); });
    });
    $('s5-rest-map').addEventListener('click', function () { tap(); showMap(); });
    setTimeout(function () { try { box.querySelector('.s5-pick-mon').focus(); } catch (e) {} }, 60);
  }

  function open() {
    var a = A(); if (!a || !a.get() || !SH()) return;
    if (!worldOpen()) { SH().sfx('bad'); toast('先打敗第四階段的森林龍，才能前往天空之島喔！'); return; }
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s5-open'); fit(); showMap();
  }
  // 原本地圖的四個按鈕（設定／背包／夥伴／商店）：開啟原本的畫面，關掉後回到天空之島
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'],
    ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  var backTimer = null;
  function dock(label) {
    var a = A(); if (!a) return;
    SH().sfxUnlock(); close();
    var go = function () { var b = document.querySelector('.dock-btn[aria-label="' + label + '"]'); if (b) b.click(); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 300); } else go();
    clearInterval(backTimer);
    var t0 = Date.now();
    backTimer = setInterval(function () {
      if (isOpen) { clearInterval(backTimer); return; }
      if (Date.now() - t0 < 600) return;
      // 回到地圖、而且沒有開著的選單視窗 → 回天空之島
      if (a.screen() === 'map' && !document.querySelector('.sheet')) { clearInterval(backTimer); open(); }
    }, 300);
  }
  function close() { stopVoice(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); if (root) root.classList.remove('s5-open'); }

  // 所有需要的 Lauren 句子音檔清單（給語音製作用）
  function audioList() { var out = [];
    ['bring', 'get'].forEach(function (v) { ['a'].forEach(function (ar) { out.push({ file: AUDIO + v + '_' + ar + '.mp3', text: 'Can you ' + v + ' me ' + ar }); }); });
    Object.keys(ITEM).forEach(function (k) { out.push({ file: WORD_AUDIO + k + '.mp3', text: k }); }); return out; }

  window.BraveSky = { foeFor: foeFor, skyNew: SKY_NEW, oldFoes: OLD_FOES, open: open, close: close, isLocked: isLocked, levels: LEVELS, audioList: audioList, addFoes: function (ids) { ids.forEach(function (id) { if (NEW_FOES.indexOf(id) < 0) NEW_FOES.push(id); }); },
    _state: function () { return S; }, _prog: Prog, catchScene: catchScene, popupKey: popupKey, mapButtons: mapButtons, allDone: function () { return Prog.allDone(); },
    _submit: function (key) { var c = document.querySelector('#s5-cards .s5-card[data-key="' + key + '"]'); if (c) submit(c); return !!c; } };

  function route() {
    if (!/^#sky$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(open, 300); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
