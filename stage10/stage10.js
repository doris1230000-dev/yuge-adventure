/* 恐龍世界第一～四層（每層七關、1 個一般寶箱、2 個注音寶箱；存檔 bpmf-dino1-v1～dino4-v1；宇宙世界第四層完成後開放）
 * 戰鬥規則（HP、攻擊、反擊、星星、獎勵、捕捉）和宇宙世界相同；體力用 BraveHP(10)；學習紀錄 src: stage10
 * 玩法：第一層 恐龍快跑｜第二層 修吊橋｜第三層 恐龍漂流｜第四層 長頸龍長高高；火山大砲給天空之島第四層用（battle）
 * 電視效能：動畫只動 transform、opacity，不用 filter／模糊 */
/* 2026-12-28：同一套引擎也給「海底世界」用（五層、每層九關、第五層第 9 關大魔王；存檔 bpmf-sea1-v1～sea5-v1；恐龍世界第四層完成後開放）
 * 兩個世界的不同處都寫在 WORLDS，目前的世界是 W */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; }, A = function () { return window.__braveApi; };
  var EXT = null; // 外部關卡（天空之島第四層的火山大砲）：BraveDino.battle(cfg)，cfg 和 BraveStage4.battle 相同
  function STAGE() { return EXT ? EXT.stage : W.stage; }
  var DMG = 50, FOE_HIT = 10, BOSS_HIT = 15, BOSS_HP = 800, DIR = 'stage10/img/', LAYER = 1, CN = ['', '第一層', '第二層', '第三層', '第四層', '第五層'], NUM = { 7: '七', 9: '九' };
  function key(L, w) { return 'bpmf-' + (w || W).id + L + '-v1'; }
  var HPS = [250, 300, 300, 350, 400, 400, 500], SEA_HPS = [250, 250, 300, 300, 350, 350, 400, 400, 500]; // 和宇宙世界一樣；每往上一層 +50
  // 第四層第 7 關：大魔王（和宇宙龍同規則：體力 800、反擊 15、不能捕捉、第一次打倒抽寶箱），四種玩法輪流出現
  function level(n) { if (LAYER === W.layers && n === W.count) return { n: n, boss: true, hp: BOSS_HP }; return { n: n, hp: W.hps[n - 1] + 50 * (LAYER - 1) }; }
  // 關卡星星牌、傳送門範圍、一般寶箱、注音寶箱、大地圖按鈕的位置（1600×900）
  var MAPS = {
    1: { nodes: [[312, 433], [456, 282], [688, 351], [1034, 290], [1153, 433], [856, 611], [506, 637]], gate: [1335, 388, 245, 262], chest: [1020, 508], bp: [[680, 505], [1340, 290]], wm: 1400 },
    2: { nodes: [[328, 420], [536, 271], [668, 419], [861, 275], [1038, 376], [904, 552], [1246, 499]], gate: [1357, 212, 235, 320], chest: [1068, 505], bp: [[700, 225], [1165, 655]], wm: 1390 },
    3: { nodes: [[400, 399], [589, 274], [768, 383], [960, 292], [1066, 409], [890, 573], [1207, 586]], gate: [1353, 221, 226, 330], chest: [1060, 520], bp: [[215, 565], [725, 505]], wm: 620 },
    4: { nodes: [[313, 397], [477, 271], [708, 361], [968, 288], [1130, 413], [807, 576], [1208, 578]], gate: [1353, 221, 240, 320], chest: [414, 592], bp: [[585, 505], [975, 510]], wm: 935 }
  };
  // 海底世界：nodes 是關卡數字圓牌的中心（地圖原尺寸 1344×756、切掉最上面 22，放在上方；下方留給固定選單）
  var SEA_MAPS = {
    1: { nodes: [[263, 467], [441, 316], [458, 629], [612, 477], [746, 304], [796, 638], [969, 420], [1067, 657], [1323, 544]], gate: [1213, 98, 170, 215], chest: [624, 650], bp: [[198, 633], [1418, 668]], wm: 1010 },
    2: { nodes: [[308, 254], [261, 495], [541, 641], [615, 278], [753, 440], [885, 653], [930, 270], [1058, 463], [1257, 635]], gate: [1208, 73, 170, 225], chest: [743, 618], bp: [[393, 578], [1088, 638]], wm: 1010 },
    3: { nodes: [[310, 244], [313, 519], [541, 672], [590, 253], [665, 455], [861, 588], [867, 268], [1055, 369], [1234, 657]], gate: [1258, 128, 165, 225], chest: [718, 668], bp: [[188, 658], [1033, 598]], wm: 1010 },
    4: { nodes: [[311, 241], [359, 505], [532, 671], [596, 271], [713, 461], [880, 643], [934, 269], [1070, 465], [1253, 671]], gate: [1228, 73, 165, 215], chest: [718, 588], bp: [[193, 618], [1058, 618]], wm: 1010 },
    5: { nodes: [[312, 257], [309, 509], [540, 668], [588, 306], [720, 468], [875, 639], [904, 279], [1049, 444], [1255, 668]], gate: [1218, 113, 165, 230], chest: [718, 618], bp: [[188, 658], [1058, 598]], wm: 1010 }
  };
  var WORLDS = {
    dino: { id: 'dino', name: '恐龍世界', icon: '🦖', dir: DIR, layers: 4, count: 7, stage: 10, src: 'stage10', hps: HPS, maps: MAPS, modes: ['run', 'bridge', 'raft', 'neck'], games: ['', '恐龍快跑', '修吊橋', '恐龍漂流', '長頸龍吃果子'],
      before: { id: 'space', layers: 4, count: 7, name: '宇宙世界' }, next: '海底世界',
      boss: { id: 'dino_boss', name: '紫金龍帝', img: DIR + 'boss.webp', say: '想吃我的恐龍蛋糕？', voice: 'stage10/audio/boss_zh.mp3' } },
    // 玩法先借用恐龍世界與火山大砲（使用者還沒指定）；第五層四種輪流
    sea: { id: 'sea', name: '海底世界', icon: '🌊', dir: 'stage11/img/', layers: 5, count: 9, stage: 11, src: 'stage11', hps: SEA_HPS, maps: SEA_MAPS, modes: ['run', 'bridge', 'raft', 'cannon'], games: ['', '恐龍快跑', '修吊橋', '恐龍漂流', '火山大砲', '混合・魔王深海龍王'],
      next: '魚人島世界', boss: { id: 'sea_boss', name: '深海龍王', img: 'stage11/img/boss.webp', say: '想吃我的甜甜圈和海鮮大餐？', voice: '' } }
  };
  WORLDS.sea.before = WORLDS.dino; var W = WORLDS.dino;
  function eachMap(f) { for (var k in WORLDS) for (var L in WORLDS[k].maps) f(k + L, WORLDS[k].maps[L]); }
  eachMap(function (id, m) { window.BraveSkyChest.spots[id] = [[id + 'a', m.chest[0], m.chest[1]]]; });
  function bpSpots() { var B = window.BraveBpmf; if (B) eachMap(function (id, m) { B.spots[id] = m.bp.map(function (c, i) { return [id + '-' + 'ab'.charAt(i), c[0], c[1]]; }); }); }
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'], ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  function read(k) { var d = null; try { d = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {} return d && d.stars ? d : { v: 1, stars: {} }; }
  function save(d) { try { localStorage.setItem(key(LAYER), JSON.stringify(d)); } catch (e) {} }
  function done(L, w) { var t = read(key(L, w)).stars; for (var n = 1; n <= w.count; n++) if (!t[n]) return false; return true; }
  function layerOpen(L, w) { w = w || W; return !!window.BRAVE_UNLOCK_ALL || (L === 1 ? done(w.before.layers, w.before) : done(L - 1, w)); }
  function isLocked(n) { return !window.BRAVE_UNLOCK_ALL && n > 1 && !read(key(LAYER)).stars[n - 1]; }
  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function wait(ms) { return SH().wait(ms); }
  function words() { return window.BraveMole.words(); } // 只用宇宙世界已經在用的單字

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return; bpSpots();
    root = document.createElement('div'); root.id = 'dn'; root.setAttribute('role', 'dialog'); 
    root.innerHTML = '<div id="dn-stage"><div id="dn-map" class="s5-screen"><img class="s5-bg" id="dn-bg" alt=""><div id="dn-nodes"></div><button class="s9-next" id="dn-next" type="button"></button><button class="wm-inmap" id="dn-wm" type="button" aria-label="大地圖">🗺️ 大地圖</button>' +
      '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) { return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
      '<div class="s9-tip" id="dn-tip"></div><button class="s9-back4" id="dn-prev" type="button"></button></div>' +
      '<div id="dn-play" class="s5-screen"><img class="s5-bg" id="dn-pbg" alt="">' +
      '<div class="s9-hud"><div class="s5-me"><img id="dn-me-img" alt=""><div><div class="s5-me-name" id="dn-me-name"></div><div class="s5-me-hp">❤ <span id="dn-hp"></span> / <span id="dn-hpmax"></span></div><div class="s5-bar"><div id="dn-hpfill"></div></div></div></div>' +
      '<div class="s9-ask"><button id="dn-say" type="button" aria-label="再聽一次">🔊</button><b id="dn-text"></b></div>' +
      '<div class="s9-foebox"><div class="s9-foe-name" id="dn-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="dn-foefill"></div></div><b id="dn-foehp"></b></div></div></div>' +
      '<button class="s5-potion" id="dn-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="dn-potion-n">0</b></button>' +
      '<div id="dn-hero"><img id="dn-hero-img" alt=""></div><div id="dn-foe"><img id="dn-foe-img" alt=""></div><div id="dn-game"></div>' +
      '<div class="s9-stars" id="dn-stars"></div><button class="s5-back" id="dn-back" type="button">← 回地圖</button><div id="dn-msg"></div><div id="dn-fx"></div></div><div id="dn-how" class="s5-overlay"></div><div id="dn-intro" class="s5-overlay"><img id="dn-intro-img" alt=""><div><div class="s9-bubble" id="dn-intro-t"></div><button class="s5-btn s5-go" id="dn-go" type="button">開始戰鬥 ⚔️</button></div></div><div id="dn-result" class="s5-overlay"></div></div>';
    document.body.appendChild(root); stage = $('dn-stage');
    $('dn-say').addEventListener('click', function () { if (!S || !S.w || S.over) return; SH().Stats.replay(S.w.key); say(); });
    $('dn-play').addEventListener('pointerdown', function (e) { if (S && !e.target.closest('#dn-say,#dn-potion,#dn-back')) { S.keys = false; act(e); } });
    $('dn-potion').addEventListener('click', drink);
    $('dn-back').addEventListener('click', function () { SH().sfx('tap'); showMap(); });
    $('dn-prev').addEventListener('click', function () { SH().sfx('tap'); if (LAYER > 1) { LAYER--; return showMap(); } if (W === WORLDS.sea) return go(4, WORLDS.dino); close(); window.BraveMole.open(4); });
    $('dn-wm').addEventListener('click', function () { window.BraveWorldMap.open(); });
    $('dn-next').addEventListener('click', function () {
      SH().sfx('tap');
      if (LAYER === W.layers) { if (!window.BRAVE_UNLOCK_ALL && !done(LAYER, W)) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的' + NUM[W.count] + '個關卡，才能前往' + W.next + '喔！'); } if (W === WORLDS.dino) return go(1, WORLDS.sea); return A().toast(W.next + '還在準備中，敬請期待！'); }
      if (!layerOpen(LAYER + 1)) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的' + NUM[W.count] + '個關卡，才能前往' + CN[LAYER + 1] + '喔！'); }
      LAYER++; showMap();
    });
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit); document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (stage) stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function focus(e) { setTimeout(function () { try { e.focus(); } catch (er) {} }, 60); }
  function screen(id) { ['dn-map', 'dn-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('dn-result').className = $('dn-how').className = $('dn-intro').className = 's5-overlay'; $('dn-result').innerHTML = ''; }

  /* ---------- 地圖 ---------- */
  function starHtml(n) { return [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 's9-on' : '') + '">★</i>'; }).join(''); }
  function showMap() {
    if (EXT) { var x = EXT; leave(); return x.onMap && x.onMap(); }
    SH().Voice.stop(); S = null; screen('dn-map'); var M = W.maps[LAYER], g = $('dn-next').style, st = read(key(LAYER)).stars, box = $('dn-nodes'), n = 0;
    root.setAttribute('aria-label', W.name); root.classList.toggle('dn-sea', W === WORLDS.sea); $('dn-bg').src = W.dir + 'map' + LAYER + '.webp'; ['left', 'top', 'width', 'height'].forEach(function (k, i) { g[k] = M.gate[i] + 'px'; }); $('dn-wm').style.left = M.wm + 'px';
    $('dn-next').setAttribute('aria-label', LAYER < W.layers ? '前往' + W.name + CN[LAYER + 1] : W.next + '入口'); $('dn-prev').textContent = '⬅ ' + (LAYER > 1 ? W.name + CN[LAYER - 1] : W.before.name + CN[W.before.layers]);
    box.innerHTML = '';
    M.nodes.forEach(function (p, i) {
      var l = level(i + 1), b = document.createElement('button'), lock = isLocked(l.n), got = st[l.n] || 0; if (got) n++;
      b.type = 'button'; b.className = 's9-node ' + (lock ? 's9-locked' : got ? 's9-done' : 's9-open'); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px';
      b.innerHTML = '<span class="s9-tag">' + (l.boss ? '👑 ' : '') + (lock ? '🔒' : starHtml(got)) + '</span>'; b.setAttribute('aria-label', '第 ' + LAYER + '-' + l.n + ' 關 ' + (lock ? '未開放' : got ? '已完成 ' + got + ' 顆星' : '可挑戰'));
      b.addEventListener('click', function () { if (lock) { SH().sfx('bad'); A().toast('先完成 ' + LAYER + '-' + (l.n - 1) + '，才能挑戰 ' + LAYER + '-' + l.n + ' 喔！'); return; } SH().sfxUnlock(); SH().sfx('tap'); gated(l); });
      box.appendChild(b);
    });
    window.BraveSkyChest.render(box, W.id + LAYER); // 一般寶箱 ×1、注音寶箱 ×2
    $('dn-tip').textContent = W.name + CN[LAYER] + '進度 ' + n + ' / ' + W.count; focus(box.querySelector('.s9-open') || box.firstChild);
  }
  // 進關卡前先看一張單字魔法卡（和前面的世界相同）
  function gated(l) { if (window.BraveHunger && window.BraveHunger.block(function () { gated(l); })) return; // 夥伴餓了先餵飽
    if (l.boss) return bossIntro(l); var begin = l.n === 1 && LAYER <= W.modes.length ? howTo : begin0, wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }

  function begin0(l) { begin(l); }
  function bossIntro(l) {
    var b = $('dn-intro'); $('dn-intro-img').src = W.boss.img; $('dn-intro-t').innerHTML = '我是大魔王' + W.boss.name + '！<br>' + W.boss.say + '<br>先打贏我再說！'; b.className = 's5-overlay s5-show'; $('dn-go').onclick = function () { SH().Voice.stop(); SH().sfxUnlock(); SH().sfx('tap'); b.className = 's5-overlay'; begin(l); }; focus($('dn-go'));
    SH().sfxUnlock(); SH().sfx('bad'); wait(500).then(function () { if (isOpen && W.boss.voice && b.classList.contains('s5-show')) SH().Voice.play(W.boss.voice); });
  }
  function foeCls(c) { $('dn-foe').className = c + (S && S.l.boss ? ' dn-boss' + (S.mode === 'neck' ? ' dn-up' : '') : ''); }

  /* ---------- 戰鬥（和宇宙世界相同） ---------- */
  function msg(t, bad) { var m = $('dn-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's9-show' + (bad ? ' s9-bad' : ''); }
  function say() { // 只唸單字（Lauren，和字卡同一批錄音）
     return SH().Voice.play('audio/english/words/' + S.w.key + '.mp3'); }
  function floatText(t, el) { var f = document.createElement('div'); f.className = 's5-float s5-bad'; f.textContent = t; f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop - 10) + 'px'; $('dn-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400); }
  function hud() {
    var h = SH().HP.get(STAGE()), r = h.hp / h.max, f = $('dn-hpfill'), pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('dn-potion'), t = '';
    $('dn-hp').textContent = h.hp; $('dn-hpmax').textContent = h.max; f.style.width = 100 * r + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    $('dn-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && r <= .4);
    $('dn-foefill').style.width = 100 * S.foeHp / S.l.hp + '%'; $('dn-foehp').textContent = S.foeHp + ' / ' + S.l.hp;
    for (var i = 0; i < S.l.hp / DMG; i++) t += '<i class="' + (i < (S.l.hp - S.foeHp) / DMG ? 's9-on' : '') + '">★</i>'; $('dn-stars').innerHTML = t;
  }
  function drink() {
    var sh = SH(), h = sh.HP.get(STAGE()); if (!S || S.over || h.hp <= 0) return;
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); A().toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { A().toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE(), 'potion_red'); sh.sfx('coin'); hud();
  }
  // 每層 3 隻恐龍（第 1／3／5 關依序、第 7 關三隻隨機），第 2／4／6 關是其他世界的舊怪獸
  var DINO_NEW = { 1: ['flame_trex', 'thunder_trike', 'frost_stego'], 2: ['forest_brachio', 'sea_mosa', 'rock_ankylo'], 3: ['mist_raptor', 'crystal_ptero', 'desert_spino'], 4: ['shadow_dragon', 'gold_ankylo', 'ancient_rex'] };
  var DINOS = [].concat(DINO_NEW[1], DINO_NEW[2], DINO_NEW[3], DINO_NEW[4]);
  // 海底世界 12 隻：第一、二層各 3 隻，第三～五層各 2 隻
  var SEA_NEW = { 1: ['crown_crab', 'castle_turtle', 'rainbow_seabird'], 2: ['gold_seahorse', 'glow_manta', 'ice_narwhal'], 3: ['armor_shark', 'gem_nautilus'], 4: ['flame_lobster', 'crystal_axolotl'], 5: ['star_angler', 'tide_dragon'] };
  var SEAS = [1, 2, 3, 4, 5].reduce(function (a, L) { return a.concat(SEA_NEW[L]); }, []);
  DINOS.concat(SEAS).forEach(function (id) { var b = window.BraveEvolve && window.BraveEvolve.bases; if (b && b.indexOf(id) < 0) b.push(id); }); // 收服 5 隻可進化
  function foeFor(L, n) {
    // 海底：1、3、5、7 關輪流出新怪獸，第 9 關從這層的新怪獸抽，雙數關是舊怪獸
    if (W === WORLDS.sea) { var l = SEA_NEW[L]; return n % 2 ? l[n < 9 ? (n - 1) / 2 % l.length : Math.floor(Math.random() * l.length)] : window.BraveSky.foeFor(12 + L, n); }
    if (n % 2) return DINO_NEW[L][n < 7 ? (n - 1) / 2 : Math.floor(Math.random() * 3)];
    return window.BraveSky.foeFor(8 + L, n); // skyNew 沒有登記恐龍，所以只會抽到舊怪獸
  }
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(), keys = S && S.keys, me; if (SH().HP.get(STAGE()).hp <= 0) SH().HP.restart(STAGE());
    var foe = EXT ? EXT.foe : l.boss ? W.boss.id : foeFor(LAYER, l.n);
    screen('dn-play'); me = S = { l: l, foe: foe, foeHp: l.hp, list: [], w: null, wrongs: 0, wrongNow: 0, combo: 0, maxCombo: 0, busy: true, results: {}, keys: keys, q: 0 };
    $('dn-pbg').src = EXT ? EXT.bg : W.dir + 'battle.webp'; root.classList.toggle('dn-sea', !EXT && W === WORLDS.sea);
    if (a.kt[foe] && !(window.BraveGear && window.BraveGear.boss(foe))) { var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen })); }
    $('dn-me-img').src = $('dn-hero-img').src = img('/game/' + s.lead + '.png'); $('dn-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('dn-foe-img').src = l.boss ? W.boss.img : EXT && EXT.foeImg || img('/game/' + foe + '.png'); $('dn-foe-name').textContent = EXT ? EXT.label + '　' + (EXT.foeName || '野生 ' + a.kt[foe].n) : LAYER + '-' + l.n + (l.boss ? '　👑 大魔王 ' + W.boss.name : '　野生 ' + a.kt[foe].n); $('dn-hero').className = ''; foeCls('');
    $('dn-text').textContent = '準備好了嗎？'; $('dn-game').innerHTML = ''; hud(); msg(l.boss ? '四種玩法輪流來，準備好！' : GAMES[modeOf(l, 0)].how); wait(1900).then(function () { if (me === S) ask(); });
  }
  function draw() { if (!S.list.length) S.list = window.BraveWordRule.deck(words(), SH().shuffle); return S.list.pop(); }
  var ALIKE = [['cup', 'water', 'milk', 'juice'], ['shoes', 'socks']].concat(window.BraveWordRule.alike); // 太像的圖片不同時出現
  function pics() { return window.BraveWordRule.pic(words()); } // 恐龍快跑是選圖片
  function drawPic() { var ok = pics().map(function (x) { return x.key; }), w = draw(); while (ok.indexOf(w.key) < 0) w = draw(); return w; }
  function fill(ws, n, no) { SH().shuffle(pics()).forEach(function (x) { if (ws.length < n && (!no || no.indexOf(x.key) < 0) && !ws.some(function (y) { return y.key === x.key || ALIKE.some(function (g) { return g.indexOf(x.key) >= 0 && g.indexOf(y.key) >= 0; }); })) ws.push(x); }); return ws; }
  function em(w) { return '<em>' + w.label + '</em>'; }
  function find(w) { S.w = w; $('dn-text').innerHTML = em(w); }
  // 一層一種；魔王每題換，海底第五層每關換
  function modeOf(l, q) { return EXT ? 'cannon' : W.modes[l.boss ? q % 4 : LAYER > W.modes.length ? (l.n - 1) % 4 : LAYER - 1]; }
  function ask() { var m = modeOf(S.l, S.q++); S.wrongNow = 0; S.busy = true; S.mode = m; $('dn-game').className = 'dn-' + m; if (S.l.boss) { foeCls(''); msg(GAMES[m].how); } GAMES[m].ask(S.l.n); }
  // 唸完題目才能作答
  function ready() { var me = S; say(); return wait(900).then(function () { if (me !== S) return; S.busy = false; focusCard(); }); }
  function cards() { return [].slice.call($('dn-game').querySelectorAll('.dn-pick:not(:disabled)')); }
  function focusCard() { var c = cards(); if (S.keys && c[0] && c.indexOf(document.activeElement) < 0) c[0].focus(); }
  function hint() { cards().forEach(function (b) { b.classList.toggle('dn-hint', b._k != null && b._k === S.ans); }); }
  function free() { if (!S || S.busy || S.over) return false; SH().sfxUnlock(); return true; }
  function grade(ok) { SH().Stats.answer(S.w.key, ok, EXT ? EXT.src : W.src); if (!ok) S.results[S.w.key] = 'retry'; else if (!S.results[S.w.key]) S.results[S.w.key] = 'first'; }
  function good(t) { grade(true); SH().sfx('ok'); S.combo = S.wrongNow ? 0 : S.combo + 1; S.maxCombo = Math.max(S.maxCombo, S.combo); msg(S.combo >= 2 ? S.combo + ' COMBO！' : t); }
  function no(b, t) { b.classList.add('dn-no'); setTimeout(function () { b.classList.remove('dn-no'); }, 900); wrong(t); }
  // 夥伴攻擊 n 下的傷害
  function strike(n) {
    var me = S, a = A(), d = DMG * n; S.busy = true; $('dn-hero').className = 's9-attack'; a.attack();
    wait(320).then(function () {
      if (me !== S) throw 0; SH().sfx('hit'); foeCls('s9-hit'); S.foeHp = Math.max(0, S.foeHp - d); hud(); floatText('-' + d, $('dn-foe'));
      var v = a.get(), m = Object.assign({}, v.mons); m[v.lead] = (m[v.lead] || 0) + Math.round(5 * n); a.set(Object.assign({}, v, { correct: v.correct + (S.words || 1), mons: m })); return wait(750);
    }).then(function () { if (me !== S) return; $('dn-hero').className = ''; foeCls(''); if (S.foeHp <= 0) return win(); if (!S.weak) return ask(); S.weak = false; msg('力量太小，被反擊了！', true); return wait(500).then(function () { return counter(me); }).then(function (alive) { if (alive) ask(); }); }).catch(function (e) { if (e) throw e; });
  }
  // 答錯：怪獸反擊、再唸一次；連錯兩次給提示
  function wrong(t) {
    var sh = SH(), me = S; S.busy = true; grade(false); S.wrongs++; S.wrongNow++; S.combo = 0; sh.sfx('bad'); msg(t || '不是這個喔！再聽一次', true);
    wait(900).then(function () { return counter(me); }).then(function (alive) { if (alive) return ready().then(function () { if (me === S && S.wrongNow >= 2) hint(); }); }).catch(function (e) { if (e) throw e; });
  }
  // 怪獸反擊一下；體力歸零就休息（回傳 false）
  function counter(me) {
    if (me !== S) throw 0; foeCls('s9-strike');
    return wait(300).then(function () {
      if (me !== S) throw 0; var r = SH().HP.damage(STAGE(), EXT ? EXT.hit : S.l.boss ? BOSS_HIT : FOE_HIT); $('dn-hero').className = 's9-hurt'; SH().sfx('hit'); hud(); floatText('-' + r.dealt, $('dn-hero'));
      return wait(500).then(function () { if (me !== S) throw 0; $('dn-hero').className = ''; foeCls(''); if (r.hp <= 0) { rest(); return false; } return true; });
    });
  }

  /* ---------- 恐龍快跑：圖片一張張跑過來，聽到的單字就跳起來吃掉；沒跳到不扣血 ---------- */
  var RUNX = 480, GAP = 430;
  function askRun(n) {
    find(drawPic()); S.words = 1; S.miss = 0; S.items = []; S.next = 0; S.since = 0; S.air = 0; S.lastK = '';
    $('dn-game').innerHTML = '<div id="dn-road"></div><div id="dn-items"></div><div id="dn-runner"><div><img class="dn-rider" src="' + img(window.BraveGear ? window.BraveGear.hero() : '/game/' + (A().get().hero || 'boy') + '.png') + '" alt=""><img class="dn-mount" src="' + img('/game/dino.png') + '" alt=""></div></div><button id="dn-jump" class="dn-pick" type="button">⬆ 跳！</button>';
    $('dn-jump').addEventListener('click', function (e) { if (e.detail === 0) jump(); }); // 遙控器確認鍵；手指點畫面任何地方都能跳
    S.speed = 215 + 12 * n; ready(); runLoop();
  }
  function jump() { if (!S || S.mode !== 'run' || S.busy || S.over || S.air) return; SH().sfxUnlock(); SH().sfx('tap'); S.air = 1; var r = $('dn-runner'); r.className = 'dn-air'; }
  function spawn() {
    var ok = S.since >= 2 || (S.since > 0 && Math.random() < .45), w = S.w, e = document.createElement('div');
    if (!ok) { var l = fill([S.w], 5).slice(1).filter(function (x) { return x.key !== S.lastK; }); w = l[0]; }
    S.since = ok ? 0 : S.since + 1; S.lastK = w.key; e.className = 'dn-item' + (ok && S.wrongNow + S.miss >= 2 ? ' dn-hint' : ''); e.innerHTML = '<img src="' + img(w.img) + '" alt="">'; $('dn-items').appendChild(e); S.items.push({ e: e, w: w, x: 1290 });
  }
  function runLoop() {
    var me = S, tok = S.rt = (S.rt || 0) + 1, last = 0, run = $('dn-runner');
    requestAnimationFrame(function step(t) {
      if (me !== S || S.rt !== tok || S.mode !== 'run' || S.over || !run.isConnected) return; requestAnimationFrame(step);
      var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; $('dn-road').className = S.busy ? 'dn-stop' : ''; if (S.busy) return;
      if (S.air) { S.air += dt; if (S.air > 1.85) { S.air = 0; run.className = ''; } }
      S.next -= S.speed * dt; if (S.next <= 0) { spawn(); S.next = GAP; }
      var up = S.air > 1.12 && S.air < 1.72;
      S.items = S.items.filter(function (o) {
        o.x -= S.speed * dt; o.e.style.transform = 'translate(' + (o.x - 75) + 'px,0)';
        if (up && !S.busy && Math.abs(o.x - RUNX) < 100) { eat(o); return false; }
        if (!o.gone && o.x < RUNX - 110 && o.w === S.w) { o.gone = 1; S.miss++; msg('跑過去了，再聽一次！'); say(); }
        if (o.x < 330) { o.e.classList.add('dn-fade'); } if (o.x < 270) { o.e.remove(); return false; } return true;
      });
    });
  }
  function eat(o) {
    var me = S; S.busy = true; o.e.classList.add(o.w === S.w ? 'dn-eaten' : 'dn-bad'); setTimeout(function () { o.e.remove(); }, 500);
    wait(700).then(function () { if (me !== S) return; var x = $('dn-runner'); if (x) x.className = ''; S.air = 0; }); // 落地
    if (o.w !== S.w) return wrong('這個不是喔！再聽一次');
    good('好吃！'); wait(800).then(function () { if (me === S) strike(2); });
  }

  /* ---------- 修吊橋：補上少掉的字母就多一塊木板，三塊修好就過橋攻擊 ---------- */
  var PLANKS = 3, LIKE = ['ck', 'cs', 'iy', 'bd', 'pq', 'mn', 'uv', 'ae']; // 聲音或長相太像的字母不同時出現
  function askBridge(n) {
    S.at = 0; S.words = PLANKS;
    $('dn-game').innerHTML = '<div id="dn-word"></div><div id="dn-abc"></div><div id="dn-bridge"><i></i><i></i><i></i></div><img id="dn-walker" src="' + img(window.BraveGear ? window.BraveGear.hero() : '/game/' + (A().get().hero || 'boy') + '.png') + '" alt="">'; bridgeQ(n);
  }
  function bridgeQ(n) {
    var w = draw(), t, at, out; while (!/^[a-z]+$/.test(w.label)) w = draw(); S.w = w; t = w.label; at = Math.floor(Math.random() * t.length); S.ans = t[at]; out = [S.ans];
    SH().shuffle('abcdefghiklmnoprstu'.split('')).forEach(function (c) { if (out.length < (n < 4 ? 3 : 4) && out.indexOf(c) < 0 && !out.some(function (o) { return LIKE.some(function (g) { return g.indexOf(c) >= 0 && g.indexOf(o) >= 0; }); })) out.push(c); });
    $('dn-text').textContent = '照著上面，補上字母！'; $('dn-word').innerHTML = '<img src="' + img(w.img) + '" alt=""><div><p>' + t.split('').map(function (c) { return '<b>' + c + '</b>'; }).join('') + '</p><p>' + t.split('').map(function (c, i) { return i === at ? '<b class="dn-hole">?</b>' : '<b>' + c + '</b>'; }).join('') + '</p></div>';
    var box = $('dn-abc'); box.innerHTML = ''; SH().shuffle(out).forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-pick'; b._k = c; b.textContent = c; b.addEventListener('click', function () { if (free()) plank(b, n); }); box.appendChild(b); }); ready();
  }
  function plank(b, n) {
    if (b._k !== S.ans) return no(b, '不是這個字母！再聽一次'); var me = S, h = $('dn-word').querySelector('.dn-hole'); S.busy = true; h.textContent = S.ans; h.className = 'dn-full'; b.classList.add('dn-ok'); $('dn-bridge').children[S.at].className = 'dn-on'; S.at++; good(S.at < PLANKS ? '補好一塊！' : '橋修好了！'); SH().sfx('pop');
    wait(500).then(function () { if (me === S) say(); return wait(1000); }).then(function () { if (me !== S) return; if (S.at < PLANKS) { S.wrongNow = 0; return bridgeQ(n); } $('dn-walker').className = 'dn-go'; return wait(1100).then(function () { if (me === S) strike(3); }); });
  }
  /* ---------- 火山大砲、漂流、長頸龍共用 ---------- */
  function abcWord(max) { var w = draw(); while (!/^[a-z]+$/.test(w.label) || w.label.length > max) w = draw(); return w; }
  // 上方題目：圖片＋完整單字，做好的字母變綠、下一個字母亮起來（一直可以對照）
  function spell() { $('dn-text').innerHTML = '<span class="dn-spell"><img src="' + img(S.w.img) + '" alt="">' + S.w.label.split('').map(function (c, i) { return '<b class="' + (i < S.at ? 'dn-got' : i === S.at ? 'dn-cur' : '') + '">' + c + '</b>'; }).join('') + '</span>'; }
  function picks(c, n) { // 正確字母＋不容易搞混的字母
    var out = [c]; SH().shuffle('abcdefghiklmnoprstu'.split('')).forEach(function (x) { if (out.length < n && out.indexOf(x) < 0 && !out.some(function (o) { return LIKE.some(function (g) { return g.indexOf(x) >= 0 && g.indexOf(o) >= 0; }); })) out.push(x); }); return SH().shuffle(out);
  }
  // 沒有對錯的動作遊戲：只鼓勵，不寫進單字對錯紀錄
  function cheer(t) { if (!S.results[S.w.key]) S.results[S.w.key] = 'first'; SH().sfx('ok'); S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); msg(t); }
  function loop(el, f) {
    var me = S, tok = S.rt = (S.rt || 0) + 1, last = 0;
    requestAnimationFrame(function step(t) { if (me !== S || S.rt !== tok || S.over || !el.isConnected) return; requestAnimationFrame(step); var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (!S.busy) f(dt); });
  }
  function put(e, x, y, more) { e.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (more || ''); }
  function after(ms, f) { var me = S; wait(ms).then(function () { if (me === S && !S.over) f(); }); }
  // 一個按鍵的遊戲：手指點畫面任何地方，或遙控器按確認
  function actBtn(t) { return '<button id="dn-act" class="dn-pick" type="button">' + t + '</button>'; }
  function bindAct() { $('dn-act').addEventListener('click', function (e) { if (e.detail === 0) act(e); }); focus($('dn-act')); }
  function act(e) { var f = { run: jump, cannon: load, raft: steer }[S.mode]; if (f && !S.busy && !S.over) { SH().sfxUnlock(); f(e); } }

  function art(k, id) { return '<img' + (id ? ' id="' + id + '"' : '') + ' src="' + DIR + k + '.webp" alt="">'; }
  var warmed; function warm() { if (warmed) return; warmed = ['volcano', 'river2', 'raft', 'tree', 'fruit', 'body', 'neck', 'head'].map(function (k) { var i = new Image(); i.src = DIR + k + '.webp'; return i; }); } // 先載好，進關卡才不會閃

  /* ---------- 火山大砲：把字母拖進火山口（遙控器：選字母按確認），裝滿後看準力量條發射 ---------- */
  var EXTRA = 3;
  function askCannon() {
    S.w = abcWord(7); S.at = 0; S.words = 1; S.t = 0; S.full = 0; S.hold = false; S.lift = null; spell();
    var pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(function (c) { return S.w.label.indexOf(c) < 0; }), ls = SH().shuffle(S.w.label.split('').concat(SH().shuffle(pool).slice(0, EXTRA))), L = ls.length, gap = Math.min(128, Math.floor(1000 / L)), size = S.size = gap - 12; // 混進 3 個用不到的字母
    $('dn-game').innerHTML = '<div id="dn-vol">' + art('volcano') + '</div><div id="dn-mouth"></div><div id="dn-balls" style="--s:' + size + 'px;--fs:' + Math.round(size * .64) + 'px">' + ls.map(function (c, i) { return '<button type="button" class="dn-pick dn-e' + i % 4 + '" aria-label="字母 ' + c + '" style="left:' + (700 + (i - (L - 1) / 2) * gap - size / 2) + 'px">' + c + '</button>'; }).join('') + '</div><div id="dn-power"><i></i><u></u></div>';
    [].forEach.call($('dn-balls').children, function (b) { b._k = b.textContent; bindBall(b); }); S.ans = S.w.label[0];
    $('dn-vol').addEventListener('click', function () { if (S && S.lift) drop(S.lift); }); // 先點字母、再點火山也可以
    ready(); loop($('dn-vol'), function (dt) { if (S.full !== 1) return; S.t += dt; var u = S.t / 1.5 % 2; S.p = u > 1 ? 2 - u : u; put($('dn-power').lastChild, 0, -S.p * 330); });
  }
  function lift(b) { [].forEach.call($('dn-balls').children, function (x) { x.classList.toggle('dn-lift', x === b); }); S.lift = b; $('dn-mouth').className = b ? 'dn-on' : ''; }
  function back(b) { b.classList.add('dn-back'); put(b, 0, 0); setTimeout(function () { b.classList.remove('dn-back'); }, 260); }
  function bindBall(b) {
    var sx, sy, k, id = null, moved;
    function xy(e) { return [(e.clientX - sx) / k, (e.clientY - sy) / k]; }
    b.addEventListener('pointerdown', function (e) { if (!S || S.busy || S.hold || S.full || b.disabled || id !== null) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; k = stage.getBoundingClientRect().width / 1600 || 1; moved = false; SH().sfxUnlock(); try { b.setPointerCapture(id); } catch (er) {} lift(b); });
    b.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; var d = xy(e); if (Math.abs(d[0]) + Math.abs(d[1]) > 12) moved = true; if (moved) put(b, d[0], d[1], ' scale(1.15)'); });
    function end(e) {
      if (e.pointerId !== id) return; id = null; if (!moved) return; var d = xy(e), x = parseFloat(b.style.left) + S.size / 2 + d[0], y = 225 + S.size / 2 + d[1];
      if (e.type === 'pointerup' && x > 520 && x < 880 && y > 400 && y < 790) return drop(b); lift(null); back(b);
    }
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('click', function (e) { if (e.detail === 0) { SH().sfxUnlock(); drop(b); } }); // 遙控器確認鍵
  }
  function drop(b) {
    var me = S; if (!S || S.busy || S.over || S.full || S.hold || b.disabled) return; lift(null);
    if (b.textContent !== S.w.label[S.at]) { back(b); return no(b, '不是這個字母喔！看看上面亮的字母'); } // 放錯：和其他玩法一樣，怪獸反擊
    var had = document.activeElement === b; S.hold = true; b.disabled = true; b.classList.remove('dn-hint'); b.classList.add('dn-in'); put(b, 700 - S.size / 2 - parseFloat(b.style.left), 240, ' scale(.5)'); SH().sfx('pop'); say(); S.wrongNow = 0; S.at++; S.ans = S.w.label[S.at]; spell(); $('dn-vol').className = ''; void $('dn-vol').offsetWidth; $('dn-vol').className = 'dn-gulp';
    var n = S.at < S.w.label.length; if (n && (had || S.keys)) try { cards()[0].focus(); } catch (e) {}
    after(n ? 420 : 900, function () { me.hold = false; if (n) return; S.full = 1; S.t = 0; $('dn-vol').className = 'dn-shake'; $('dn-power').className = 'dn-on'; $('dn-balls').className = 'dn-off'; cards().forEach(function (x) { x.disabled = true; }); $('dn-balls').insertAdjacentHTML('afterend', actBtn('🔥 發射！')); bindAct(); msg('越高越強！綠色會被反擊'); });
  }
  function load() { if (S.full === 1) fire(); } // 裝滿後：點畫面任何地方或按確認＝發射
  function fire() {
    var n = S.p > .72 ? 3 : S.p > .38 ? 2 : 1, s = document.createElement('div'); S.full = 2; S.busy = true; S.weak = n === 1; if (S.weak) S.combo = 0; cheer(n === 3 ? '超級大爆發！' : n === 2 ? '好厲害！' : '發射！'); say(); $('dn-vol').className = 'dn-gulp';
    s.id = 'dn-shot'; s.textContent = S.w.label; $('dn-game').appendChild(s); void s.offsetWidth; s.className = 'dn-go'; after(800, function () { s.remove(); strike(EXT ? (n + 1) / 2 : n); }); // 天空之島維持原血量：50／75／100
  }

  /* ---------- 恐龍漂流（直式，河水往下流）：左右換河道吃字母拼單字，閃開石頭；撞石頭不扣血，吃錯字母才會 ---------- */
  function askRaft(n) {
    S.w = abcWord(5); S.at = 0; S.words = 1; S.lane = 1; S.col = []; S.speed = 128 + 4 * n; spell();
    $('dn-game').innerHTML = '<div id="dn-river"><div id="dn-wave"></div><div id="dn-lines"></div><div id="dn-float"></div><button id="dn-raft" class="dn-pick" type="button" aria-label="木筏"><span>' + art('raft', 'dn-wood') + '<img src="' + img('/game/dino.png') + '" alt=""></span></button></div><button class="dn-ar" id="dn-left" type="button" tabindex="-1" aria-label="往左">⬅</button><button class="dn-ar" id="dn-right" type="button" tabindex="-1" aria-label="往右">➡</button>';
    focus($('dn-raft')); lane(1); ready();
    loop($('dn-river'), function (dt) {
      if (S.done) return; if (!S.col.length) return column();
      var now = S.col; // 吃到字母時整波清掉（S.col 換成新的），這一波剩下的就不能再碰到
      now.forEach(function (o) {
        if (S.col !== now) return; o.y += S.speed * dt; put(o.e, 0, o.y - 53);
        if (o.l === S.lane && Math.abs(o.y - 428) < 66 && !o.hit) bump(o);
      });
      if (S.col === now && now[0].y > 594) { now.forEach(function (o) { o.e.remove(); }); S.col = []; }
    });
  }
  function lane(i) { S.lane = Math.max(0, Math.min(2, i)); put($('dn-raft'), S.lane * 180, 0); $('dn-left').classList.toggle('dn-end', S.lane === 0); $('dn-right').classList.toggle('dn-end', S.lane === 2); }
  function steer(e) { // 箭頭：換一條；直接點河道：過去那一條
    if (S.done) return; var a = e.target.closest('.dn-ar'), r; if (a) { SH().sfx('tap'); return lane(S.lane + (a.id === 'dn-left' ? -1 : 1)); }
    if (!e.target.closest('#dn-river')) return; r = $('dn-river').getBoundingClientRect(); lane(Math.floor((e.clientX - r.left) / r.width * 3));
  }
  function column() {
    var c = S.w.label[S.at], bad = picks(c, 3).filter(function (x) { return x !== c; }), ls = SH().shuffle([0, 1, 2]), kinds = [c, bad[0], S.l.n % 2 || Math.random() < .5 ? '' : bad[1]]; if (ls[0] === S.lane && Math.random() < .6) ls.reverse();
    kinds.forEach(function (k, i) { var e = document.createElement('div'); e.className = k ? 'dn-let' + (i === 0 && S.wrongNow >= 2 ? ' dn-lit' : '') : 'dn-rock'; e.textContent = k; e.style.left = (ls[i] * 180 + 35) + 'px'; put(e, 0, -113); $('dn-float').appendChild(e); S.col.push({ e: e, k: k, l: ls[i], y: -60 }); });
  }
  function bump(o) {
    o.hit = 1; if (!o.k) { SH().sfx('hit'); msg('撞到石頭了！'); $('dn-raft').classList.add('dn-no'); after(600, function () { $('dn-raft').classList.remove('dn-no'); }); return true; }
    o.e.className += ' dn-ate'; if (o.k !== S.w.label[S.at]) { clearCol(); wrong('不是 ' + o.k + ' 喔！看看上面的單字'); return false; }
    S.at++; S.wrongNow = 0; SH().sfx('pop'); spell(); clearCol(); if (S.at < S.w.label.length) return false;
    S.done = 1; S.busy = true; good('拼好了！'); say(); $('dn-raft').classList.add('dn-ok'); after(1100, function () { S.done = 0; strike(3); }); return false;
  }
  function clearCol() { var old = S.col; S.col = []; old.forEach(function (o) { o.e.className += ' dn-gone'; }); setTimeout(function () { old.forEach(function (o) { o.e.remove(); }); }, 350); setTimeout(function (c) { c.forEach(function (x) { if (/dn-ate|dn-gone/.test(x.className)) x.remove(); }); }, 400, [].slice.call($('dn-float').children)); }

  /* ---------- 長頸龍長高高：照著單字點字母，脖子一節一節長高，吃到果子就攻擊 ---------- */
  function askNeck(n) {
    S.w = abcWord(6); S.at = 0; S.words = 1; S.n = n; spell();
    $('dn-game').innerHTML = '<div id="dn-tree">' + art('tree') + '</div>' + art('fruit', 'dn-fruit') + '<div id="dn-long">' + art('body', 'dn-body') + '<div id="dn-clip">' + art('neck', 'dn-neck') + '</div>' + art('head', 'dn-head') + '</div><div id="dn-abc"></div>';
    grow(); neckQ(); ready();
  }
  function grow() { var h = 12 + 188 * S.at / S.w.label.length; put($('dn-neck'), 0, 312 - h); put($('dn-head'), 0, -h); } // 脖子往上推出來，不拉長變形
  function neckQ() {
    S.ans = S.w.label[S.at]; var box = $('dn-abc'), f = document.activeElement && document.activeElement.parentNode === box; box.innerHTML = ''; spell();
    picks(S.ans, S.n < 4 ? 3 : 4).forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-pick'; b._k = c; b.textContent = c; b.addEventListener('click', function () { if (free()) letter(b); }); box.appendChild(b); }); if (f) box.firstChild.focus();
  }
  function letter(b) {
    if (b._k !== S.ans) return no(b, '不是這個字母！看看上面的單字'); S.busy = true; S.at++; b.classList.add('dn-ok'); SH().sfx('pop'); grow(); spell();
    if (S.at < S.w.label.length) return after(420, function () { S.wrongNow = 0; neckQ(); S.busy = false; });
    good('吃到果子了！'); say(); after(450, function () { $('dn-fruit').className = 'dn-gone'; }); after(1100, function () { $('dn-long').className = 'dn-swing'; after(350, function () { strike(3); }); });
  }
  var GAMES = {
    run: { ask: askRun, name: '恐龍快跑', how: '聽到的單字跑過來，就跳起來吃掉！', d: [['🔊', '聽英文'], ['🦖', '圖片會跑過來'], ['⬆️', '對的就跳起來吃！']] },
    bridge: { ask: askBridge, name: '修吊橋', how: '照著正確的單字，補上字母修橋！', d: [['🔤', '和正確的單字比一比'], ['👆', '選少掉的字母'], ['🌉', '修好就過橋攻擊！']] },
    cannon: { ask: askCannon, name: '火山大砲', how: '把字母拖進火山口，轟出去！', d: [['🔤', '把對的字母拖到火山口'], ['🌋', '裝滿會搖晃'], ['🔥', '越高越強，綠色會被反擊']] },
    raft: { ask: askRaft, name: '恐龍漂流', how: '照著上面的單字，左右移動吃字母！', d: [['🔤', '看上面亮的字母'], ['↔️', '左右換河道去吃'], ['🪨', '小心石頭！']] },
    neck: { ask: askNeck, name: '長頸龍吃果子', how: '照著單字點字母，幫牠長高！', d: [['🔤', '看上面亮的字母'], ['👆', '點一樣的字母'], ['🍎', '長高吃到果子！']] }
  };
  // 每層第 1 關：先看三格玩法圖
  function howTo(l) {
    var o = GAMES[modeOf(l, 0)], b = $('dn-how'); b.innerHTML = '<div class="s9-howcard"><h2>' + o.name + '怎麼玩？</h2><div class="s9-demo">' + o.d.map(function (x, i) { return '<div><b>' + (i + 1) + '</b>' + x[0] + '<span>' + x[1] + '</span></div>'; }).join('<i>➜</i>') + '</div><div class="s9-howrow"><button class="s5-btn s5-go" id="dn-how-go" type="button">我會了，開始！</button></div></div>';
    b.className = 's5-overlay s5-show'; $('dn-how-go').addEventListener('click', function () { SH().sfxUnlock(); SH().sfx('tap'); b.className = 's5-overlay'; begin(l); }); focus($('dn-how-go'));
  }

  /* ---------- 過關、捕捉、休息（和宇宙世界相同） ---------- */
  function dismissReward() { [].forEach.call(document.querySelectorAll('.reward-overlay button'), function (b) { b.click(); }); }
  var ROW = '<button class="s5-btn s5-sub" id="dn-exit" type="button">回地圖</button>', AGAIN = '<button class="s5-btn s5-go" id="dn-again" type="button">再玩一次</button>';
  function show(html, first) {
    var b = $('dn-result'), l = S.l; b.innerHTML = '<div class="s5-card-big">' + html + '</div>'; b.className = 's5-overlay s5-show';
    $('dn-again').addEventListener('click', function again() { if (window.BraveHunger && window.BraveHunger.block(again)) return; if (EXT && S && S.foeHp <= 0) { var x = EXT; SH().sfx('tap'); leave(); return x.onAgain(); } begin(l); }); $('dn-exit').addEventListener('click', showMap); var nx = $('dn-r-next'); if (nx) nx.addEventListener('click', function () { gated(level(l.n + 1)); }); focus($(first));
  }
  function win() {
    var sh = SH(), a = A(), me = S, v = a.get(), ball = (v.wins + 1) % 2 === 0, m = Object.assign({}, v.mons), d = EXT ? { stars: {} } : read(key(LAYER)), stars = S.wrongs === 0 ? 3 : S.wrongs <= 2 ? 2 : 1, first1 = !d.stars[S.l.n]; S.over = true;
    d.stars[S.l.n] = Math.max(d.stars[S.l.n] || 0, stars); if (!EXT) save(d); foeCls('s9-down'); sh.Stats.endRound(S.results); m[v.lead] = (m[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: m })); if (window.BraveGear) window.BraveGear.win(S.l.boss || EXT && EXT.noCatch ? null : S.foe); sh.sfx('win'); msg('VICTORY!');
    wait(1200).then(function () {
      if (me !== S) return; dismissReward(); if (EXT) return extWin(me, ball); var n = a.get().balls, boss = S.l.boss, nc = boss && !(window.BraveGear && window.BraveGear.sword()), name = boss ? '大魔王 ' + W.boss.name : '野生 ' + a.kt[S.foe].n, last = S.l.n === W.count;
      // 第一次打倒大魔王：和其他魔王一樣，三個寶箱抽一個
      if (boss && !read(key(LAYER)).draw && !S.prize) { S.prize = {}; return window.BraveSky4.chestIn($('dn-result'), W.boss.name, function (p) { var d = read(key(LAYER)); d.draw = { prize: p.id, at: Date.now() }; save(d); }, function () { return me === S; }).then(function (p) { if (me === S) { S.prize = p; result(); } }); }
      result(); function result() {
      var ws = words().filter(function (w) { return S.results[w.key]; }).map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + w.label.toUpperCase() + '</span>'; }).join('');
      show('<div class="s5-ribbon">' + LAYER + '-' + S.l.n + ' 過關！</div><div class="s9-tag" style="position:static;transform:none;margin-top:16px;align-self:center;display:inline-block;font-size:44px;line-height:56px">' + starHtml(stars) + '</div><div class="s5-r-t">打敗了' + name + '！</div>' + (S.prize ? '<div class="s5-r-msg">🎁 寶箱禮物：' + S.prize.text + '</div>' : '') + '<div class="s5-r-words">' + ws + '</div><div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (ball ? '　衝擊球 +1' : '') + '　最高 COMBO ' + S.maxCombo + '　答錯 ' + S.wrongs + ' 次</div><div class="s5-r-msg" id="dn-r-msg">' +
        (last ? (done(LAYER, W) ? '🎉 ' + W.name + CN[LAYER] + '全部完成！' + (LAYER < W.layers && first1 ? CN[LAYER + 1] + '開通了！' : '') : '') : first1 ? '🔓 ' + LAYER + '-' + (S.l.n + 1) + ' 開通了！' : '') + '</div><div class="s5-row">' + ROW +
        (nc ? '' : '<button class="s5-btn s5-ball" id="dn-ball" type="button" style="display:inline-flex;align-items:center;white-space:nowrap"' + (n > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">捕捉 ' + a.kt[S.foe].n + '（剩 ' + n + ' 顆）</button>') + AGAIN + (last ? '' : '<button class="s5-btn s5-go" id="dn-r-next" type="button">下一關</button>') + '</div>', last ? 'dn-again' : 'dn-r-next');
      if (!nc) $('dn-ball').addEventListener('click', throwBall); }
    });
  }
  function wordsHtml() { return words().filter(function (w) { return S.results[w.key]; }).map(function (w) { return '<span><img src="' + img(w.img) + '" alt="">' + w.label.toUpperCase() + '</span>'; }).join(''); }
  // 外部關卡過關：onWin 可以先演別的（天空龍的抽寶箱），回傳 { msg, note } 再顯示結果
  function extWin(me, ball) {
    Promise.resolve(EXT.onWin ? EXT.onWin(S, function (on) { root.classList.toggle('dn-open', !!on); }) : null).then(function (info) {
      if (me !== S || !EXT) return; info = info || {}; root.classList.add('dn-open'); var n = A().get().balls, name = EXT.foeName || A().kt[S.foe].n;
      show('<div class="s5-ribbon">' + EXT.label + ' 過關！</div><div class="s5-r-t">打敗了' + (EXT.foeName ? '' : '野生 ') + name + '！</div><div class="s5-r-words">' + wordsHtml() + '</div><div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (ball ? '　衝擊球 +1' : '') + '　最高 COMBO ' + S.maxCombo + (info.note ? '<br>' + info.note : '') + '</div><div class="s5-r-msg" id="dn-r-msg">' + (info.msg || '') + '</div><div class="s5-row">' + ROW +
        (EXT.noCatch ? '' : '<button class="s5-btn s5-ball" id="dn-ball" type="button" style="display:inline-flex;align-items:center;white-space:nowrap"' + (n > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">捕捉 ' + A().kt[S.foe].n + '（剩 ' + n + ' 顆）</button>') + '<button class="s5-btn s5-go" id="dn-again" type="button">' + EXT.againLabel + '</button></div>', 'dn-again');
      if ($('dn-ball')) $('dn-ball').addEventListener('click', throwBall);
    });
  }
  function throwBall() {
    var a = A(), v = a.get(), foe = S && S.foe; if (!S || S.caught || v.balls <= 0) return; S.caught = true;
    var first = v.mons[foe] == null, m = Object.assign({}, v.mons); if (first) m[foe] = 0; var sn = Object.assign({}, v.seen); sn[foe] = 1; a.set(Object.assign({}, v, { balls: v.balls - 1, mons: m, seen: sn }));
    if (window.__braveCatch) window.__braveCatch(foe); $('dn-ball').remove();
    window.BraveSky.catchScene(foe, a.kt[foe].n, $('dn-result')).then(function () { var e = $('dn-r-msg'); if (e) e.textContent = first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！'; });
  }
  function rest() { S.over = true; SH().HP.restart(STAGE()); SH().Stats.endRound(S.results); SH().Voice.stop(); show('<div class="s5-ribbon">休息一下！</div><div class="s5-r-t">' + A().kt[A().get().lead].n + ' 累了，補滿體力再試一次吧！</div><div class="s5-row">' + ROW + AGAIN + '</div>', 'dn-again'); }

  /* ---------- 遙控器 ---------- */
  function onKey(e) {
    if (!isOpen || !root.classList.contains('dn-open') || window.BraveSky.popupKey(e)) return; var k = e.key, cur = document.activeElement, play = $('dn-play').classList.contains('s5-on'), l, i;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if (!EXT && $('dn-result').querySelector('.s8-draw') && $('dn-result').classList.contains('s5-show')) return; /* 抽寶箱時不能跳走 */ if (play || $('dn-intro').classList.contains('s5-show') || $('dn-how').classList.contains('s5-show')) showMap(); else close(); return; }
    if (!/^Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (S) S.keys = true; if ($('dn-how').classList.contains('s5-show')) return $('dn-how-go').focus(); if ($('dn-intro').classList.contains('s5-show')) return $('dn-go').focus();
    if ($('dn-result').classList.contains('s5-show')) l = [].slice.call($('dn-result').querySelectorAll('button:not(:disabled)'));
    else if (!play) l = window.BraveSky.mapButtons($('dn-map'), $('dn-nodes'));
    else { // 上下換排：再聽一次／藥水 → 答案 → 回地圖；左右選答案
      var g = cards(), side = [$('dn-potion'), $('dn-say')], si = side.indexOf(cur), rows = [$('dn-say')].concat(g[0] || [], $('dn-back')), ri = si >= 0 ? 0 : g.indexOf(cur) >= 0 ? 1 : rows.indexOf(cur);
      if (S && S.mode === 'run' && $('dn-jump')) { // 快跑：上＝跳，左右＝再聽一次／藥水
        if (k === 'ArrowUp' && ri !== 2) { $('dn-jump').focus(); return jump(); } side.push($('dn-jump')); g = side; si = -1;
      }
      if (S && S.mode === 'raft' && $('dn-raft')) { // 漂流：左右＝換河道，上下＝再聽一次／藥水／回地圖
        if (/Left|Right/.test(k)) { $('dn-raft').focus(); if (!S.busy) lane(S.lane + (k === 'ArrowRight' ? 1 : -1)); return; }
        g = [$('dn-potion'), $('dn-say'), $('dn-raft'), $('dn-back')]; i = g.indexOf(cur); if (i < 0) i = 2; return g[Math.max(0, Math.min(3, i + (k === 'ArrowDown' ? 1 : -1)))].focus();
      }
      if (/Up|Down/.test(k)) return rows[ri < 0 ? (g.length ? 1 : 0) : Math.max(0, Math.min(rows.length - 1, ri + (k === 'ArrowDown' ? 1 : -1)))].focus();
      l = si >= 0 ? side : g;
    }
    i = l.indexOf(cur); if (l.length) l[i < 0 ? 0 : (i + (/Right|Down/.test(k) ? 1 : l.length - 1)) % l.length].focus();
  }

  /* ---------- 進出、選單 ---------- */
  function leave() { SH().Voice.stop(); S = null; EXT = null; isOpen = false; root.classList.remove('dn-open'); }
  function battle(cfg) {
    build(); warm(); dismissReward(); SH().sfxUnlock(); EXT = cfg; isOpen = true; document.documentElement.classList.add('brave-overlay'); document.body.appendChild(root); root.classList.add('dn-open'); fit();
    var l = { n: 0, hp: cfg.foeHp }; S = null; if (cfg.how) { screen('dn-play'); $('dn-pbg').src = cfg.bg; howTo(l); } else begin(l);
  }
  function go(L, w) { W = w; LAYER = L; showMap(); }
  function open(L, w) {
    EXT = null; w = w || W; if (w !== W) { W = w; LAYER = 1; }
    if (!A() || !A().get() || !SH()) return; if (L >= 1 && L <= W.layers) LAYER = +L;
    ['BraveSky', 'BraveSky2', 'BraveSky3', 'BraveSky4'].forEach(function (k) { if (window[k]) window[k].close(); }); if ($('s9')) window.BraveMole.close();
    SH().sfxUnlock(); try { SH().Voice.unlock(); } catch (e) {}
    build(); warm(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('dn-open'); fit(); showMap();
  }
  function close() { if (!isOpen) return; SH().Voice.stop(); S = null; EXT = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); root.classList.remove('dn-open'); }
  // 設定／背包／夥伴／商店：開啟原本的畫面，關掉後回到恐龍世界
  var backTimer = null;
  function dock(label) {
    var a = A(); SH().sfxUnlock(); close();
    var go = function () { var b = document.querySelector('.dock-btn[aria-label="' + label + '"]'); if (b) b.click(); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 300); } else go();
    clearInterval(backTimer); var t0 = Date.now();
    backTimer = setInterval(function () { if (isOpen) return clearInterval(backTimer); if (Date.now() - t0 > 600 && a.screen() === 'map' && !document.querySelector('.sheet')) { clearInterval(backTimer); open(); } }, 300);
  }
  // 大地圖選單：加上「恐龍世界」四層、「海底世界」五層
  (function world() {
    var sky = $('wm-sky'); if (!sky || !$('wm-space')) return setTimeout(world, 300);
    for (var k in WORLDS) menu(WORLDS[k], sky);
    $('wm').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.wm-item'); if (b && isOpen && !b.classList.contains('wm-dino') && !b.classList.contains('wm-lock')) close(); }, true);
  })();
  function menu(w, sky) {
    var sec = document.createElement('div'); sec.className = 'wm-sec'; sec.innerHTML = '<h2>' + w.icon + ' ' + w.name + '</h2><div class="wm-row" id="wm-' + w.id + '"></div>'; $('wm-close').parentNode.insertBefore(sec, $('wm-close'));
    function fill() {
      var row = $('wm-' + w.id); row.innerHTML = '';
      Object.keys(w.maps).map(Number).forEach(function (L) {
        var ok = layerOpen(L, w), here = isOpen && W === w && LAYER === L, why = L === 1 ? '先完成' + w.before.name + CN[w.before.layers] : '先完成' + CN[L - 1] + '的' + NUM[w.count] + '個關卡', b = document.createElement('button');
        b.type = 'button'; b.className = 'wm-item wm-dino' + (w === WORLDS.sea ? ' wm-sea' : '') + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + w.name + ' ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : w.games[L]) + '</small>';
        b.addEventListener('click', function () {
          if (!ok) { SH().sfx('bad'); A().toast(why); return; } SH().sfx('tap'); window.BraveWorldMap.close();
          if (window.BraveStage4 && window.BraveStage4.close) window.BraveStage4.close();
          if (A().screen() !== 'map') { A().toMap(); setTimeout(function () { open(L, w); }, 350); } else open(L, w);
        });
        row.appendChild(b);
      });
    }
    new MutationObserver(fill).observe(sky, { childList: true });
  }
  window.BraveDino = { mons: DINOS, foeFor: foeFor, battle: battle, isExt: function () { return !!EXT; }, layer: function () { return LAYER; }, open: function (L) { open(L, WORLDS.dino); }, close: close, _state: function () { return S; } };
  window.BraveSea = { mons: SEAS, foeFor: foeFor, open: function (L) { open(L, WORLDS.sea); }, close: close, isOpen: function () { return isOpen && W === WORLDS.sea; }, layer: function () { return LAYER; }, _state: function () { return S; } };

  // 正式入口：宇宙世界第四層的傳送門、大地圖選單；測試網址另有地圖上方按鈕
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#s9-next') && window.BraveMole.layer() === 4 && layerOpen(1, WORLDS.dino)) { e.preventDefault(); e.stopPropagation(); SH().sfx('tap'); open(1, WORLDS.dino); } }, true);
  (function entry() { if (!document.body || !A() || !A().get() || !SH()) return setTimeout(entry, 200); if (!window.BRAVE_UNLOCK_ALL) return; for (var k in WORLDS) (function (w) { var b = document.createElement('button'); b.id = w.id === 'dino' ? 'dn-enter' : 'dn-enter-sea'; b.type = 'button'; b.textContent = w.icon + ' ' + w.name + '試玩'; b.addEventListener('click', function () { open(1, w); }); document.body.appendChild(b); })(WORLDS[k]); })();
})();
