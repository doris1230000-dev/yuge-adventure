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
  var HPS = [250, 300, 300, 350, 400, 400, 500, 400, 400], SEA_HPS = [250, 250, 300, 300, 350, 350, 400, 400, 500]; // 和宇宙世界一樣；每往上一層 +50
  // 2026-12-29：恐龍世界第四層換成 9 關新地圖，新增第五層（9 關混合）；大魔王統一在第五層第 9 關。以下是原本的規則
  // 第四層第 7 關：大魔王（和宇宙龍同規則：體力 800、反擊 15、不能捕捉、第一次打倒抽寶箱），四種玩法輪流出現
  // 使用者 2026-12-29：天空之島第三層以後，前 4 關多 1 題、後面的關多 2 題（海底魔王 9 題，其他魔王不變）
  var PER = { run: 100, bridge: 150, raft: 150, neck: 150, dash: 150, fish: 150, ball: 100, eel: 150, ink: 100, drop: 100, flip: 150, cannon: 100 }; // 一題的傷害
  var DINO_MIX = [['run', 'bridge'], ['raft', 'neck'], ['flip', 'run'], ['bridge', 'raft'], ['neck', 'drop'], ['run', 'raft'], ['bridge', 'neck'], ['flip', 'raft'], ['run', 'bridge', 'raft', 'neck', 'flip']];
  function count(L, w) { w = w || W; return w === WORLDS.dino && L < 4 ? 7 : w.count; }
  function mixOf(l) { return W.mix && LAYER === W.layers ? W.mix[l.n - 1] : null; } // 混合層：這一關輪流的遊戲
  function level(n) { var mx = mixOf({ n: n }); if (mx) { for (var q = n < 5 ? 4 : n < 9 ? 6 : 9, hp = 0, i = 0; i < q; i++) hp += PER[mx[i % mx.length]]; return { n: n, boss: n === 9, hp: hp }; }
    if (LAYER === W.layers && n === W.count) return { n: n, boss: true, hp: W.bossHp || BOSS_HP }; return { n: n, hp: (W === WORLDS.dino && LAYER === 4 && n > 6 ? 400 : W.hps[n - 1]) + 50 * (LAYER - 1) + PER[W.modes[LAYER - 1]] * (n < 5 ? 1 : 2) }; }
  // 關卡星星牌、傳送門範圍、一般寶箱、注音寶箱、大地圖按鈕的位置（1600×900）
  var MAPS = {
    1: { nodes: [[312, 433], [456, 282], [688, 351], [1034, 290], [1153, 433], [856, 611], [506, 637]], gate: [1335, 388, 245, 262], chest: [1020, 508], bp: [[680, 505], [1340, 290]], wm: 1400 },
    2: { nodes: [[328, 420], [536, 271], [668, 419], [861, 275], [1038, 376], [904, 552], [1246, 499]], gate: [1357, 212, 235, 320], chest: [1068, 505], bp: [[700, 225], [1165, 655]], wm: 1390 },
    3: { nodes: [[400, 399], [589, 274], [768, 383], [960, 292], [1066, 409], [890, 573], [1207, 586]], gate: [1353, 221, 226, 330], chest: [1060, 520], bp: [[215, 565], [725, 505]], wm: 620 },
    4: { nodes: [[312, 433], [456, 280], [686, 351], [1034, 292], [676, 483], [587, 639], [857, 611], [1058, 530], [1187, 408]], gate: [1360, 395, 185, 280], chest: [868, 420], bp: [[470, 500], [1300, 262]], wm: 1400 },
    5: { nodes: [[311, 396], [477, 272], [643, 366], [800, 324], [681, 641], [859, 585], [973, 291], [1130, 416], [1208, 579]], gate: [1353, 221, 240, 320], chest: [414, 592], bp: [[585, 505], [982, 476]], wm: 935 }
  };
  // 海底世界：nodes 是關卡數字圓牌的中心（地圖原尺寸 1344×756、切掉最上面 22，放在上方；下方留給固定選單）
  var SEA_MAPS = {
    1: { nodes: [[263, 467], [441, 316], [458, 629], [612, 477], [746, 304], [796, 638], [969, 420], [1067, 657], [1323, 544]], gate: [1213, 98, 170, 215], chest: [624, 650], bp: [[198, 633], [1418, 668]], wm: 1010 },
    2: { nodes: [[308, 254], [261, 495], [541, 641], [615, 278], [753, 440], [885, 653], [930, 270], [1058, 463], [1257, 635]], gate: [1208, 73, 170, 225], chest: [743, 618], bp: [[393, 578], [1088, 638]], wm: 1010 },
    3: { nodes: [[310, 244], [313, 519], [541, 672], [590, 253], [665, 455], [861, 588], [867, 268], [1055, 369], [1234, 657]], gate: [1258, 128, 165, 225], chest: [718, 668], bp: [[188, 658], [1033, 598]], wm: 1010 },
    4: { nodes: [[311, 241], [359, 505], [532, 671], [596, 271], [713, 461], [880, 643], [934, 269], [1070, 465], [1253, 671]], gate: [1228, 73, 165, 215], chest: [718, 588], bp: [[193, 618], [1058, 618]], wm: 1010 },
    5: { nodes: [[312, 257], [309, 509], [540, 668], [588, 306], [720, 468], [875, 639], [904, 279], [1049, 444], [1255, 668]], gate: [1218, 113, 165, 230], chest: [718, 618], bp: [[188, 658], [1058, 598]], wm: 1010 }
  };
  // 火星世界：和海底一樣的放法（原圖 1344×756、切掉最上面 8，放在上方）
  var MARS_MAPS = {
    1: { nodes: [[247, 377], [363, 488], [463, 644], [597, 332], [669, 518], [797, 667], [887, 333], [1054, 577], [1129, 368]], gate: [1248, 182, 200, 270], chest: [978, 682], bp: [[188, 632], [1308, 642]], wm: 1190 },
    2: { nodes: [[264, 390], [283, 625], [458, 483], [623, 419], [632, 700], [829, 665], [900, 416], [1096, 625], [1142, 419]], gate: [1288, 242, 170, 240], chest: [398, 682], bp: [[180, 528], [1318, 612]], wm: 1190 },
    3: { nodes: [[291, 631], [417, 472], [568, 679], [627, 373], [772, 520], [848, 678], [874, 378], [1115, 578], [1117, 368]], gate: [1258, 202, 170, 230], chest: [998, 682], bp: [[188, 462], [1358, 632]], wm: 1190 },
    4: { nodes: [[250, 468], [408, 611], [510, 354], [631, 569], [796, 462], [763, 331], [983, 342], [965, 575], [1318, 634]], gate: [1188, 92, 240, 280], chest: [1128, 692], bp: [[188, 632], [1113, 202]], wm: 1190 },
    5: { nodes: [[259, 379], [259, 587], [441, 416], [539, 648], [675, 323], [787, 502], [983, 341], [988, 643], [1238, 631]], gate: [1168, 87, 260, 320], chest: [1398, 552], bp: [[378, 552], [828, 192]], wm: 1190, sign: ['恐龍世界入口', 1286, 119, 12] }
  };
  var MARS_MIX = [['cannon', 'bridge'], ['eel', 'drop'], ['flip', 'cannon'], ['bridge', 'eel'], ['drop', 'flip'], ['cannon', 'eel'], ['bridge', 'drop'], ['flip', 'eel'], ['cannon', 'bridge', 'eel', 'drop', 'flip']];
  var WORLDS = {
    // 2026-12-29 使用者：宇宙世界之後改去火星世界（再接恐龍世界）。玩法先用以前的遊戲
    mars: { id: 'mars', name: '火星世界', icon: '🌋', dir: 'stage12/img/', layers: 5, count: 9, mix: MARS_MIX, stage: 12, src: 'stage12', hps: HPS, maps: MARS_MAPS, modes: ['cannon', 'bridge', 'eel', 'drop'], games: ['', '火星火山大砲', '修太空橋', '能量塔接電', '隕石字母', '混合・魔王赤焰龍王'],
      before: { id: 'space', layers: 5, count: 9, name: '宇宙世界' }, next: '恐龍世界',
      boss: { id: 'mars_boss', name: '赤焰龍王', img: 'stage12/img/boss.webp', say: '想吃我的餅乾和蛋糕？', voice: 'stage12/audio/mars_boss_zh.mp3' } },
    dino: { id: 'dino', name: '恐龍世界', icon: '🦖', dir: DIR, layers: 5, count: 9, mix: DINO_MIX, stage: 10, src: 'stage10', hps: HPS, maps: MAPS, modes: ['run', 'bridge', 'raft', 'neck'], games: ['', '恐龍快跑', '修吊橋', '恐龍漂流', '長頸龍吃果子', '混合・魔王紫金龍帝'],
      next: '海底世界',
      boss: { id: 'dino_boss', name: '紫金龍帝', img: DIR + 'boss.webp', say: '想吃我的恐龍蛋糕？', voice: 'stage10/audio/boss_zh.mp3' } },
    // 一層一種（使用者 2026-12-29 選定），魔王五種輪流
    sea: { id: 'sea', bossHp: 1200, name: '海底世界', icon: '🌊', dir: 'stage11/img/', layers: 5, count: 9, stage: 11, src: 'stage11', hps: SEA_HPS, maps: SEA_MAPS, modes: ['dash', 'fish', 'ball', 'eel', 'ink'], games: ['', '海豚大逃亡', '釣字母魚', '海豹頂球', '電鰻接電', '章魚噴墨・魔王'],
      next: '魚人島世界', boss: { id: 'sea_boss', name: '深海龍王', img: 'stage11/img/boss.webp', say: '想吃我的甜甜圈和海鮮大餐？', voice: 'stage11/audio/how6.mp3' } }
  };
  // 測試網址把海底的圖併在 gift.js（檔案數上限）；正式版直接用圖檔
  function seaImg(p) { return window.BRAVE_ART && window.BRAVE_ART[p] || p; }
  WORLDS.sea.before = WORLDS.dino; WORLDS.dino.before = WORLDS.mars; WORLDS.mars.after = WORLDS.dino; WORLDS.dino.after = WORLDS.sea; var W = WORLDS.dino;
  function eachMap(f) { for (var k in WORLDS) for (var L in WORLDS[k].maps) f(k + L, WORLDS[k].maps[L]); }
  eachMap(function (id, m) { window.BraveSkyChest.spots[id] = [[id + 'a', m.chest[0], m.chest[1]]]; });
  function bpSpots() { var B = window.BraveBpmf; if (B) eachMap(function (id, m) { B.spots[id] = m.bp.map(function (c, i) { return [id + '-' + 'ab'.charAt(i), c[0], c[1]]; }); }); }
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'], ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  // 舊存檔（恐龍第四層 7 關）：打倒過紫金龍帝的，海底世界維持開放（old）；原本的星星都不動
  function read(k) {
    var d = null, d4 = k === 'bpmf-dino4-v1'; try { d = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {} if (!d || !d.stars) return { v: d4 ? 2 : 1, stars: {} };
    if (d4 && d.v !== 2) { d.v = 2; if (d.stars[7]) d.old = true; try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} } return d;
  }
  function nextOpen() { return done(LAYER, W) || W === WORLDS.dino && !!read(key(4, W)).old || W === WORLDS.mars && window.BraveMole.dinoOld(); } // 舊玩家已經開放的世界不會鎖回去
  function save(d) { try { localStorage.setItem(key(LAYER), JSON.stringify(d)); } catch (e) {} }
  function done(L, w) { var t = read(key(L, w)).stars; for (var n = 1; n <= count(L, w); n++) if (!t[n]) return false; return true; }
  function layerOpen(L, w) { w = w || W; return !!window.BRAVE_UNLOCK_ALL || (L === 1 ? (w === WORLDS.mars ? window.BraveMole.marsOpen() : w === WORLDS.dino ? window.BraveMole.dinoOld() || done(5, WORLDS.mars) : done(w.before.layers, w.before) || !!read(key(4, w.before)).old) : done(L - 1, w)); }
  function topLayer(w) { for (var L = w.layers; L > 1; L--) if (layerOpen(L, w)) return L; return 1; }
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
    $('dn-prev').addEventListener('click', function () { SH().sfx('tap'); if (LAYER > 1) { LAYER--; return showMap(); } if (W !== WORLDS.mars) return go(topLayer(W.before), W.before); close(); window.BraveMole.open(window.BraveMole.layerOpen(5) ? 5 : 4); });
    $('dn-wm').addEventListener('click', function () { window.BraveWorldMap.open(); });
    $('dn-next').addEventListener('click', function () {
      SH().sfx('tap');
      if (LAYER === W.layers) { if (!window.BRAVE_UNLOCK_ALL && !nextOpen()) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的' + NUM[count(LAYER)] + '個關卡，才能前往' + W.next + '喔！'); } if (W.after) return go(1, W.after); return A().toast(W.next + '還在準備中，敬請期待！'); }
      if (!layerOpen(LAYER + 1)) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的' + NUM[count(LAYER)] + '個關卡，才能前往' + CN[LAYER + 1] + '喔！'); }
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
    root.setAttribute('aria-label', W.name); root.classList.toggle('dn-sea', W === WORLDS.sea || W === WORLDS.mars); root.classList.toggle('dn-mars', W === WORLDS.mars); root.classList.toggle('dn-names', W === WORLDS.mars && LAYER > 3); root.classList.toggle('dn-nine', W === WORLDS.dino && LAYER > 3); $('dn-bg').src = seaImg(W.dir + 'map' + LAYER + '.webp'); ['left', 'top', 'width', 'height'].forEach(function (k, i) { g[k] = M.gate[i] + 'px'; }); $('dn-wm').style.left = M.wm + 'px';
    $('dn-next').setAttribute('aria-label', LAYER < W.layers ? '前往' + W.name + CN[LAYER + 1] : W.next + '入口'); $('dn-prev').textContent = '⬅ ' + (LAYER > 1 ? W.name + CN[LAYER - 1] : W.before.name + CN[W === WORLDS.mars ? 5 : topLayer(W.before)]);
    box.innerHTML = '';
    M.nodes.forEach(function (p, i) {
      var l = level(i + 1), b = document.createElement('button'), lock = isLocked(l.n), got = st[l.n] || 0; if (got) n++;
      b.type = 'button'; b.className = 's9-node ' + (lock ? 's9-locked' : got ? 's9-done' : 's9-open'); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px';
      b.innerHTML = '<span class="s9-tag">' + (l.boss ? '👑 ' : '') + (lock ? '🔒' : starHtml(got)) + '</span>'; b.setAttribute('aria-label', '第 ' + LAYER + '-' + l.n + ' 關 ' + (lock ? '未開放' : got ? '已完成 ' + got + ' 顆星' : '可挑戰'));
      b.addEventListener('click', function () { if (lock) { SH().sfx('bad'); A().toast('先完成 ' + LAYER + '-' + (l.n - 1) + '，才能挑戰 ' + LAYER + '-' + l.n + ' 喔！'); return; } SH().sfxUnlock(); SH().sfx('tap'); gated(l); });
      box.appendChild(b);
    });
    if (M.sign) { var sg = document.createElement('div'); sg.className = 'dn-sign'; sg.textContent = M.sign[0]; sg.style.cssText = 'left:' + M.sign[1] + 'px;top:' + M.sign[2] + 'px;transform:translate(-50%,-50%) rotate(' + M.sign[3] + 'deg)'; box.appendChild(sg); } // 圖上寫的是還沒做的世界，先蓋上目前的
    window.BraveSkyChest.render(box, W.id + LAYER); // 一般寶箱 ×1、注音寶箱 ×2
    $('dn-tip').textContent = W.name + CN[LAYER] + '進度 ' + n + ' / ' + count(LAYER); focus(box.querySelector('.s9-open') || box.firstChild);
  }
  // 進關卡前先看一張單字魔法卡（和前面的世界相同）
  function gated(l) { if (window.BraveHunger && window.BraveHunger.block(function () { gated(l); })) return; // 夥伴餓了先餵飽
    if (l.boss) return bossIntro(l); var begin = l.n === 1 ? howTo : begin0, wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }

  function begin0(l) { begin(l); }
  function bossIntro(l) {
    var b = $('dn-intro'); $('dn-intro-img').src = seaImg(W.boss.img); $('dn-intro-t').innerHTML = '我是大魔王' + W.boss.name + '！<br>' + W.boss.say + '<br>先打贏我再說！'; b.className = 's5-overlay s5-show'; $('dn-go').onclick = function () { SH().Voice.stop(); SH().sfxUnlock(); SH().sfx('tap'); b.className = 's5-overlay'; begin(l); }; focus($('dn-go'));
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
  // 火星世界 12 隻：第一、二層各 3 隻，第三～五層各 2 隻（照地圖的樣子分）
  var MARS_NEW = { 1: ['red_beetle', 'radar_fox', 'rover_turtle'], 2: ['lava_miner', 'gold_pangolin', 'obsidian_cub'], 3: ['crystal_gecko', 'comet_bunny'], 4: ['nebula_cat', 'sprout_robot'], 5: ['solar_manta', 'rocket_crab'] };
  var MARSES = [1, 2, 3, 4, 5].reduce(function (a, L) { return a.concat(MARS_NEW[L]); }, []);
  DINOS.concat(SEAS, MARSES).forEach(function (id) { var b = window.BraveEvolve && window.BraveEvolve.bases; if (b && b.indexOf(id) < 0) b.push(id); }); // 收服 5 隻可進化
  function foeFor(L, n) {
    // 海底、火星：1、3、5、7 關輪流出新怪獸，第 9 關從這層的新怪獸抽，雙數關是舊怪獸
    if (W !== WORLDS.dino) { var l = (W === WORLDS.mars ? MARS_NEW : SEA_NEW)[L]; return n % 2 ? l[n < 9 ? (n - 1) / 2 % l.length : Math.floor(Math.random() * l.length)] : window.BraveSky.foeFor((W === WORLDS.mars ? 8 : 12) + L, n); }
    if (L === 5 && n % 2) return DINOS[Math.floor(Math.random() * DINOS.length)]; // 第五層單數關：前四層的恐龍隨機
    if (n % 2) return DINO_NEW[L][n < 7 ? (n - 1) / 2 : Math.floor(Math.random() * 3)];
    return window.BraveSky.foeFor(8 + Math.min(L, 4), n); // skyNew 沒有登記恐龍，所以只會抽到舊怪獸
  }
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), s = a.get(), keys = S && S.keys, me; if (SH().HP.get(STAGE()).hp <= 0) SH().HP.restart(STAGE());
    var foe = EXT ? EXT.foe : l.boss ? W.boss.id : foeFor(LAYER, l.n);
    screen('dn-play'); me = S = { l: l, foe: foe, foeHp: l.hp, list: [], w: null, wrongs: 0, wrongNow: 0, combo: 0, maxCombo: 0, busy: true, results: {}, keys: keys, q: 0 };
    $('dn-pbg').src = EXT ? EXT.bg : seaImg(W.dir + 'battle.webp'); root.classList.toggle('dn-sea', !EXT && W === WORLDS.sea);
    if (a.kt[foe] && !(window.BraveGear && window.BraveGear.boss(foe))) { var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen })); }
    $('dn-me-img').src = $('dn-hero-img').src = img('/game/' + s.lead + '.png'); $('dn-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('dn-foe-img').src = l.boss ? seaImg(W.boss.img) : EXT && EXT.foeImg || img('/game/' + foe + '.png'); $('dn-foe-name').textContent = EXT ? EXT.label + '　' + (EXT.foeName || '野生 ' + a.kt[foe].n) : LAYER + '-' + l.n + (l.boss ? '　👑 大魔王 ' + W.boss.name : '　野生 ' + a.kt[foe].n); $('dn-hero').className = ''; foeCls('');
    $('dn-text').textContent = '準備好了嗎？'; $('dn-game').innerHTML = ''; hud(); msg(l.boss ? ((mixOf(l) || W.modes).length === 5 ? '五' : '四') + '種玩法輪流來，準備好！' : game(modeOf(l, 0)).how); wait(1900).then(function () { if (me === S) ask(); });
  }
  function draw() { if (!S.list.length) S.list = window.BraveWordRule.deck(words(), SH().shuffle); return S.list.pop(); }
  var ALIKE = [['cup', 'water', 'milk', 'juice'], ['shoes', 'socks']].concat(window.BraveWordRule.alike); // 太像的圖片不同時出現
  function pics() { return window.BraveWordRule.pic(words()); } // 恐龍快跑是選圖片
  function drawPic() { var ok = pics().map(function (x) { return x.key; }), w = draw(); while (ok.indexOf(w.key) < 0) w = draw(); return w; }
  function fill(ws, n, no) { SH().shuffle(pics()).forEach(function (x) { if (ws.length < n && (!no || no.indexOf(x.key) < 0) && !ws.some(function (y) { return y.key === x.key || ALIKE.some(function (g) { return g.indexOf(x.key) >= 0 && g.indexOf(y.key) >= 0; }); })) ws.push(x); }); return ws; }
  function em(w) { return '<em>' + w.label + '</em>'; }
  function find(w) { S.w = w; $('dn-text').innerHTML = em(w); }
  // 一層一種；魔王每題換
  function modeOf(l, q) { return EXT ? (EXT.modes ? EXT.modes[q % EXT.modes.length] : 'cannon') : mixOf(l) ? mixOf(l)[q % mixOf(l).length] : W.modes[l.boss ? q % W.modes.length : LAYER - 1]; }
  function ask() { var m = modeOf(S.l, S.q++); S.wrongNow = 0; S.busy = true; S.mode = m; $('dn-game').className = 'dn-' + m + (onMars() ? ' dn-mk' : ''); $('dn-play').setAttribute('data-m', m); if (S.l.boss || !EXT && mixOf(S.l) || EXT && EXT.modes) { foeCls(''); msg(game(m).how); } GAMES[m].ask(S.l.n); }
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
  function act(e) { var f = { run: jump, cannon: load, raft: steer, fish: cast, ball: swim2 }[S.mode]; if (f && !S.busy && !S.over) { SH().sfxUnlock(); f(e); } }

  function art(k, id) { return '<img' + (id ? ' id="' + id + '"' : '') + ' src="' + DIR + k + '.webp" alt="">'; }
  var warmed; function warm() { if (warmed) return; warmed = ['volcano', 'river2', 'raft', 'tree', 'fruit', 'body', 'neck', 'head'].map(function (k) { var i = new Image(); i.src = DIR + k + '.webp'; return i; }); } // 先載好，進關卡才不會閃

  /* ---------- 火山大砲：把字母拖進火山口（遙控器：選字母按確認），裝滿後看準力量條發射 ---------- */
  var EXTRA = 3;
  function askCannon() {
    S.w = abcWord(7); S.at = 0; S.words = 1; S.t = 0; S.full = 0; S.hold = false; S.lift = null; spell();
    var pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(function (c) { return S.w.label.indexOf(c) < 0; }), ls = SH().shuffle(S.w.label.split('').concat(SH().shuffle(pool).slice(0, EXTRA))), L = ls.length, gap = Math.min(128, Math.floor(1000 / L)), size = S.size = gap - 12; // 混進 3 個用不到的字母
    $('dn-game').innerHTML = '<div id="dn-vol">' + (onMars() ? '<img src="' + seaImg('stage12/img/volcano.webp') + '" alt="">' : art('volcano')) + '</div><div id="dn-mouth"></div><div id="dn-balls" style="--s:' + size + 'px;--fs:' + Math.round(size * .64) + 'px">' + ls.map(function (c, i) { return '<button type="button" class="dn-pick dn-e' + i % 4 + '" aria-label="字母 ' + c + '" style="left:' + (700 + (i - (L - 1) / 2) * gap - size / 2) + 'px">' + c + '</button>'; }).join('') + '</div><div id="dn-power"><i></i><u></u></div>';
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
  function neckQ(on) {
    S.ans = S.w.label[S.at]; var box = $('dn-abc'), f = document.activeElement && document.activeElement.parentNode === box; box.innerHTML = ''; spell();
    picks(S.ans, S.n < 4 ? 3 : 4).forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-pick'; b._k = c; b.textContent = c; b.addEventListener('click', function () { if (free()) (on || letter)(b); }); box.appendChild(b); }); if (f) box.firstChild.focus();
  }
  function letter(b) {
    if (b._k !== S.ans) return no(b, '不是這個字母！看看上面的單字'); S.busy = true; S.at++; b.classList.add('dn-ok'); SH().sfx('pop'); grow(); spell();
    if (S.at < S.w.label.length) return after(420, function () { S.wrongNow = 0; neckQ(); S.busy = false; });
    good('吃到果子了！'); say(); after(450, function () { $('dn-fruit').className = 'dn-gone'; }); after(1100, function () { $('dn-long').className = 'dn-swing'; after(350, function () { strike(3); }); });
  }

  /* ---------- 天空之島第五層：字母方塊（同第二層）、翻翻樂（同第三層，6 張） ---------- */
  function askDrop(n) {
    S.w = abcWord(6); S.at = 0; S.words = 1; S.blocks = []; S.next = 0; S.ans = S.w.label[0]; spell(); $('dn-game').innerHTML = '<div id="dn-drop"></div>'; ready();
    loop($('dn-drop'), function (dt) {
      S.next -= dt; if (S.next <= 0 && S.blocks.length < 6) { dropOne(); S.next = 1.1 + Math.random() * .5; }
      S.blocks.slice().forEach(function (b) { b.y += b.v * dt; put(b.e, b.x, b.y); if (b.y > 660) dropGone(b, 's6-fade'); });
    });
  }
  function dropOne() { // 畫面上一定有下一個需要的字母
    var K = window.BraveSky2, has = S.blocks.some(function (b) { return b.k === S.ans && b.y < 480; }), abc = K.abc.toLowerCase().split('').filter(function (c) { return c !== S.ans; }), k = !has || Math.random() < .2 ? S.ans : abc[Math.floor(Math.random() * abc.length)];
    var x, i = 0, col = K.colors[Math.floor(Math.random() * K.colors.length)], e = document.createElement('button'), b; do { x = 370 + Math.random() * 630; i++; } while (i < 14 && S.blocks.some(function (o) { return Math.abs(o.x - x) < 140 && o.y < 330; }));
    b = { e: e, k: k, x: x, y: 150, v: 42 + Math.random() * 14 }; e.type = 'button'; e.className = 's6-block dn-pick' + (S.wrongNow >= 2 && k === S.ans ? ' s6-glow' : ''); e._k = k; e.setAttribute('aria-label', '字母 ' + k); e.style.setProperty('--c1', col[0]); e.style.setProperty('--c2', col[1]); e.innerHTML = '<span>' + k + '</span>'; put(e, x, b.y);
    e.addEventListener('pointerdown', function () { dropHit(b); }); e.addEventListener('click', function (v) { if (v.detail === 0) dropHit(b); }); $('dn-drop').appendChild(e); S.blocks.push(b); focusCard();
  }
  function dropGone(b, c) { b.dead = 1; S.blocks = S.blocks.filter(function (o) { return o !== b; }); b.e.disabled = true; b.e.classList.add(c); setTimeout(function () { b.e.remove(); }, 450); if (!S.busy) focusCard(); }
  function dropHit(b) {
    if (!free() || b.dead) return; var me = S, r;
    if (b.k === S.ans) {
      SH().sfx('pop'); S.at++; if (S.at < S.w.label.length) { S.wrongNow = 0; S.ans = S.w.label[S.at]; dropGone(b, 's6-pop'); return spell(); }
      S.busy = true; dropGone(b, 's6-pop'); S.blocks.slice().forEach(function (o) { dropGone(o, 's6-fade'); }); spell(); good('拼對了！'); say(); return after(1100, function () { strike(2); });
    }
    // 射錯和第二層一樣：只扣一點點體力
    S.wrongs++; S.wrongNow++; S.combo = 0; S.results[S.w.key] = 'retry'; SH().sfx('bad'); b.e.classList.remove('s6-no'); void b.e.offsetWidth; b.e.classList.add('s6-no'); r = SH().HP.damage(STAGE(), 3); hud(); floatText('-' + r.dealt, $('dn-hero')); msg('不是 ' + b.k + ' 喔！要找「' + S.ans + '」', true);
    if (S.wrongNow >= 2) S.blocks.forEach(function (o) { o.e.classList.toggle('s6-glow', o.k === S.ans); }); if (r.hp <= 0) { S.busy = true; wait(800).then(function () { if (me === S) rest(); }); }
  }
  function askFlip() {
    var ws = fill([drawPic()], 3), me = S; S.w = ws[0]; S.ans = null; S.words = 3; S.up = []; S.left = 3; $('dn-text').textContent = '翻出兩張一樣的卡片！';
    $('dn-game').innerHTML = '<div id="dn-cards"></div>';
    S.cards = SH().shuffle(ws.concat(ws)).map(function (w, i) {
      var e = document.createElement('button'), c = { e: e, w: w }; e.type = 'button'; e.className = 's7-card dn-pick s7-up'; e.setAttribute('aria-label', '卡片 ' + (i + 1));
      e.innerHTML = '<div class="s7-in"><div class="s7-face s7-back"><i>✦</i><i>✦</i><i>✦</i><i>✦</i><span class="s7-rune">✧</span></div><div class="s7-face s7-front"><img src="' + img(w.img) + '" alt=""><b' + (w.label.length > 7 ? ' style="font-size:30px"' : '') + '>' + w.label + '</b></div></div>';
      e.addEventListener('click', function () { flip(c); }); $('dn-cards').appendChild(e); return c;
    });
    wait(2300).then(function () { if (me !== S) return; S.cards.forEach(function (c) { c.e.classList.remove('s7-up'); }); return wait(600); }).then(function () { if (me !== S) return; S.busy = false; focusCard(); });
  }
  function flip(c) { // 翻一張唸一次，唸完才能翻下一張
    if (S && S.up && S.up.indexOf(c) >= 0 || !free()) return; var me = S, a = S.up[0]; S.busy = true; S.w = c.w; S.up.push(c); c.e.classList.add('s7-up'); SH().sfx('tap');
    Promise.race([Promise.all([say(), wait(700)]), wait(3000)]).then(function () {
      if (me !== S) return; if (!a) { S.busy = false; return; } S.up = [];
      if (a.w === c.w) {
        S.wrongNow = S.results[c.w.key] === 'retry' ? 1 : 0; [a, c].forEach(function (x) { x.e.classList.add('s7-done'); x.e.disabled = true; }); good('配對成功！'); S.left--;
        return after(500, function () { if (!S.left) return strike(3); S.busy = false; focusCard(); });
      }
      S.wrongs++; S.combo = 0; [a, c].forEach(function (x) { S.w = x.w; grade(false); x.e.classList.add('s7-bad'); }); SH().sfx('bad'); msg('不一樣喔！再找找看', true);
      after(900, function () { [a, c].forEach(function (x) { x.e.classList.remove('s7-up', 's7-bad'); }); counter(me).then(function (alive) { if (alive && me === S) { S.busy = false; focusCard(); } }).catch(function (e) { if (e) throw e; }); });
    });
  }

  /* ==================== 海底世界四種玩法（試玩版；圖暫時用 SVG 畫） ==================== */
  var heroImg = function () { return img(window.BraveGear ? window.BraveGear.hero() : '/game/' + (A().get().hero || 'boy') + '.png'); };
  var DOLPHIN = '<svg viewBox="0 0 260 150"><path d="M14 92C2 78 2 58 10 48c10 4 20 12 26 24 30-34 78-48 122-38 26 6 46 20 58 38l32 8c6 2 6 9 0 11l-34 8c-34 26-84 34-128 20-18-6-34-16-46-28-8 14-18 24-30 28-4-8-2-20 4-27z" fill="#4aa8e0" stroke="#1d5a8a" stroke-width="5"/><path d="M118 34c4-18 18-28 36-30-4 12-2 24 6 34z" fill="#3a8fc8" stroke="#1d5a8a" stroke-width="5"/><path d="M76 108c40 14 88 12 138-14-20 30-84 46-138 14z" fill="#e8f7ff"/><path d="M124 104c-4 18-18 30-36 32 0-16 6-28 18-36z" fill="#3a8fc8" stroke="#1d5a8a" stroke-width="5"/><circle cx="192" cy="68" r="9" fill="#16324a"/><circle cx="195" cy="65" r="3.4" fill="#fff"/><path d="M206 88c8 2 18 0 28-4" fill="none" stroke="#1d5a8a" stroke-width="4" stroke-linecap="round"/><circle cx="182" cy="86" r="8" fill="#ff9fb4" opacity=".7"/></svg>';
  var BOLT = '<svg x="-70" y="-62" width="140" height="124" viewBox="0 0 140 124"><circle cx="70" cy="62" r="54" fill="#1c3a5a" stroke="#6ff0ff" stroke-width="8"/><path d="M80 18L42 70h24l-8 38 42-54H74z" fill="#ffe04a" stroke="#c87a10" stroke-width="5" stroke-linejoin="round"/></svg>';
  var EEL = '<svg x="-105" y="-46" width="210" height="92" viewBox="0 0 210 92"><path d="M14 58c24-34 44-34 64-10s42 26 62 2 34-24 46-18" fill="none" stroke="#1d5a4a" stroke-width="36" stroke-linecap="round"/><path d="M14 58c24-34 44-34 64-10s42 26 62 2 34-24 46-18" fill="none" stroke="#3fc09a" stroke-width="26" stroke-linecap="round"/><path d="M22 54c20-24 36-22 52-2s46 32 70 4" fill="none" stroke="#ffe04a" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round"/><circle cx="184" cy="29" r="5" fill="#16324a"/><path d="M182 41c6 2 10 1 14-2" fill="none" stroke="#1d5a4a" stroke-width="4" stroke-linecap="round"/></svg>';
  var FISHC = [['#ffb347', '#c96a10'], ['#ff8fa8', '#c23a5e'], ['#8fe07a', '#3d8f2c'], ['#b9a2ff', '#6448c0']];
  function fishSvg(i) { var c = FISHC[i % 4]; return '<svg viewBox="0 0 190 130"><path d="M136 64l42-38c10 24 10 52 0 78z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="6" stroke-linejoin="round"/><path d="M62 18c14-16 36-16 50-2l-8 18z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="6" stroke-linejoin="round"/><ellipse cx="78" cy="66" rx="70" ry="50" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="6"/><circle cx="82" cy="66" r="37" fill="#fffdf4"/><circle cx="28" cy="54" r="7" fill="#16324a"/><path d="M14 80c6 6 12 7 18 5" fill="none" stroke="' + c[1] + '" stroke-width="5" stroke-linecap="round"/></svg>'; }

  /* ---------- 海豚大逃亡：點對字母就加速；太慢被鯊魚追上，怪獸打一下（不算答錯） ---------- */
  var FAR = 1, GAP0 = .62;
  function askDash(n) {
    S.w = abcWord(6); S.at = 0; S.words = 1; S.n = n; S.gap = GAP0; S.fast = 0; S.done = 0;
    $('dn-game').innerHTML = '<div id="dn-sea"><div id="dn-flow"></div><div id="dn-shark"><img src="' + img('/game/armor_shark_evo.png') + '" alt=""></div><div id="dn-dol"><div><img src="' + heroImg() + '" alt="">' + DOLPHIN + '</div></div></div><div id="dn-abc"></div>';
    S.sx = 0; neckQ(dashOn); ready();
    loop($('dn-sea'), function (dt) { if (S.done) return; S.gap -= dt * (.036 + .0022 * n); if (S.gap <= 0) return caught(); swim(dt); });
    swim(1);
  }
  function swim(dt) { var x = 330 - 330 * Math.min(FAR, S.gap); S.sx += (x - S.sx) * Math.min(1, dt * 5); put($('dn-shark'), S.sx, 0); $('dn-shark').className = S.gap < .25 ? 'dn-near' : ''; }
  function caught() {
    var me = S; S.busy = true; S.combo = 0; SH().sfx('bad'); msg('被鯊魚追上了！快點字母！', true); $('dn-dol').className = 'dn-bump';
    counter(me).then(function (alive) { if (!alive || me !== S) return; S.gap = GAP0; swim(1); $('dn-dol').className = ''; S.busy = false; }).catch(function (e) { if (e) throw e; });
  }
  function dashOn(b) {
    if (b._k !== S.ans) { S.gap = Math.max(.12, S.gap - .12); swim(1); return no(b, '不是這個字母！看看上面的單字'); }
    S.busy = true; S.at++; S.gap = Math.min(FAR, S.gap + .2); swim(1); b.classList.add('dn-ok'); SH().sfx('pop'); $('dn-dol').className = ''; void $('dn-dol').offsetWidth; $('dn-dol').className = 'dn-boost'; spell();
    if (S.at < S.w.label.length) return after(380, function () { S.wrongNow = 0; neckQ(dashOn); S.busy = false; });
    S.done = 1; good('甩開鯊魚了！'); say(); $('dn-dol').className = 'dn-away'; $('dn-shark').className = 'dn-lost'; after(1300, function () { strike(3); });
  }

  /* ---------- 釣字母魚：小船左右划，按一下放魚鉤；沒釣到不扣血，釣錯字母才會 ---------- */
  var FISHX = [345, 535, 725, 915];
  function askFish(n) {
    S.w = abcWord(5); S.at = 0; S.words = 1; S.bx = 700; S.dir = 1; S.speed = 150 + 9 * n; S.drop = 0; spell();
    $('dn-game').innerHTML = '<div id="dn-surf"></div><div id="dn-boat"><div id="dn-line"><div id="dn-reel"><i></i><b>' + '<svg viewBox="0 0 50 60"><path d="M25 0v30a13 13 0 1 1-22 4l8 6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></b></div></div><img src="' + heroImg() + '" alt=""><svg viewBox="0 0 220 70"><path d="M8 8h204c-6 34-28 54-58 54H66C36 62 14 42 8 8z" fill="#c98a48" stroke="#7a4a1c" stroke-width="7" stroke-linejoin="round"/><path d="M20 28h180" stroke="#8a5a2a" stroke-width="5"/></svg></div><div id="dn-fishes"></div>' + actBtn('🎣 放魚鉤');
    school(); bindAct(); ready();
    loop($('dn-boat'), function (dt) { if (S.drop) return; S.bx += S.dir * S.speed * dt; if (S.bx > 1001) { S.bx = 1001; S.dir = -1; } if (S.bx < 431) { S.bx = 431; S.dir = 1; } put($('dn-boat'), S.bx - 110, 0); aim(); });
  }
  // 魚鉤掛在船中間；離魚夠近時那條魚會亮框，孩子看得出來現在放會釣到誰
  function under() { var b = -1, d = 999; S.fish.forEach(function (f, i) { var x = Math.abs(f.x - S.bx); if (x < d) { d = x; b = i; } }); return d < 78 ? b : -1; }
  function aim() { var u = under(); if (u !== S.aim) { S.aim = u; S.fish.forEach(function (f, i) { f.e.classList.toggle('dn-aim', i === u); }); } S.fish.forEach(function (f) { f.e.classList.toggle('dn-lit', S.wrongNow >= 2 && f.k === S.w.label[S.at]); }); }
  function school() {
    var box = $('dn-fishes'); box.innerHTML = ''; S.aim = -2; S.fish = picks(S.w.label[S.at], 4).map(function (k, i) { var e = document.createElement('div'); e.className = 'dn-fi dn-f' + i; e.style.left = FISHX[i] + 'px'; e.style.top = (S.at + i) % 2 ? '455px' : '525px'; e.innerHTML = '<div>' + fishSvg(i + S.at) + '<b>' + k + '</b></div>'; box.appendChild(e); return { e: e, k: k, x: FISHX[i] + 86, y: (S.at + i) % 2 ? 455 : 525 }; });
  }
  function cast() {
    if (S.drop) return; S.drop = 1; var u = under(), f = S.fish[u], r = $('dn-reel'), len = f ? f.y - 335 : 300; SH().sfx('tap'); if (f) { S.bx = f.x; put($('dn-boat'), S.bx - 110, 0); } r.style.transform = 'translateY(' + len + 'px)';
    after(520, function () {
      if (!f) { msg('沒有釣到，再試一次！'); r.style.transform = ''; return after(420, function () { S.drop = 0; }); }
      if (f.k !== S.w.label[S.at]) { f.e.classList.add('dn-no'); r.style.transform = ''; setTimeout(function () { f.e.classList.remove('dn-no'); }, 800); S.drop = 0; return wrong('不是 ' + f.k + ' 喔！看看上面亮的字母'); }
      S.busy = true; SH().sfx('pop'); f.e.classList.add('dn-up2'); f.e.style.transform = 'translateY(' + -(len - 10) + 'px) scale(.6)'; r.style.transform = ''; S.at++; S.wrongNow = 0; spell();
      if (S.at < S.w.label.length) return after(560, function () { school(); S.drop = 0; S.busy = false; });
      good('全部釣到了！'); say(); after(1200, function () { S.drop = 0; strike(3); });
    });
  }

  /* ---------- 章魚噴墨：圖片魚一隻隻游過來，點聽到的那隻，章魚就噴墨；讓牠游走不扣血，點錯才會 ---------- */
  var INKY = [192, 338, 484];
  function askInk(n) {
    find(drawPic()); S.words = 1; S.ans = S.w.key; S.miss = 0; S.since = 0; S.lane = Math.floor(Math.random() * 3); S.c = 0; S.items = []; S.speed = 78 + 5 * n; S.next = 265;
    $('dn-game').innerHTML = '<div id="dn-oct"><img src="' + img('/game/octopus.png') + '" alt=""></div>';
    // 魔王比較大，魚從牠前面出來
    S.x0 = S.l.boss ? 875 : 940; [510, 255, 0].forEach(function (d, i) { swimIn(S.x0 - d, i === 0); }); ready();
    loop($('dn-oct'), function (dt) {
      S.next -= S.speed * dt; if (S.next <= 0) { swimIn(S.x0); S.next = 265; }
      S.items = S.items.filter(function (o) {
        o.x -= S.speed * dt; put(o.e, o.x, 0); if (o.x > 345) return true;
        if (o.w === S.w) { S.miss++; msg('游走了，再聽一次！'); say(); } gone(o); return false;
      });
      if (S.keys && document.activeElement === document.body) focusCard();
    });
  }
  function swimIn(x, first) { // 開場最左邊那隻很快就游走，不放答案
    var live = S.items.map(function (o) { return o.w.key; }), has = live.indexOf(S.w.key) >= 0, ok = !has && !first && (S.since >= 2 || Math.random() < .4), w = S.w, e = document.createElement('button');
    if (!ok) w = fill([S.w], 9).slice(1).filter(function (v) { return live.indexOf(v.key) < 0; })[0]; S.since = ok ? 0 : S.since + 1; S.lane = (S.lane + 1 + Math.floor(Math.random() * 2)) % 3; // 不和前一隻同一排
    e.type = 'button'; e.className = 'dn-pick dn-if' + (ok && S.wrongNow + S.miss >= 2 ? ' dn-hint' : ''); e._k = w.key; e.style.top = INKY[S.lane] + 'px'; e.setAttribute('aria-label', '圖片魚');
    e.innerHTML = '<span>' + fishSvg(S.c++).replace('r="37"', 'r="47"') + '<img src="' + img(w.img) + '" alt=""></span>';
    var o = { e: e, w: w, x: x, y: INKY[S.lane] }; put(e, x, 0); e.addEventListener('pointerdown', function () { if (free()) ink(o); }); e.addEventListener('click', function (v) { if (v.detail === 0 && free()) ink(o); }); // 遙控器確認鍵
    $('dn-game').appendChild(e); S.items.push(o);
  }
  function gone(o) { o.e.disabled = true; o.e.classList.add('dn-out'); setTimeout(function () { o.e.remove(); }, 400); }
  function ink(o) {
    var b = document.createElement('div'), oc = $('dn-oct'), right = o.w === S.w; S.busy = true; SH().sfx('tap'); oc.className = ''; void oc.offsetWidth; oc.className = 'dn-spit';
    b.id = 'dn-blob'; put(b, 722, 630); $('dn-game').appendChild(b); void b.offsetWidth; b.className = 'dn-fly'; put(b, o.x + 85, o.y + 66);
    after(300, function () {
      b.remove(); S.items = S.items.filter(function (x) { return x !== o; }); o.e.disabled = true; o.e.classList.add('dn-inked'); o.e.insertAdjacentHTML('beforeend', '<svg class="dn-splat" viewBox="0 0 200 160"><path d="M96 20c20-14 34 2 32 18 18-10 40-4 36 14-2 10-14 12-12 20 16 0 34 12 24 28-10 14-28 2-38 10 2 18-10 34-26 28-10-4-10-18-20-18-8 16-28 24-40 12-10-12 4-22-2-32-18 4-40-2-36-20 4-14 22-8 28-16-10-14-8-34 10-36 16-2 22 14 32 10 4-6 4-12 12-18z" fill="#3a2458"/><circle cx="30" cy="34" r="9" fill="#3a2458"/><circle cx="176" cy="30" r="7" fill="#3a2458"/><circle cx="170" cy="132" r="9" fill="#3a2458"/></svg>');
      setTimeout(function () { gone(o); }, 650);
      if (!right) return wrong('這隻不是喔！再聽一次');
      good('噴中了！'); say(); after(1000, function () { strike(2); });
    });
  }

  /* ---------- 海豹頂球：三顆圖片球慢慢落下，左右移動海豹，頂聽到的那一顆去打怪獸 ---------- */
  var SEALX = [480, 745, 1010];
  var SEAL = '<svg viewBox="0 0 200 180"><path d="M148 158c22-10 40-8 50 4-14 12-36 14-54 6zM52 158c-22-10-40-8-50 4 14 12 36 14 54 6z" fill="#6f8ea6" stroke="#2c4a60" stroke-width="6" stroke-linejoin="round"/><path d="M100 88c40 0 56 36 54 66-2 20-106 20-108 0-2-30 14-66 54-66z" fill="#9dbcd2" stroke="#2c4a60" stroke-width="6"/><path d="M100 108c24 0 32 22 30 42-2 12-58 12-60 0-2-20 6-42 30-42z" fill="#f2f8fc"/><path d="M56 118c-18 4-34 18-38 34 16 6 34 0 44-12zM144 118c18 4 34 18 38 34-16 6-34 0-44-12z" fill="#6f8ea6" stroke="#2c4a60" stroke-width="6" stroke-linejoin="round"/><ellipse cx="100" cy="56" rx="58" ry="50" fill="#9dbcd2" stroke="#2c4a60" stroke-width="6"/><circle cx="74" cy="50" r="11" fill="#16242e"/><circle cx="126" cy="50" r="11" fill="#16242e"/><circle cx="78" cy="46" r="4" fill="#fff"/><circle cx="130" cy="46" r="4" fill="#fff"/><ellipse cx="100" cy="74" rx="25" ry="17" fill="#f2f8fc"/><ellipse cx="100" cy="64" rx="11" ry="8" fill="#1c2a34"/><path d="M88 78c4 6 10 6 12 0 2 6 8 6 12 0" fill="none" stroke="#2c4a60" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="68" r="8" fill="#ff9fb4" opacity=".75"/><circle cx="142" cy="68" r="8" fill="#ff9fb4" opacity=".75"/></svg>';
  function askBall(n) {
    find(drawPic()); S.words = 1; S.lane = 1; S.speed = 36 + 2.4 * n; S.balls = [];
    $('dn-game').innerHTML = '<div id="dn-lane"></div><div id="dn-toss"></div><button id="dn-seal" class="dn-pick" type="button" aria-label="海豹"><span>' + SEAL + '</span></button><button class="dn-ar" id="dn-left" type="button" tabindex="-1" aria-label="往左">⬅</button><button class="dn-ar" id="dn-right" type="button" tabindex="-1" aria-label="往右">➡</button>';
    focus($('dn-seal')); seal(1); toss(); ready();
    loop($('dn-seal'), function (dt) {
      if (!S.balls.length) return toss(); // 頂錯以後，怪獸重新丟三顆
      S.y += S.speed * dt; S.balls.forEach(function (o) { put(o.e, SEALX[o.l] - 95, S.y); }); if (S.y >= 372) head();
    });
  }
  function toss() {
    var ws = SH().shuffle(fill([S.w], 3)); S.y = 150;
    S.balls = ws.map(function (w, i) { var e = document.createElement('div'); e.className = 'dn-bl b' + i + (S.wrongNow >= 2 && w === S.w ? ' dn-lit' : ''); e.innerHTML = '<div><img src="' + img(w.img) + '" alt=""></div>'; put(e, SEALX[i] - 95, S.y); $('dn-toss').appendChild(e); return { e: e, w: w, l: i }; });
  }
  function seal(i) { S.lane = Math.max(0, Math.min(2, i)); put($('dn-seal'), SEALX[S.lane] - 100, 0); put($('dn-lane'), SEALX[S.lane] - 90, 0); $('dn-left').classList.toggle('dn-end', S.lane === 0); $('dn-right').classList.toggle('dn-end', S.lane === 2); }
  function swim2(e) { // 箭頭：移一格；直接點哪一排：過去那一排
    var a = e.target.closest('.dn-ar'), x; if (a) { SH().sfx('tap'); return seal(S.lane + (a.id === 'dn-left' ? -1 : 1)); }
    x = (e.clientX - stage.getBoundingClientRect().left) / (stage.getBoundingClientRect().width / 1600 || 1); if (x > 340 && x < 1150) seal(x < 612 ? 0 : x < 878 ? 1 : 2);
  }
  function head() {
    var o = S.balls.filter(function (b) { return b.l === S.lane; })[0], rest = S.balls.filter(function (b) { return b !== o; }), sl = $('dn-seal'); S.busy = true; S.balls = []; rest.forEach(function (b) { b.e.classList.add('dn-out'); });
    sl.classList.remove('dn-up3'); void sl.offsetWidth; sl.classList.add('dn-up3'); SH().sfx('pop'); setTimeout(function () { rest.forEach(function (b) { b.e.remove(); }); }, 450);
    if (o.w !== S.w) { o.e.classList.add('dn-no', 'dn-out'); setTimeout(function () { o.e.remove(); }, 900); return wrong('這顆不是喔！再聽一次'); }
    good('頂得好！'); say(); o.e.classList.add('dn-shoot'); put(o.e, S.l.boss ? 1290 : 1335, S.l.boss ? 400 : 540, ' scale(.7)'); after(620, function () { o.e.remove(); strike(2); });
  }

  /* ---------- 電鰻接電：聽單字，把圖片和單字連起來；三條都通電就放電 ---------- */
  var ROWY = [150, 338, 526];
  function askEel() {
    var l = fill([drawPic()], 3), a = SH().shuffle(l), b = SH().shuffle(l); while (b.every(function (x, i) { return x === a[i]; })) b = SH().shuffle(l); S.words = 3; S.left = 3; S.pic = null; $('dn-text').textContent = '連到一樣的單字！';
    $('dn-game').innerHTML = '<svg id="dn-wire" viewBox="0 0 1600 900"></svg>' + b.map(function (x, i) { return '<button type="button" class="dn-pick dn-ew" style="top:' + ROWY[i] + 'px' + (x.label.length > 7 ? ';font-size:' + Math.floor(540 / x.label.length) + 'px' : '') + '">' + x.label + '</button>'; }).join('') + a.map(function (x, i) { return '<button type="button" class="dn-pick dn-ep" aria-label="圖片 ' + (i + 1) + '" style="top:' + ROWY[i] + 'px"><img src="' + img(x.img) + '" alt=""></button>'; }).join('');
    S.ew = [].slice.call($('dn-game').querySelectorAll('.dn-ew')); S.ep = [].slice.call($('dn-game').querySelectorAll('.dn-ep')); S.ew.forEach(function (e, i) { e._k = b[i].key; e._r = i; e.addEventListener('click', function () { if (S.pic) hear(e); }); }); S.ep.forEach(function (e, i) { e._w = a[i]; e._r = i; bindPic(e); });
    choose(S.ep[0], true); ready();
  }
  function wire(e, x, y, id) { var y0 = ROWY[e._r] + 86, m = (560 + x) / 2; return '<path ' + (id ? 'id="' + id + '" ' : '') + 'd="M560 ' + y0 + 'C' + m + ' ' + (y0 + 34) + ' ' + m + ' ' + (y - 34) + ' ' + x + ' ' + y + '"/>'; }
  function choose(e, quiet) { if (!e) return; S.pic = e; S.w = e._w; S.ans = S.w.key; S.wrongNow = 0; S.ep.forEach(function (x) { x.classList.toggle('dn-sel', x === e); }); heard(null); S.ew.forEach(function (x) { x.classList.remove('dn-hint'); }); if (!quiet) say(); }
  // 點單字：第一下只唸出來讓孩子辨認（不算作答），再點同一個才接上（使用者 2026-12-29）
  function heard(e) { S.heard = e; S.ew.forEach(function (x) { x.classList.toggle('dn-heard', x === e); }); }
  function hear(e) {
    if (!free() || e.disabled) return; if (S.heard === e) return link(e);
    heard(e); SH().Voice.play('audio/english/words/' + e._k + '.mp3');
  }
  function link(e) {
    if (!free() || e.disabled) return; heard(null); if (e._k !== S.ans) { return no(e, '不是這個喔！再聽一次'); }
    var p = S.pic; e.disabled = p.disabled = true; e.classList.add('dn-ok'); p.classList.add('dn-ok'); $('dn-wire').insertAdjacentHTML('beforeend', wire(p, 815, ROWY[e._r] + 86) + '<g class="dn-eel" style="transform:translate(' + 688 + 'px,' + ((ROWY[p._r] + ROWY[e._r]) / 2 + 86) + 'px)">' + (onMars() ? BOLT : EEL) + '</g>'); SH().sfx('pop'); good('通電了！'); say(); S.left--; S.busy = true;
    if (S.left) return after(1000, function () { S.wrongNow = 0; choose(S.ep.filter(function (x) { return !x.disabled; })[0]); S.busy = false; if (S.keys) focusCard(); });
    after(900, function () { $('dn-game').classList.add('dn-zap'); SH().sfx('combo'); msg('全部通電，放電攻擊！'); after(700, function () { strike(3); }); });
  }
  // 圖片：點一下選它；也可以按住拉到單字上
  function bindPic(e) {
    var id = null, k, r;
    e.addEventListener('pointerdown', function (v) { if (!S || S.busy || e.disabled || id !== null) return; id = v.pointerId; r = stage.getBoundingClientRect(); k = r.width / 1600 || 1; SH().sfxUnlock(); choose(e); try { e.setPointerCapture(id); } catch (x) {} });
    e.addEventListener('pointermove', function (v) { if (v.pointerId !== id) return; var o = $('dn-live'); if (o) o.remove(); $('dn-wire').insertAdjacentHTML('beforeend', wire(e, (v.clientX - r.left) / k, (v.clientY - r.top) / k, 'dn-live')); });
    function end(v) { if (v.pointerId !== id) return; id = null; var o = $('dn-live'), t; if (o) o.remove(); if (v.type === 'pointerup') { t = document.elementFromPoint(v.clientX, v.clientY); t = t && t.closest('.dn-ew'); if (t) link(t); } }
    e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
    e.addEventListener('click', function (v) { if (v.detail === 0 && free()) { choose(e); var w = S.ew.filter(function (x) { return !x.disabled; })[0]; if (w) w.focus(); } }); // 遙控器：選好圖片就跳到單字那一排
  }

  var GAMES = {
    dash: { ask: askDash, voice: 'stage11/audio/how1.mp3', name: '海豚大逃亡', how: '照著單字點字母，快快甩開鯊魚！', d: [['🔤', '看上面亮的字母'], ['👆', '點一樣的字母'], ['🐬', '海豚加速，甩開鯊魚！']] },
    fish: { ask: askFish, voice: 'stage11/audio/how2.mp3', name: '釣字母魚', how: '對準字母魚，放下魚鉤！', d: [['🔤', '看上面亮的字母'], ['🚣', '等小船划到牠上面'], ['🎣', '按一下放魚鉤！']] },
    ink: { ask: askInk, voice: 'stage11/audio/how5.mp3', name: '章魚噴墨', how: '聽英文，噴中對的圖片魚！', d: [['🔊', '聽英文'], ['🐟', '圖片魚會游過來'], ['🐙', '點對的那隻噴墨！']] },
    ball: { ask: askBall, voice: 'stage11/audio/how3.mp3', name: '海豹頂球', how: '聽英文，移動海豹去頂對的球！', d: [['🔊', '聽英文'], ['↔️', '左右移動海豹'], ['🏐', '把對的球頂回去！']] },
    eel: { ask: askEel, voice: 'stage11/audio/how4.mp3', name: '電鰻接電', how: '把圖片和單字連起來！', d: [['🔊', '聽英文，看亮的圖片'], ['👆', '點單字聽聲音，再點一下接上'], ['⚡', '三條都接好就放電！']] },
    drop: { ask: askDrop, name: '字母方塊', how: '照順序射中掉下來的字母，拼出單字！', d: [['🔤', '看上面亮的字母'], ['👆', '點掉下來的字母'], ['💥', '拼好就攻擊！']] },
    flip: { ask: askFlip, name: '翻翻樂', how: '翻出兩張一樣的卡片！', d: [['👀', '先記住卡片'], ['🃏', '翻出一樣的兩張'], ['💥', '三對找到就攻擊！']] },
    run: { ask: askRun, name: '恐龍快跑', how: '聽到的單字跑過來，就跳起來吃掉！', d: [['🔊', '聽英文'], ['🦖', '圖片會跑過來'], ['⬆️', '對的就跳起來吃！']] },
    bridge: { ask: askBridge, name: '修吊橋', how: '照著正確的單字，補上字母修橋！', d: [['🔤', '和正確的單字比一比'], ['👆', '選少掉的字母'], ['🌉', '修好就過橋攻擊！']] },
    cannon: { ask: askCannon, name: '火山大砲', how: '把字母拖進火山口，轟出去！', d: [['🔤', '把對的字母拖到火山口'], ['🌋', '裝滿會搖晃'], ['🔥', '越高越強，綠色會被反擊']] },
    raft: { ask: askRaft, name: '恐龍漂流', how: '照著上面的單字，左右移動吃字母！', d: [['🔤', '看上面亮的字母'], ['↔️', '左右換河道去吃'], ['🪨', '小心石頭！']] },
    neck: { ask: askNeck, name: '長頸龍吃果子', how: '照著單字點字母，幫牠長高！', d: [['🔤', '看上面亮的字母'], ['👆', '點一樣的字母'], ['🍎', '長高吃到果子！']] }
  };
  // 火星世界：同樣的玩法，換成火星的樣子（使用者 2026-12-29）；外觀在 stage10.css 的 .dn-mk
  var MARS_LOOK = {
    cannon: { name: '火星火山大砲', how: '把字母拖進火星火山，轟出去！' },
    bridge: { name: '修太空橋', how: '照著正確的單字，補上字母，修好熔岩上的太空橋！', d: [['🔤', '和正確的單字比一比'], ['👆', '選少掉的字母'], ['🚀', '修好就過橋攻擊！']] },
    eel: { voice: null, name: '能量塔接電', how: '把圖片和單字接起來，讓能量塔通電！', d: [['🔊', '聽英文，看亮的圖片'], ['👆', '點單字聽聲音，再點一下接上'], ['⚡', '三條都接好就放電！']] },
    drop: { name: '隕石字母', how: '照順序點中掉下來的隕石，拼出單字！', d: [['🔤', '看上面亮的字母'], ['☄️', '點對的隕石'], ['💥', '拼好就攻擊！']] },
    flip: { name: '星門翻翻樂', how: '翻出兩張一樣的卡片，打開星門！' }
  };
  function onMars() { return !EXT && W === WORLDS.mars; }
  function game(m) { return onMars() && MARS_LOOK[m] ? Object.assign({}, GAMES[m], MARS_LOOK[m]) : GAMES[m]; }
  // 每層第 1 關：先看三格玩法圖
  function howTo(l) {
    var o = game(modeOf(l, 0)), b = $('dn-how'); b.innerHTML = '<div class="s9-howcard"><h2>' + o.name + '怎麼玩？</h2><div class="s9-demo">' + o.d.map(function (x, i) { return '<div><b>' + (i + 1) + '</b>' + x[0] + '<span>' + x[1] + '</span></div>'; }).join('<i>➜</i>') + '</div><div class="s9-howrow">' + (o.voice ? '<button class="s5-btn s5-sub" id="dn-how-say" type="button">🔊 再聽一次</button>' : '') + '<button class="s5-btn s5-go" id="dn-how-go" type="button">我會了，開始！</button></div></div>';
    b.className = 's5-overlay s5-show'; $('dn-how-go').addEventListener('click', function () { SH().Voice.stop(); SH().sfxUnlock(); SH().sfx('tap'); b.className = 's5-overlay'; begin(l); }); focus($('dn-how-go'));
    function talk() { SH().Voice.play(o.voice); } if (o.voice) { $('dn-how-say').addEventListener('click', function () { SH().sfxUnlock(); talk(); }); talk(); } // 使用者自己錄的中文說明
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
      if (me !== S) return; dismissReward(); if (EXT) return extWin(me, ball); var n = a.get().balls, boss = S.l.boss, nc = boss && !(window.BraveGear && window.BraveGear.sword()), name = boss ? '大魔王 ' + W.boss.name : '野生 ' + a.kt[S.foe].n, last = S.l.n === count(LAYER);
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
    if (!/^Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (S) S.keys = true; if ($('dn-how').classList.contains('s5-show')) return $(document.activeElement === $('dn-how-go') && $('dn-how-say') ? 'dn-how-say' : 'dn-how-go').focus(); if ($('dn-intro').classList.contains('s5-show')) return $('dn-go').focus();
    if ($('dn-result').classList.contains('s5-show')) l = [].slice.call($('dn-result').querySelectorAll('button:not(:disabled)'));
    else if (!play) l = window.BraveSky.mapButtons($('dn-map'), $('dn-nodes'));
    else { // 上下換排：再聽一次／藥水 → 答案 → 回地圖；左右選答案
      var g = cards(), side = [$('dn-potion'), $('dn-say')], si = side.indexOf(cur), rows = [$('dn-say')].concat(g[0] || [], $('dn-back')), ri = si >= 0 ? 0 : g.indexOf(cur) >= 0 ? 1 : rows.indexOf(cur);
      if (S && S.mode === 'run' && $('dn-jump')) { // 快跑：上＝跳，左右＝再聽一次／藥水
        if (k === 'ArrowUp' && ri !== 2) { $('dn-jump').focus(); return jump(); } side.push($('dn-jump')); g = side; si = -1;
      }
      var boat = $('dn-raft') || $('dn-seal'); if (S && boat && (S.mode === 'raft' || S.mode === 'ball')) { // 漂流、海豹：左右＝換河道，上下＝再聽一次／藥水／回地圖
        if (/Left|Right/.test(k)) { boat.focus(); if (!S.busy) (S.mode === 'ball' ? seal : lane)(S.lane + (k === 'ArrowRight' ? 1 : -1)); return; }
        g = [$('dn-potion'), $('dn-say'), boat, $('dn-back')]; i = g.indexOf(cur); if (i < 0) i = 2; return g[Math.max(0, Math.min(3, i + (k === 'ArrowDown' ? 1 : -1)))].focus();
      }
      if (S && S.mode === 'eel' && S.ew && $('dn-wire')) { // 接電：左右換邊，上下在同一邊移動，最上面再往上＝再聽一次
        var on = function (x) { return !x.disabled; }, wd = S.ew.filter(on), pc = S.ep.filter(on), col = pc.indexOf(cur) >= 0 ? pc : wd, at = col.indexOf(cur);
        if (/Up|Down/.test(k)) { if (cur === $('dn-back')) at = k === 'ArrowUp' ? col.length : at; else if (at < 0 && side.indexOf(cur) >= 0 && k === 'ArrowDown') at = -1; at += k === 'ArrowDown' ? 1 : -1; return (at < 0 ? $('dn-say') : at >= col.length ? $('dn-back') : col[at]).focus(); }
        if (at >= 0) { var oth = k === 'ArrowLeft' ? pc : wd; return (oth[Math.min(at, oth.length - 1)] || cur).focus(); }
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
        var ok = layerOpen(L, w), here = isOpen && W === w && LAYER === L, why = L === 1 ? '先完成' + w.before.name + CN[w.before.layers] : '先完成' + CN[L - 1] + '的' + NUM[count(L - 1, w)] + '個關卡', b = document.createElement('button');
        b.type = 'button'; b.className = 'wm-item wm-dino' + (w === WORLDS.dino ? '' : ' wm-' + w.id) + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + w.name + ' ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : w.games[L]) + '</small>';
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
  window.BraveDino = { homes: DINO_NEW, _seaOpen: function () { return layerOpen(1, WORLDS.sea); }, layerOpen: function (L) { return layerOpen(L, WORLDS.dino); }, _levels: function (L) { var a = LAYER, b = W, r = []; LAYER = L; W = WORLDS.dino; for (var n = 1; n <= count(L); n++) r.push(level(n)); LAYER = a; W = b; return r; }, mons: DINOS, foeFor: foeFor, battle: battle, isExt: function () { return !!EXT; }, layer: function () { return LAYER; }, open: function (L) { open(L, WORLDS.dino); }, close: close, _state: function () { return S; } };
  window.BraveMars = { homes: MARS_NEW, mons: MARSES, done: function () { return done(5, WORLDS.mars); }, layerOpen: function (L) { return layerOpen(L, WORLDS.mars); }, foeFor: foeFor, open: function (L) { open(L, WORLDS.mars); }, close: close, isOpen: function () { return isOpen && W === WORLDS.mars; }, layer: function () { return LAYER; }, _state: function () { return S; } };
  window.BraveSea = { homes: SEA_NEW, mons: SEAS, foeFor: foeFor, open: function (L) { open(L, WORLDS.sea); }, close: close, isOpen: function () { return isOpen && W === WORLDS.sea; }, layer: function () { return LAYER; }, _state: function () { return S; } };

  // 正式入口：宇宙世界第四層的傳送門、大地圖選單；測試網址另有地圖上方按鈕
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#s9-next') && window.BraveMole.layer() === 5 && layerOpen(1, WORLDS.mars)) { e.preventDefault(); e.stopPropagation(); SH().sfx('tap'); open(1, WORLDS.mars); } }, true);
  (function entry() { if (!document.body || !A() || !A().get() || !SH()) return setTimeout(entry, 200); if (!window.BRAVE_UNLOCK_ALL) return; for (var k in WORLDS) (function (w) { var b = document.createElement('button'); b.id = w.id === 'dino' ? 'dn-enter' : 'dn-enter-' + w.id; b.type = 'button'; b.textContent = w.icon + ' ' + w.name + '試玩'; b.addEventListener('click', function () { open(1, w); }); document.body.appendChild(b); })(WORLDS[k]); })();
})();
