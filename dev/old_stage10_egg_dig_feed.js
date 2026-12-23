/* 恐龍世界第一～四層（每層七關、1 個一般寶箱、2 個注音寶箱；存檔 bpmf-dino1-v1～dino4-v1；宇宙世界第四層完成後開放）
 * 戰鬥規則（HP、攻擊、反擊、星星、獎勵、捕捉）和宇宙世界相同；體力用 BraveHP(10)；學習紀錄 src: stage10
 * 玩法（試玩版）：第一層 恐龍蛋孵化｜第二層 化石挖挖樂｜第三層 餵恐龍吃東西｜第四層 三種混合。都在 GAMES，答對叫 strike(n)、答錯叫 wrong()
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
    $('dn-say').addEventListener('click', function () { if (!S || !S.w || S.over) return; if (S.mode === 'feed') { if (!S.busy) { SH().Stats.replay(S.w.key); saySeq(); } return; } SH().Stats.replay(S.w.key); say(); });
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
  function gated(l) { var begin = LAYER < 4 && l.n === 1 ? howTo : begin0, wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }

  function begin0(l) { begin(l); }

  /* ---------- 戰鬥（和宇宙世界相同） ---------- */
  function msg(t, bad) { var m = $('dn-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 's9-show' + (bad ? ' s9-bad' : ''); }
  function say() { return SH().Voice.play('audio/lauren/find_' + S.w.key + '.mp3'); }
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
  function find(w) { S.w = w; $('dn-text').innerHTML = 'Find the ' + em(w); }
  // 第一～三層各一種，第四層輪流；第四層第 7 關每一題都換
  function modeOf(l, q) { return ['egg', 'dig', 'feed'][LAYER < 4 ? LAYER - 1 : (l.n === 7 ? q : l.n - 1) % 3]; }
  function ask() { var m = modeOf(S.l, S.q++); S.wrongNow = 0; S.busy = true; S.mode = m; $('dn-game').className = 'dn-' + m; if (LAYER === 4 && S.l.n === 7) msg(GAMES[m].how); GAMES[m].ask(S.l.n); }
  // 唸完題目才能作答
  function ready() { var me = S; say(); return wait(900).then(function () { if (me !== S) return; S.busy = false; focusCard(); }); }
  function cards() { return [].slice.call($('dn-game').querySelectorAll('.dn-card:not(:disabled)')); }
  function focusCard() { var c = cards()[0]; if (S.keys && c) c.focus(); }
  function hint() { cards().forEach(function (b) { b.classList.toggle('dn-hint', S.mode === 'feed' ? S.left.some(function (w) { return w.key === b._k; }) : b._k === S.w.key); }); }
  function card(w, i, html, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-card'; b._k = w.key; b._w = w; b.setAttribute('aria-label', '圖片 ' + (i + 1)); b.innerHTML = html || '<img src="' + img(w.img) + '" alt="">';
    b.addEventListener('click', function () { if (!S || S.busy || S.over || b.disabled) return; SH().sfxUnlock(); fn(b); }); return b;
  }
  function deal(row, ws, html, fn) { row.innerHTML = ''; SH().shuffle(ws).forEach(function (w, i) { row.appendChild(card(w, i, html && html(w), fn)); }); }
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
      return wait(500).then(function () { if (me !== S) throw 0; $('dn-foe').className = $('dn-hero').className = ''; if (r.hp <= 0) return rest(); return (S.mode === 'feed' ? saySeq() : ready()).then(function () { if (me === S && S.wrongNow >= 2) hint(); }); });
    }).catch(function (e) { if (e) throw e; });
  }

  /* ---------- 第一層 恐龍蛋孵化：答對一次裂一點，三次孵出小恐龍一起攻擊 ---------- */
  var BIGEGG = '<svg viewBox="0 0 200 240" aria-hidden="true"><g class="dn-bot"><path d="M12 142C12 200 50 234 100 234s88-34 88-92l-22-16-24 18-22-18-22 18-22-18-22 18-20-18z" fill="#fff3d6" stroke="#8a5a2a" stroke-width="6" stroke-linejoin="round"/><circle cx="62" cy="186" r="15" fill="#7cc65a"/><circle cx="134" cy="194" r="19" fill="#7cc65a"/></g><g class="dn-top"><path d="M12 142C12 74 54 6 100 6s88 68 88 136l-22-16-24 18-22-18-22 18-22-18-22 18-20-18z" fill="#fff8e6" stroke="#8a5a2a" stroke-width="6" stroke-linejoin="round"/><circle cx="76" cy="66" r="17" fill="#7cc65a"/><circle cx="136" cy="98" r="13" fill="#7cc65a"/></g><path class="dn-whole" d="M12 142C12 74 54 6 100 6s88 68 88 136c0 58-38 92-88 92S12 200 12 142z" fill="#fff8e6" stroke="#8a5a2a" stroke-width="6"/><g class="dn-whole" fill="#7cc65a"><circle cx="76" cy="66" r="17"/><circle cx="136" cy="98" r="13"/><circle cx="62" cy="186" r="15"/><circle cx="134" cy="194" r="19"/></g><path class="dn-c1" d="M100 40l-14 26 20 14-16 26" fill="none" stroke="#8a5a2a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path class="dn-c2" d="M146 60l-16 20 18 16-14 22M52 88l16 14-12 20" fill="none" stroke="#8a5a2a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  var EGGS = 3;
  function eggRow(n) { find(S.seq[S.at]); deal($('dn-row'), fill([S.w], n < 4 ? 3 : 4), function (w) { return '<span><img src="' + img(w.img) + '" alt=""></span>'; }, function (b) {
    if (b._k !== S.w.key) return no(b);
    var me = S, E = $('dn-egg'); S.busy = true; b.classList.add('dn-ok'); S.at++; good(S.at < EGGS ? '蛋裂開了！' : '孵出來了！'); SH().sfx('pop'); E.className = 'dn-s' + S.at; 
    if (S.at < EGGS) return wait(900).then(function () { if (me !== S) return; S.wrongNow = 0; eggRow(n); ready(); });
    wait(1000).then(function () { if (me !== S) return; SH().sfx('catch'); E.className = 'dn-s3 dn-go'; S.words = EGGS; strike(EGGS); });
  }); }
  function askEgg(n) {
    S.seq = []; S.at = 0; while (S.seq.length < EGGS) { var w = draw(); if (S.seq.indexOf(w) < 0) S.seq.push(w); }
    $('dn-game').innerHTML = '<div id="dn-row"></div><div id="dn-egg"><img src="' + img('/game/dino.png') + '" alt="">' + BIGEGG + '</div>'; eggRow(n); ready();
  }

  /* ---------- 第二層 化石挖挖樂：每挖一下多露出一點；越早猜對攻擊越強（3 → 2 → 1） ---------- */
  function power() { return S.dug < 2 ? 3 : S.dug < 4 ? 2 : 1; }
  function dig(first) {
    [].forEach.call($('dn-row').children, function (b) { var l = SH().shuffle([].slice.call(b.querySelectorAll('i:not(.dn-off)'))); l.slice(0, first ? 1 : 2).forEach(function (x) { x.className = 'dn-off'; }); });
    if (!first) { S.dug++; SH().sfx('tap'); } var left = $('dn-row').querySelector('i:not(.dn-off)'), d = $('dn-dig'); d.disabled = !left; if (!left && document.activeElement === document.body) focusCard();
    $('dn-pow').innerHTML = '攻擊力 ' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= power() ? 'dn-lit' : '') + '">⚔️</i>'; }).join('');
  }
  function askDig(n) {
    S.dug = 0; $('dn-game').innerHTML = '<div id="dn-row"></div><div id="dn-tools"><button id="dn-dig" type="button">⛏️ 挖一下</button><div id="dn-pow"></div></div>'; find(draw());
    var sand = '<div class="dn-sand">' + '<i></i>'.repeat(9) + '</div>';
    deal($('dn-row'), fill([S.w], n < 4 ? 3 : 4), function (w) { return '<img src="' + img(w.img) + '" alt="">' + sand; }, function (b) {
      [].forEach.call(b.querySelectorAll('i'), function (x) { x.className = 'dn-off'; }); if (b._k !== S.w.key) return no(b);
      var me = S, p = power(); S.busy = true; S.words = 1; b.classList.add('dn-ok'); good(p === 3 ? '超快找到！' : '找到化石了！'); wait(900).then(function () { if (me === S) strike(p); });
    });
    $('dn-dig').addEventListener('click', function () { if (!S || S.busy || S.over) return; SH().sfxUnlock(); dig(); }); dig(true); ready();
  }

  /* ---------- 第三層 餵恐龍吃東西：先聽完 2～3 樣，記住後全部餵給牠，不用照順序 ---------- */
  var NOTFOOD = ['ear', 'nose', 'rabbit', 'lion', 'giraffe']; // 身體部位、動物不拿來餵
  function askFeed(n) {
    var len = LAYER === 4 ? 2 : n < 4 ? 2 : n < 7 ? (S.q % 2 ? 2 : 3) : 3, w0 = draw(), ws; while (NOTFOOD.indexOf(w0.key) >= 0) w0 = draw(); ws = fill([w0], n < 4 ? 4 : 5, NOTFOOD); S.seq = ws.slice(0, len); S.left = S.seq.slice(); S.w = S.left[0]; S.words = len;
    $('dn-game').innerHTML = '<div id="dn-row"></div><div id="dn-eater"><img src="' + img('/game/dino.png') + '" alt=""><div id="dn-want">' + S.seq.map(function () { return '<b>?</b>'; }).join('') + '</div></div>';
    deal($('dn-row'), ws, null, function (b) {
      var hit = S.left.filter(function (w) { return w.key === b._k; })[0]; if (!hit) return no(b, '恐龍不要這個！再聽一次');
      var me = S, foc = document.activeElement === b, slot = $('dn-want').children[S.seq.length - S.left.length]; S.w = hit; S.left.splice(S.left.indexOf(hit), 1); good('好吃！'); SH().sfx('pop');
      slot.innerHTML = '<img src="' + img(hit.img) + '" alt="">'; slot.className = 'dn-full'; b.classList.remove('dn-hint'); b.classList.add('dn-eat'); b.disabled = true; var E = $('dn-eater'); E.className = ''; void E.offsetWidth; E.className = 'dn-yum';
      if (S.left.length) { S.w = S.left[0]; if (foc) { S.keys = S.keys || b.matches(':focus-visible'); focusCard(); } return; }
      S.busy = true; wait(1000).then(function () { if (me === S) strike(S.seq.length); });
    });
    saySeq();
  }
  // 唸的時候看得到英文字，唸完就藏起來（按 🔊 可以再聽）
  function saySeq() {
    var me = S, tok = S.v = (S.v || 0) + 1, i = 0, l = S.left.slice(); S.busy = true;
    return (function next() {
      if (me !== S || tok !== S.v) return Promise.resolve();
      if (i >= l.length) { $('dn-text').textContent = '恐龍想吃什麼？'; S.busy = false; focusCard(); return Promise.resolve(); }
      $('dn-text').innerHTML = '恐龍想要 ' + em(l[i]); var t = Date.now();
      return Promise.race([SH().Voice.play('audio/lauren/find_' + l[i].key + '.mp3'), wait(3000)]).then(function () { return wait(Math.max(300, 1300 - (Date.now() - t))); }).then(function () { i++; return next(); });
    })();
  }
  var GAMES = {
    egg: { ask: askEgg, name: '恐龍蛋孵化', how: '聽英文，選出正確的恐龍蛋！', d: [['🔊', '聽英文'], ['🥚', '選正確的蛋'], ['🦖', '三次就孵出來！']] },
    dig: { ask: askDig, name: '化石挖挖樂', how: '聽英文，猜猜沙子下面是哪一個！', d: [['🔊', '聽英文'], ['⛏️', '看不出來就挖一下'], ['⚔️', '越早猜對越強！']] },
    feed: { ask: askFeed, name: '餵恐龍吃東西', how: '聽完再把恐龍想要的都餵給牠！', d: [['🔊', '記住恐龍要什麼'], ['👆', '全部選出來'], ['😋', '吃飽就攻擊！']] }
  };
  // 第一～三層第 1 關：先看三格玩法圖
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
    else { // 上下換排：再聽一次／藥水 → 答案 → 挖一下 → 回地圖；左右選答案
      var g = cards(), side = [$('dn-potion'), $('dn-say')], si = side.indexOf(cur), dg = $('dn-dig'), rows = [$('dn-say')].concat(g[0] || [], dg && !dg.disabled ? dg : [], $('dn-back')), ri = si >= 0 ? 0 : g.indexOf(cur) >= 0 ? 1 : rows.indexOf(cur);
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
        b.type = 'button'; b.className = 'wm-item wm-dino' + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + '恐龍世界 ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : ['', '恐龍蛋孵化', '化石挖挖樂', '餵恐龍吃東西', '混合挑戰'][L]) + '</small>';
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
