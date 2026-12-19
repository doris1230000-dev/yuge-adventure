/* 勇者大冒險 第五階段：天空之島 第一區域「居民委託」（測試版）
 * 玩法：聽 Lauren 說句子 → 看見物品英文單字 → 找出正確圖片 → 把圖片拖給居民 → 完成委託 → 夥伴擊退怪獸 → 可捕捉
 * 存檔：關卡進度 bpmf-stage5-v1；HP 沿用 BraveHP(5)；學習紀錄 / 錯題池沿用 bpmf-wordstats-v1（src: stage5）
 * 不修改原存檔結構，只用原遊戲已有的欄位（金幣、經驗、食物、衝擊球、怪獸）。
 */
(function () {
  'use strict';
  var SH = function () { return window.BraveShared; };
  var A = function () { return window.__braveApi; };
  var DIR = 'stage5/img/';
  var AUDIO = 'audio/lauren/';
  var PROG_KEY = 'bpmf-stage5-v1';
  var STAGE = 5;

  // 七個關卡（依提示詞，不可自行更換）
  var LEVELS = [
    { n: 1, text: 'Can you bring me a cup?', key: 'cup', word: 'CUP', zh: '杯子' },
    { n: 2, text: 'Can you get me a chair?', key: 'chair', word: 'CHAIR', zh: '椅子' },
    { n: 3, text: 'Can you bring me a spoon?', key: 'spoon', word: 'SPOON', zh: '湯匙' },
    { n: 4, text: 'Can you get me a hat?', key: 'hat', word: 'HAT', zh: '帽子' },
    { n: 5, text: 'Can you bring me a book?', key: 'book', word: 'BOOK', zh: '書本' },
    { n: 6, text: 'Can you get me a ball?', key: 'ball', word: 'BALL', zh: '球' },
    { n: 7, text: 'Can you bring me some shoes?', key: 'shoes', word: 'SHOES', zh: '鞋子' }
  ];
  LEVELS.forEach(function (l) { l.audio = AUDIO + 'sky_q' + l.n + '.mp3'; }); // Lauren 語音檔（尚未製作）
  // 三位居民輪流出現
  var RESIDENTS = [
    { img: DIR + 'resident1.png', name: '粉髮女孩' },
    { img: DIR + 'resident2.png', name: '魔法長者' },
    { img: DIR + 'resident3.png', name: '綠衣少年' }
  ];
  function resident(l) { return RESIDENTS[(l.n - 1) % 3]; }
  // 地圖上 7 個數字圓盤的位置（以 1600x900 為準）
  var NODES = [[234, 650], [602, 602], [656, 394], [885, 531], [1057, 450], [1005, 311], [799, 251]];
  var POOL_FOES = ['fox', 'turtle', 'rabbit', 'mouse', 'rock', 'bird', 'dino', 'cyclops', 'jelly', 'fireimp', 'rockgiant', 'frostghost', 'bee', 'octopus', 'icepenguin', 'horndino'];

  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; return d; },
    save: function (d) { try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    resetUnfinished: function () { var d = Prog.load(); if (d.cleared[7]) return false; d.cleared = {}; d.restarts = (d.restarts || 0) + 1; Prog.save(d); return true; }
  };
  function worldOpen() { var s = SH(); return !!(s && s.World.has('sky')) || !!window.BRAVE_PREVIEW_ROUTE; }
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function wordImg(key) {
    if (key === 'hat') return DIR + 'hat.png'; // 原題庫沒有 hat 圖，暫用使用者提供畫面裁切的帽子圖
    var w = SH().words().filter(function (x) { return x.key === key; })[0];
    return w ? img(w.img) : '';
  }
  function wordList() {
    var list = SH().words().map(function (w) { return { key: w.key, en: w.en, src: img(w.img) }; });
    list.push({ key: 'hat', en: 'Hat', src: DIR + 'hat.png' });
    return list;
  }

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's5';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島：居民委託');
    root.innerHTML =
      '<div id="s5-stage">' +
        // ---------- 地圖 ----------
        '<div id="s5-map" class="s5-screen">' +
          '<img class="s5-bg" src="' + DIR + 'sky-map.jpg" alt="">' +
          '<button class="s5-home" id="s5-home" type="button" aria-label="回第一世界"></button>' +
          '<button class="s5-next" id="s5-next" type="button" aria-label="天空之島第二區域"></button>' +
          '<div id="s5-nodes"></div>' +
          '<div class="s5-tip" id="s5-tip">點數字開始居民委託</div>' +
        '</div>' +
        // ---------- 委託戰鬥 ----------
        '<div id="s5-play" class="s5-screen">' +
          '<img class="s5-bg s5-blur" src="' + DIR + 'sky-map.jpg" alt="">' +
          '<div class="s5-hud">' +
            '<div class="s5-me"><img id="s5-me-img" alt=""><div><div class="s5-me-name" id="s5-me-name"></div>' +
              '<div class="s5-me-hp">❤ <span id="s5-hp"></span> / <span id="s5-hpmax"></span></div><div class="s5-bar"><div id="s5-hpfill"></div></div></div></div>' +
            '<div class="s5-gold">🪙 <span id="s5-gold"></span></div>' +
            '<div class="s5-lvl">天空之島<b id="s5-lvl"></b></div>' +
          '</div>' +
          '<div class="s5-quest"><button id="s5-say" type="button" aria-label="再聽一次">🔊</button><div id="s5-sentence"></div></div>' +
          '<div class="s5-help">把正確的物品拖給居民！</div>' +
          '<div id="s5-word"></div>' +
          '<div id="s5-resident"><div class="s5-bubble" id="s5-bubble">?</div><img id="s5-res-img" alt=""><div class="s5-res-name" id="s5-res-name"></div></div>' +
          '<div id="s5-hero"><img id="s5-hero-img" alt=""></div>' +
          '<div id="s5-foe"><div class="s5-foebar"><span>💀</span><div><div id="s5-foefill"></div></div></div><img id="s5-foe-img" alt=""><div class="s5-foe-name" id="s5-foe-name"></div></div>' +
          '<div id="s5-cards"></div>' +
          '<button class="s5-back" id="s5-back" type="button">← 回地圖</button>' +
          '<div id="s5-fx"></div>' +
          '<div id="s5-answer"></div>' +
        '</div>' +
        // ---------- 結果 / 休息 ----------
        '<div class="s5-overlay" id="s5-result"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s5-stage');
    window.addEventListener('resize', fit);
    $('s5-home').addEventListener('click', close);
    $('s5-next').addEventListener('click', function () { tap(); toast('天空之島第二區域還在準備中，敬請期待！'); });
    $('s5-back').addEventListener('click', function () { tap(); showMap(); });
    $('s5-say').addEventListener('click', function () { if (S && !S.busy) say(); });
    root.addEventListener('keydown', onKey, true);
  }
  function fit() { if (!stage) return; var k = Math.min(window.innerWidth / 1600, window.innerHeight / 900); stage.style.transform = 'scale(' + k + ')'; S && (S.scale = k); }
  function scale() { return Math.min(window.innerWidth / 1600, window.innerHeight / 900); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function screen(id) { ['s5-map', 's5-play'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s5-result').className = 's5-overlay'; }

  /* ---------------- 地圖 ---------------- */
  function showMap() {
    stopVoice(); S = null; screen('s5-map');
    var box = $('s5-nodes'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's5-node';
      var lock = isLocked(l.n), done = Prog.isCleared(l.n);
      b.style.left = NODES[i][0] + 'px'; b.style.top = NODES[i][1] + 'px';
      b.innerHTML = '<span class="s5-badge">' + (lock ? '🔒' : done ? '⭐' : '') + '</span>';
      if (lock) b.classList.add('s5-locked'); else if (!done) b.classList.add('s5-current');
      b.setAttribute('aria-label', '第' + l.n + '關' + (lock ? '（未解鎖）' : ''));
      b.addEventListener('click', function () {
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關的居民委託，才能挑戰第 ' + l.n + ' 關喔！' : '先完成第四階段（冰霜山谷）才能來天空之島喔！'); return; }
        tap(); begin(l);
      });
      box.appendChild(b);
    });
    var cur = box.querySelector('.s5-current') || box.querySelector('button:not(.s5-locked)');
    setTimeout(function () { try { cur && cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------------- 關卡 ---------------- */
  function begin(l) {
    var a = A(), s = a.get(), H = SH().HP;
    var hp = H.get(STAGE); if (hp.hp <= 0) H.restart(STAGE), hp = H.get(STAGE);
    var foe = POOL_FOES[(l.n * 5 + Math.floor(Math.random() * 3)) % POOL_FOES.length];
    var seen = {}; for (var k in s.seen) seen[k] = s.seen[k]; seen[foe] = 1; a.set(Object.assign({}, s, { seen: seen }));
    S = { l: l, foe: foe, busy: true, tries: 0, wrongs: 0, done: false, caught: false };
    screen('s5-play');
    var r = resident(l), lead = a.kt[s.lead];
    $('s5-me-img').src = img('/game/' + s.lead + '.png'); $('s5-me-name').textContent = lead.n + '  Lv.' + a.Kt(s.mons[s.lead] || 0);
    $('s5-hero-img').src = img('/game/' + s.lead + '.png');
    $('s5-foe-img').src = img('/game/' + foe + '.png'); $('s5-foe-name').textContent = a.kt[foe].n; $('s5-foefill').style.width = '100%';
    $('s5-foe').className = '';
    $('s5-res-img').src = r.img; $('s5-res-name').textContent = r.name;
    $('s5-resident').className = 's5-asking';
    $('s5-bubble').textContent = '?';
    $('s5-lvl').textContent = '第 ' + l.n + ' 關';
    $('s5-gold').textContent = s.gold;
    // 句子：物品單字以藍色標出
    $('s5-sentence').innerHTML = l.text.replace(new RegExp('\\b(' + l.key + ')\\b', 'i'), '<em>$1</em>');
    var w = $('s5-word'); w.innerHTML = l.word.split('').map(function (c, i) { return '<b style="animation-delay:' + (0.2 + i * 0.12).toFixed(2) + 's">' + c + '</b>'; }).join('');
    w.className = ''; void w.offsetWidth; w.className = 's5-show';
    hideAnswer();
    updateHp();
    deal();
    SH().wait(500).then(function () { if (S && S.l === l) { S.busy = false; say(); } });
  }
  function updateHp() {
    var h = SH().HP.get(STAGE); $('s5-hp').textContent = h.hp; $('s5-hpmax').textContent = h.max;
    var f = $('s5-hpfill'), r = h.hp / h.max; f.style.width = (100 * r) + '%'; f.className = r > .5 ? 's5-good' : r > .25 ? 's5-mid' : 's5-low';
  }
  // 四張圖片選項：每次發牌都重新隨機排列（含答錯後）
  function deal() {
    var l = S.l, sh = SH().shuffle;
    // 外觀太像的圖片不同時出現（例如杯子 cup 與水 water 都是透明玻璃杯）
    var LOOKALIKE = { cup: ['water', 'milk', 'juice'], water: ['cup', 'milk', 'juice'], milk: ['cup', 'water'], juice: ['cup', 'water'], shoes: ['socks'], socks: ['shoes'], chair: ['table'], table: ['chair'], spoon: ['fork'], fork: ['spoon'], plate: ['cup'] };
    var avoid = LOOKALIKE[l.key] || [];
    var others = sh(wordList().filter(function (w) { return w.key !== l.key && avoid.indexOf(w.key) < 0; })).slice(0, 3);
    var opts = sh([{ key: l.key, src: wordImg(l.key) }].concat(others));
    var box = $('s5-cards'); box.innerHTML = '';
    opts.forEach(function (o) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 's5-card'; c.setAttribute('data-key', o.key);
      c.innerHTML = '<img src="' + o.src + '" alt="">';
      c.setAttribute('aria-label', '物品圖片');
      c.addEventListener('pointerdown', function (e) { startDrag(e, c); });
      box.appendChild(c);
    });
  }
  /* ---------- 拖曳：把圖片拖到居民身上 ---------- */
  var drag = null;
  function startDrag(e, c) {
    if (!S || S.busy || drag) return;
    e.preventDefault();
    SH().sfxUnlock();
    var k = scale(), r = c.getBoundingClientRect();
    var ghost = c.cloneNode(true); ghost.className = 's5-card s5-ghost';
    var sr = stage.getBoundingClientRect();
    drag = { c: c, ghost: ghost, k: k, sr: sr, ox: (e.clientX - r.left) / k, oy: (e.clientY - r.top) / k, id: e.pointerId };
    stage.appendChild(ghost); c.classList.add('s5-lifted');
    moveGhost(e.clientX, e.clientY);
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  }
  function moveGhost(x, y) {
    var d = drag; d.x = (x - d.sr.left) / d.k; d.y = (y - d.sr.top) / d.k;
    d.ghost.style.left = (d.x - d.ox) + 'px'; d.ghost.style.top = (d.y - d.oy) + 'px';
    $('s5-resident').classList.toggle('s5-target', overResident(d.x, d.y));
  }
  function overResident(x, y) { var el = $('s5-resident'); return x > el.offsetLeft - 30 && x < el.offsetLeft + el.offsetWidth + 30 && y > el.offsetTop - 30 && y < el.offsetTop + el.offsetHeight + 30; }
  function onMove(e) { if (drag && e.pointerId === drag.id) moveGhost(e.clientX, e.clientY); }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    var d = drag; drag = null; $('s5-resident').classList.remove('s5-target');
    if (overResident(d.x, d.y)) { d.ghost.remove(); submit(d.c); }
    else { d.ghost.remove(); d.c.classList.remove('s5-lifted'); } // 沒拖到居民身上：圖片回到原位，不算作答
  }
  // 遙控器 / 鍵盤：選圖片後按 OK（Enter）＝交給居民
  function onKey(e) {
    if (!isOpen) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopPropagation(); if ($('s5-play').classList.contains('s5-on')) showMap(); else close(); return; }
    var t = document.activeElement;
    if ((k === 'Enter' || k === ' ') && t && t.classList && t.classList.contains('s5-card')) { e.preventDefault(); e.stopPropagation(); if (S && !S.busy) submit(t); return; }
    if (/Arrow/.test(k)) {
      var scope = $('s5-play').classList.contains('s5-on') ? $('s5-cards') : $('s5-nodes');
      var list = Array.prototype.slice.call(scope.querySelectorAll('button'));
      var i = list.indexOf(t); e.preventDefault(); e.stopPropagation();
      var n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
      if (n) n.focus();
    }
  }

  /* ---------- 作答（每題只算一次有效提交，作答中鎖住） ---------- */
  function submit(c) {
    if (!S || S.busy) return;
    S.busy = true; S.tries++;
    var ok = c.getAttribute('data-key') === S.l.key;
    SH().Stats.answer(S.l.key, ok, 'stage5');
    if (ok) right(c); else wrong(c);
  }
  function right(c) {
    var sh = SH(), me = S, a = A();
    c.classList.add('s5-given');
    sh.sfx('ok');
    $('s5-bubble').innerHTML = '<img src="' + wordImg(S.l.key) + '" alt="">';
    $('s5-resident').className = 's5-happy';
    floatText('Thank you!', $('s5-resident'));
    sh.wait(1100).then(function () {
      if (me !== S) throw 0;
      // 夥伴發動攻擊，擊退在旁搗亂的怪獸
      $('s5-hero').className = 's5-attack'; a.attack();
      return sh.wait(450);
    }).then(function () {
      if (me !== S) throw 0;
      sh.sfx('hit'); $('s5-foe').className = 's5-hit'; $('s5-foefill').style.width = '0%';
      return sh.wait(700);
    }).then(function () {
      if (me !== S) throw 0;
      $('s5-foe').className = 's5-down'; $('s5-hero').className = '';
      sh.Stats.endRound(roundResult());
      var first = !Prog.isCleared(S.l.n);
      Prog.clear(S.l.n);
      S.done = true; S.unlocked = first && S.l.n < 7 ? S.l.n + 1 : null;
      var rw = reward();
      sh.sfx('win');
      return sh.wait(600).then(function () { if (me === S) result(rw); });
    }).catch(function () {});
  }
  function roundResult() { var r = {}; r[S.l.key] = S.wrongs === 0 ? 'first' : 'retry'; return r; }
  // 原遊戲勝利獎勵（與第四階段相同數值）
  function reward() {
    var a = A(), v = a.get(), ball = (v.wins + 1) % 2 === 0;
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw.sky = (zw.sky || 0) + 1;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 15;
    a.set(Object.assign({}, v, { zoneWins: zw, wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: mons }));
    var items = [{ kind: 'coin', n: 30 }]; if (ball) items.push({ kind: 'ball', n: 1 }); items.push({ kind: 'food', n: 1 }, { kind: 'xp', n: 15 });
    a.reward(items, '完成居民委託！獲得獎勵');
    $('s5-gold').textContent = a.get().gold;
    return items;
  }
  function wrong(c) {
    var sh = SH(), me = S, l = S.l;
    S.wrongs++;
    c.classList.add('s5-no');
    sh.sfx('bad');
    $('s5-resident').className = 's5-wait'; $('s5-bubble').textContent = '…?';
    // 夥伴受傷（普通題 −10）
    var hit = sh.HP.damage(STAGE, sh.HP.damageTable.normal);
    $('s5-hero').className = 's5-hurt'; floatText('-' + hit.dealt, $('s5-hero'), true); updateHp();
    if (hit.revived) toast('✨ 復活石發光了！夥伴恢復了精神！');
    showAnswer(l);
    sayAnswer(l).then(function () { return sh.wait(1600); }).then(function () {
      if (me !== S) return;
      if (hit.hp <= 0) return rest();
      hideAnswer(); $('s5-hero').className = '';
      $('s5-resident').className = 's5-asking'; $('s5-bubble').textContent = '?';
      deal(); S.busy = false; say(); // 重新挑戰：圖片重新隨機排列
    });
  }
  function showAnswer(l) {
    var el = $('s5-answer');
    el.innerHTML = '<div class="s5-ans-t">正確答案是</div><img src="' + wordImg(l.key) + '" alt=""><div class="s5-ans-en">' + l.word + '</div><div class="s5-ans-zh">' + l.zh + '</div>';
    el.className = 's5-show';
  }
  function hideAnswer() { $('s5-answer').className = ''; }
  function floatText(t, el, bad) {
    var f = document.createElement('div'); f.className = 's5-float' + (bad ? ' s5-bad' : ''); f.textContent = t;
    f.style.left = (el.offsetLeft + el.offsetWidth / 2 - 120) + 'px'; f.style.top = (el.offsetTop + 10) + 'px';
    $('s5-fx').appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }

  /* ---------- 語音：Lauren（句子音檔尚未製作，找不到時安靜，不使用瀏覽器語音） ---------- */
  var voiceMissing = {};
  function say() {
    if (!S) return Promise.resolve();
    var src = S.l.audio;
    var btn = $('s5-say');
    if (voiceMissing[src]) { btn.classList.add('s5-mute'); return Promise.resolve(false); }
    return SH().Voice.play(src).then(function (ok) { if (SH().Voice.failed[src] === 'missing') { voiceMissing[src] = 1; btn.classList.add('s5-mute'); } return ok; });
  }
  // 答錯：再播一次正確的完整句子（Lauren；不加入其他句型）
  function sayAnswer(l) { return say(); }
  function stopVoice() { var s = SH(); if (s) s.Voice.stop(); }

  /* ---------- 結果（可丟衝擊球捕捉怪獸） ---------- */
  function result(items) {
    var a = A(), v = a.get(), box = $('s5-result');
    var canCatch = S.foe !== 'magicdragon';
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">委託完成！</div>' +
      '<img class="s5-r-res" src="' + resident(S.l).img + '" alt="">' +
      '<div class="s5-r-t">' + resident(S.l).name + '：Thank you!</div>' +
      '<div class="s5-r-word"><img src="' + wordImg(S.l.key) + '" alt="">' + S.l.word + ' <small>' + S.l.zh + '</small></div>' +
      '<div class="s5-r-note">金幣 +30　怪獸食物 +1　經驗值 +15' + (items.length === 4 ? '　衝擊球 +1' : '') + '</div>' +
      '<div class="s5-r-msg" id="s5-r-msg">' + (S.unlocked ? '🔓 第 ' + S.unlocked + ' 關開通了！' : S.l.n === 7 ? '🎉 天空之島第一區域全部完成！' : '') + '</div>' +
      '<div class="s5-row"><button class="s5-btn s5-sub" id="s5-r-map" type="button">回地圖</button>' +
      (canCatch ? '<button class="s5-btn s5-ball" id="s5-r-ball" type="button"' + (v.balls > 0 ? '' : ' disabled') + '>丟衝擊球捕捉 ' + a.kt[S.foe].n + '（剩 ' + v.balls + ' 顆）</button>' : '') +
      (S.l.n < 7 ? '<button class="s5-btn s5-go" id="s5-r-next" type="button">下一關</button>' : '') + '</div></div>';
    box.className = 's5-overlay s5-show';
    $('s5-r-map').addEventListener('click', function () { tap(); showMap(); });
    var nb = $('s5-r-next'); if (nb) nb.addEventListener('click', function () { tap(); begin(LEVELS[S.l.n]); });
    var bb = $('s5-r-ball'); if (bb) bb.addEventListener('click', throwBall);
    setTimeout(function () { try { (bb && !bb.disabled ? bb : nb || $('s5-r-map')).focus(); } catch (e) {} }, 60);
  }
  // 與原遊戲 / 第四階段相同：戰勝後捕捉必定成功、消耗 1 顆衝擊球、可重複捕捉
  function throwBall() {
    var a = A(), v = a.get();
    if (!S || S.caught || v.balls <= 0) return;
    var foe = S.foe, first = v.mons[foe] == null;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; if (first) mons[foe] = 0;
    var seen = {}; for (var k in v.seen) seen[k] = v.seen[k]; seen[foe] = 1;
    a.set(Object.assign({}, v, { balls: v.balls - 1, mons: mons, seen: seen }));
    S.caught = true;
    var n = window.__braveCatch ? (window.__braveCatch(foe), (window.BraveStage4 && window.BraveStage4.catchCount(foe)) || 1) : 1;
    SH().sfx('catch');
    $('s5-r-ball').remove();
    $('s5-r-msg').textContent = (first ? '🎉 ' + a.kt[foe].n + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + a.kt[foe].n + '！') + '　目前 ×' + n;
  }
  // HP 歸零：夥伴回治療中心休息 → 本區未完成進度歸零、HP 補滿、從第 1 關重來（學習紀錄保留）
  function rest() {
    var a = A(), s = a.get(), H = SH().HP;
    hideAnswer();
    SH().Stats.endRound(roundResult());
    var reset = Prog.resetUnfinished(); H.restart(STAGE);
    var box = $('s5-result');
    box.innerHTML = '<div class="s5-card-big s5-rest"><div class="s5-sign">🏥 天空治療中心</div>' +
      '<div class="s5-bed"><img src="' + img('/game/' + s.lead + '.png') + '" alt=""><span class="s5-zz">Z z z</span><div class="s5-blanket"></div></div>' +
      '<div class="s5-r-t">' + a.kt[s.lead].n + ' 累了，回治療中心休息一下</div>' +
      '<div class="s5-r-note">這一關答錯 ' + S.wrongs + ' 次（學過的單字都有記下來喔！）</div>' +
      '<div class="s5-r-note">' + (reset ? '休息好了，從天空之島第 1 關重新出發！' : '') + '體力已經補滿 ❤ 100</div>' +
      '<div class="s5-row"><button class="s5-btn s5-go" id="s5-rest-go" type="button">休息好了，重新出發！</button></div></div>';
    box.className = 's5-overlay s5-show';
    $('s5-rest-go').addEventListener('click', function () { tap(); showMap(); });
    setTimeout(function () { try { $('s5-rest-go').focus(); } catch (e) {} }, 60);
  }

  function open() {
    var a = A(); if (!a || !a.get() || !SH()) return;
    if (!worldOpen()) { SH().sfx('bad'); toast('先完成第四階段（冰霜山谷）的高級關卡，才能前往天空之島喔！'); return; }
    build(); isOpen = true; root.classList.add('s5-open'); fit(); showMap();
  }
  function close() { stopVoice(); S = null; isOpen = false; if (root) root.classList.remove('s5-open'); }

  window.BraveSky = { open: open, close: close, isLocked: isLocked, levels: LEVELS, _state: function () { return S; }, _prog: Prog, _submit: function (key) { var c = document.querySelector('#s5-cards .s5-card[data-key="' + key + '"]'); if (c) submit(c); return !!c; } };

  // 直接網址：…/#sky
  function route() {
    if (!/^#sky$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(open, 300); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
