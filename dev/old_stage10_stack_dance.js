/* 恐龍世界第一～四層（每層七關、1 個一般寶箱、2 個注音寶箱；存檔 bpmf-dino1-v1～dino4-v1；宇宙世界第四層完成後開放）
 * 戰鬥規則（HP、攻擊、反擊、星星、獎勵、捕捉）和宇宙世界相同；體力用 BraveHP(10)；學習紀錄 src: stage10
 * 玩法（試玩版）：第一層 恐龍快跑｜第二層 修吊橋｜第三層 五種新玩法試玩（疊蛋／火山大砲／漂流／跳舞／長頸龍）｜第四層 快跑、修吊橋輪流。都在 GAMES，答對叫 strike(n)、答錯叫 wrong()
 * 電視效能：動畫只動 transform、opacity，不用 filter／模糊 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; }, A = function () { return window.__braveApi; };
  var STAGE = 10, DMG = 50, FOE_HIT = 10, DIR = 'stage10/img/', LAYER = 1, CN = ['', '第一層', '第二層', '第三層', '第四層'];
  function key(L) { return 'bpmf-dino' + L + '-v1'; }
  var HPS = [250, 300, 300, 350, 400, 400, 500]; // 和宇宙世界一樣；每往上一層 +50
  function level(n) { return { n: n, hp: HPS[n - 1] + 50 * (LAYER - 1) }; }
  // 關卡星星牌、傳送門範圍、一般寶箱、注音寶箱、大地圖按鈕的位置（1600×900）
  var MAPS = {
    1: { nodes: [[312, 433], [456, 282], [688, 351], [1034, 290], [1153, 433], [856, 611], [506, 637]], gate: [1335, 388, 245, 262], chest: [1020, 508], bp: [[680, 505], [1340, 290]], wm: 1400 },
    2: { nodes: [[328, 420], [536, 271], [668, 419], [861, 275], [1038, 376], [904, 552], [1246, 499]], gate: [1357, 212, 235, 320], chest: [1068, 505], bp: [[700, 225], [1165, 655]], wm: 1390 },
    3: { nodes: [[400, 399], [589, 274], [768, 383], [960, 292], [1066, 409], [890, 573], [1207, 586]], gate: [1353, 221, 226, 330], chest: [1060, 520], bp: [[215, 565], [725, 505]], wm: 620 },
    4: { nodes: [[313, 397], [477, 271], [708, 361], [968, 288], [1130, 413], [807, 576], [1208, 578]], gate: [1353, 221, 240, 320], chest: [414, 592], bp: [[585, 505], [975, 510]], wm: 935 }
  };
  for (var i0 in MAPS) window.BraveSkyChest.spots['dino' + i0] = [['dino' + i0 + 'a', MAPS[i0].chest[0], MAPS[i0].chest[1]]];
  function bpSpots() { var B = window.BraveBpmf; if (B) for (var L in MAPS) B.spots['dino' + L] = MAPS[L].bp.map(function (c, i) { return ['dino' + L + '-' + 'ab'.charAt(i), c[0], c[1]]; }); }
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'], ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  function read(k) { var d = null; try { d = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {} return d && d.stars ? d : { v: 1, stars: {} }; }
  function save(d) { try { localStorage.setItem(key(LAYER), JSON.stringify(d)); } catch (e) {} }
  function done7(k) { var t = read(k).stars; for (var n = 1; n <= 7; n++) if (!t[n]) return false; return true; }
  function layerOpen(L) { return !!window.BRAVE_UNLOCK_ALL || done7(L === 1 ? 'bpmf-space4-v1' : key(L - 1)); }
  function isLocked(n) { return !window.BRAVE_UNLOCK_ALL && n > 1 && !read(key(LAYER)).stars[n - 1]; }
  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function wait(ms) { return SH().wait(ms); }
  function words() { return window.BraveMole.words(); } // 只用宇宙世界已經在用的單字

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return; bpSpots();
    root = document.createElement('div'); root.id = 'dn'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '恐龍世界');
    root.innerHTML = '<div id="dn-stage"><div id="dn-map" class="s5-screen"><img class="s5-bg" id="dn-bg" alt=""><div id="dn-nodes"></div><button class="s9-next" id="dn-next" type="button"></button><button class="wm-inmap" id="dn-wm" type="button" aria-label="大地圖">🗺️ 大地圖</button>' +
      '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) { return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
      '<div class="s9-tip" id="dn-tip"></div><button class="s9-back4" id="dn-prev" type="button"></button></div>' +
      '<div id="dn-play" class="s5-screen"><img class="s5-bg" src="' + DIR + 'battle.webp" alt="">' +
      '<div class="s9-hud"><div class="s5-me"><img id="dn-me-img" alt=""><div><div class="s5-me-name" id="dn-me-name"></div><div class="s5-me-hp">❤ <span id="dn-hp"></span> / <span id="dn-hpmax"></span></div><div class="s5-bar"><div id="dn-hpfill"></div></div></div></div>' +
      '<div class="s9-ask"><button id="dn-say" type="button" aria-label="再聽一次">🔊</button><b id="dn-text"></b></div>' +
      '<div class="s9-foebox"><div class="s9-foe-name" id="dn-foe-name"></div><div class="s5-foebar"><span>💀</span><div><div id="dn-foefill"></div></div><b id="dn-foehp"></b></div></div></div>' +
      '<button class="s5-potion" id="dn-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="dn-potion-n">0</b></button>' +
      '<div id="dn-hero"><img id="dn-hero-img" alt=""></div><div id="dn-foe"><img id="dn-foe-img" alt=""></div><div id="dn-game"></div>' +
      '<div class="s9-stars" id="dn-stars"></div><button class="s5-back" id="dn-back" type="button">← 回地圖</button><div id="dn-msg"></div><div id="dn-fx"></div></div><div id="dn-how" class="s5-overlay"></div><div id="dn-result" class="s5-overlay"></div></div>';
    document.body.appendChild(root); stage = $('dn-stage');
    $('dn-say').addEventListener('click', function () { if (!S || !S.w || S.over) return; SH().Stats.replay(S.w.key); say(); });
    $('dn-play').addEventListener('pointerdown', function (e) { if (S && !e.target.closest('#dn-say,#dn-potion,#dn-back')) { S.keys = false; act(e); } });
    $('dn-potion').addEventListener('click', drink);
    $('dn-back').addEventListener('click', function () { SH().sfx('tap'); showMap(); });
    $('dn-prev').addEventListener('click', function () { SH().sfx('tap'); if (LAYER > 1) { LAYER--; return showMap(); } close(); window.BraveMole.open(4); });
    $('dn-wm').addEventListener('click', function () { window.BraveWorldMap.open(); });
    $('dn-next').addEventListener('click', function () {
      SH().sfx('tap');
      if (LAYER === 4) return A().toast(layerOpen(5) ? '海底世界還在準備中，敬請期待！' : '先完成第四層的七個關卡，才能前往海底世界喔！');
      if (!layerOpen(LAYER + 1)) { SH().sfx('bad'); return A().toast('先完成' + CN[LAYER] + '的七個關卡，才能前往' + CN[LAYER + 1] + '喔！'); }
      LAYER++; showMap();
    });
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit); document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (stage) stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function focus(e) { setTimeout(function () { try { e.focus(); } catch (er) {} }, 60); }
  function screen(id) { ['dn-map', 'dn-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('dn-result').className = $('dn-how').className = 's5-overlay'; $('dn-result').innerHTML = ''; }

  /* ---------- 地圖 ---------- */
  function starHtml(n) { return [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 's9-on' : '') + '">★</i>'; }).join(''); }
  function showMap() {
    SH().Voice.stop(); S = null; screen('dn-map'); var M = MAPS[LAYER], g = $('dn-next').style, st = read(key(LAYER)).stars, box = $('dn-nodes'), n = 0;
    $('dn-bg').src = DIR + 'map' + LAYER + '.webp'; ['left', 'top', 'width', 'height'].forEach(function (k, i) { g[k] = M.gate[i] + 'px'; }); $('dn-wm').style.left = M.wm + 'px';
    $('dn-next').setAttribute('aria-label', LAYER < 4 ? '前往恐龍世界' + CN[LAYER + 1] : '海底世界入口'); $('dn-prev').textContent = LAYER > 1 ? '⬅ 恐龍世界' + CN[LAYER - 1] : '⬅ 宇宙世界第四層';
    box.innerHTML = '';
    M.nodes.forEach(function (p, i) {
      var l = level(i + 1), b = document.createElement('button'), lock = isLocked(l.n), got = st[l.n] || 0; if (got) n++;
      b.type = 'button'; b.className = 's9-node ' + (lock ? 's9-locked' : got ? 's9-done' : 's9-open'); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px';
      b.innerHTML = '<span class="s9-tag">' + (lock ? '🔒' : starHtml(got)) + '</span>'; b.setAttribute('aria-label', '第 ' + LAYER + '-' + l.n + ' 關 ' + (lock ? '未開放' : got ? '已完成 ' + got + ' 顆星' : '可挑戰'));
      b.addEventListener('click', function () { if (lock) { SH().sfx('bad'); A().toast('先完成 ' + LAYER + '-' + (l.n - 1) + '，才能挑戰 ' + LAYER + '-' + l.n + ' 喔！'); return; } SH().sfxUnlock(); SH().sfx('tap'); gated(l); });
      box.appendChild(b);
    });
    window.BraveSkyChest.render(box, 'dino' + LAYER); // 一般寶箱 ×1、注音寶箱 ×2
    $('dn-tip').textContent = '恐龍世界' + CN[LAYER] + '進度 ' + n + ' / 7'; focus(box.querySelector('.s9-open') || box.firstChild);
  }
  // 進關卡前先看一張單字魔法卡（和前面的世界相同）
  function gated(l) { var begin = (LAYER < 3 && l.n === 1) || (LAYER === 3 && l.n < 6) ? howTo : begin0, wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }

  function begin0(l) { begin(l); }

  /* ---------- 戰鬥（和宇宙世界相同） ---------- */
  function msg(t, bad) { var m = $('dn-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's9-show' + (bad ? ' s9-bad' : ''); }
  function say() { // 只唸單字（Lauren，和字卡同一批錄音）
     return SH().Voice.play('audio/english/words/' + S.w.key + '.mp3'); }
  function floatText(t, el) { var f = document.createElement('div'); f.className = 's5-float s5-bad'; f.textContent = t; f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop - 10) + 'px'; $('dn-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400); }
  function hud() {
    var h = SH().HP.get(STAGE), r = h.hp / h.max, f = $('dn-hpfill'), pn = window.BravePotion ? window.BravePotion.count() : 0, pb = $('dn-potion'), t = '';
    $('dn-hp').textContent = h.hp; $('dn-hpmax').textContent = h.max; f.style.width = 100 * r + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
    $('dn-potion-n').textContent = pn; pb.classList.toggle('s5-empty', !pn); pb.classList.toggle('s5-glow', pn > 0 && r <= .4);
    $('dn-foefill').style.width = 100 * S.foeHp / S.l.hp + '%'; $('dn-foehp').textContent = S.foeHp + ' / ' + S.l.hp;
    for (var i = 0; i < S.l.hp / DMG; i++) t += '<i class="' + (i < (S.l.hp - S.foeHp) / DMG ? 's9-on' : '') + '">★</i>'; $('dn-stars').innerHTML = t;
  }
  function drink() {
    var sh = SH(), h = sh.HP.get(STAGE); if (!S || S.over || h.hp <= 0) return;
    if (!window.BravePotion || !window.BravePotion.count()) { sh.sfx('bad'); A().toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); return; }
    if (h.hp >= h.max) { A().toast('夥伴的體力是滿的喔！'); return; }
    sh.HP.useItem(STAGE, 'potion_red'); sh.sfx('coin'); hud();
  }
  function begin(l) {
    var a = A(), s = a.get(), keys = S && S.keys, me; if (SH().HP.get(STAGE).hp <= 0) SH().HP.restart(STAGE);
    var foe = window.BraveSky.foeFor(8 + LAYER, l.n); // 恐龍世界還沒有新怪獸：從前面所有世界的怪獸隨機
    screen('dn-play'); me = S = { l: l, foe: foe, foeHp: l.hp, list: [], w: null, wrongs: 0, wrongNow: 0, combo: 0, maxCombo: 0, busy: true, results: {}, keys: keys, q: 0 };
    var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    $('dn-me-img').src = $('dn-hero-img').src = img('/game/' + s.lead + '.png'); $('dn-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('dn-foe-img').src = img('/game/' + foe + '.png'); $('dn-foe-name').textContent = LAYER + '-' + l.n + '　野生 ' + a.kt[foe].n; $('dn-foe').className = $('dn-hero').className = '';
    $('dn-text').textContent = '準備好了嗎？'; $('dn-game').innerHTML = ''; hud(); msg(GAMES[modeOf(l, 0)].how); wait(1900).then(function () { if (me === S) ask(); });
  }
  function draw() { if (!S.list.length) S.list = SH().shuffle(words()); return S.list.pop(); }
  var ALIKE = [['cup', 'water', 'milk', 'juice'], ['shoes', 'socks']]; // 太像的圖片不同時出現
  function fill(ws, n, no) { SH().shuffle(words()).forEach(function (x) { if (ws.length < n && (!no || no.indexOf(x.key) < 0) && !ws.some(function (y) { return y.key === x.key || ALIKE.some(function (g) { return g.indexOf(x.key) >= 0 && g.indexOf(y.key) >= 0; }); })) ws.push(x); }); return ws; }
  function em(w) { return '<em>' + w.label + '</em>'; }
  function find(w) { S.w = w; $('dn-text').innerHTML = em(w); }
  // 第一層快跑、第二層修吊橋；第三層一關一種（前五關是新玩法試玩）；第四層每關輪流，第 7 關每題輪流
  function modeOf(l, q) { return LAYER === 3 ? ['stack', 'cannon', 'raft', 'dance', 'neck', 'run', 'bridge'][l.n - 1] : LAYER < 3 ? ['run', 'bridge'][LAYER - 1] : ['run', 'bridge'][(l.n === 7 ? q : l.n - 1) % 2]; }
  function ask() { var m = modeOf(S.l, S.q++); S.wrongNow = 0; S.busy = true; S.mode = m; $('dn-game').className = 'dn-' + m; if (LAYER === 4 && S.l.n === 7) msg(GAMES[m].how); GAMES[m].ask(S.l.n); }
  // 唸完題目才能作答
  function ready() { var me = S; say(); return wait(900).then(function () { if (me !== S) return; S.busy = false; focusCard(); }); }
  function cards() { return [].slice.call($('dn-game').querySelectorAll('.dn-pick:not(:disabled)')); }
  function focusCard() { var c = cards(); if (S.keys && c[0] && c.indexOf(document.activeElement) < 0) c[0].focus(); }
  function hint() { cards().forEach(function (b) { b.classList.toggle('dn-hint', b._k != null && b._k === S.ans); }); }
  function free() { if (!S || S.busy || S.over) return false; SH().sfxUnlock(); return true; }
  function grade(ok) { SH().Stats.answer(S.w.key, ok, 'stage10'); if (!ok) S.results[S.w.key] = 'retry'; else if (!S.results[S.w.key]) S.results[S.w.key] = 'first'; }
  function good(t) { grade(true); SH().sfx('ok'); S.combo = S.wrongNow ? 0 : S.combo + 1; S.maxCombo = Math.max(S.maxCombo, S.combo); msg(S.combo >= 2 ? S.combo + ' COMBO！' : t); }
  function no(b, t) { b.classList.add('dn-no'); setTimeout(function () { b.classList.remove('dn-no'); }, 900); wrong(t); }
  // 夥伴攻擊 n 下的傷害
  function strike(n) {
    var me = S, a = A(), d = DMG * n; S.busy = true; $('dn-hero').className = 's9-attack'; a.attack();
    wait(320).then(function () {
      if (me !== S) throw 0; SH().sfx('hit'); $('dn-foe').className = 's9-hit'; S.foeHp = Math.max(0, S.foeHp - d); hud(); floatText('-' + d, $('dn-foe'));
      var v = a.get(), m = Object.assign({}, v.mons); m[v.lead] = (m[v.lead] || 0) + 5 * n; a.set(Object.assign({}, v, { correct: v.correct + (S.words || 1), mons: m })); return wait(750);
    }).then(function () { if (me !== S) return; $('dn-hero').className = $('dn-foe').className = ''; if (S.foeHp <= 0) win(); else ask(); }).catch(function (e) { if (e) throw e; });
  }
  // 答錯：怪獸反擊、再唸一次；連錯兩次給提示
  function wrong(t) {
    var sh = SH(), me = S; S.busy = true; grade(false); S.wrongs++; S.wrongNow++; S.combo = 0; sh.sfx('bad'); msg(t || '不是這個喔！再聽一次', true);
    wait(900).then(function () { if (me !== S) throw 0; $('dn-foe').className = 's9-strike'; return wait(300); }).then(function () {
      if (me !== S) throw 0; var r = sh.HP.damage(STAGE, FOE_HIT); $('dn-hero').className = 's9-hurt'; sh.sfx('hit'); hud(); floatText('-' + r.dealt, $('dn-hero'));
      return wait(500).then(function () { if (me !== S) throw 0; $('dn-foe').className = $('dn-hero').className = ''; if (r.hp <= 0) return rest(); return ready().then(function () { if (me === S && S.wrongNow >= 2) hint(); }); });
    }).catch(function (e) { if (e) throw e; });
  }

  /* ---------- 恐龍快跑：圖片一張張跑過來，聽到的單字就跳起來吃掉；沒跳到不扣血 ---------- */
  var RUNX = 480, GAP = 430;
  function askRun(n) {
    find(draw()); S.words = 1; S.miss = 0; S.items = []; S.next = 0; S.since = 0; S.air = 0; S.lastK = '';
    $('dn-game').innerHTML = '<div id="dn-road"></div><div id="dn-items"></div><div id="dn-runner"><div><img class="dn-rider" src="' + img('/game/' + (A().get().hero || 'boy') + '.png') + '" alt=""><img class="dn-mount" src="' + img('/game/dino.png') + '" alt=""></div></div><button id="dn-jump" class="dn-pick" type="button">⬆ 跳！</button>';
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
    $('dn-game').innerHTML = '<div id="dn-word"></div><div id="dn-abc"></div><div id="dn-bridge"><i></i><i></i><i></i></div><img id="dn-walker" src="' + img('/game/' + (A().get().hero || 'boy') + '.png') + '" alt="">'; bridgeQ(n);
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
  /* ---------- 五種新玩法共用 ---------- */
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
  function act(e) { var f = { run: jump, stack: drop, cannon: load, dance: step, raft: steer }[S.mode]; if (f && !S.busy && !S.over) { SH().sfxUnlock(); f(e); } }

  /* ---------- 恐龍蛋疊疊樂：看準時機放下字母蛋，照順序疊成單字；沒疊準只是重來 ---------- */
  function askStack(n) {
    S.w = abcWord(5); S.at = 0; S.words = 1; S.tx = 800; S.t = Math.random() * 6; S.slow = 1; S.n = n; spell();
    $('dn-game').innerHTML = '<div id="dn-tower"><div id="dn-nest"></div></div><div id="dn-egg"></div>' + actBtn('⬇ 放！'); bindAct(); newEgg(); ready();
    loop($('dn-egg'), function (dt) { if (S.fall) return; S.t += dt * (1.25 + .06 * S.n) * S.slow; S.x = 800 + 300 * Math.sin(S.t); put($('dn-egg'), S.x - 55, 228); });
  }
  function eggHtml(c, i) { return '<b class="dn-e' + i % 4 + '">' + c + '</b>'; }
  function newEgg() { var e = $('dn-egg'); S.fall = 0; S.x = 800 + 300 * Math.sin(S.t); e.className = ''; put(e, S.x - 55, 228); e.innerHTML = eggHtml(S.w.label[S.at], S.at); }
  function drop() {
    if (S.fall) return; S.fall = 1; SH().sfx('tap'); var e = $('dn-egg'), y = 662 - 82 * S.at, d = S.x - S.tx, hit = Math.abs(d) < 72;
    e.className = 'dn-fall'; put(e, S.x - 55, hit ? y : y + 20);
    after(420, function () {
      if (!hit) { S.slow = Math.max(.6, S.slow - .15); SH().sfx('bad'); msg('差一點！再放一次'); e.className = 'dn-roll'; put(e, S.x - 55 + (d > 0 ? 130 : -130), 700, ' rotate(' + (d > 0 ? 160 : -160) + 'deg)'); return after(650, newEgg); }
      S.tx = 800 + Math.max(-30, Math.min(30, (S.tx + d * .4) - 800)); SH().sfx('pop');
      var b = document.createElement('div'); b.className = 'dn-laid'; b.style.left = (S.tx - 55) + 'px'; b.style.top = y + 'px'; b.innerHTML = eggHtml(S.w.label[S.at], S.at); $('dn-tower').appendChild(b); S.at++; spell();
      if (S.at < S.w.label.length) return newEgg();
      S.busy = true; e.innerHTML = ''; cheer('疊好了！'); say(); after(1000, function () { $('dn-tower').className = 'dn-tip'; after(600, function () { strike(3); }); });
    });
  }

  /* ---------- 火山大砲：一下一個字母裝進火山，裝滿後看準力量條發射 ---------- */
  function askCannon() {
    S.w = abcWord(7); S.at = 0; S.words = 1; S.t = 0; S.full = 0; spell(); var L = S.w.label.length;
    $('dn-game').innerHTML = '<div id="dn-balls">' + S.w.label.split('').map(function (c, i) { return '<b class="dn-e' + i % 4 + '" style="left:' + (700 + (i - (L - 1) / 2) * 96 - 42) + 'px">' + c + '</b>'; }).join('') + '</div><div id="dn-vol"><svg viewBox="0 0 360 300"><path d="M10 300L120 40q60 24 120 0l110 260z" fill="#8a5038" stroke="#5a2f1e" stroke-width="8" stroke-linejoin="round"/><path d="M120 40q60 24 120 0l12 30q-16 60-32 14-16 84-40 8-22 60-38-8-20 40-34-14z" fill="#ff8a1e"/><ellipse cx="180" cy="42" rx="60" ry="15" fill="#ffd23a" stroke="#5a2f1e" stroke-width="6"/></svg></div><div id="dn-power"><i></i><u></u></div>' + actBtn('⬇ 裝進去！');
    bindAct(); ready(); loop($('dn-vol'), function (dt) { if (S.full !== 1) return; S.t += dt; var u = S.t / 1.5 % 2; S.p = u > 1 ? 2 - u : u; put($('dn-power').lastChild, 0, -S.p * 330); });
  }
  function load() {
    var b, me = S; if (S.full === 1) return fire(); if (S.full || S.hold) return; S.hold = true; b = $('dn-balls').children[S.at]; b.className += ' dn-in'; put(b, 700 - 42 - parseFloat(b.style.left), 215, ' scale(.5)'); SH().sfx('pop'); say(); S.at++; spell(); $('dn-vol').className = ''; void $('dn-vol').offsetWidth; $('dn-vol').className = 'dn-gulp';
    after(S.at < S.w.label.length ? 650 : 1000, function () { me.hold = false; if (S.at < S.w.label.length) return; S.full = 1; S.t = 0; $('dn-vol').className = 'dn-shake'; $('dn-power').className = 'dn-on'; $('dn-act').textContent = '🔥 發射！'; msg('越高越強，按下發射！'); });
  }
  function fire() {
    var n = S.p > .72 ? 3 : S.p > .38 ? 2 : 1, s = document.createElement('div'); S.full = 2; S.busy = true; cheer(n === 3 ? '超級大爆發！' : n === 2 ? '好厲害！' : '發射！'); say(); $('dn-vol').className = 'dn-gulp';
    s.id = 'dn-shot'; s.textContent = S.w.label; $('dn-game').appendChild(s); void s.offsetWidth; s.className = 'dn-go'; after(800, function () { s.remove(); strike(n); });
  }

  /* ---------- 恐龍漂流：換水道吃字母拼單字，閃開石頭；撞石頭不扣血，吃錯字母才會 ---------- */
  function askRaft(n) {
    S.w = abcWord(5); S.at = 0; S.words = 1; S.lane = 1; S.col = []; S.speed = 300 + 12 * n; spell();
    $('dn-game').innerHTML = '<div id="dn-river"><div id="dn-wave"></div><div id="dn-float"></div><button id="dn-raft" class="dn-pick" type="button" aria-label="木筏"><span><i></i><img src="' + img('/game/dino.png') + '" alt=""></span></button></div>';
    focus($('dn-raft')); lane(1); ready();
    loop($('dn-river'), function (dt) {
      if (S.done) return; if (!S.col.length) return column();
      S.col = S.col.filter(function (o) {
        o.x -= S.speed * dt; put(o.e, o.x - 55, 0);
        if (o.l === S.lane && Math.abs(o.x - 150) < 72 && !o.hit) return bump(o);
        if (o.x < -60) { o.e.remove(); return false; } return true;
      });
    });
  }
  function lane(i) { S.lane = Math.max(0, Math.min(2, i)); put($('dn-raft'), 0, S.lane * 140); }
  function steer(e) { if (!e || e.clientY == null || S.done) return; var r = $('dn-river').getBoundingClientRect(); lane(Math.floor((e.clientY - r.top) / r.height * 3)); }
  function column() {
    var c = S.w.label[S.at], bad = picks(c, 3).filter(function (x) { return x !== c; }), ls = SH().shuffle([0, 1, 2]), kinds = [c, bad[0], S.l.n % 2 || Math.random() < .5 ? '' : bad[1]]; if (ls[0] === S.lane && Math.random() < .6) ls.reverse();
    kinds.forEach(function (k, i) { var e = document.createElement('div'); e.className = k ? 'dn-let' + (i === 0 && S.wrongNow >= 2 ? ' dn-lit' : '') : 'dn-rock'; e.textContent = k; e.style.top = (ls[i] * 140 + 15) + 'px'; put(e, 960, 0); $('dn-float').appendChild(e); S.col.push({ e: e, k: k, l: ls[i], x: 1015 }); });
  }
  function bump(o) {
    o.hit = 1; if (!o.k) { SH().sfx('hit'); msg('撞到石頭了！'); $('dn-raft').classList.add('dn-no'); after(600, function () { $('dn-raft').classList.remove('dn-no'); }); return true; }
    o.e.className += ' dn-ate'; if (o.k !== S.w.label[S.at]) { clearCol(); wrong('不是 ' + o.k + ' 喔！看看上面的單字'); return false; }
    S.at++; S.wrongNow = 0; SH().sfx('pop'); spell(); clearCol(); if (S.at < S.w.label.length) return false;
    S.done = 1; S.busy = true; good('拼好了！'); say(); $('dn-raft').classList.add('dn-ok'); after(1100, function () { S.done = 0; strike(3); }); return false;
  }
  function clearCol() { var old = S.col; S.col = []; old.forEach(function (o) { o.e.className += ' dn-gone'; }); setTimeout(function () { old.forEach(function (o) { o.e.remove(); }); }, 350); setTimeout(function (c) { c.forEach(function (x) { if (/dn-ate|dn-gone/.test(x.className)) x.remove(); }); }, 400, [].slice.call($('dn-float').children)); }

  /* ---------- 恐龍跳舞：圖片走進圈圈時按一下，恐龍跳舞並唸出單字；沒有答錯 ---------- */
  var BEATS = 4;
  function askDance(n) {
    S.w = draw(); S.next1 = S.w; S.words = 1; S.hits = 0; S.streak = 0; S.items = []; S.next = 0; S.speed = 215 + 8 * n; find(S.w);
    $('dn-game').innerHTML = '<div id="dn-lane"><div id="dn-items"></div><div id="dn-ring"></div></div><div id="dn-floor"><i></i><i></i><i></i><i></i><i></i></div><div id="dn-dancer"><img src="' + img('/game/dino.png') + '" alt=""></div><div id="dn-beat"></div>' + actBtn('🎵 跳舞！'); bindAct(); beat(); ready();
    loop($('dn-lane'), function (dt) {
      S.next -= S.speed * dt; if (S.next <= 0) { var w = S.next1 || draw(), e = document.createElement('div'); S.next1 = null; e.className = 'dn-note'; e.innerHTML = '<img src="' + img(w.img) + '" alt="">'; $('dn-items').appendChild(e); S.items.push({ e: e, w: w, x: 900 }); S.next = 470; }
      S.items = S.items.filter(function (o) { o.x -= S.speed * dt; put(o.e, o.x - 65, 0); $('dn-ring').classList.toggle('dn-now', S.items.some(function (q) { return !q.hit && Math.abs(q.x - 250) < 85; })); if (o.x < 110 && !o.gone) { o.gone = 1; o.e.className += ' dn-gone'; if (!o.hit) { S.streak = 0; } } if (o.x < 40) { o.e.remove(); return false; } return true; });
    });
  }
  function beat() { var t = ''; for (var i = 0; i < BEATS; i++) t += '<i class="' + (i < S.hits ? 'dn-on' : '') + '">♪</i>'; $('dn-beat').innerHTML = t; }
  function step() {
    var o = S.items.filter(function (q) { return !q.hit && Math.abs(q.x - 250) < 85; })[0], d = $('dn-dancer'); if (!o) { S.streak = 0; SH().sfx('tap'); return msg('等圖片進到圈圈再按！'); }
    o.hit = 1; o.e.className += ' dn-ate'; find(o.w); S.hits++; S.streak++; cheer(['', '好棒！', '跳得好！', '太會跳了！', '大成功！'][S.streak]); say(); beat(); d.className = ''; void d.offsetWidth; d.className = 'dn-m' + S.hits; d.style.transform = 'scale(' + (1 + S.streak * .06) + ')';
    if (S.hits < BEATS) return; var n = S.streak >= BEATS ? 4 : 3; S.busy = true; after(1200, function () { if (n === 4) msg('全部跳對，放大招！'); strike(n); });
  }

  /* ---------- 長頸龍長高高：照著單字點字母，脖子一節一節長高，吃到果子就攻擊 ---------- */
  function askNeck(n) {
    S.w = abcWord(6); S.at = 0; S.words = 1; S.n = n; spell();
    $('dn-game').innerHTML = '<div id="dn-tree"><svg viewBox="0 0 330 560"><path d="M262 560q26-260 4-470h36q28 220 22 470z" fill="#a8703c" stroke="#6a4220" stroke-width="7"/><g fill="#5fb63c" stroke="#33782a" stroke-width="7"><ellipse cx="252" cy="70" rx="72" ry="50"/><ellipse cx="170" cy="58" rx="74" ry="44"/><ellipse cx="96" cy="66" rx="58" ry="34"/></g></svg><b id="dn-fruit">🍎</b></div><div id="dn-long"><svg id="dn-body" viewBox="0 0 300 210"><path d="M8 150q36-6 58-42 34-62 104-62 86 0 96 66l4 88h-46l-8-46h-74l-8 46h-46l-6-50q-34 26-74 0z" fill="#5fb8e6" stroke="#24617f" stroke-width="7" stroke-linejoin="round"/><g fill="#3a8fbd"><circle cx="150" cy="82" r="13"/><circle cx="192" cy="108" r="10"/><circle cx="118" cy="116" r="9"/></g></svg><div id="dn-neck"></div><svg id="dn-head" viewBox="0 0 130 90"><path d="M12 84V44Q12 8 52 8q24 0 34 18l28 10q12 6 10 22-2 14-18 14H60v12z" fill="#5fb8e6" stroke="#24617f" stroke-width="7" stroke-linejoin="round"/><circle cx="56" cy="34" r="8" fill="#17313f"/><circle cx="59" cy="31" r="3" fill="#fff"/><path d="M84 58q14 6 28-2" fill="none" stroke="#24617f" stroke-width="5" stroke-linecap="round"/></svg></div><div id="dn-abc"></div>';
    grow(); neckQ(); ready();
  }
  function grow() { var h = 40 + 270 * S.at / S.w.label.length; $('dn-neck').style.transform = 'scaleY(' + h / 310 + ')'; put($('dn-head'), 0, -h); }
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
    stack: { ask: askStack, name: '恐龍蛋疊疊樂', how: '看準時機，把字母蛋疊起來！', d: [['🥚', '蛋會左右晃'], ['⬇️', '對準了就按一下'], ['🏗️', '疊成單字就攻擊！']] },
    cannon: { ask: askCannon, name: '火山大砲', how: '把字母裝進火山，轟出去！', d: [['🔤', '按一下裝一個字母'], ['🌋', '裝滿會搖晃'], ['🔥', '越高時發射越強！']] },
    raft: { ask: askRaft, name: '恐龍漂流', how: '照著上面的單字，換水道吃字母！', d: [['🔤', '看上面亮的字母'], ['↕️', '上下換水道去吃'], ['🪨', '小心石頭！']] },
    dance: { ask: askDance, name: '恐龍跳舞', how: '圖片走進圈圈，就按一下！', d: [['⭕', '圖片走進圈圈'], ['👆', '按一下跳舞'], ['🎵', '全部跳對放大招！']] },
    neck: { ask: askNeck, name: '長頸龍長高高', how: '照著單字點字母，幫牠長高！', d: [['🔤', '看上面亮的字母'], ['👆', '點一樣的字母'], ['🍎', '長高吃到果子！']] }
  };
  // 第一、二層第 1 關：先看三格玩法圖
  function howTo(l) {
    var o = GAMES[modeOf(l, 0)], b = $('dn-how'); b.innerHTML = '<div class="s9-howcard"><h2>' + o.name + '怎麼玩？</h2><div class="s9-demo">' + o.d.map(function (x, i) { return '<div><b>' + (i + 1) + '</b>' + x[0] + '<span>' + x[1] + '</span></div>'; }).join('<i>➜</i>') + '</div><div class="s9-howrow"><button class="s5-btn s5-go" id="dn-how-go" type="button">我會了，開始！</button></div></div>';
    b.className = 's5-overlay s5-show'; $('dn-how-go').addEventListener('click', function () { SH().sfxUnlock(); SH().sfx('tap'); b.className = 's5-overlay'; begin(l); }); focus($('dn-how-go'));
  }

  /* ---------- 過關、捕捉、休息（和宇宙世界相同） ---------- */
  function dismissReward() { [].forEach.call(document.querySelectorAll('.reward-overlay button'), function (b) { b.click(); }); }
  var ROW = '<button class="s5-btn s5-sub" id="dn-exit" type="button">回地圖</button>', AGAIN = '<button class="s5-btn s5-go" id="dn-again" type="button">再玩一次</button>';
  function show(html, first) {
    var b = $('dn-result'), l = S.l; b.innerHTML = '<div class="s5-card-big">' + html + '</div>'; b.className = 's5-overlay s5-show';
    $('dn-again').addEventListener('click', function () { begin(l); }); $('dn-exit').addEventListener('click', showMap); var nx = $('dn-r-next'); if (nx) nx.addEventListener('click', function () { gated(level(l.n + 1)); }); focus($(first));
  }
  function win() {
    var sh = SH(), a = A(), me = S, v = a.get(), ball = (v.wins + 1) % 2 === 0, m = Object.assign({}, v.mons), d = read(key(LAYER)), stars = S.wrongs === 0 ? 3 : S.wrongs <= 2 ? 2 : 1, first1 = !d.stars[S.l.n]; S.over = true;
    d.stars[S.l.n] = Math.max(d.stars[S.l.n] || 0, stars); save(d); $('dn-foe').className = 's9-down'; sh.Stats.endRound(S.results); m[v.lead] = (m[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: m })); sh.sfx('win'); msg('VICTORY!');
    wait(1200).then(function () {
      if (me !== S) return; dismissReward(); var n = a.get().balls, name = a.kt[S.foe].n, last = S.l.n === 7;
      var ws = words().filter(function (w) { return S.results[w.key]; }).map(function (w) { return '<span class="' + (S.results[w.key] === 'first' ? '' : 's5-miss') + '"><img src="' + img(w.img) + '" alt="">' + w.label.toUpperCase() + '</span>'; }).join('');
      show('<div class="s5-ribbon">' + LAYER + '-' + S.l.n + ' 過關！</div><div class="s9-tag" style="position:static;transform:none;margin-top:16px;align-self:center;display:inline-block;font-size:44px;line-height:56px">' + starHtml(stars) + '</div><div class="s5-r-t">打敗了野生 ' + name + '！</div><div class="s5-r-words">' + ws + '</div><div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (ball ? '　衝擊球 +1' : '') + '　最高 COMBO ' + S.maxCombo + '　答錯 ' + S.wrongs + ' 次</div><div class="s5-r-msg" id="dn-r-msg">' +
        (last ? (done7(key(LAYER)) ? '🎉 恐龍世界' + CN[LAYER] + '全部完成！' + (LAYER < 4 && first1 ? CN[LAYER + 1] + '開通了！' : '') : '') : first1 ? '🔓 ' + LAYER + '-' + (S.l.n + 1) + ' 開通了！' : '') + '</div><div class="s5-row">' + ROW +
        '<button class="s5-btn s5-ball" id="dn-ball" type="button" style="display:inline-flex;align-items:center;white-space:nowrap"' + (n > 0 ? '' : ' disabled') + '><img class="s5-ball-ico" src="' + img('/game/ball-shock.png') + '" alt="">捕捉 ' + name + '（剩 ' + n + ' 顆）</button>' + AGAIN + (last ? '' : '<button class="s5-btn s5-go" id="dn-r-next" type="button">下一關</button>') + '</div>', last ? 'dn-again' : 'dn-r-next');
      $('dn-ball').addEventListener('click', throwBall);
    });
  }
  function throwBall() {
    var a = A(), v = a.get(), foe = S && S.foe; if (!S || S.caught || v.balls <= 0) return; S.caught = true;
    var first = v.mons[foe] == null, m = Object.assign({}, v.mons); if (first) m[foe] = 0; a.set(Object.assign({}, v, { balls: v.balls - 1, mons: m }));
    if (window.__braveCatch) window.__braveCatch(foe); $('dn-ball').remove();
    window.BraveSky.catchScene(foe, a.kt[foe].n, $('dn-result')).then(function () { var e = $('dn-r-msg'); if (e) e.textContent = first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！'; });
  }
  function rest() { S.over = true; SH().HP.restart(STAGE); SH().Stats.endRound(S.results); SH().Voice.stop(); show('<div class="s5-ribbon">休息一下！</div><div class="s5-r-t">' + A().kt[A().get().lead].n + ' 累了，補滿體力再試一次吧！</div><div class="s5-row">' + ROW + AGAIN + '</div>', 'dn-again'); }

  /* ---------- 遙控器 ---------- */
  function onKey(e) {
    if (!isOpen || window.BraveSky.popupKey(e)) return; var k = e.key, cur = document.activeElement, play = $('dn-play').classList.contains('s5-on'), l, i;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if (play || $('dn-how').classList.contains('s5-show')) showMap(); else close(); return; }
    if (!/^Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (S) S.keys = true; if ($('dn-how').classList.contains('s5-show')) return $('dn-how-go').focus();
    if ($('dn-result').classList.contains('s5-show')) l = [].slice.call($('dn-result').querySelectorAll('button:not(:disabled)'));
    else if (!play) l = window.BraveSky.mapButtons($('dn-map'), $('dn-nodes'));
    else { // 上下換排：再聽一次／藥水 → 答案 → 回地圖；左右選答案
      var g = cards(), side = [$('dn-potion'), $('dn-say')], si = side.indexOf(cur), rows = [$('dn-say')].concat(g[0] || [], $('dn-back')), ri = si >= 0 ? 0 : g.indexOf(cur) >= 0 ? 1 : rows.indexOf(cur);
      if (S && S.mode === 'run' && $('dn-jump')) { // 快跑：上＝跳，左右＝再聽一次／藥水
        if (k === 'ArrowUp' && ri !== 2) { $('dn-jump').focus(); return jump(); } side.push($('dn-jump')); g = side; si = -1;
      }
      if (S && S.mode === 'raft' && $('dn-raft')) { // 漂流：上下＝換水道，左右＝再聽一次／藥水／回地圖
        if (/Up|Down/.test(k)) { $('dn-raft').focus(); if (!S.busy) lane(S.lane + (k === 'ArrowDown' ? 1 : -1)); return; } side.push($('dn-back'), $('dn-raft')); g = side; si = -1;
      }
      if (/Up|Down/.test(k)) return rows[ri < 0 ? (g.length ? 1 : 0) : Math.max(0, Math.min(rows.length - 1, ri + (k === 'ArrowDown' ? 1 : -1)))].focus();
      l = si >= 0 ? side : g;
    }
    i = l.indexOf(cur); if (l.length) l[i < 0 ? 0 : (i + (/Right|Down/.test(k) ? 1 : l.length - 1)) % l.length].focus();
  }

  /* ---------- 進出、選單 ---------- */
  function open(L) {
    if (!A() || !A().get() || !SH()) return; if (L >= 1 && L <= 4) LAYER = +L;
    ['BraveSky', 'BraveSky2', 'BraveSky3', 'BraveSky4'].forEach(function (k) { if (window[k]) window[k].close(); }); if ($('s9')) window.BraveMole.close();
    SH().sfxUnlock(); try { SH().Voice.unlock(); } catch (e) {}
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('dn-open'); fit(); showMap();
  }
  function close() { if (!isOpen) return; SH().Voice.stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); root.classList.remove('dn-open'); }
  // 設定／背包／夥伴／商店：開啟原本的畫面，關掉後回到恐龍世界
  var backTimer = null;
  function dock(label) {
    var a = A(); SH().sfxUnlock(); close();
    var go = function () { var b = document.querySelector('.dock-btn[aria-label="' + label + '"]'); if (b) b.click(); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 300); } else go();
    clearInterval(backTimer); var t0 = Date.now();
    backTimer = setInterval(function () { if (isOpen) return clearInterval(backTimer); if (Date.now() - t0 > 600 && a.screen() === 'map' && !document.querySelector('.sheet')) { clearInterval(backTimer); open(); } }, 300);
  }
  // 大地圖選單：加上「恐龍世界」四層
  (function world() {
    var sky = $('wm-sky'); if (!sky || !$('wm-space')) return setTimeout(world, 300);
    var sec = document.createElement('div'); sec.className = 'wm-sec'; sec.innerHTML = '<h2>🦖 恐龍世界</h2><div class="wm-row" id="wm-dino"></div>'; $('wm-close').parentNode.insertBefore(sec, $('wm-close'));
    function fill() {
      var row = $('wm-dino'); row.innerHTML = '';
      [1, 2, 3, 4].forEach(function (L) {
        var ok = layerOpen(L), here = isOpen && LAYER === L, why = L === 1 ? '先完成宇宙世界第四層' : '先完成' + CN[L - 1] + '的七個關卡', b = document.createElement('button');
        b.type = 'button'; b.className = 'wm-item wm-dino' + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + '恐龍世界 ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : ['', '恐龍快跑', '修吊橋', '五種新遊戲試玩', '快跑＋修吊橋'][L]) + '</small>';
        b.addEventListener('click', function () {
          if (!ok) { SH().sfx('bad'); A().toast(why); return; } SH().sfx('tap'); window.BraveWorldMap.close();
          if (window.BraveStage4 && window.BraveStage4.close) window.BraveStage4.close();
          if (A().screen() !== 'map') { A().toMap(); setTimeout(function () { open(L); }, 350); } else open(L);
        });
        row.appendChild(b);
      });
    }
    new MutationObserver(fill).observe(sky, { childList: true });
    $('wm').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.wm-item'); if (b && isOpen && !b.classList.contains('wm-dino') && !b.classList.contains('wm-lock')) close(); }, true);
  })();
  window.BraveDino = { layer: function () { return LAYER; }, open: open, close: close, _state: function () { return S; } };

  // 正式入口：宇宙世界第四層的傳送門、大地圖選單；測試網址另有地圖上方按鈕
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#s9-next') && window.BraveMole.layer() === 4 && layerOpen(1)) { e.preventDefault(); e.stopPropagation(); SH().sfx('tap'); open(1); } }, true);
  (function entry() { if (!document.body || !A() || !A().get() || !SH()) return setTimeout(entry, 200); if (!window.BRAVE_UNLOCK_ALL) return; var b = document.createElement('button'); b.id = 'dn-enter'; b.type = 'button'; b.textContent = '🦖 恐龍世界試玩'; b.addEventListener('click', function () { open(1); }); document.body.appendChild(b); })();
})();
