/* 勇者大冒險 天空之島第四層「星空雲海」（測試版）
 * 2026-12-29 起：第四層 9 關（沒有魔王）；第五層 9 關，混合前面玩過的遊戲。以下是原本的說明（魔王當時在第 7 關）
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
  var STAGE = 8;
  var DMG = 50;            // 每答對一題，夥伴攻擊 50
  var FOE_HIT = 10;        // 答錯，怪獸反擊 10（與前幾層相同）
  var BOSS_HIT = 15;       // 答錯，天空龍反擊 15
  var CRYSTALS = ['blue', 'purple', 'green', 'orange'];
  var BOSS = { id: 'sky_dragon', name: '天空龍', img: DIR + 'sky_dragon.webp' };

  // 使用者 2026-12-29：第四層換成 9 關的新地圖，新增第五層；大魔王統一在每個世界第五層的第 9 關，打贏才能進下一個世界。新增第五層（9 關，混合前面玩過的遊戲）。兩層共用這個檔案
  var LAYER = 4, CN = { 4: '第四層', 5: '第五層' };
  // 前 4 關多 1 題、後面多 2 題的規則已經算進去
  var L4 = [250, 250, 300, 300, 450, 450, 500, 500, 550].map(function (hp, i) { return { n: i + 1, hp: hp, boss: false }; });
  // 第五層：每關兩種遊戲輪流，魔王五種輪流。q＝題數，血量＝這幾題的傷害加起來
  var HIT = { drop: 100, flip: 150, cannon: 100, bridge: 150, neck: 150, run: 100 };
  var L5 = [['drop', 'flip'], ['flip', 'cannon'], ['neck', 'flip'], ['bridge', 'drop'], ['cannon', 'run'], ['flip', 'bridge'], ['run', 'drop'], ['cannon', 'neck'], ['drop', 'flip', 'cannon', 'bridge', 'run']].map(function (m, i) {
    var q = i < 4 ? 4 : i < 8 ? 6 : 9, hp = 0; for (var k = 0; k < q; k++) hp += HIT[m[k % m.length]]; return { n: i + 1, hp: hp, q: q, modes: m, boss: i === 8 };
  });
  var LEVELS = L4;
  L4.forEach(function (l) { l.hits = Math.ceil(l.hp / DMG); });
  // 關卡在地圖上的位置（1600×900，在數字的正上方；兩層的島一樣）
  var NODES = [[219, 238], [215, 540], [490, 728], [546, 298], [705, 490], [887, 693], [923, 264], [1096, 461], [1342, 728]];
  // 三個寶箱的禮物（打倒天空龍後抽一個）
  var PRIZES = [
    { id: 'gold_balls', gold: 200, balls: 3, potions: 0, text: '200 金幣 ＋ 3 顆衝擊球' },
    { id: 'potions_balls', gold: 0, balls: 3, potions: 5, text: '5 瓶紅色藥水 ＋ 3 顆衝擊球' },
    { id: 'gold1000', gold: 1000, balls: 0, potions: 0, text: '1000 金幣' }
  ];

  function pkey(L) { return 'bpmf-sky' + (L || LAYER) + '-v1'; }
  var Prog = {
    load: function (L) {
      L = L || LAYER; var d = null; try { d = JSON.parse(localStorage.getItem(pkey(L)) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') return { v: 2, cleared: {} };
      // 舊存檔（7 關）：第 7 關打倒過天空龍的，宇宙世界維持開放（old）；原本的紀錄都不動
      if (L === 4 && d.v !== 2) { d.v = 2; if (d.cleared[7]) d.old = true; Prog.save(d, 4); }
      return d;
    },
    save: function (d, L) { try { localStorage.setItem(pkey(L), JSON.stringify(d)); } catch (e) {} },
    clear: function (n) { var d = Prog.load(); d.cleared[n] = true; Prog.save(d); },
    isCleared: function (n) { return !!Prog.load().cleared[n]; },
    allDone: function (L) { var d = Prog.load(L); return L4.every(function (l) { return d.cleared[l.n]; }); },
    drawn: function () { return Prog.load().draw || null; },
    setDraw: function (p) { var d = Prog.load(); d.draw = { prize: p, at: Date.now() }; Prog.save(d); }
  };
  // 測試網址把第五層的圖併在 gift.js（檔案數上限）
  function pic(n) { var p = DIR + 'sky' + LAYER + n + '.webp'; return window.BRAVE_ART && window.BRAVE_ART[p] || p; }
  function open4() { var k = window.BraveSky3; return !!(k && k._prog && k._prog.allDone()) || !!window.BRAVE_PREVIEW_ROUTE || /^#sky4$/i.test(location.hash); }
  function layerOpen(L) { return L === 5 ? Prog.allDone(4) || !!window.BRAVE_PREVIEW_ROUTE : open4(); }
  function worldOpen() { return layerOpen(LAYER); }
  function spaceOpen() { return !!Prog.load(4).old || Prog.allDone(5); }
  function isLocked(n) { if (!worldOpen()) return true; return n > 1 && !Prog.isCleared(n - 1); }

  function $(id) { return document.getElementById(id); }
  function img(p) { return SH().img(p); }
  function toast(t) { var a = A(); if (a) a.toast(t); }
  function tap() { var s = SH(); if (s) { s.sfxUnlock(); s.sfx('tap'); } }
  function wait(ms) { return SH().wait(ms); }

  /* ---------- 畫面 ---------- */
  var root, stage, S = null, isOpen = false;
  var DOCK = [['設定', '/assets/ui/buttons/07_settings.png'], ['背包', '/assets/ui/buttons/08_backpack.png'],
    ['夥伴', '/assets/ui/buttons/09_companion.png'], ['商店', '/assets/ui/buttons/10_shop.png']];
  // 地圖寶箱放的位置在 skychest.js（第 4 層）
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 's8';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '天空之島');
    root.innerHTML =
      '<div id="s8-stage">' +
        '<div id="s8-map" class="s5-screen">' +
          '<img class="s5-bg" id="s8-bg" alt="">' +
          '<button class="s8-back1" id="s8-back1" type="button" >⬅ 第三層</button>' +
          '<div class="s8-mapdragon" aria-hidden="true"><img src="' + BOSS.img + '" alt=""></div>' +
          '<button class="s8-next" id="s8-next" type="button" ><span>未開放</span></button>' +
          '<div id="s8-nodes"></div>' +
          '<div class="s8-tip" id="s8-tip"></div>' +
          '<div class="s5-dock" role="toolbar" aria-label="功能列">' + DOCK.map(function (d) {
            return '<button class="s5-dock-btn" type="button" data-label="' + d[0] + '" aria-label="' + d[0] + '"><img src="' + img(d[1]) + '" alt=""></button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="s8-intro" aria-live="polite"><img src="' + BOSS.img + '" alt=""><div class="s8-bubble">我是天空龍！<br>來搶我的爆米花！</div><button class="s8-skip" id="s8-skip" type="button">開始戰鬥 ⚔️</button></div>' +
        '<div id="s8-result" class="s5-overlay"></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s8-stage');
    $('s8-back1').addEventListener('click', function () { tap(); if (LAYER === 5) return go(4); close(); if (window.BraveSky3) window.BraveSky3.open(); });
    $('s8-next').addEventListener('click', function () { tap(); if (LAYER === 4 && layerOpen(5)) return go(5); toast(LAYER === 5 && spaceOpen() ? '宇宙世界還在準備中，敬請期待！' : '先完成' + CN[LAYER] + '的九個關卡，才能進入' + (LAYER === 4 ? '第五層' : '宇宙世界') + '喔！'); });
    $('s8-skip').addEventListener('click', function () { if (S && S.introDone) S.introDone(); });
    [].forEach.call(root.querySelectorAll('.s5-dock-btn'), function (b) { b.addEventListener('click', function () { dock(b.getAttribute('data-label')); }); });
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey, true);
  }
  function fit() { if (!stage) return; stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  function screen(id) { ['s8-map'].forEach(function (x) { $(x).classList.toggle('s5-on', x === id); }); $('s8-result').className = 's5-overlay'; $('s8-intro').className = ''; }

  /* ---------- 地圖 ---------- */
  function go(L) { LAYER = L; LEVELS = L === 5 ? L5 : L4; showMap(); }
  function showMap() {
    stop(); S = null; screen('s8-map'); $('s8-bg').src = pic('-map'); root.classList.toggle('s8-l4', LAYER === 4); $('s8-back1').textContent = LAYER === 5 ? '⬅ 第四層' : '⬅ 第三層';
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
        if (lock) { SH().sfx('bad'); toast(worldOpen() ? '先完成第 ' + (l.n - 1) + ' 關，才能挑戰第 ' + l.n + ' 關喔！' : '先完成天空之島' + (LAYER === 5 ? '第四層，第五層' : '第三層，第四層') + '才會開放喔！'); return; }
        tap(); gated(l);
      });
      box.appendChild(b);
    });
    if (window.BraveSkyChest) window.BraveSkyChest.render(box, LAYER); // 地圖寶箱
    var n = LEVELS.filter(function (l) { return Prog.isCleared(l.n); }).length;
    $('s8-tip').textContent = CN[LAYER] + '進度 ' + n + ' / 9';
    var on = LAYER === 4 ? layerOpen(5) : spaceOpen() && !!window.BraveMole; $('s8-next').classList.toggle('s8-show', on); $('s8-next').firstChild.textContent = on ? (LAYER === 4 ? '第五層 ➜' : '出發！') : '未開放'; $('s8-next').setAttribute('aria-label', LAYER === 4 ? '前往第五層' : '前往宇宙世界');
    var cur = box.querySelector('.s8-open') || box.querySelector('.s8-node');
    setTimeout(function () { try { cur.focus(); } catch (e) {} }, 60);
  }

  /* ---------- 關卡 ---------- */
  // 進入關卡前先看一張單字魔法卡（隨機輪替；看完按 Go 才開始）
  function gated(l) { if (window.BraveHunger && window.BraveHunger.block(function () { gated(l); })) return; // 夥伴餓了先餵飽
    var wc = window.BraveWordCard; if (wc && wc.gate) wc.gate(function () { begin(l); }); else begin(l); }
  // 關卡戰鬥：整個戰鬥型態與介面沿用森林第四階段（BraveStage4.battle），背景用第四層地圖並刷淡
  function begin(l) { if (window.BraveHunger && window.BraveHunger.block(function () { begin(l); })) return; // 夥伴餓了先餵飽
    var a = A(), H = SH().HP;
    if (H.get(STAGE).hp <= 0) H.restart(STAGE);
    var foe = l.boss ? BOSS.id : LAYER === 5 ? window.BraveSky.foeFor(5, 2) : window.BraveSky.foeFor(4, l.n); // 第四層單數關是本層新怪獸、雙數關舊怪獸；第五層從天空之島 1～4 層的怪獸隨機
    S = { l: l, boss: !!l.boss, foe: foe };
    var me = S;
    if (S.boss) bossIntro().then(function () { if (me === S) fight(l); });
    else fight(l);
  }
  function volcano() { return !!(window.BraveDino && window.BraveDino.battle); }
  function fight(l) {
    var me = S, a = A();
    // 有火山大砲就用火山大砲（BraveDino.battle），沒有就用原本的射氣球；兩邊的設定完全相同
    (volcano() ? window.BraveDino : window.BraveStage4).battle({
      how: l.n === 1,
      stage: STAGE, foe: S.foe, src: 'stage8', zone: 'sky4',
      foeImg: S.boss ? BOSS.img : null, foeName: S.boss ? '👑 大魔王 ' + BOSS.name : null, foeType: S.boss ? '魔王' : null,
      foeHp: l.hp, questions: Math.ceil(l.hp / DMG), bg: pic('-battle'), modes: l.modes, // 預先刷淡＋壓暗的背景圖；modes＝第五層輪流的遊戲
      label: CN[LAYER] + (S.boss ? '・魔王關' : ' 第 ' + l.n + ' 關'),
      hit: S.boss ? BOSS_HIT : FOE_HIT, noCatch: !!S.boss && !(window.BraveGear && window.BraveGear.sword()), // 有寶劍可以收服魔王
      crystals: S.boss ? CRYSTALS.map(function (c) { return 'stage8/img/crystal_' + c + '.webp'; }) : null,
      againLabel: l.n < 9 ? (L5[l.n].boss && LAYER === 5 ? '挑戰魔王 👑' : '下一關 ➜') : '再挑戰一次',
      onWin: function (st, show) {
        S.results = st.results;
        var first = !Prog.isCleared(l.n);
        Prog.clear(l.n);
        var unlocked = first && l.n < 9 ? l.n + 1 : null;
        var info = { msg: unlocked ? '🔓 ' + CN[LAYER] + '第 ' + unlocked + ' 關開通了！' : l.n === 9 && Prog.allDone() ? '🎉 天空之島' + CN[LAYER] + '全部完成！' : '' };
        if (!(l.boss && !Prog.drawn())) return info;
        // 第一次打倒天空龍：三個寶箱抽一個
        show(false); open2();
        return chestDraw().then(function (p) { $('s8-result').className = 's5-overlay'; show(true); info.note = '🎁 寶箱禮物：' + p.text; return info; });
      },
      onAgain: function () { if (l.n < 9) gated(LEVELS[l.n]); else gated(l); },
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
  // 原遊戲的獎勵彈窗（太棒了）若還開著會蓋住畫面，自動關閉
  function dismissReward() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!(root && root.contains(bs[i])) && /太棒了/.test(bs[i].textContent)) { try { bs[i].click(); } catch (e) {} }
  }

  /* ---------- 打倒天空龍：三個寶箱抽一個（第一次打倒時） ---------- */
  var chestTok = null;
  function chestDraw() {
    var me = S;
    return chestIn($('s8-result'), BOSS.name, function (p) { Prog.setDraw(p.id); }, function () { return me === S; }, function (prizes) { S.drawPrizes = prizes; })
      .then(function (p) { if (me === S) S.prizeText = p.text; return p; });
  }
  // 三個寶箱抽一個（天空龍、森林龍共用）：box 放寶箱畫面，onGive 記錄已抽過
  function chestIn(box, name, onGive, alive, onPrizes) {
    dismissReward();
    var tok = {}; chestTok = tok;
    alive = alive || function () { return true; };
    var live = function () { return chestTok === tok && alive(); };
    var me = S, prizes = SH().shuffle(PRIZES.slice()), done;
    var out = new Promise(function (r) { done = r; });
    if (onPrizes) onPrizes(prizes);
    box.innerHTML = '<div class="s5-card-big s8-draw"><div class="s5-ribbon">🎁 來抽寶箱！</div>' +
      '<div class="s5-r-t">打倒' + name + '了！選一個寶箱打開吧！</div>' +
      '<div class="s8-chests">' + prizes.map(function (p, i) {
        return '<button class="s8-chest" type="button" data-i="' + i + '" aria-label="寶箱 ' + (i + 1) + '"><img src="' + img('/assets/ui/treasure/11_treasure_chest.png') + '" alt=""><span class="s8-ch-n">' + (i + 1) + '</span><span class="s8-ch-p"></span></button>';
      }).join('') + '</div>' +
      '<div class="s5-r-msg"></div>' +
      '<div class="s5-row"></div></div>';
    box.className = 's5-overlay s5-show';
    var picked = false;
    [].forEach.call(box.querySelectorAll('.s8-chest'), function (b) {
      b.addEventListener('click', function () {
        if (picked || !live()) return; picked = true; SH().sfxUnlock();
        var i = +b.getAttribute('data-i'), p = prizes[i];
        givePrize(p); if (onGive) onGive(p);
        b.classList.add('s8-opening'); SH().sfx('coin');
        setTimeout(function () {
          b.classList.remove('s8-opening'); b.classList.add('s8-picked');
          b.querySelector('.s8-ch-p').textContent = p.text;
          box.querySelector('.s5-r-msg').textContent = '🎉 抽到了：' + p.text + '！';
          SH().sfx('win');
        }, 700);
        // 跟地圖寶箱一樣，彈出「打開寶箱！」視窗，用圖示清楚列出拿到什麼；按「太棒了！」後再看其他寶箱
        wait(1300).then(function () { return live() ? prizePopup(p) : null; }).then(function () {
          if (!live()) return;
          [].forEach.call(box.querySelectorAll('.s8-chest'), function (o, j) { if (o !== b) { o.classList.add('s8-other'); o.querySelector('.s8-ch-p').textContent = prizes[j].text; } });
          var row = box.querySelector('.s5-row');
          row.innerHTML = '<button class="s5-btn s5-go s8-draw-ok" id="s8-draw-ok" type="button">太好了！</button>';
          var ok = row.querySelector('.s8-draw-ok');
          ok.addEventListener('click', function () { tap(); done(p); });
          try { ok.focus(); } catch (e) {}
        });
      });
    });
    setTimeout(function () { try { box.querySelector('.s8-chest').focus(); } catch (e) {} }, 60);
    // 語音（中英文）：來抽寶箱！ Pick a treasure chest!
    var V = SH().Voice;
    V.play(AUD + 'pick_chest_zh.mp3').then(function () { if (live() && !picked) return V.play(AUD + 'pick_chest_en.mp3'); }).catch(function () {});
    return out;
  }
  var COIN_SVG = '<svg width="72" height="72" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="s8rc" cx=".35" cy=".3" r=".8"><stop stop-color="#fff3a8"/><stop offset=".6" stop-color="#ffc928"/><stop offset="1" stop-color="#d98a00"/></radialGradient></defs>' +
    '<circle cx="32" cy="32" r="28" fill="url(#s8rc)" stroke="#a86400" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="#e8a317" stroke-width="3"/>' +
    '<path d="M32 17l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L32 40.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="#fff6c2" stroke="#d98a00" stroke-width="1.5"/></svg>';
  function prizeRows(p) {
    var rows = [];
    function icon(src) { return '<img src="' + src + '" width="72" height="72" alt="" style="object-fit:contain">'; }
    if (p.gold) rows.push([COIN_SVG, p.gold, '金幣']);
    if (p.potions) rows.push([icon('stage4/img/potion_red.webp'), p.potions, '紅色藥水']);
    if (p.balls) rows.push([icon(img('/game/ball-shock.png')), p.balls, '衝擊球']);
    return rows;
  }
  function prizePopup(p) {
    return new Promise(function (res) {
      var ov = document.createElement('div');
      ov.className = 'reward-overlay s8-prize'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '打開寶箱！');
      ov.innerHTML = '<div class="reward-card"><div class="reward-title">打開寶箱！</div>' +
        prizeRows(p).map(function (r) { return '<div class="reward-row">' + r[0] + '<span class="reward-text"><b>+' + r[1] + '</b> ' + r[2] + '</span></div>'; }).join('') +
        '<button type="button" class="reward-btn">太棒了！</button></div>';
      document.body.appendChild(ov);
      var closed = false;
      function close() { if (closed) return; closed = true; tap(); ov.remove(); res(); }
      ov.querySelector('.reward-btn').addEventListener('click', close);
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      setTimeout(function () { try { ov.querySelector('.reward-btn').focus(); } catch (e) {} }, 60);
    });
  }
  function givePrize(p) {
    var a = A(), v = a.get();
    a.set(Object.assign({}, v, { gold: v.gold + p.gold, balls: v.balls + p.balls }));
    if (p.potions && SH().HP && SH().HP.addItem) SH().HP.addItem('potion_red', p.potions);
    else if (p.potions && window.BraveHP) window.BraveHP.addItem('potion_red', p.potions);
  }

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
    if (window.BraveDino && window.BraveDino.isExt && window.BraveDino.isExt() && !$('s8-result').classList.contains('s5-show')) return; // 火山大砲自己處理按鍵
    if (window.BraveSky.popupKey(e)) return; // 寶箱獎勵視窗開著：按鍵只作用在「太棒了！」按鈕
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) {
      e.preventDefault(); e.stopPropagation();
      if ($('s8-intro').classList.contains('s8-show')) return;
      if ($('s8-result').classList.contains('s5-show') && $('s8-result').querySelector('.s8-draw')) return; // 抽寶箱時不能跳過
      close(); return;
    }
    if (!/Arrow/.test(k)) return;
    e.preventDefault(); e.stopPropagation();
    var t = document.activeElement, list;
    if ($('s8-result').classList.contains('s5-show')) list = [].slice.call($('s8-result').querySelectorAll('button'));
    else list = window.BraveSky.mapButtons($('s8-map'), $('s8-nodes'));
    if (!list.length) return;
    var i = list.indexOf(t);
    var n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
    try { n.focus(); } catch (er) {}
  }

  function open(L) {
    var a = A(); if (!a || !a.get() || !SH()) return; L = L === 4 || L === 5 ? L : LAYER;
    if (!layerOpen(L)) { SH().sfx('bad'); toast(L === 5 ? '先完成天空之島第四層的九個關卡，第五層才會開放喔！' : '先完成天空之島第三層的七個關卡，第四層才會開放喔！'); return; }
    ['BraveSky', 'BraveSky2', 'BraveSky3'].forEach(function (k) { if (window[k] && window[k].close) window[k].close(); });
    build(); isOpen = true; document.documentElement.classList.add('brave-overlay'); root.classList.add('s8-open'); fit(); go(L);
  }
  function close() { stop(); S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay'); if (root) root.classList.remove('s8-open'); }

  window.BraveSky4 = { open: open, close: close, levels: L4, levels5: L5, layer: function () { return LAYER; }, layerOpen: layerOpen, spaceOpen: spaceOpen, isOpen: function () { return isOpen; }, prizes: PRIZES, _prizePopup: function (p) { return prizePopup(p); }, chestIn: function (box, name, onGive) { return chestIn(box, name, onGive); }, allDone: function () { return Prog.allDone(4); }, _state: function () { return S; }, _prog: Prog,
    _begin: function (n) { begin(LEVELS[n - 1]); },
    // 測試用：在戰鬥畫面點對／錯的氣球（水晶）
    _answer: function (right) { var st = window.BraveStage4._debug.state(); if (!st || st.busy) return false; var key = st.qs[st.q].key;
      var b = [].filter.call(document.querySelectorAll('#s4-choices .s4-balloon'), function (x) { return !x.classList.contains('s4-gone') && !x.classList.contains('s4-wrong') && ((x.getAttribute('data-key') === key) === !!right); })[0];
      if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; } };

  function route() {
    if (!/^#sky4$/i.test(location.hash) && window.BRAVE_PREVIEW_ROUTE !== 'sky4') return;
    var n = 0;
    (function go() { var a = A(); if (a && a.get() && SH() && document.querySelector('.game-root')) { a.toMap(); setTimeout(function () { open(4); }, 400); return; } if (++n < 300) setTimeout(go, 100); })();
  }
  route(); window.addEventListener('hashchange', route);
})();
