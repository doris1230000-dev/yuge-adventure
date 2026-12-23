/* 恐龍世界第一～四層（每層七關、1 個一般寶箱、2 個注音寶箱；存檔 bpmf-dino1-v1～dino4-v1；宇宙世界第四層完成後開放）
 * 戰鬥規則（HP、攻擊、反擊、星星、獎勵、捕捉）和宇宙世界相同；體力用 BraveHP(10)；學習紀錄 src: stage10
 * 玩法還沒決定：現在的 GAME 是「暫用玩法」（聽英文選圖片）。換玩法只要換掉 GAME，答對叫 right(n)、答錯叫 wrong()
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
      '<div class="s9-stars" id="dn-stars"></div><button class="s5-back" id="dn-back" type="button">← 回地圖</button><div id="dn-msg"></div><div id="dn-fx"></div></div><div id="dn-result" class="s5-overlay"></div></div>';
    document.body.appendChild(root); stage = $('dn-stage');
    $('dn-say').addEventListener('click', function () { if (S && S.w) { SH().Stats.replay(S.w.key); say(); } });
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
  function screen(id) { ['dn-map', 'dn-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('dn-result').className = 's5-overlay'; $('dn-result').innerHTML = ''; }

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
  function gated(l) { var wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }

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
    screen('dn-play'); me = S = { l: l, foe: foe, foeHp: l.hp, list: [], w: null, wrongs: 0, wrongNow: 0, combo: 0, maxCombo: 0, busy: true, results: {}, keys: keys };
    var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    $('dn-me-img').src = $('dn-hero-img').src = img('/game/' + s.lead + '.png'); $('dn-me-name').textContent = a.kt[s.lead].n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('dn-foe-img').src = img('/game/' + foe + '.png'); $('dn-foe-name').textContent = LAYER + '-' + l.n + '　野生 ' + a.kt[foe].n; $('dn-foe').className = $('dn-hero').className = '';
    $('dn-text').textContent = '準備好了嗎？'; GAME.clear(); hud(); msg(GAME.how); wait(1900).then(function () { if (me === S) ask(); });
  }
  function draw() { if (!S.list.length) S.list = SH().shuffle(words()); return S.list.pop(); }
  function ask() {
    var me = S; S.wrongNow = 0; S.busy = true; S.w = draw(); $('dn-text').innerHTML = 'Find the <em>' + S.w.label + '</em>'; GAME.ask(S.w, S.l.n);
    say(); wait(900).then(function () { if (me === S) { S.busy = false; if (S.keys) GAME.focus(); } });
  }
  function grade(ok) { SH().Stats.answer(S.w.key, ok, 'stage10'); if (!ok) S.results[S.w.key] = 'retry'; else if (!S.results[S.w.key]) S.results[S.w.key] = 'first'; }
  // 答對：夥伴攻擊 n 下的傷害
  function right(n) {
    var me = S, a = A(), d = DMG * n; S.busy = true; grade(true); SH().sfx('ok'); S.combo = S.wrongNow ? 0 : S.combo + 1; S.maxCombo = Math.max(S.maxCombo, S.combo); msg(S.combo >= 2 ? S.combo + ' COMBO！' : '答對了！');
    wait(600).then(function () { if (me !== S) throw 0; $('dn-hero').className = 's9-attack'; a.attack(); return wait(320); }).then(function () {
      if (me !== S) throw 0; SH().sfx('hit'); $('dn-foe').className = 's9-hit'; S.foeHp = Math.max(0, S.foeHp - d); hud(); floatText('-' + d, $('dn-foe'));
      var v = a.get(), m = Object.assign({}, v.mons); m[v.lead] = (m[v.lead] || 0) + 5 * n; a.set(Object.assign({}, v, { correct: v.correct + n, mons: m })); return wait(650);
    }).then(function () { if (me !== S) return; $('dn-hero').className = $('dn-foe').className = ''; if (S.foeHp <= 0) win(); else ask(); }).catch(function (e) { if (e) throw e; });
  }
  // 答錯：怪獸反擊、再唸一次；連錯兩次給提示
  function wrong() {
    var sh = SH(), me = S; S.busy = true; grade(false); S.wrongs++; S.wrongNow++; S.combo = 0; sh.sfx('bad'); msg('不是這個喔！再聽一次', true);
    wait(900).then(function () { if (me !== S) throw 0; $('dn-foe').className = 's9-strike'; return wait(300); }).then(function () {
      if (me !== S) throw 0; var r = sh.HP.damage(STAGE, FOE_HIT); $('dn-hero').className = 's9-hurt'; sh.sfx('hit'); hud(); floatText('-' + r.dealt, $('dn-hero'));
      return wait(500).then(function () { if (me !== S) throw 0; $('dn-foe').className = $('dn-hero').className = ''; if (r.hp <= 0) return rest(); say(); return wait(800).then(function () { if (me !== S) return; S.busy = false; if (S.wrongNow >= 2) GAME.hint(S.w); }); });
    }).catch(function (e) { if (e) throw e; });
  }

  /* ---------- 暫用玩法：聽英文選圖片（正式玩法決定後換掉這一段） ---------- */
  var ALIKE = [['cup', 'water', 'milk', 'juice'], ['shoes', 'socks']];
  var GAME = {
    how: '（暫用玩法）聽英文，選出正確的圖片！',
    btns: function () { return [].slice.call($('dn-game').children); },
    clear: function () { $('dn-game').innerHTML = ''; },
    ask: function (w, n) {
      var ws = [w], box = $('dn-game'); GAME.clear();
      SH().shuffle(words()).forEach(function (x) { if (ws.length < (n < 4 ? 3 : 4) && !ws.some(function (y) { return y.key === x.key || ALIKE.some(function (g) { return g.indexOf(x.key) >= 0 && g.indexOf(y.key) >= 0; }); })) ws.push(x); });
      SH().shuffle(ws).forEach(function (x, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-card'; b._k = x.key; b.setAttribute('aria-label', '圖片 ' + (i + 1)); b.innerHTML = '<img src="' + img(x.img) + '" alt="">';
        b.addEventListener('click', function () {
          if (!S || S.busy || S.over) return; SH().sfxUnlock(); var ok = b._k === S.w.key; b.classList.remove('dn-hint'); b.classList.add(ok ? 'dn-ok' : 'dn-no');
          if (ok) right(1); else { setTimeout(function () { b.classList.remove('dn-no'); }, 900); wrong(); }
        });
        box.appendChild(b);
      });
    },
    hint: function (w) { GAME.btns().forEach(function (b) { b.classList.toggle('dn-hint', b._k === w.key); }); },
    focus: function () { var b = GAME.btns()[0]; if (b) b.focus(); }
  };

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
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if (play) showMap(); else close(); return; }
    if (!/^Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (S) S.keys = true;
    if ($('dn-result').classList.contains('s5-show')) l = [].slice.call($('dn-result').querySelectorAll('button:not(:disabled)'));
    else if (!play) l = window.BraveSky.mapButtons($('dn-map'), $('dn-nodes'));
    else { // 左右選答案；上：再聽一次、藥水；下：回到答案、回地圖
      var g = GAME.btns(), side = [$('dn-potion'), $('dn-say')], si = side.indexOf(cur);
      if (k === 'ArrowUp') return (cur === $('dn-back') && g.length ? g[0] : $('dn-say')).focus();
      if (k === 'ArrowDown') return (g.indexOf(cur) >= 0 || !g.length ? $('dn-back') : g[0]).focus();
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
        b.type = 'button'; b.className = 'wm-item wm-dino' + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : ''); b.innerHTML = (ok ? '' : '🔒 ') + '恐龍世界 ' + CN[L] + '<small>' + (!ok ? why : here ? '目前位置' : '點一下前往') + '</small>';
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
