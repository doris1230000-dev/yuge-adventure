/* 宇宙世界第一～四層（每層七關、2 個寶箱；存檔 bpmf-space1-v1～space4-v1；打倒天空龍後開放）
 * 第一層 打地鼠｜第二層 太空船裝貨（依聽到的順序點貨物）｜第三層 星球跳跳（聽一個英文跳一顆星球，跳三顆就攻擊）｜第四層 字母方塊（和天空之島第二層同一種玩法），第 7 關魔王「宇宙龍」
 * 答對 → 攻擊怪獸；答錯 → 怪獸反擊、再唸一次；連錯兩次正確答案會發光
 * 單字、圖片、Lauren 語音都用遊戲現有的（audio/lauren/find_*.mp3）；HP 用 BraveHP(9)；學習紀錄 src: stage9
 * 電視效能：不用 filter／模糊／遮罩，動畫只動 transform、opacity 且不無限播放；沒用到的玩法 display:none */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; }, A = function () { return window.__braveApi; };
  var STAGE = 9, DMG = 50, FOE_HIT = 10, BOSS_HIT = 15, BOSS_HP = 800, DIR = 'stage9/img/';
  var LAYER = 1, CN = ['', '第一層', '第二層', '第三層', '第四層', '第五層'];
  // 使用者 2026-12-29：第四層換成 9 關的新地圖，新增第五層（9 關，四種遊戲輪流）；大魔王統一在第五層第 9 關
  function count(L) { return (L || LAYER) > 3 ? 9 : 7; }
  function cnt(L) { return count(L) === 9 ? '九' : '七'; }
  var MIX = [['mole', 'ship'], ['hop', 'spell'], ['ship', 'hop'], ['spell', 'mole'], ['hop', 'mole'], ['ship', 'spell'], ['mole', 'hop'], ['spell', 'ship'], ['mole', 'ship', 'hop', 'spell']];
  var BOSS = { id: 'space_dragon', name: '宇宙龍', img: DIR + 'boss.webp' }, MODES = ['mole', 'ship', 'hop', 'spell'];
  var GAME = ['', '打地鼠', '太空船裝貨', '星球跳跳', '字母方塊', '混合・魔王宇宙龍'], TIP = ['', '聽英文，打地鼠！', '聽順序，裝上太空船！', '聽英文，跳上正確的星球！', '拼出單字打倒怪獸！', '四種遊戲輪流玩！'];
  var HOW = { mole: '聽英文，打中舉著正確圖片的地鼠！', ship: '聽順序，把貨物一個一個裝上太空船！', hop: '聽英文，跳上正確圖片的星球！', spell: '照順序射中字母，拼出單字！' };
  function key(L) { return 'bpmf-space' + L + '-v1'; }
  // 七關：怪獸 HP、一開始／打中一半後同時冒出幾隻、停留毫秒
  var BASE = [{ hp: 250, a: 2, b: 2, stay: 4000 }, { hp: 300, a: 2, b: 3, stay: 3800 }, { hp: 300, a: 3, b: 3, stay: 3500 }, { hp: 350, a: 3, b: 3, stay: 3200 }, { hp: 400, a: 3, b: 4, stay: 3000 }, { hp: 400, a: 3, b: 4, stay: 2800 }, { hp: 500, a: 4, b: 4, stay: 2700 }, { hp: 400, a: 3, b: 4, stay: 2800 }, { hp: 400, a: 3, b: 4, stay: 2800 }];
  // 每往上一層：怪獸 HP +50、地鼠停留時間短 5%
  // 使用者 2026-12-29：天空之島第三層以後，前 4 關多 1 題、後面的關多 2 題（魔王不變）
  var PER = [50, 100, 150, 100]; // 每一層一題的傷害
  function level(n) { var b = BASE[n - 1], k = LAYER - 1; if (LAYER === 5) { var q = n < 5 ? 4 : n < 9 ? 6 : 9, ms = MIX[n - 1], hp = 0; for (var i = 0; i < q; i++) hp += { mole: 100, ship: n < 5 ? 100 : 150, hop: 150, spell: 100 }[ms[i % ms.length]]; return { n: n, boss: n === 9, hp: hp, a: b.a, b: b.b, stay: 3000 }; } return { n: n, hp: (LAYER === 4 && n === 7 ? 400 : b.hp) + 50 * k + PER[k] * (n < 5 ? 1 : 2), a: b.a, b: b.b, stay: Math.round(b.stay * (1 - .05 * k)) }; }
  // 各層地圖：關卡星星列位置、傳送門範圍、寶箱、大地圖按鈕位置（1600×900）
  var MAPS = {
    1: { img: 'map.webp', nodes: [[100, 371], [298, 424], [485, 369], [687, 321], [871, 409], [1057, 376], [1245, 427]], gate: [1360, 100, 235, 310], chests: [[470, 590]], wm: 1190 },
    2: { img: 'map2.webp', nodes: [[104, 338], [337, 437], [495, 328], [735, 314], [956, 457], [1113, 333], [1294, 466]], gate: [1375, 105, 220, 230], chests: [[165, 585]], wm: 1190 },
    3: { img: 'map3.webp', nodes: [[115, 430], [306, 504], [521, 597], [726, 552], [916, 513], [1095, 508], [1302, 535]], gate: [1375, 145, 215, 300], chests: [[170, 590]], wm: 1190 },
    4: { img: 'map4.webp', nodes: [[219, 280], [215, 580], [490, 770], [546, 339], [705, 532], [887, 735], [923, 306], [1096, 503], [1342, 770]], gate: [1290, 160, 210, 225], chests: [[728, 250]], wm: 1040 },
    5: { img: 'map5.webp', nodes: [[181, 339], [196, 649], [502, 762], [536, 345], [712, 525], [925, 748], [974, 342], [1195, 509], [1380, 751]], gate: [1240, 60, 310, 250], chests: [[740, 262]], wm: 340 }
  };
  for (var ml0 in MAPS) window.BraveSkyChest.spots['space' + ml0] = MAPS[ml0].chests.map(function (c, i) { return ['space' + ml0 + 'ab'.charAt(i), c[0], c[1]]; });
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'], ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  // 宇宙世界各層的 3 隻新怪獸（規則同天空之島：第 1／3／5 關依序、第 7 關三隻隨機、其他關舊怪獸與前面各層的怪獸隨機）
  var SPACE_NEW = { 1: ['thunder_drum', 'molten_salamander', 'vine_spider'], 2: ['star_baby', 'nebula_owl', 'bubble_fish'], 3: ['clock_beast', 'origami_bird', 'lantern_beast'], 4: ['dice_beast', 'umbrella_beast', 'peacock_beast'] };
  for (var sl in SPACE_NEW) window.BraveSky.skyNew[4 + +sl] = SPACE_NEW[sl]; // 接在天空之島 1～4 層後面
  // 第二～四層的 9 隻加入可進化名單（收服 5 隻）
  [2, 3, 4].forEach(function (L) { SPACE_NEW[L].forEach(function (id) { var b = window.BraveEvolve && window.BraveEvolve.bases; if (b && b.indexOf(id) < 0) b.push(id); }); });
  function foeFor(n) { if (LAYER === 5) return window.BraveSky.foeFor(9, 2); return window.BraveSky.foeFor(4 + LAYER, n); }
  // 舊存檔（第四層 7 關）：打倒過宇宙龍的，恐龍世界維持開放（old）；原本的星星都不動
  function data(L) {
    var d = null; try { d = JSON.parse(localStorage.getItem(key(L)) || 'null'); } catch (e) {} if (!d || !d.stars) return { v: L === 4 ? 2 : 1, stars: {} };
    if (L === 4 && d.v !== 2) { d.v = 2; if (d.stars[7]) d.old = true; try { localStorage.setItem(key(4), JSON.stringify(d)); } catch (e) {} }
    return d;
  }
  function stars(L) { return data(L).stars; }
  // 2026-12-29：宇宙世界之後改去火星世界。更新前就完成的（第五層存檔沒有 mars 記號），恐龍世界維持開放
  function marsOpen() { return !!data(4).old || layerDone(5); }
  function dinoOld() { return !!data(4).old || layerDone(5) && !data(5).mars; }
  function dinoOpen() { return dinoOld() || !!(window.BraveMars && window.BraveMars.done()); }
  function layerDone(L) { var t = stars(L); for (var n = 1; n <= count(L); n++) if (!t[n]) return false; return true; }
  function layerOpen(L) { return !!window.BRAVE_UNLOCK_ALL || (L === 1 ? window.BraveSky4.spaceOpen() : layerDone(L - 1)); }
  function prog() { return data(LAYER); }
  function isLocked(n) { return !window.BRAVE_UNLOCK_ALL && n > 1 && !prog().stars[n - 1]; } // 測試網址：七關全開放
  var OLD = ['ball', 'bed', 'book', 'car', 'chair', 'cup', 'ear', 'fish', 'fork', 'juice', 'milk', 'nose', 'plate', 'rabbit', 'shoes', 'socks', 'spoon', 'table', 'water'];
  var NEW = ['lion', 'giraffe', 'egg', 'chickenleg', 'sun', 'moon', 'star', 'mouth', 'hair', 'leg', 'bear', 'duck', 'rice', 'eye', 'knife'];
  var ALIKE = [['cup', 'water', 'milk', 'juice'], ['shoes', 'socks']].concat(window.BraveWordRule.alike); // 太像的圖片不同時出現
  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function wait(ms) { return SH().wait(ms); }
  function wordList() { return window.BraveWordRule.pic(allWords()); } // 宇宙世界都是選圖片
  function allWords() {
    return SH().words().filter(function (w) { return OLD.indexOf(w.key) >= 0 && w.img; }).map(function (w) { return { key: w.key, img: w.img, label: w.key }; })
      .concat((window.BraveNewWords || []).filter(function (w) { return NEW.indexOf(w.key) >= 0; }).map(function (w) { return { key: w.key, img: w.img, label: w.label.toLowerCase() }; }));
  }
  function alike(a, b) { return ALIKE.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }

  // 被打中：眼睛變成 X（蓋在地鼠圖片的眼睛上）
  var DAZED = '<svg viewBox="0 0 1312 1199" aria-hidden="true"><g fill="#fff" stroke="#3a1c12" stroke-width="12"><ellipse cx="480" cy="457" rx="64" ry="84"/><ellipse cx="831" cy="457" rx="64" ry="84"/></g><path d="M445 415l70 84M515 415l-70 84M796 415l70 84M866 415l-70 84" stroke="#3a1c12" stroke-width="24" stroke-linecap="round"/></svg>';

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's9'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '宇宙世界');
    var holes = ''; for (var i = 0; i < 6; i++) holes += '<button class="s9-hole" type="button" data-i="' + i + '" aria-label="地鼠洞 ' + (i + 1) + '"><img src="' + DIR + 'hole.webp" alt=""><div class="s9-win"><div class="s9-mole"><div class="s9-sign"><img alt=""></div><img class="s9-body" src="' + DIR + 'mole.webp" alt="">' + DAZED + '</div></div><img class="s9-front" src="' + DIR + 'front.webp" alt=""><span class="s9-haha">哈哈！</span></button>';
    root.innerHTML = '<div id="s9-stage"><div id="s9-map" class="s5-screen"><img class="s5-bg" id="s9-bg" alt=""><div id="s9-nodes"></div><button class="s9-next" id="s9-next" type="button"></button><button class="wm-inmap" id="s9-wm" type="button" aria-label="大地圖">🗺️ 大地圖</button>' +
      '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) { return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
      '<div class="s9-tip" id="s9-tip"></div><button class="s9-back4" id="s9-back4" type="button"></button></div>' +
      '<div id="s9-play" class="s5-screen"><img class="s5-bg" src="' + DIR + 'battle.webp" alt="">' +
      '<div class="s9-hud"><div class="s5-me"><img id="s9-me-img" alt=""><div><div class="s5-me-name" id="s9-me-name"></div><div class="s5-me-hp">❤ <span id="s9-hp"></span> / <span id="s9-hpmax"></span></div><div class="s5-bar"><div id="s9-hpfill"></div></div></div></div>' +
      '<div class="s9-ask"><button id="s9-say" type="button" aria-label="再聽一次">🔊</button><b id="s9-text"></b></div>' +
      '<div class="s9-foebox"><div class="s9-foe-name" id="s9-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="s9-foefill"></div></div><b id="s9-foehp"></b></div></div></div>' +
      '<button class="s5-potion" id="s9-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="s9-potion-n">0</b></button>' +
      '<div id="s9-hero"><img id="s9-hero-img" alt=""></div><div id="s9-foe"><img id="s9-foe-img" alt=""></div><div id="s9-holes" class="s9-game">' + holes + '</div>' +
      '<div id="s9-ship" class="s9-game"><div id="s9-cargo"></div><div id="s9-craft"><img src="' + DIR + 'ship.webp" alt=""></div><div id="s9-beam"></div><div id="s9-slots"></div></div>' +
      '<div id="s9-hop" class="s9-game"><div id="s9-planets"></div><div id="s9-jumper"><img id="s9-jumper-img" alt=""></div></div>' +
      '<div id="s9-spell" class="s9-game"><div id="s9-letters"></div><div class="s6-bottom"><button class="s6-say" id="s9-say2" type="button" aria-label="再聽一次">🔊</button><img class="s6-pic" id="s9-pic" alt=""><div class="s6-target"><div id="s9-word" class="s6-word"></div><div id="s9-wslots" class="s6-slots"></div></div><button class="s6-hint" id="s9-hint" type="button" aria-label="提示">💡<small>提示</small></button></div><div id="s9-big"></div></div>' +
      '<div class="s9-stars" id="s9-stars"></div><button class="s5-back" id="s9-back" type="button">← 回地圖</button><div id="s9-msg"></div><div id="s9-fx"></div></div><div id="s9-how" class="s5-overlay"><div class="s9-howcard"><h2 id="s9-how-t"></h2><div class="s9-demo" id="s9-how-d"></div><div class="s9-howrow"><button class="s5-btn s5-sub" id="s9-how-say" type="button">🔊 再聽一次</button><button class="s5-btn s5-go" id="s9-how-go" type="button">我會了，開始！</button></div></div></div><div id="s9-intro" class="s5-overlay"><img src="' + BOSS.img + '" alt=""><div><div class="s9-bubble">我是大魔王宇宙龍！<br>想吃我的甜甜圈？<br>先打贏我再說！</div><button class="s5-btn s5-go" id="s9-go" type="button">開始戰鬥 ⚔️</button></div></div><div id="s9-result" class="s5-overlay"></div></div>';
    document.body.appendChild(root); stage = $('s9-stage');
    [].forEach.call(root.querySelectorAll('.s9-hole'), function (h) {
      h.addEventListener('pointerdown', function (e) { e.preventDefault(); if (S) S.keys = false; hit(h); });
      h.addEventListener('click', function (e) { if (e.detail === 0) hit(h); }); // 遙控器確認鍵
    });
    $('s9-hint').addEventListener('click', spellHint);
    $('s9-say2').addEventListener('click', function () { if (S && S.w && !S.busy) { SH().Stats.replay(S.w.key); say(); } });
    $('s9-say').addEventListener('click', function () { if (S && S.w && !(S.mode === 'ship' && S.busy)) { SH().Stats.replay(S.w.key); say(); } });
    $('s9-potion').addEventListener('click', drink);
    $('s9-back').addEventListener('click', function () { SH().sfx('tap'); showMap(); });
    $('s9-back4').addEventListener('click', function () { SH().sfx('tap'); if (LAYER > 1) { LAYER--; return showMap(); } close(); window.BraveSky4.open(window.BraveSky4.layerOpen(5) ? 5 : 4); });
    $('s9-wm').addEventListener('click', function () { window.BraveWorldMap.open(); });
    $('s9-next').addEventListener('click', function () { SH().sfx('tap'); 
      if (LAYER === 5) return A().toast(marsOpen() || window.BRAVE_UNLOCK_ALL ? '火星世界還在準備中，敬請期待！' : '先完成第五層的九個關卡，才能前往火星世界喔！');
      if (!layerOpen(LAYER + 1)) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的' + cnt() + '個關卡，才能前往' + CN[LAYER + 1] + '喔！'); }
      LAYER++; showMap(); });
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit); document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (stage) stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function holes() { return [].slice.call(root.querySelectorAll('.s9-hole')); }
  function msg(t, bad) { var m = $('s9-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's9-show' + (bad ? ' s9-bad' : ''); }
  function say() { return SH().Voice.play(S.mode === 'spell' ? 'audio/english/words/' + S.w.key + '.mp3' : 'audio/lauren/find_' + S.w.key + '.mp3'); }
  function floatText(t, el, bad) { var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t; f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop - 10) + 'px'; $('s9-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400); }
  function hud() {
    var h = SH().HP.get(STAGE), r = h.hp / h.max, f = $('s9-hpfill'), unit = LAYER === 4 ? 2 * DMG : DMG, pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('s9-potion'), t = '';
    $('s9-hp').textContent = h.hp; $('s9-hpmax').textContent = h.max; f.style.width = 100 * r + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    $('s9-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && r <= .4);
    $('s9-foefill').style.width = 100 * S.foeHp / S.l.hp + '%'; $('s9-foehp').textContent = S.foeHp + ' / ' + S.l.hp;
    for (var i = 0; i < S.l.hp / unit; i++) t += '<i class="' + (i < (S.l.hp - S.foeHp) / unit ? 's9-on' : '') + '">★</i>'; $('s9-stars').innerHTML = t;
  }
  function drink() {
    var sh = SH(), h = sh.HP.get(STAGE); if (!S || S.over || h.hp <= 0) return;
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); A().toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { A().toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin'); hud();
  }

  function screen(id) { ['s9-map', 's9-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s9-result').className = $('s9-how').className = $('s9-intro').className = 's5-overlay'; $('s9-result').innerHTML = ''; }
  function starHtml(n) { return [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 's9-on' : '') + '">★</i>'; }).join(''); }
  function showMap() {
    SH().Voice.stop(); S = null; screen('s9-map'); mode(''); var M = MAPS[LAYER], g = $('s9-next').style; root.classList.toggle('s9-nine', LAYER > 3); root.classList.toggle('s9-l5', LAYER === 5); var bg = DIR + M.img; $('s9-bg').src = window.BRAVE_ART && window.BRAVE_ART[bg] || bg;
    ['left', 'top', 'width', 'height'].forEach(function (k, i) { g[k] = M.gate[i] + 'px'; }); $('s9-wm').style.left = M.wm + 'px';
    $('s9-next').setAttribute('aria-label', LAYER < 5 ? '前往宇宙世界' + CN[LAYER + 1] : '火星世界入口'); $('s9-back4').textContent = LAYER > 1 ? '⬅ 宇宙世界' + CN[LAYER - 1] : '⬅ 天空之島第五層';
    var st = prog().stars, box = $('s9-nodes'), n = 0; box.innerHTML = '';
    BASE.slice(0, count()).forEach(function (_, i) {
      var l = level(i + 1), NODES = M.nodes, b = document.createElement('button'), lock = isLocked(l.n), got = st[l.n] || 0; if (got) n++;
      b.type = 'button'; b.className = 's9-node ' + (lock ? 's9-locked' : got ? 's9-done' : 's9-open'); b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.innerHTML = '<span class="s9-tag">' + (l.boss ? '👑 ' : '') + (lock ? '🔒' : starHtml(got)) + '</span>'; b.setAttribute('aria-label', '第 ' + LAYER + '-' + l.n + ' 關 ' + (lock ? '未開放' : got ? '已完成 ' + got + ' 顆星' : '可挑戰'));
      b.addEventListener('click', function () { if (lock) { SH().sfx('bad'); A().toast('先完成 ' + LAYER + '-' + (l.n - 1) + '，才能挑戰 ' + LAYER + '-' + l.n + ' 喔！'); return; } SH().sfxUnlock(); SH().sfx('tap'); gated(l); });
      box.appendChild(b);
    });
    window.BraveSkyChest.render(box, 'space' + LAYER); // 地圖寶箱 ×1
    $('s9-tip').textContent = CN[LAYER] + '進度 ' + n + ' / ' + count() + '　' + TIP[LAYER];
    var cur = box.querySelector('.s9-open') || box.firstChild; setTimeout(function () { try { cur.focus(); } catch (e) {} }, 60);
  }
  // 進關卡前先看一張單字魔法卡（和天空之島第三、四層相同）
  function gated(l) { if (window.BraveHunger && window.BraveHunger.block(function () { gated(l); })) return; // 夥伴餓了先餵飽
    if (l.boss) return bossIntro(l); var begin = INTRO[LAYER] && l.n === 1 ? howTo : begin0; var wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }
  function bossIntro(l) { $('s9-intro').className = 's5-overlay s5-show'; var g = $('s9-go'); g.onclick = function () { SH().Voice.stop(); SH().sfxUnlock(); SH().sfx('tap'); begin(l); }; setTimeout(function () { try { g.focus(); } catch (e) {} }, 60);
    SH().sfxUnlock(); SH().sfx('bad'); wait(500).then(function () { if (isOpen && $('s9-intro').classList.contains('s5-show')) SH().Voice.play('stage9/audio/space_dragon_zh.mp3'); }); }
  function pic(f) { return '<img src="' + DIR + f + '" alt="">'; }
  // 語音檔空白＝還沒錄，只顯示圖文、不顯示「再聽一次」
  var INTRO = {
    2: { t: '🚀 太空船裝貨怎麼玩？', voice: 'ship_how_zh.mp3', d: [['🔊', '聽兩個英文'], [pic('demo.webp'), '照順序點圖片'], [pic('ship.webp'), '裝滿就發射！']] },
    3: { t: '🪐 星球跳跳怎麼玩？', voice: 'hop_how_zh.mp3', d: [['🔊', '聽英文'], [pic('demo2.webp'), '選正確的星球'], ['💥', '跳三次就攻擊！']] }
  };
  // 第二、三層第 1 關：先用中文介紹玩法（語音＋三格圖），按開始或返回鍵會停止語音
  function howTo(l) {
    var o = INTRO[LAYER]; function talk() { if (o.voice) SH().Voice.play('stage9/audio/' + o.voice); }
    $('s9-how-t').textContent = o.t; $('s9-how-d').innerHTML = o.d.map(function (x, i) { return '<div class="s9-d' + (i + 1) + '"><b>' + (i + 1) + '</b>' + x[0] + '<span>' + x[1] + '</span></div>'; }).join('<i>➜</i>'); $('s9-how-say').style.display = o.voice ? '' : 'none';
    $('s9-how').className = 's5-overlay s5-show'; var g = $('s9-how-go'); $('s9-how-say').onclick = function () { SH().sfxUnlock(); talk(); };
    g.onclick = function () { SH().Voice.stop(); SH().sfxUnlock(); SH().sfx('tap'); $('s9-how').className = 's5-overlay'; begin(l); }; setTimeout(function () { try { g.focus(); } catch (e) {} }, 60);
    wait(300).then(function () { if (isOpen && $('s9-how').classList.contains('s5-show')) talk(); });
  }
  function mode(m) { ['s9-holes', 's9-ship', 's9-hop', 's9-spell'].forEach(function (id, i) { $(id).classList.toggle('s9-on', MODES[i] === m); }); $('s9-play').classList.toggle('s9-spelling', m === 'spell' || !m && LAYER === 4); if (S) S.mode = m; }
  function modeOf(q) { if (LAYER === 5) { var ms = MIX[S.l.n - 1]; return ms[(q || 0) % ms.length]; } return MODES[LAYER - 1]; }
  function begin0(l) { begin(l); }
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(); if (SH().HP.get(STAGE).hp <= 0) SH().HP.restart(STAGE);
    var keys = S && S.keys, foe = l.boss ? BOSS.id : foeFor(l.n);
    screen('s9-play');
    S = { l: l, foe: foe, foeHp: l.hp, list: [], w: null, wv: 0, hits: 0, wrongs: 0, wrongNow: 0, miss: 0, combo: 0, maxCombo: 0, busy: true, results: {}, keys: keys, last: -1, q: 0, v: 0 }; mode('');
    if (!l.boss) { var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen })); }
    $('s9-me-img').src = $('s9-hero-img').src = img('/game/' + s.lead + '.png'); $('s9-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('s9-foe-img').src = l.boss ? BOSS.img : img('/game/' + foe + '.png'); $('s9-foe-name').textContent = LAYER + '-' + l.n + (l.boss ? '　👑 大魔王 ' + BOSS.name : '　野生 ' + a.kt[foe].n); foeCls(''); $('s9-hero').className = '';
    $('s9-text').textContent = '準備好了嗎？'; down(); hud(); msg(HOW[modeOf()]);
    var me = S; wait(1900).then(function () { if (me === S) ask(); });
  }
  function foeCls(c) { $('s9-foe').className = c + (S && S.l.boss ? ' s9-boss' : ''); }
  function draw() { if (!S.list.length) S.list = window.BraveWordRule.deck(wordList(), SH().shuffle); return S.list.pop(); }
  // 從題庫補滿 n 個不重複、圖片不會太像的單字
  function fill(ws, n) { SH().shuffle(wordList()).forEach(function (w) { if (ws.length < n && !ws.some(function (x) { return x.key === w.key || alike(x.key, w.key); })) ws.push(w); }); return ws; }
  function em(w) { return '<em>' + w.label + '</em>'; }
  function ask() {
    var me = S, m = modeOf(S.q), n = S.l.n; S.q++; S.wrongNow = 0; S.miss = 0; S.busy = true; mode(m); if (LAYER === 5) { $('s9-text').textContent = ''; msg(HOW[m]); }
    if (m === 'spell') return askSpell();
    S.w = draw(); if (m === 'ship') return askShip(LAYER === 5 ? (n < 5 ? 2 : 3) : n < 4 ? 2 : n < 7 ? (S.q % 2 ? 2 : 3) : 3, n < 4 ? 4 : n < 7 ? 5 : 6);
    $('s9-text').innerHTML = 'Find the ' + em(S.w); if (m === 'hop') askHop(n < 4 ? 2 : 3);
    say(); wait(900).then(function () { if (me !== S) return; if (m === 'mole') wave(); else S.busy = false; });
  }
  function retry() { var me = S; if (S.mode === 'ship') return saySeq(); say(); return wait(800).then(function () { if (me !== S) return; if (S.mode === 'mole') return wave(); S.busy = false; if (S.wrongNow >= 2) hopNow().forEach(function (b) { b.classList.toggle('s9-hint', b._k === S.w.key); }); }); }

  /* ---------- 太空船裝貨：連續聽 2～3 個，依順序點貨物 ---------- */
  function askShip(len, total) {
    var ws = fill([S.w], total), box = $('s9-cargo'), cells = SH().shuffle([0, 1, 2, 3, 4, 5]); S.seq = ws.slice(0, len); S.at = 0;
    $('s9-text').innerHTML = S.seq.map(function (w, i) { return '<small>' + (i + 1) + '</small>' + em(w); }).join(' ➜ ');
    $('s9-slots').innerHTML = S.seq.map(function (w, i) { return '<div class="s9-slot"><b>' + (i + 1) + '</b></div>'; }).join(''); box.innerHTML = '';
    ws.map(function (w, i) { return [cells[i], w]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) {
      var b = document.createElement('button'), w = c[1]; b.type = 'button'; b.className = 's9-cargo'; b._k = w.key; b.setAttribute('data-key', w.key); b.setAttribute('aria-label', '貨物');
      b.style.left = (40 + (c[0] % 3) * 315) + 'px'; b.style.top = (c[0] < 3 ? 14 : 194) + 'px'; b.innerHTML = '<img src="' + img(w.img) + '" alt="">';
      b.addEventListener('click', function () { load(b); }); box.appendChild(b);
    });
    saySeq();
  }
  function saySeq() {
    var me = S, tok = ++S.v, slots = $('s9-slots').children, i = 0; S.busy = true;
    return (function next() {
      if (me !== S || tok !== S.v) return; [].forEach.call(slots, function (x, j) { x.classList.toggle('s9-now', j === i); });
      if (i >= S.seq.length) { S.busy = false; if (S.wrongNow >= 2) hintCargo(); return; }
      var t = Date.now(); return Promise.race([SH().Voice.play('audio/lauren/find_' + S.seq[i].key + '.mp3'), wait(3000)]).then(function () { return wait(Math.max(150, 900 - (Date.now() - t))); }).then(function () { i++; return next(); });
    })();
  }
  function hintCargo() { [].forEach.call($('s9-cargo').children, function (b) { b.classList.toggle('s9-hint', b._k === S.seq[S.at].key); }); }
  function load(b) {
    if (!S || S.busy || S.over || b.classList.contains('s9-gone')) return; SH().sfxUnlock(); var me = S, w = S.seq[S.at], ok = b._k === w.key; S.w = w; grade(ok);
    if (!ok) { b.classList.add('s9-no'); setTimeout(function () { b.classList.remove('s9-no'); }, 900); return strikeBack(S.seq.some(function (x) { return x.key === b._k; }) ? '順序不對喔！再聽一次' : '不是這個喔！再聽一次'); }
    var sl = $('s9-slots').children[S.at], foc = document.activeElement === b; SH().sfx('ok'); b.classList.add('s9-gone'); b.classList.remove('s9-hint'); b.disabled = true; sl.innerHTML = '<img src="' + img(w.img) + '" alt="">'; sl.classList.add('s9-full'); S.at++;
    if (S.at < S.seq.length) { if (S.wrongNow >= 2) hintCargo(); if (foc || S.keys) focusNear($('s9-cargo').querySelectorAll('button:not(:disabled)'), null, b); return; }
    S.busy = true; combo('裝好了，發射！');
    wait(500).then(function () { if (me !== S) return; $('s9-beam').className = 's9-fire'; $('s9-craft').className = 's9-kick'; A().attack(); setTimeout(function () { $('s9-beam').className = ''; $('s9-craft').className = ''; }, 650); return wait(380).then(function () { if (me === S) damage(S.seq.length); }); });
  }

  /* ---------- 星球跳跳：三排星球通往怪獸，聽一個英文跳一排，跳完三排就攻擊 ---------- */
  var HOPS = 3;
  function hopNow() { return S && S.rows ? S.rows[S.at] || [] : []; }
  function askHop(n) {
    var box = $('s9-planets'), d = A().get(), used = [S.w]; box.innerHTML = ''; S.at = 0; S.rows = []; $('s9-jumper-img').src = img(window.BraveGear ? window.BraveGear.hero() : '/game/' + (d.hero || 'boy') + '.png');
    while (used.length < HOPS) { var w = draw(); if (!used.some(function (x) { return x.key === w.key; })) used.push(w); }
    S.seq = used;
    used.forEach(function (w, c) {
      S.rows.push(SH().shuffle(fill([w], n)).map(function (x, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 's9-planet'; b._k = x.key; b.setAttribute('aria-label', '星球'); b.disabled = true;
        b._x = 285 + c * 280; b._y = (n === 2 ? [190, 450] : [105, 325, 545])[i]; b.style.left = b._x + 'px'; b.style.top = b._y + 'px'; b.innerHTML = '<span><img src="' + img(x.img) + '" alt=""></span>';
        b.addEventListener('click', function () { hop(b); }); box.appendChild(b); return b;
      }));
    });
    jumper(70, 400, true); openRow();
  }
  function jumper(x, y, now) { var j = $('s9-jumper'); j.className = now ? 's9-still' : ''; void j.offsetWidth; j.style.transform = 'translate(' + (x - 70) + 'px,' + (y - 140) + 'px)'; if (!now) j.className = 's9-jump'; }
  // 輪到的這一排才看得到圖片、才能按
  function openRow() { var l = hopNow(); l.forEach(function (b) { b.disabled = false; b.setAttribute('data-key', b._k); b.classList.add('s9-now'); }); if (S.keys && l[0]) l[0].focus(); }
  function hop(b) {
    if (!S || S.busy || S.over || hopNow().indexOf(b) < 0) return; SH().sfxUnlock(); S.busy = true; var me = S, ok = b._k === S.w.key; grade(ok);
    if (!ok) { b.classList.add('s9-no'); setTimeout(function () { b.classList.remove('s9-no'); }, 900); return strikeBack(); }
    if (S.keys || document.activeElement === b) S.keys = S.keys || b.matches(':focus-visible');
    SH().sfx('ok'); hopNow().forEach(function (x) { x.disabled = true; x.classList.remove('s9-now', 's9-hint'); x.classList.add(x === b ? 's9-on' : 's9-off'); }); jumper(b._x, b._y - 40); S.at++;
    if (S.at >= HOPS) { combo('跳到了，攻擊！'); return wait(750).then(function () { if (me === S) strike(HOPS); }); }
    combo('跳得好！');
    wait(700).then(function () { if (me !== S) return; S.wrongNow = 0; S.w = S.seq[S.at]; $('s9-text').innerHTML = 'Find the ' + em(S.w); openRow(); say(); return wait(700).then(function () { if (me === S) S.busy = false; }); });
  }

  /* ---------- 第四層 字母方塊（和天空之島第二層同一種玩法）：字母從天空掉下來，照順序射中拼出單字；拼完一個單字攻擊一次 ---------- */
  var SPELL = [0, { len: [3, 4], max: 4, v: 46 }, { len: [3, 4], max: 4, v: 48 }, { len: [3, 4], max: 5, v: 50 }, { len: [4, 5], max: 5, v: 52 }, { len: [4, 5], max: 6, v: 54 }, { len: [5, 9], max: 6, v: 56 }, { len: [5, 9], max: 6, v: 57 }, { len: [5, 9], max: 7, v: 58 }, { len: [3, 9], max: 7, v: 58 }];
  var SKY = { x0: 400, x1: 1200, top: 150, bottom: 640, size: 96 }, SPELL_WRONG = 3, raf = 0;
  function spellWords() { return window.BraveSky2._words().map(function (w) { return { key: w.key, img: w.img, label: w.key }; }); }
  function askSpell() {
    if (!S.slist || !S.slist.length) { var c = SPELL[S.l.n].len, last = S.w && S.w.key; S.slist = window.BraveWordRule.deck(spellWords().filter(function (w) { return w.key.length >= c[0] && w.key.length <= c[1] && w.key !== last; }), SH().shuffle); }
    S.w = S.slist.pop(); S.idx = 0; S.blocks = []; S.spawnT = S.t0 = 0; $('s9-letters').innerHTML = ''; $('s9-big').className = '';
    var up = S.w.key.toUpperCase().split(''); $('s9-pic').src = img(S.w.img);
    $('s9-word').innerHTML = up.map(function (c) { return '<b>' + c + '</b>'; }).join(''); $('s9-wslots').innerHTML = up.map(function () { return '<i></i>'; }).join('');
    markSpell(); S.busy = false; say(); fall();
  }
  function need() { return S.w.key.toUpperCase().charAt(S.idx); }
  function markSpell() {
    var a = $('s9-wslots').children, b = $('s9-word').children, up = S.w.key.toUpperCase();
    for (var i = 0; i < a.length; i++) { a[i].textContent = i < S.idx ? up.charAt(i) : ''; a[i].className = i < S.idx ? 's6-fill' : i === S.idx ? 's6-cur' : ''; b[i].className = i < S.idx ? 's6-got' : i === S.idx ? 's6-cur' : ''; }
  }
  function fall() {
    cancelAnimationFrame(raf); var me = S;
    (function f(t) {
      if (me !== S || S.busy || S.over || !isOpen) return;
      var dt = S.t0 && t ? Math.min(.12, (t - S.t0) / 1000) : 0, c = SPELL[S.l.n]; S.t0 = t; S.spawnT -= dt;
      if (S.spawnT <= 0 && S.blocks.length < c.max) { drop(); S.spawnT = 1.1 + Math.random() * .6; }
      S.blocks.slice().forEach(function (b) { b.y += c.v * b.v * dt; b.el.style.transform = 'translate3d(' + b.x.toFixed(0) + 'px,' + b.y.toFixed(0) + 'px,0)'; if (b.y > SKY.bottom) gone(b, 's6-fade'); });
      raf = requestAnimationFrame(f);
    })();
  }
  function drop(want) { // 畫面上一定有下一個需要的字母
    var K = window.BraveSky2, nd = need(), has = S.blocks.some(function (b) { return b.ch === nd && b.y < SKY.bottom - 180; }), others = K.abc.split('').filter(function (c) { return c !== nd; });
    var ch = want || (!has || Math.random() < .3 ? nd : others[Math.floor(Math.random() * others.length)]), x, n = 0;
    do { x = SKY.x0 + Math.random() * (SKY.x1 - SKY.x0 - SKY.size); n++; } while (n < 12 && S.blocks.some(function (b) { return Math.abs(b.x - x) < SKY.size + 16 && b.y < SKY.top + 160; }));
    var col = K.colors[Math.floor(Math.random() * K.colors.length)], el = document.createElement('button'), b = { el: el, ch: ch, x: x, y: SKY.top - 40, v: .85 + Math.random() * .3 };
    el.type = 'button'; el.className = 's6-block'; el.setAttribute('aria-label', '字母 ' + ch); el.style.setProperty('--c1', col[0]); el.style.setProperty('--c2', col[1]); el.innerHTML = '<span>' + ch + '</span>';
    el.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)';
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); if (S) S.keys = false; zap(b); });
    el.addEventListener('click', function (e) { if (e.detail === 0) zap(b); }); // 遙控器確認鍵
    $('s9-letters').appendChild(el); S.blocks.push(b); return b;
  }
  function gone(b, c) {
    var i = S.blocks.indexOf(b), foc = document.activeElement === b.el; if (i >= 0) S.blocks.splice(i, 1); b.dead = true; b.el.classList.add(c); b.el.disabled = true; setTimeout(function () { b.el.remove(); }, 450);
    if (foc && S.keys && S.blocks.length) S.blocks.slice().sort(function (p, q) { return Math.abs(p.x - b.x) - Math.abs(q.x - b.x); })[0].el.focus(); // 遙控器：自動移到最近的方塊
  }
  function zap(b) {
    if (!S || S.mode !== 'spell' || S.busy || S.over || b.dead) return; var me = S, ok = b.ch === need(), hero = $('s9-hero'); SH().sfxUnlock(); window.BraveSky2.laser(ok);
    var hx = 210, hy = 590, tx = b.x + 48, ty = b.y + 48, e = document.createElement('div'); e.className = 's6-beam'; e.style.left = hx + 'px'; e.style.top = hy + 'px'; e.style.width = Math.hypot(tx - hx, ty - hy) + 'px'; e.style.transform = 'rotate(' + Math.atan2(ty - hy, tx - hx) + 'rad)'; $('s9-fx').appendChild(e); setTimeout(function () { e.remove(); }, 380);
    hero.className = ''; void hero.offsetWidth; hero.className = 's9-shoot';
    if (ok) { SH().sfx('ok'); S.idx++; gone(b, 's6-pop'); markSpell(); if (S.idx >= S.w.key.length) spelled(); return; }
    // 射錯：和天空之島第二層一樣，只扣一點點體力、提示要找的字母
    S.wrongs++; S.wrongNow++; S.combo = 0; SH().sfx('bad'); b.el.classList.remove('s6-no'); void b.el.offsetWidth; b.el.classList.add('s6-no');
    var r = SH().HP.damage(STAGE, SPELL_WRONG), w = $('s9-word').children[S.idx]; hud(); floatText('-' + r.dealt, hero, true); msg('不是 ' + b.ch + ' 喔！要找「' + need() + '」', true);
    w.classList.remove('s6-flash'); void w.offsetWidth; w.classList.add('s6-flash');
    if (r.hp <= 0) { S.busy = true; wait(800).then(function () { if (me === S) rest(); }); }
  }
  function spellHint() {
    if (!S || S.mode !== 'spell' || S.busy || S.over) return; SH().sfxUnlock(); SH().sfx('tap'); SH().Stats.hint(S.w.key);
    var nd = need(), b = S.blocks.filter(function (x) { return x.ch === nd; })[0] || drop(nd); S.blocks.forEach(function (x) { x.el.classList.toggle('s6-glow', x === b); });
    if (S.keys) b.el.focus(); msg('找找看發光的「' + nd + '」！'); say();
  }
  function spelled() {
    var me = S, big = $('s9-big'), w = S.w; S.busy = true; cancelAnimationFrame(raf); S.blocks.slice().forEach(function (b) { gone(b, 's6-fade'); });
    SH().Stats.answer(w.key, !S.wrongNow, 'stage9'); S.results[w.key] = S.wrongNow ? 'retry' : 'first'; combo('拼對了！');
    big.innerHTML = '<img src="' + img(w.img) + '" alt=""><b>' + w.key.toUpperCase() + '</b>'; big.className = ''; void big.offsetWidth; big.className = 's9-show'; SH().sfx('win'); say();
    wait(1100).then(function () { if (me === S) strike(2, function () { big.className = ''; }); }); // 一個單字 100 傷害
  }

  /* ---------- 各種玩法共用：計分、攻擊、反擊 ---------- */
  function grade(ok) { SH().Stats.answer(S.w.key, ok, 'stage9'); if (!ok) S.results[S.w.key] = 'retry'; else if (!S.results[S.w.key]) S.results[S.w.key] = 'first'; }
  function combo(t) { S.combo = S.wrongNow ? 0 : S.combo + 1; S.maxCombo = Math.max(S.maxCombo, S.combo); S.hits++; msg(S.combo >= 2 ? S.combo + ' COMBO！' : t); }
  function strike(n, after) { var me = S; $('s9-hero').className = 's9-attack'; A().attack(); return wait(320).then(function () { if (me === S) return damage(n, after); }); }
  function damage(n, after) {
    var a = A(), me = S, d = DMG * n; SH().sfx('hit'); foeCls('s9-hit'); S.foeHp = Math.max(0, S.foeHp - d); hud(); floatText('-' + d, $('s9-foe'), true);
    var v = a.get(), m = Object.assign({}, v.mons); m[v.lead] = (m[v.lead] || 0) + 5 * n; a.set(Object.assign({}, v, { correct: v.correct + n, mons: m }));
    return wait(650).then(function () { if (me !== S) return; if (after) after(); $('s9-hero').className = ''; foeCls(''); if (S.foeHp <= 0) win(); else ask(); });
  }
  function strikeBack(t, before) {
    var sh = SH(), me = S; S.busy = true; S.v++; S.wrongs++; S.wrongNow++; S.combo = 0; sh.sfx('bad'); msg(t || '不是這個喔！再聽一次', true);
    wait(900).then(function () { if (me !== S) throw 0; if (before) before(); foeCls('s9-strike'); return wait(300); }).then(function () {
      if (me !== S) throw 0; var r = sh.HP.damage(STAGE, S.l.boss ? BOSS_HIT : FOE_HIT); $('s9-hero').className = 's9-hurt'; sh.sfx('hit'); hud(); floatText('-' + r.dealt, $('s9-hero'), true);
      return wait(500).then(function () { if (me !== S) throw 0; foeCls(''); $('s9-hero').className = ''; if (r.hp <= 0) return rest(); return retry(); });
    }).catch(function () {});
  }

  /* ---------- 打地鼠 ---------- */
  function down() { holes().forEach(function (h) { h.classList.remove('s9-up', 's9-glow'); h.removeAttribute('data-key'); }); }
  // 一波地鼠：一定有一隻舉著正確答案；打中 3 次後從 2 隻變 3 隻、停留變短；用遙控器時停久一點
  function wave() {
    var sh = SH(), me = S, tok = ++S.wv, n = S.foeHp > S.l.hp / 2 ? S.l.a : S.l.b, stay = S.l.stay * (S.keys ? 1.7 : 1), hs = holes();
    var pos = sh.shuffle([0, 1, 2, 3, 4, 5].filter(function (i) { return i !== S.last; })).slice(0, n); S.last = pos[0];
    var ws = fill([S.w], n);
    pos.forEach(function (p, i) { var h = hs[p]; h.classList.remove('s9-bonk', 's9-ha'); h.setAttribute('data-key', ws[i].key); h.querySelector('.s9-sign img').src = img(ws[i].img); h.classList.add('s9-up'); if (!i && (S.wrongNow >= 2 || S.miss >= 3)) h.classList.add('s9-glow'); });
    sh.sfx('tap'); S.busy = false;
    wait(stay).then(function () {
      if (me !== S || tok !== S.wv || S.busy) return;
      S.busy = true; S.miss++; down(); say(); // 沒打到不扣血，再唸一次
      wait(900).then(function () { if (me === S) wave(); });
    });
  }
  function hit(h) {
    if (!S || S.busy || S.over) return; SH().sfxUnlock();
    var k = h.getAttribute('data-key'); if (!k) return; // 空洞：沒事
    S.busy = true;
    var ham = document.createElement('div'); ham.className = 's9-ham'; ham.textContent = '🔨'; h.appendChild(ham); setTimeout(function () { ham.remove(); }, 420);
    var me = S, ok = k === S.w.key; grade(ok); h.classList.remove('s9-glow');
    if (!ok) { h.classList.add('s9-ha'); return strikeBack('', function () { down(); h.classList.remove('s9-ha'); }); }
    h.classList.add('s9-bonk'); SH().sfx('ok'); combo('打中了！');
    wait(700).then(function () { if (me !== S) return; down(); strike(LAYER === 5 ? 2 : 1, function () { h.classList.remove('s9-bonk'); }); });
  }
  function dismissReward() { [].forEach.call(document.querySelectorAll('button'), function (b) { if (!root.contains(b) && /太棒了/.test(b.textContent)) b.click(); }); }
  function show(html, first) { var b = $('s9-result'); b.innerHTML = '<div class="s5-card-big">' + html + '</div>'; b.className = 's5-overlay s5-show'; var l = S.l; $('s9-again').addEventListener('click', function () { begin(l); }); $('s9-exit').addEventListener('click', showMap); var nx = $('s9-r-next'); if (nx) nx.addEventListener('click', function () { gated(level(l.n + 1)); }); setTimeout(function () { try { $(first).focus(); } catch (e) {} }, 60); }
  var ROW = '<button class="s5-btn s5-sub" id="s9-exit" type="button">回地圖</button>', AGAIN = '<button class="s5-btn s5-go" id="s9-again" type="button">再玩一次</button>';
  function win() {
    var sh = SH(), a = A(), me = S, v = a.get(), ball = (v.wins + 1) % 2 === 0, m = Object.assign({}, v.mons); S.over = true;
    var d = prog(), stars = S.wrongs === 0 ? 3 : S.wrongs <= 2 ? 2 : 1, first1 = !d.stars[S.l.n]; if (LAYER === 5 && first1) d.mars = true; d.stars[S.l.n] = Math.max(d.stars[S.l.n] || 0, stars); try { localStorage.setItem(key(LAYER), JSON.stringify(d)); } catch (e) {}
    foeCls('s9-down'); sh.Stats.endRound(S.results); m[v.lead] = (m[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: m })); if (window.BraveGear) window.BraveGear.win(S.l.boss ? null : S.foe);
    sh.sfx('win'); msg('VICTORY!');
    wait(1200).then(function () {
      if (me !== S) return; dismissReward(); var boss = S.l.boss, nc = boss && !(window.BraveGear && window.BraveGear.sword()), n = a.get().balls, name = boss ? '大魔王 ' + BOSS.name : '野生 ' + a.kt[S.foe].n;
      // 第一次打倒宇宙龍：和天空龍、森林龍一樣，三個寶箱抽一個
      if (boss && !prog().draw && !S.prize) { S.prize = {}; return window.BraveSky4.chestIn($('s9-result'), BOSS.name, function (p) { var d = prog(); d.draw = { prize: p.id, at: Date.now() }; try { localStorage.setItem(key(LAYER), JSON.stringify(d)); } catch (e) {} }).then(function (p) { if (me === S) { S.prize = p; result(); } }); }
      result(); function result() {
      var ws = (LAYER === 4 ? spellWords() : LAYER === 5 ? spellWords().concat(wordList()).filter(function (w, i, a) { return a.findIndex(function (x) { return x.key === w.key; }) === i; }) : wordList()).filter(function (w) { return S.results[w.key]; }).map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + w.label.toUpperCase() + '</span>'; }).join('');
      show('<div class="s5-ribbon">' + LAYER + '-' + S.l.n + ' 過關！</div><div class="s9-tag" style="position:static;transform:none;margin-top:16px;align-self:center;display:inline-block;font-size:44px;line-height:56px">' + starHtml(stars) + '</div><div class="s5-r-t">打敗了' + name + '！</div>' + (S.prize ? '<div class="s5-r-msg">🎁 寶箱禮物：' + S.prize.text + '</div>' : '') + '<div class="s5-r-words">' + ws + '</div><div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (ball ? '　衝擊球 +1' : '') + '　最高 COMBO ' + S.maxCombo + '　打錯 ' + S.wrongs + ' 次</div><div class="s5-r-msg" id="s9-r-msg">' + (S.l.n === count() ? (layerDone(LAYER) ? '🎉 宇宙世界' + CN[LAYER] + '全部完成！' + (LAYER < 5 && first1 ? CN[LAYER + 1] + '開通了！' : '') : '') : first1 ? '🔓 ' + LAYER + '-' + (S.l.n + 1) + ' 開通了！' : '') + '</div>' +
        '<div class="s5-row">' + ROW + (nc ? '' : '<button class="s5-btn s5-ball" id="s9-ball" type="button" style="display:inline-flex;align-items:center;white-space:nowrap"' + (n > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">捕捉 ' + a.kt[S.foe].n + '（剩 ' + n + ' 顆）</button>') + AGAIN + (S.l.n < count() ? '<button class="s5-btn s5-go" id="s9-r-next" type="button">下一關</button>' : '') + '</div>', S.l.n < count() ? 's9-r-next' : 's9-again');
      if (!nc) $('s9-ball').addEventListener('click', throwBall); }
    });
  }
  function throwBall() {
    var a = A(), v = a.get(), foe = S && S.foe; if (!S || S.caught || v.balls <= 0) return; S.caught = true;
    var first = v.mons[foe] == null, m = Object.assign({}, v.mons); if (first) m[foe] = 0; var sn = Object.assign({}, v.seen); sn[foe] = 1; a.set(Object.assign({}, v, { balls: v.balls - 1, mons: m, seen: sn }));
    if (window.__braveCatch) window.__braveCatch(foe); $('s9-ball').remove();
    window.BraveSky.catchScene(foe, a.kt[foe].n, $('s9-result')).then(function () { var e = $('s9-r-msg'); if (e) e.textContent = first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！'; });
  }
  function rest() { S.over = true; SH().HP.restart(STAGE); SH().Stats.endRound(S.results); SH().Voice.stop(); show('<div class="s5-ribbon">休息一下！</div><div class="s5-r-t">' + A().kt[A().get().lead].n + ' 累了，補滿體力再試一次吧！</div><div class="s5-row">' + ROW + AGAIN + '</div>', 's9-again'); }

  function onKey(e) {
    if (!isOpen || window.BraveSky.popupKey(e)) return; var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if ($('s9-result').querySelector('.s8-draw')&& $('s9-result').classList.contains('s5-show')) return; if ($('s9-play').classList.contains('s5-on')) showMap(); else if ($('s9-intro').classList.contains('s5-show') || $('s9-how').classList.contains('s5-show')) { SH().Voice.stop(); screen('s9-map'); } else close(); return; }
    if (!/Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (S) S.keys = true;
    if ($('s9-intro').classList.contains('s5-show')) return $('s9-go').focus();
    if ($('s9-how').classList.contains('s5-show')) return $(document.activeElement === $('s9-how-go') && INTRO[LAYER].voice ? 's9-how-say' : 's9-how-go').focus();
    if ($('s9-map').classList.contains('s5-on')) { var ml = window.BraveSky.mapButtons($('s9-map'), $('s9-nodes')), mi = ml.indexOf(document.activeElement); ml[mi < 0 ? 0 : (mi + (/Right|Down/.test(k) ? 1 : ml.length - 1)) % ml.length].focus(); return; }
    var res = $('s9-result').classList.contains('s5-show'), l = res ? [].slice.call($('s9-result').querySelectorAll('button:not(:disabled)')) : holes(), i = l.indexOf(document.activeElement), n;
    if (!res && S && S.mode === 'spell') { // 左右：在字母方塊之間移動；上下：到「再聽一次」「提示」
      var hp2 = [$('s9-say2'), $('s9-hint')], cur = document.activeElement, low = hp2.indexOf(cur) >= 0; l = (k === 'ArrowDown' || (low && k !== 'ArrowUp')) ? hp2 : S.blocks.slice().sort(function (a, b) { return a.x - b.x; }).map(function (b) { return b.el; });
      if (!l.length) return; i = l.indexOf(cur); return l[i < 0 ? 0 : (i + (/Right|Down/.test(k) ? 1 : l.length - 1)) % l.length].focus();
    }
    if (!res && S && S.mode !== 'mole') { var g = [].slice.call(S.mode === 'ship' ? $('s9-cargo').querySelectorAll('button:not(:disabled)') : S.mode === 'hop' ? hopNow() : []); if (S.mode === 'hop' && g.length) { var gi = g.indexOf(document.activeElement); return g[gi < 0 ? 0 : (gi + (/Right|Down/.test(k) ? 1 : g.length - 1)) % g.length].focus(); } return focusNear(g, g.indexOf(document.activeElement) < 0 ? null : k, document.activeElement); }
    if (i < 0) n = 0; else if (res) n = (i + (/Right|Down/.test(k) ? 1 : l.length - 1)) % l.length;
    else if (/Up|Down/.test(k)) n = (i + 3) % 6; else n = (i + (k === 'ArrowRight' ? 1 : 5)) % 6;
    if (l[n]) l[n].focus();
  }
  // 遙控器：往指定方向找最近的一個；沒有就留在原地
  function focusNear(list, k, from) {
    list = [].slice.call(list); if (!list.length) return; if (!from || !list.length) return list[0].focus();
    function c(b) { return b._x != null ? [b._x, b._y] : [b.offsetLeft, b.offsetTop]; }
    var f = c(from), best = null, d = 1e9; list.forEach(function (b) {
      if (b === from) return; var q = c(b), x = q[0] - f[0], y = q[1] - f[1], h = /Left|Right/.test(k || ''), m = k === 'ArrowLeft' ? -x : k === 'ArrowRight' ? x : k === 'ArrowUp' ? -y : k === 'ArrowDown' ? y : 1;
      if (k && m < 60) return; var v = k ? m + 2 * Math.abs(h ? y : x) : Math.abs(x) + Math.abs(y); if (v < d) { d = v; best = b; }
    });
    if (best) best.focus();
  }
  function open(L) {
    if (L >= 1 && L <= 5) LAYER = +L;
    if (!A() || !A().get() || !SH()) return;
    ['BraveSky', 'BraveSky2', 'BraveSky3', 'BraveSky4'].forEach(function (k) { if (window[k]) window[k].close(); });
    SH().sfxUnlock(); try { SH().Voice.unlock(); } catch (e) {}
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s9-open'); fit(); showMap();
  }
  function close() { SH().Voice.stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); root.classList.remove('s9-open'); }
  // 設定／背包／夥伴／商店：開啟原本的畫面，關掉後回到宇宙世界
  var backTimer = null;
  function dock(label) {
    var a = A(); SH().sfxUnlock(); close();
    var go = function () { var b = document.querySelector('.dock-btn[aria-label="' + label + '"]'); if (b) b.click(); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 300); } else go();
    clearInterval(backTimer); var t0 = Date.now();
    backTimer = setInterval(function () { if (isOpen) return clearInterval(backTimer); if (Date.now() - t0 > 600 && a.screen() === 'map' && !document.querySelector('.sheet')) { clearInterval(backTimer); open(); } }, 300);
  }
  // 大地圖選單：加上「宇宙世界」四層（選單重畫時一起更新；從宇宙世界前往別處時先關閉本畫面）
  (function world() {
    var sky = $('wm-sky'); if (!sky) return setTimeout(world, 300);
    var sec = document.createElement('div'); sec.className = 'wm-sec'; sec.innerHTML = '<h2>🚀 宇宙世界</h2><div class="wm-row" id="wm-space"></div>'; sky.parentNode.parentNode.insertBefore(sec, $('wm-close'));
    function fill() {
      var row = $('wm-space'); row.innerHTML = '';
      [1, 2, 3, 4, 5].forEach(function (L) {
        var ok = layerOpen(L), here = isOpen && LAYER === L, why = L === 1 ? '先完成天空之島第五層' : '先完成' + CN[L - 1] + '的' + cnt(L - 1) + '個關卡', b = document.createElement('button');
        b.type = 'button'; b.className = 'wm-item wm-space' + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + '宇宙世界 ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : GAME[L]) + '</small>';
        b.addEventListener('click', function () {
          if (!ok) { SH().sfx('bad'); A().toast(why); return; } SH().sfx('tap'); window.BraveWorldMap.close();
          if (window.BraveStage4 && window.BraveStage4.close) window.BraveStage4.close();
          if (A().screen() !== 'map') { A().toMap(); setTimeout(function () { open(L); }, 350); } else open(L);
        });
        row.appendChild(b);
      });
    }
    new MutationObserver(fill).observe(sky, { childList: true });
    $('wm').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.wm-item'); if (b && isOpen && !b.classList.contains('wm-space') && !b.classList.contains('wm-lock')) close(); }, true);
  })();
  window.BraveMole = { marsOpen: marsOpen, dinoOld: dinoOld, dinoOpen: dinoOpen, layerOpen: layerOpen, _level: function (L, n) { var k = LAYER; LAYER = L; var l = level(n); LAYER = k; return l; }, layer: function () { return LAYER; }, open: open, close: close, words: allWords, _state: function () { return S; } };

  // 正式入口：天空之島第四層地圖的「宇宙世界」、大地圖選單；測試網址（關卡全開放）另有地圖上方按鈕
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#s8-next') && window.BraveSky4.layer() === 5 && window.BraveSky4.spaceOpen()) { e.preventDefault(); e.stopPropagation(); open(1); } }, true);
  (function entry() { if (!document.body || !A() || !A().get() || !SH()) return setTimeout(entry, 200); if (!window.BRAVE_UNLOCK_ALL) return; var b = document.createElement('button'); b.id = 's9-enter'; b.type = 'button'; b.textContent = '🚀 宇宙世界試玩'; b.addEventListener('click', function () { open(1); }); document.body.appendChild(b); })();
})();
