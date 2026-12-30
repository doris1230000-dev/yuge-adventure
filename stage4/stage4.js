// 全螢幕關卡開著時，遊戲原本的提示訊息在被藏起來的地圖裡（看不到）→ 改由這裡顯示在最上層；其他時候用原本的
(function () {
  var el = null, t = 0;
  window.__braveToast = function (x) {
    if (!document.documentElement.classList.contains('brave-overlay') || !document.body) return false;
    if (!el) { el = document.createElement('div'); el.id = 'brave-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = x; el.className = ''; void el.offsetWidth; el.className = 'on'; clearTimeout(t); t = setTimeout(function () { el.className = ''; }, 2600);
    return true;
  };
})();
/* =========================================================
 * 勇者大冒險 第四階段：氣球尋物挑戰（整合版）
 * - 題目：直接讀取原遊戲英文第 1～3 階段題庫（window.__braveApi.banks），不另建題庫
 * - 夥伴 / 敵人：原遊戲怪獸資料 kt、地區怪獸池 hg、原圖 /game/<id>.png
 * - 數值：原公式 Kt / k2 / gg / Vc / pg；獎勵：原 qg 野生戰勝利規則；捕捉：原 rd 規則
 * - 存檔：原正式存檔 bpmf-hero-v2（透過原本的 Bt 寫入）
 * - 個人化錯題紀錄：新 key bpmf-wordstats-v1（獨立、可版本升級，不動原存檔結構）
 * 為了相容較舊的電視瀏覽器：不使用 async/await、?.、??。
 * ========================================================= */
(function () {
  'use strict';

  var AUDIO_DIR = 'audio/lauren/';
  var WORD_DIR = 'audio/english/words/'; // 原遊戲的單字發音
  var LS_KEY = 'bpmf-wordstats-v1';
  var STATS_VERSION = 1;
  var ROUND_LEN = 5;
  var MASTER_STREAK = 3; // 連續 3 個不同回合第一次就答對 → 降低出現頻率
  var TIERS = {
    '初級': { name: '初級', n: 4, zone: 'dawn', speed: 42 },
    '中級': { name: '中級', n: 6, zone: 'creek', speed: 48 },
    '進階': { name: '進階', n: 8, zone: 'castle', speed: 52 },
    '高級': { name: '高級', n: 0, zone: 'frost', speed: 56 }, // n：9～12 隨機
    '森林': { name: '森林龍', n: 0, zone: 'dawn', speed: 56 } // 魔王關：森林龍（題型同高級，血量較多、題數較多）
  };
  // 森林龍（去天空之島之前的魔王關）：打敗後三個寶箱抽一個（同天空龍寶箱），再解鎖天空之島
  var DRAGON = { id: 'forest_dragon', n: '森林龍', t: '魔王', img: 'stage4/img/forest_dragon.webp', hp: 600, questions: 8 };
  function isDragon(id) { return id === DRAGON.id; }
  // 關卡（依序解鎖）：初級 3 關、中級 3 關、進階、高級
  var TIER_ORDER = ['初級1', '初級2', '初級3', '中級1', '中級2', '中級3', '進階', '高級', '森林龍'];
  function tierOf(l) { return String(l).slice(0, 2); }
  var EVOLVE_NEED = 5;
  var EVOLVE2_NEED = 2; // 第二次進化：擁有 2 隻第一次進化的怪獸

  /* ---------- 關卡進度：必須打贏前一關，才能挑戰下一關 ---------- */
  var PROG_KEY = 'bpmf-stage4-v1';
  var Prog = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; return d; },
    drawn: function () { return Prog.load().dragonDraw || null; },
    setDraw: function (id) { var d = Prog.load(); d.dragonDraw = { prize: id, at: Date.now() }; try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    clear: function (t) { var d = Prog.load(); d.cleared[t] = true; try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} },
    isCleared: function (t) { return !!Prog.load().cleared[t]; },
    // 戰敗：只重置「尚未完成」的本階段關卡進度（第四階段已全部完成就不重置）
    resetUnfinished: function () { var d = Prog.load(); if (d.cleared['高級']) return false; d.cleared = {}; d.restarts = (d.restarts || 0) + 1; try { localStorage.setItem(PROG_KEY, JSON.stringify(d)); } catch (e) {} return true; }
  };
  /* ---------- 重複捕捉：同種怪獸累積數量（存放在獨立 key，不改原存檔結構） ---------- */
  var CATCH_KEY = 'bpmf-catches-v1';
  var Catch = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(CATCH_KEY) || 'null'); } catch (e) {} if (!d || typeof d.counts !== 'object') d = { v: 1, counts: {} }; return d; },
    // 舊存檔：第一次使用時，把「已擁有」的怪獸各記為 1 隻（只做一次）
    seed: function () {
      var d = Catch.load(); if (d.seeded) return d;
      var A = api(), s = A && A.get(); if (!s || !s.mons) return d;
      Object.keys(s.mons).forEach(function (id) { if (!d.counts[id]) d.counts[id] = 1; });
      d.seeded = true;
      try { localStorage.setItem(CATCH_KEY, JSON.stringify(d)); } catch (e) {}
      return d;
    },
    count: function (id) { return Catch.load().counts[id] || 0; },
    add: function (id) {
      var d = Catch.load();
      d.counts[id] = (d.counts[id] || 0) + 1;
      try { localStorage.setItem(CATCH_KEY, JSON.stringify(d)); } catch (e) {}
      return d.counts[id];
    },
    canEvolve: function (id) { return Catch.count(id) >= EVOLVE_NEED; }
  };
  /* ---------- 進化：同一種怪獸收服滿 5 隻 → 夥伴畫面按「進化」→ 變成新怪獸（5 隻合成 1 隻） ---------- */
  var EVO_BASES = ['fox', 'turtle', 'rabbit', 'mouse', 'rock', 'bird', 'dino', 'cyclops', 'jelly', 'fireimp', 'rockgiant', 'frostghost', 'bee', 'octopus', 'icepenguin', 'horndino', 'amber_beetle', 'crescent_otter', 'windbell_lizard', 'lava_pangolin', 'stardust_crab', 'moss_sloth', 'thunder_drum', 'crystal_snail', 'dune_fennec', 'coral_deer', 'magnetic_mole', 'frost_ram', 'mist_bat', 'molten_salamander', 'vine_spider'];
  window.BraveEvolve = {
    need: EVOLVE_NEED,
    bases: EVO_BASES,
    need2: EVOLVE2_NEED,
    // 第一次進化：基本型 → _evo（收服 5 隻）；第二次進化：_evo → _evo2（擁有 2 隻第一次進化）
    next: function (id) { var A = api(); if (!A) return null; if (EVO_BASES.indexOf(id) >= 0 && A.kt[id + '_evo']) return id + '_evo'; if (/_evo$/.test(id) && EVO_BASES.indexOf(id.slice(0, -4)) >= 0 && A.kt[id + '2']) return id + '2'; return null; },
    needOf: function (id) { return /_evo$/.test(id) ? EVOLVE2_NEED : EVOLVE_NEED; },
    ready: function (id) { return !!window.BraveEvolve.next(id); },
    // 第一次進化的怪獸：已經擁有就至少算 1 隻（舊存檔可能沒有數量紀錄）
    have: function (id) { var n = Catch.count(id), A = api(); if (/_evo$/.test(id) && n < 1 && A && A.get().mons && A.get().mons[id] != null) n = 1; return n; },
    can: function (id) { return window.BraveEvolve.ready(id) && window.BraveEvolve.have(id) >= window.BraveEvolve.needOf(id); },
    // 夥伴畫面：滿 5 隻顯示「進化」按鈕，未滿顯示進度（由修補後的原夥伴畫面呼叫）
    btn: function (id, jsx) {
      try {
        if (!window.BraveEvolve.ready(id)) return null;
        var n = window.BraveEvolve.have(id), two = /_evo$/.test(id), need = two ? EVOLVE2_NEED : EVOLVE_NEED;
        if (n >= need) return jsx('button', { className: 'btn btn-gold btn-small s4-evo-btn', type: 'button', onClick: function () { window.BraveEvolve.go(id); }, children: two ? '第二次進化 🌟' : '進化 ✨' });
        return jsx('small', { className: 's4-evo-prog', children: two ? '第二次進化 ' + n + '/' + need : '收服 ' + n + '/' + need + ' 可進化' });
      } catch (e) { return null; }
    },
    go: function (id) {
      var A = api(), s = A && A.get(), E = window.BraveEvolve;
      if (!s || !E.can(id)) return false;
      var evo = E.next(id), need = E.needOf(id), d = Catch.load();
      var mons = {}; for (var k in s.mons) mons[k] = s.mons[k];
      var xp = mons[id] || 0; mons[evo] = Math.max(mons[evo] || 0, xp);   // 等級、經驗保留
      // 舊版只記 1 隻：已擁有但沒有數量紀錄時先補成 1，再加上這次進化的 1 隻（第二次進化要 2 隻）
      var had = d.counts[evo] || (s.mons[evo] != null ? 1 : 0);
      d.counts[id] = Math.max(0, (d.counts[id] || 0) - need); d.counts[evo] = had + 1;
      if (d.counts[id] <= 0) delete mons[id];                              // 用掉的全部合成；多的還留著
      var seen = {}; for (var j in s.seen) seen[j] = s.seen[j]; seen[evo] = 1;
      var nxt = Object.assign({}, s, { mons: mons, seen: seen, lead: s.lead === id ? evo : s.lead });
      try { localStorage.setItem(CATCH_KEY, JSON.stringify(d)); } catch (e) {}
      A.set(nxt); if (window.BraveHunger) window.BraveHunger.evolved(id, evo);
      scene(id, evo, A.kt[id].n, A.kt[evo].n);
      return true;
    }
  };
  // 進化動畫：舊怪獸發光 → 白光 → 新怪獸出現（點一下可略過）
  function scene(oldId, newId, oldName, newName) {
    var A = api(), ov = document.createElement('div'); ov.className = 's4-evo-ov';
    ov.innerHTML = '<div class="s4-evo-t">咦？' + oldName + ' 在發光！</div><img class="s4-evo-a" src="' + A.img('/game/' + oldId + '.png') + '" alt="">' +
      '<img class="s4-evo-b" src="' + A.img('/game/' + newId + '.png') + '" alt=""><div class="s4-evo-flash"></div><div class="s4-evo-sp">✨ ✨ ✨</div>';
    document.body.appendChild(ov);
    var t = ov.querySelector('.s4-evo-t'), done = false;
    function end() { if (done) return; done = true; ov.remove(); }
    ov.addEventListener('click', end);
    sfx('tap');
    setTimeout(function () { ov.className = 's4-evo-ov s4-evo-glow'; }, 50);
    setTimeout(function () { ov.className = 's4-evo-ov s4-evo-glow s4-evo-flashing'; sfx('win'); }, 2200);
    setTimeout(function () { ov.className = 's4-evo-ov s4-evo-new'; t.textContent = '恭喜！進化成了「' + newName + '」！'; try { A.toast('🌟 ' + oldName + ' 進化成了 ' + newName + '！'); } catch (e) {} }, 3000);
    setTimeout(end, 7500);
  }

  // 原遊戲戰鬥捕捉成功時呼叫（index.html 修補 #11）
  window.__braveCatch = function (id) {
    try {
      var A = api(), n = Catch.add(id), name = A && A.kt[id] ? A.kt[id].n : id;
      if (!A) return;
      if (!window.BraveEvolve.next(id)) { if (n > 1) A.toast(name + ' ×' + n); return; } // 沒有進化型態就不提進化
      if (n === EVOLVE_NEED) A.toast('🌟 ' + name + ' 已累積 ' + n + ' 隻，獲得進化資格！到「夥伴」按進化');
      else if (n > 1) A.toast(name + ' ×' + n + (n < EVOLVE_NEED ? '（再 ' + (EVOLVE_NEED - n) + ' 隻可進化）' : '（可進化）'));
    } catch (e) {}
  };

  /* =========================================================
   * 夥伴 HP 系統（第四階段起；第五階段以後沿用 BraveHP.xxx(階段編號)）
   * 獨立存檔 bpmf-hp-v1，不改原存檔；學習紀錄另存 bpmf-wordstats-v1
   * ========================================================= */
  var HP_KEY = 'bpmf-hp-v1', HP_BASE = 100, HP_FROM_STAGE = 4;
  var HP_DMG = { normal: 10, advanced: 15, boss: 20 };
  // 道具資料結構（預留給商店；不覆蓋原商店商品，存在 bpmf-hp-v1.items）
  var ITEMS = {
    potion_s: { name: '小型生命藥水', heal: 20 },
    potion_m: { name: '中型生命藥水', heal: 50 },
    potion_red: { name: '紅色藥水', heal: 100, img: 'stage4/img/potion_red.webp', price: 100 },
    revive_stone: { name: '復活石', revive: true },
    guard_charm: { name: '守護護符', nextHitCut: 0.5 },
    armor: { name: '防禦盔甲', armorCut: 3, equip: true }
  };
  var HP = (function () {
    function load() { var d = null; try { d = JSON.parse(localStorage.getItem(HP_KEY) || 'null'); } catch (e) {}
      if (!d || typeof d !== 'object') d = {}; d.v = 1; if (typeof d.stages !== 'object' || !d.stages) d.stages = {}; if (typeof d.items !== 'object' || !d.items) d.items = {}; if (typeof d.equip !== 'object' || !d.equip) d.equip = {}; return d; }
    function save(d) { try { localStorage.setItem(HP_KEY, JSON.stringify(d)); } catch (e) {} }
    function st(d, n) { var r = d.stages[n]; if (!r || typeof r.hp !== 'number') r = d.stages[n] = { hp: HP_BASE, max: HP_BASE, run: 1, charm: 0 }; r.hp = Math.max(0, Math.min(r.max, r.hp)); return r; }
    var api = {
      active: function (n) { return n >= HP_FROM_STAGE; },
      get: function (n) { var d = load(), r = st(d, n); save(d); return { hp: r.hp, max: r.max, run: r.run }; },
      restart: function (n) { var d = load(), r = st(d, n); r.hp = r.max; r.run++; r.charm = 0; save(d); return r.hp; },  // 新階段 / 重新挑戰：補滿
      damage: function (n, amount) {
        var d = load(), r = st(d, n);
        if (r.charm) { amount = Math.ceil(amount * (1 - ITEMS.guard_charm.nextHitCut)); r.charm = 0; }
        if (d.equip.armor) amount = Math.max(1, amount - ITEMS.armor.armorCut);
        r.hp = Math.max(0, r.hp - amount);
        var revived = false;
        if (r.hp === 0 && (d.items.revive_stone || 0) > 0) { d.items.revive_stone--; r.hp = Math.ceil(r.max / 2); revived = true; }
        save(d); return { hp: r.hp, dealt: amount, revived: revived };
      },
      heal: function (n, amount) { var d = load(), r = st(d, n); r.hp = Math.min(r.max, r.hp + amount); save(d); return r.hp; },
      addItem: function (id, k) { if (!ITEMS[id]) return 0; var d = load(); d.items[id] = (d.items[id] || 0) + (k || 1); save(d); return d.items[id]; },
      useItem: function (n, id) { var d = load(), it = ITEMS[id]; if (!it || !(d.items[id] > 0)) return false; var r = st(d, n);
        if (it.heal) r.hp = Math.min(r.max, r.hp + it.heal); else if (it.nextHitCut) r.charm = 1; else if (it.equip) { d.equip[id] = 1; } else return false;
        d.items[id]--; save(d); return true; },
      items: function () { return load().items; }, catalog: ITEMS, damageTable: HP_DMG
    };
    return api;
  })();
  window.BraveHP = HP;
  // 商店：紅色藥水（100 金幣，回復 100 HP；存在 bpmf-hp-v1.items，不改原存檔的商品）
  window.BravePotion = {
    id: 'potion_red', price: ITEMS.potion_red.price, img: ITEMS.potion_red.img,
    count: function () { return HP.items().potion_red || 0; },
    buy: function () {
      var A = api(), s = A && A.get(); if (!s) return false;
      if (s.gold < ITEMS.potion_red.price) { A.sfx('bad'); A.toast('金幣不夠喔！紅色藥水要 ' + ITEMS.potion_red.price + ' 金幣'); return false; }
      A.set(Object.assign({}, s, { gold: s.gold - ITEMS.potion_red.price }));
      var n = HP.addItem('potion_red', 1); A.sfx('coin'); A.toast('買到紅色藥水！（現在有 ' + n + ' 瓶，戰鬥中可以喝，回復 100 HP）');
      return true;
    }
  };
  function tierDamage(level) { var t = tierOf(level); return t === '高級' || t === '森林' ? HP_DMG.boss : t === '進階' ? HP_DMG.advanced : HP_DMG.normal; }

  /* ---------- 世界：第四階段完成 → 解鎖天空浮島王國 ---------- */
  var WORLD_KEY = 'bpmf-world-v1';
  var World = {
    load: function () { var d = null; try { d = JSON.parse(localStorage.getItem(WORLD_KEY) || 'null'); } catch (e) {} if (!d || !(d.unlocked instanceof Array)) d = { v: 1, unlocked: ['world1'], current: 'world1' }; return d; },
    unlock: function (id) { var d = World.load(); if (d.unlocked.indexOf(id) < 0) d.unlocked.push(id); d.current = id; try { localStorage.setItem(WORLD_KEY, JSON.stringify(d)); } catch (e) {} },
    has: function (id) { return World.load().unlocked.indexOf(id) >= 0; }
  };

  function prevTier(t) { var i = TIER_ORDER.indexOf(t); return i > 0 ? TIER_ORDER[i - 1] : null; }
  function isLocked(t) { var p = prevTier(t); return !!p && !Prog.isCleared(p); }

  function api() { return window.__braveApi || null; }
  function $(id) { return document.getElementById(id); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function img(p) { var A = api(); return A && A.img ? A.img(p) : (window.__img ? window.__img(p) : p); }

  /* =========================================================
   * 單字表：由原題庫組成（英文、中文、圖片、Lauren 音檔、階段、穩定 id）
   * ========================================================= */
  var WORDS = null, BY_KEY = {};
  function words() {
    if (WORDS) return WORDS;
    var A = api();
    if (!A || !A.banks) return [];
    WORDS = [];
    var stages = [['stage1', 1], ['stage2', 2], ['stage3', 3]];
    stages.forEach(function (st) {
      (A.banks[st[0]] || []).forEach(function (q) {
        var key = String(q.en || '').toLowerCase();
        if (!key) return;
        var w = BY_KEY[key];
        if (!w) {
          w = { key: key, id: 'en-' + key, en: q.en, zh: q.zh, img: q.img, stage: st[1], refs: [], audio: AUDIO_DIR + 'find_' + key + '.mp3' };
          BY_KEY[key] = w; WORDS.push(w);
        }
        w.refs.push(st[0] + ':' + q.id);
      });
    });
    return WORDS;
  }

  /* =========================================================
   * 個人化錯題紀錄
   * ========================================================= */
  var Stats = (function () {
    var data = null;
    function blank() { return { v: STATS_VERSION, round: 0, words: {} }; }
    function load() {
      if (data) return data;
      try { data = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { data = null; }
      if (!data || typeof data !== 'object' || typeof data.words !== 'object') data = blank();
      // 版本相容：未來若升級欄位，在這裡遷移；目前 v1 只補齊缺少的欄位
      if (data.v !== STATS_VERSION) data.v = STATS_VERSION;
      if (typeof data.round !== 'number') data.round = 0;
      if (!(data.pool instanceof Array)) data.pool = []; // 第四階段錯題池（新增欄位，舊資料自動補上）
      return data;
    }
    function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch (e) {} }
    function rec(key) {
      var d = load(), w = BY_KEY[key];
      var r = d.words[key];
      if (!r) r = d.words[key] = { wrong: 0, right: 0, hints: 0, replays: 0, streak: 0, last: null, lastAt: 0, stage: w ? w.stage : 0 };
      ['wrong', 'right', 'hints', 'replays', 'streak', 'listenRight', 'listenWrong', 'mastery', 'masteryRound'].forEach(function (f) { if (typeof r[f] !== 'number') r[f] = 0; });
      if (w) r.stage = w.stage;
      return r;
    }
    function answer(key, ok, src) {
      var r = rec(key);
      if (ok) { r.right++; } else { r.wrong++; r.streak = 0; }
      if (src === 'stage4' || src === 'stage5' || src === 'stage6') {
        // 第四階段聽力辨識：每個單字獨立的答對 / 答錯次數
        if (ok) r.listenRight++; else r.listenWrong++;
        var d = load();
        if (!ok && d.pool.indexOf(key) < 0) d.pool.push(key); // 答錯 → 加入錯題池
      }
      r.last = ok ? 'right' : 'wrong'; r.lastAt = Date.now(); r.src = src;
      save();
    }
    function hint(key) { var r = rec(key); r.hints++; save(); }
    function replay(key) { var r = rec(key); r.replays++; save(); }
    // 一個第四階段回合結束：本回合第一次就答對 → streak+1；有答錯 → streak 歸零（answer 已處理）
    function endRound(results) {
      var d = load(); d.round++;
      Object.keys(results).forEach(function (k) {
        var r = rec(k);
        if (results[k] === 'first') {
          r.streak++;
          // 熟練度：同一單字只有在「不同回合」第一次就聽對，才會提升（同一回合內的錯題複習不算）
          if (r.masteryRound !== d.round) { r.mastery = Math.min(3, r.mastery + 1); r.masteryRound = d.round; }
          var i = d.pool.indexOf(k); if (i >= 0) d.pool.splice(i, 1); // 在之後的回合聽對 → 離開錯題池
        } else r.streak = 0;
      });
      save();
    }
    function get(key) { var d = load(); return d.words[key] || null; }
    return { pool: function () { return load().pool.slice(); }, load: load, answer: answer, hint: hint, replay: replay, endRound: endRound, get: get, all: function () { return load().words; } };
  })();

  // 原遊戲英文第 1～3 階段每次作答時呼叫（由 index.html 中的一行掛勾觸發）
  window.__braveWordLog = function (q, ans, mode) {
    try {
      if (!q) return;
      words();
      var key = String(q.word || q.speak || '').toLowerCase();
      // 只記錄英文第 1～3 階段的單字（綜合題庫模式中出現的同一批單字也一起記錄；注音 / 其他題目不記錄）
      if (!BY_KEY[key]) return;
      if (!/^stage[123]$/.test(String(mode)) && !q.meaning) return;
      var ok = ans === q.answer;
      Stats.answer(key, ok, mode);
      if (!ok) Stats.hint(key); // 原遊戲答錯時會自動顯示提示並重播單字
    } catch (e) {}
  };

  /* ---------- 已學過的單字：依原進度（魔王 / 已到達的地區）決定 ---------- */
  function learned() {
    var A = api(), s = A && A.get(), list = words();
    if (!s) return list.filter(function (w) { return w.stage === 1; });
    var zi = 0; A.Pa.forEach(function (z, i) { if (z.id === s.zone) zi = i; });
    var bd = s.bossDefeated || {};
    var reach = { 1: true, 2: !!bd.dawn || zi >= 1, 3: !!bd.creek || zi >= 2 };
    var st = Stats.all();
    var more = extraWords().concat(EXT ? skyWords() : []), mk = more.map(function (w) { return w.key; });
    // 森林前三階段的題庫也有獅子、雞蛋、太陽…（2026-12-30），同一個字只留一份
    return list.filter(function (w) { return (reach[w.stage] || !!st[w.key]) && DROP.indexOf(w.key) < 0 && mk.indexOf(w.key) < 0; }).concat(more);
  }
  // 第四階段（森林）與天空之島的英文題：移除香蕉、橘子、蘋果、貓、狗；加入新單字獅子、長頸鹿、雞蛋、雞腿
  // （只影響第四階段起的出題，森林第一～三階段的原題目不變）
  var DROP = ['banana', 'orange', 'apple', 'cat', 'dog'];
  var EXTRA = ['lion', 'giraffe', 'egg', 'chickenleg'], EXTRA_W = null;
  function extraWords() {
    if (EXTRA_W) return EXTRA_W;
    var nw = window.BraveNewWords || [];
    EXTRA_W = EXTRA.map(function (k) {
      var d = nw.filter(function (x) { return x.key === k; })[0]; if (!d) return null;
      var w = { key: k, id: 'en-' + k, en: d.label.charAt(0) + d.label.slice(1).toLowerCase(), zh: d.zh, img: d.img, stage: 4, refs: [], audio: AUDIO_DIR + 'find_' + k + '.mp3' };
      BY_KEY[k] = w; return w;
    }).filter(Boolean);
    return EXTRA_W;
  }

  // 天空之島才出的新單字（太陽、月亮、星星）：只在天空之島第四層（外部關卡）出題
  var SKY_EXTRA = ['sun', 'moon', 'star'], SKY_W = null;
  function skyWords() {
    if (SKY_W) return SKY_W;
    var nw = window.BraveNewWords || [];
    SKY_W = SKY_EXTRA.map(function (k) {
      var d = nw.filter(function (x) { return x.key === k; })[0]; if (!d) return null;
      var w = { key: k, id: 'en-' + k, en: d.label.charAt(0) + d.label.slice(1).toLowerCase(), zh: d.zh, img: d.img, stage: 5, refs: [], audio: AUDIO_DIR + 'find_' + k + '.mp3' };
      BY_KEY[k] = w; return w;
    }).filter(Boolean);
    return SKY_W;
  }

  /* ---------- 出題優先順序 ---------- */
  function score(w) {
    var r = Stats.get(w.key);
    if (!r) return 0;
    var s = 0, att = r.right + r.wrong;
    if (Stats.pool().indexOf(w.key) >= 0) s += 3000;  // 錯題池優先
    if (r.wrong > 0) s += 1000 + r.wrong * 100;     // 1. 答錯過 2. 錯越多越前面
    s += r.hints * 40;                               // 3. 使用過提示
    if (att > 0) s += (1 - r.right / att) * 200;     // 4. 正確率越低越前面
    if (r.streak >= MASTER_STREAK) s *= 0.1;         // 熟練：降低（紀錄保留，再答錯會回升）
    return s;
  }
  function pickRound(want) {
    var pool = learned(), RL = want || ROUND_LEN;
    var scored = shuffle(pool).map(function (w) { return { w: w, s: score(w) }; });
    scored.sort(function (a, b) { return b.s - a.s; });
    var weak = scored.filter(function (x) { return x.s >= 40; });
    var n = Math.min(RL, pool.length);
    // 避免單調：可以的話至少保留 1 題給其他已學單字
    var maxWeak = pool.length > RL ? RL - 1 : RL;
    var chosen = weak.slice(0, maxWeak).map(function (x) { return x.w; });
    var rest = shuffle(pool.filter(function (w) { return chosen.indexOf(w) < 0; }));
    while (chosen.length < n && rest.length) chosen.push(rest.shift());
    chosen = shuffle(chosen);
    // 外部關卡（例如魔王關）題數多於單字數：重複出題，但不連續出同一個字
    while (chosen.length < RL && pool.length > 1) { var nx = shuffle(pool)[0]; if (nx !== chosen[chosen.length - 1]) chosen.push(nx); }
    return chosen;
  }
  function distractors(answer, count, pool) {
    var al = (window.BraveWordRule ? window.BraveWordRule.alike : []).concat([['bird', 'duck']]); // 聲音太像、容易混淆的不和答案同時出現
    var ok = function (w) { return !al.some(function (g) { return g.indexOf(answer.key) >= 0 && g.indexOf(w.key) >= 0; }); };
    var all = shuffle(pool.filter(function (w) { return w.key !== answer.key; })), good = all.filter(ok);
    return (good.length >= count ? good : all).slice(0, count);
  }

  /* =========================================================
   * 語音（Lauren 真人語音，單一 audio 元素；不使用瀏覽器 TTS）
   * ========================================================= */
  var Voice = (function () {
    var el = null, token = 0, cache = {};
    function ensure() { if (!el) { el = new Audio(); el.preload = 'auto'; } return el; }
    function muted() { var A = api(); return !!(A && A.muted && A.muted()); }
    // 在使用者點擊的事件裡呼叫：iPhone / 電視需要「同步」的 play() 才能解鎖之後的播放
    var unlocking = false;
    function unlock() {
      var a = ensure();
      unlocking = true;
      try {
        a.muted = true; a.src = AUDIO_DIR + 'great_job.mp3';
        var p = a.play();
        var done = function () { if (unlocking) { unlocking = false; try { a.pause(); } catch (e) {} } a.muted = false; };
        if (p && p.then) p.then(done, done); else done();
      } catch (e) { unlocking = false; a.muted = false; }
    }
    function preload(list) {
      list.forEach(function (src) { if (cache[src]) return; var x = new Audio(); x.preload = 'auto'; x.src = src; cache[src] = x; });
    }
    function play(src) {
      var my = ++token, btn = $('s4-btn-replay');
      return new Promise(function (resolve) {
        if (!src || muted()) return resolve(false);
        var a = ensure(), done = false;
        function finish(ok) { if (done) return; done = true; if (my === token && btn) btn.classList.remove('s4-playing'); resolve(ok); }
        unlocking = false;
        try { a.pause(); } catch (e) {}
        a.muted = false;
        a.onended = function () { finish(true); };
        a.onerror = function () { Voice.failed[src] = 'missing'; finish(false); };
        a.src = src;
        if (btn) btn.classList.add('s4-playing');
        var p = a.play();
        if (p && p.catch) p.catch(function (e) { Voice.failed[src] = (e && e.name) || 'blocked'; finish(false); });
        setTimeout(function () { finish(true); }, 6000);
      });
    }
    function stop() { token++; try { if (el) el.pause(); } catch (e) {} var b = $('s4-btn-replay'); if (b) b.classList.remove('s4-playing'); }
    return { play: play, stop: stop, unlock: unlock, preload: preload, failed: {} };
  })();

  /* ---------- 輕量合成音效：沿用原遊戲 at()；氣球破掉等額外音用 WebAudio ---------- */
  var ctx = null;
  function sfxUnlock() { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!ctx) ctx = new C(); if (ctx.state === 'suspended') ctx.resume(); }
  function tone(freq, dur, type, vol, slideTo, delay) {
    var A = api(); if (!ctx || (A && A.muted())) return;
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function sfx(kind) {
    var A = api();
    if (kind === 'pop') { tone(900, 0.08, 'square', 0.08, 300); return; }
    if (kind === 'whoosh') { tone(500, 0.35, 'sine', 0.1, 1500); return; }
    if (kind === 'combo') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.15, 'square', 0.06, null, i * 0.07); }); return; }
    if (A && A.sfx) A.sfx(kind); // ok / bad / hit / win / catch / tap / coin：原遊戲音效
  }

  /* =========================================================
   * 畫面
   * ========================================================= */
  var root = null, stage = null, scale = 1;
  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 's4';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', '第四階段：氣球尋物挑戰');
    root.innerHTML =
      '<div id="s4-stage">' +
        '<div id="s4-battlefield">' +
          '<img class="s4-bg" id="s4-bg" alt="">' +
          '<div id="s4-hud">' +
            '<div class="s4-hp-card s4-ally"><div class="s4-hp-name"><span id="s4-my-name"></span><span class="s4-lv" id="s4-my-lv"></span><span class="s4-type" id="s4-my-type"></span></div>' +
              '<div class="s4-hp-bar"><div class="s4-hp-fill" id="s4-my-fill"></div></div><div class="s4-hp-num">HP <span id="s4-my-hp"></span> / <span id="s4-my-max"></span></div></div>' +
            '<div class="s4-hud-center"><div class="s4-round-pill">第 <span id="s4-q-now">1</span> / <span id="s4-q-total">5</span> 題</div>' +
              '<div class="s4-combo-pill" id="s4-combo-pill">COMBO <span id="s4-combo">0</span></div></div>' +
            '<div class="s4-hp-card s4-enemy"><div class="s4-hp-name"><span class="s4-type" id="s4-foe-type"></span><span id="s4-foe-name"></span></div>' +
              '<div class="s4-hp-bar"><div class="s4-hp-ghost" id="s4-foe-ghost"></div><div class="s4-hp-fill" id="s4-foe-fill"></div></div><div class="s4-hp-num">HP <span id="s4-foe-hp"></span> / <span id="s4-foe-max"></span></div></div>' +
          '</div>' +
          '<div class="s4-monster s4-hero s4-idle" id="s4-hero"><div class="s4-aura"></div><img id="s4-hero-img" alt=""></div>' +
          '<div class="s4-monster s4-enemy s4-idle" id="s4-foe"><img id="s4-foe-img" alt=""></div>' +
          '<button class="s4-potion" id="s4-potion" type="button" aria-label="喝紅色藥水"><img src="stage4/img/potion_red.webp" alt=""><b id="s4-potion-n">0</b></button>' +
          '<div id="s4-fx-layer"></div>' +
          '<div class="s4-skill" id="s4-skill"></div>' +
          '<div class="s4-banner" id="s4-banner"></div>' +
          '<div id="s4-combo-burst"></div>' +
          '<div id="s4-wordshow" aria-live="polite"></div>' +
          '<div id="s4-answer" aria-live="polite"></div>' +
        '</div>' +
        '<div id="s4-choices"></div>' +
        '<div id="s4-panel"><div class="s4-panel-head s4-panel-head">' +
          '<div class="s4-mission-title"><span class="s4-mag">🎈</span>FIND IT!<small id="s4-tier-label"></small></div>' +
          '<div class="s4-panel-btns">' +
            '<button class="s4-btn-voice s4-hint" id="s4-btn-hint" type="button"><span class="s4-spk">💡</span>提示</button>' +
            '<button class="s4-btn-voice" id="s4-btn-replay" type="button"><span class="s4-spk">🔊</span>再聽一次</button>' +
          '</div></div></div>' +
        '<button class="s4-btn-back" id="s4-btn-back" type="button">← 回地圖</button>' +
        // 開始畫面
        '<div class="s4-overlay" id="s4-start"><div class="s4-title-card">' +
          '<div class="s4-title-sub">第四階段：氣球尋物挑戰</div>' +
          '<div class="s4-title-mons"><img id="s4-st-hero" alt=""><span>VS</span><img id="s4-st-foe" alt=""></div>' +
          '<div class="s4-title-tag" id="s4-st-tag"></div>' +
          '<div class="s4-diff" id="s4-diff"></div>' +
          '<div class="s4-btn-row"><button class="s4-btn-sub" id="s4-st-back" type="button">回地圖</button>' +
          '<button class="s4-btn-sub" id="s4-st-world" type="button">🌍 世界地圖</button>' +
          '<button class="s4-btn-big" id="s4-st-go" type="button">開始戰鬥！</button></div>' +
          '<div class="s4-title-hint">聽 Lauren 老師說英文 → 點破裝著答案的氣球 🎈</div>' +
        '</div></div>' +
        // 結果畫面
        '<div class="s4-overlay" id="s4-rest"></div>' +
        '<div class="s4-overlay" id="s4-world"></div>' +
        '<div class="s5-overlay" id="s4-chest"></div>' +
        '<div class="s4-overlay" id="s4-result"><div class="s4-result-card">' +
          '<div class="s4-result-ribbon">VICTORY!</div>' +
          '<div class="s4-result-title" id="s4-r-title">打贏了！</div>' +
          '<div class="s4-stars" id="s4-stars"><span>★</span><span>★</span><span>★</span></div>' +
          '<div class="s4-words" id="s4-r-words"></div>' +
          '<div class="s4-result-note" id="s4-r-note"></div>' +
          '<div class="s4-catch-msg" id="s4-r-catch"></div>' +
          '<div class="s4-btn-row"><button class="s4-btn-sub" id="s4-r-map" type="button">回地圖</button>' +
          '<button class="s4-btn-sub s4-catch" id="s4-r-ball" type="button">丟衝擊球</button>' +
          '<button class="s4-btn-big" id="s4-r-again" type="button">再玩一次</button></div>' +
        '</div></div>' +
      '</div>';
    document.body.appendChild(root);
    stage = $('s4-stage');
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
    $('s4-btn-replay').addEventListener('click', onReplay);
    $('s4-btn-hint').addEventListener('click', onHint);
    $('s4-btn-back').addEventListener('click', close);
    $('s4-potion').addEventListener('click', drinkPotion);
    $('s4-st-back').addEventListener('click', close);
    // 第四階段完成：先看第一世界通關動畫，不能直接跳過
    function worldFirst(fn) { return function () { if (S && S.worldPending) { worldClear(); return; } fn(); }; }
    $('s4-r-map').addEventListener('click', worldFirst(close));
    $('s4-st-go').addEventListener('click', function go() { if (window.BraveHunger && window.BraveHunger.block(go)) return; try { Voice.unlock(); sfxUnlock(); } catch (e) {} if (window.BraveWordCard) window.BraveWordCard.gate(begin); else begin(); });
    $('s4-st-world').addEventListener('click', function () { showWorldMap(); });
    $('s4-r-again').addEventListener('click', worldFirst(function () {
      if (EXT) { var ex = EXT; overlay('s4-result', false); endExt(); S = null; isOpen = false; root.classList.remove('s4-open'); if (ex.onAgain) ex.onAgain(); return; }
      showStart(S ? S.level : '初級1');
    }));
    $('s4-r-ball').addEventListener('click', throwBall);
    // 鍵盤 / 電視遙控器：第四階段開啟時，按鍵不傳給地圖
    window.addEventListener('keydown', onKey, true);
  }
  function fit() {
    if (!stage) return;
    scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = 'scale(' + scale + ')';
  }
  function centerOf(el) {
    var s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - s.left) / scale, y: (r.top + r.height / 2 - s.top) / scale };
  }
  function restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function setPose(el, pose, ms) {
    ['s4-idle', 's4-charge', 's4-attack', 's4-hit', 's4-hurt', 's4-taunt'].forEach(function (c) { el.classList.remove(c); });
    void el.offsetWidth; el.classList.add('s4-' + pose);
    if (ms) setTimeout(function () { el.classList.remove('s4-' + pose); if (!el.classList.contains('s4-defeat') && !el.classList.contains('s4-victory')) el.classList.add('s4-idle'); }, ms);
  }
  function banner(text, bad) { var b = $('s4-banner'); b.textContent = text; b.className = 's4-banner' + (bad ? ' s4-bad' : ''); void b.offsetWidth; b.classList.add('s4-show'); }
  function skillText(t) { var b = $('s4-skill'); b.textContent = t; b.className = 's4-skill'; void b.offsetWidth; b.classList.add('s4-show'); }
  function overlay(id, on) { $(id).classList.toggle('s4-show', !!on); }

  /* =========================================================
   * 開啟 / 關閉
   * ========================================================= */
  var S = null, isOpen = false;
  // 外部關卡模式（天空之島第四層等）：沿用第四階段的戰鬥畫面與玩法，關卡進度／獎勵後續由呼叫端處理
  var EXT = null;
  function hpStage() { return EXT ? EXT.stage : 4; }
  function foeName(id) { var A = api(); return EXT && EXT.foeName ? EXT.foeName : isDragon(id) ? DRAGON.n : (A.kt[id] ? A.kt[id].n : id); }
  function foeImgOf(id) { return isDragon(id) ? DRAGON.img : img('/game/' + id + '.png'); }
  function open(label) {
    var A = api();
    if (!A || !A.get()) return;
    if (TIER_ORDER.indexOf(label) >= 0 && isLocked(label)) {
      A.toast('先打贏「' + prevTier(label) + '」氣球挑戰，才能挑戰「' + label + '」喔！');
      sfx('bad');
      return;
    }
    build(); words(); endExt();
    isOpen = true; document.documentElement.classList.add('brave-overlay');
    root.classList.add('s4-open');
    fit();
    sfxUnlock();
    showStart(TIER_ORDER.indexOf(label) >= 0 ? label : firstOpenLevel());
  }
  function endExt() { EXT = null; if (root) root.classList.remove('s4-ext', 's4-ext-boss'); }
  function close() {
    stopBalloons(); Voice.stop();
    if (S) S.dead = true;
    if (EXT) { // 外部關卡：回到呼叫端（例如天空之島第四層地圖），不回原遊戲地圖
      var ex = EXT; endExt(); S = null; isOpen = false;
      if (root) { root.classList.remove('s4-open'); ['s4-start', 's4-result', 's4-rest', 's4-world'].forEach(function (id) { overlay(id, false); }); $('s4-rest').className = 's4-overlay'; }
      if (ex.onMap) ex.onMap();
      return;
    }
    S = null; isOpen = false; document.documentElement.classList.remove('brave-overlay');
    if (root) root.classList.remove('s4-open');
    var A = api(); if (A && A.toMap && A.screen() !== 'map') A.toMap();
  }

  /* cfg: { stage, foe, foeImg, foeName, foeType, foeHp, questions, bg, label, hit, crystals, noCatch, zone, src,
   *        againLabel, onWin(S) → Promise<{ msg, note }>, onAgain(), onMap() } */
  function battle(cfg) {
    var A = api(); if (!A || !A.get()) return;
    build(); words(); dismissReward(); // 地圖寶箱等原遊戲獎勵視窗若還開著，先關掉，避免蓋住戰鬥畫面
    stopBalloons(); Voice.stop(); if (S) S.dead = true; S = null;
    EXT = cfg; isOpen = true; document.documentElement.classList.add('brave-overlay');
    root.classList.add('s4-open', 's4-ext'); root.classList.toggle('s4-ext-boss', !!cfg.crystals);
    ['s4-start', 's4-result', 's4-world'].forEach(function (id) { overlay(id, false); }); $('s4-rest').className = 's4-overlay';
    fit(); sfxUnlock();
    pickedTier = cfg.label; pendingFoe = cfg.foe;
    if (HP.get(cfg.stage).hp <= 0) HP.restart(cfg.stage);
    prepField();
    begin();
  }
  var pickedTier = '初級1', pendingFoe = null;
  function zoneIdx(zid) { var A = api(), k = 0; A.Pa.forEach(function (z, i) { if (z.id === zid) k = i; }); return k; }
  function chooseFoe(tier) {
    var A = api(), s = A.get();
    if (tierOf(tier) === '森林') return DRAGON.id;
    // 第四階段專屬：只出現前三階段（晨光森林／溪谷／城堡）沒有的怪獸
    var pool = (A.hg.frost || []).filter(function (id) { return id !== 'magicdragon' && A.kt[id]; });
    if (!pool.length) pool = Object.keys(A.kt).filter(function (id) { return id !== 'magicdragon'; });
    var notMine = pool.filter(function (id) { return s.mons[id] == null; });
    var list = notMine.length ? notMine : pool;
    return list[Math.floor(Math.random() * list.length)];
  }
  function showStart(tier) {
    var A = api(), s = A.get();
    stopBalloons(); Voice.stop();
    S = null;
    overlay('s4-result', false);
    pickedTier = tier;
    pendingFoe = chooseFoe(tier);
    $('s4-st-hero').src = img('/game/' + s.lead + '.png');
    $('s4-st-foe').src = foeImgOf(pendingFoe);
    $('s4-st-tag').textContent = A.kt[s.lead].n + ' ❤ ' + HP.get(4).hp + '/' + HP_BASE + '  VS  ' + (isDragon(pendingFoe) ? '👑 魔王 ' : '') + foeName(pendingFoe);
    var d = $('s4-diff'); d.innerHTML = '';
    TIER_ORDER.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      var lock = isLocked(t);
      b.className = (t === tier ? 's4-on' : '') + (lock ? ' s4-lock' : '');
      b.innerHTML = (lock ? '🔒 ' : (Prog.isCleared(t) ? '⭐ ' : '')) + (tierOf(t) === '森林' ? '🐉 ' : '') + t + '<small>' + (lock ? '先打贏' + prevTier(t) : tierOf(t) === '森林' ? '魔王關' : (TIERS[tierOf(t)].n ? TIERS[tierOf(t)].n : '9～12') + ' 顆氣球') + '</small>';
      if (tierOf(t) === '森林') b.classList.add('s4-dragon-tier');
      b.addEventListener('click', function () { if (lock) { sfx('bad'); api().toast('先打贏「' + prevTier(t) + '」才能挑戰「' + t + '」'); return; } sfx('tap'); showStart(t); });
      d.appendChild(b);
    });
    prepField();
    overlay('s4-start', true);
    setTimeout(function () { try { $('s4-st-go').focus(); } catch (e) {} }, 50);
  }

  /* ---------- 戰場（原怪獸資料 + 原公式） ---------- */
  function prepField() {
    var A = api(), s = A.get(), lead = A.kt[s.lead], foe = isDragon(pendingFoe) ? DRAGON : A.kt[pendingFoe] || { n: foeName(pendingFoe), t: '' };
    var xp = s.mons[s.lead] || 0, zi = EXT ? 0 : zoneIdx(TIERS[tierOf(pickedTier)].zone);
    $('s4-bg').src = EXT ? EXT.bg : img('/game/zone-' + (TIERS[tierOf(pickedTier)].zone === 'frost' ? 'title' : TIERS[tierOf(pickedTier)].zone) + '.jpg');
    $('s4-hero-img').src = img('/game/' + s.lead + '.png');
    $('s4-foe-img').src = EXT && EXT.foeImg ? EXT.foeImg : foeImgOf(pendingFoe);
    root.classList.toggle('s4-forest-boss', !EXT && isDragon(pendingFoe));
    $('s4-my-name').textContent = lead.n; $('s4-my-lv').textContent = 'Lv.' + A.Kt(xp); $('s4-my-type').textContent = lead.t;
    $('s4-foe-name').textContent = EXT ? foeName(pendingFoe) : foe.n; $('s4-foe-type').textContent = EXT && EXT.foeType != null ? EXT.foeType : foe.t;
    var my = A.k2(lead, xp), fh = EXT ? EXT.foeHp : isDragon(pendingFoe) ? DRAGON.hp : A.Vc(foe, zi);
    var hpn = HP.get(hpStage()); $('s4-my-hp').textContent = hpn.hp; $('s4-my-max').textContent = hpn.max; $('s4-my-fill').style.width = (100 * hpn.hp / hpn.max) + '%';
    $('s4-foe-hp').textContent = fh; $('s4-foe-max').textContent = fh; $('s4-foe-fill').style.width = '100%'; $('s4-foe-ghost').style.width = '100%';
    $('s4-hero').className = 's4-monster s4-hero s4-idle'; $('s4-foe').className = 's4-monster s4-enemy s4-idle';
    $('s4-tier-label').textContent = pickedTier;
    $('s4-q-now').textContent = '1'; $('s4-q-total').textContent = EXT ? EXT.questions : isDragon(pendingFoe) ? DRAGON.questions : ROUND_LEN; $('s4-combo').textContent = '0';
    $('s4-combo-pill').classList.remove('s4-on');
  }

  function begin() {
    var A = api(), s = A.get();
    // 在點擊事件中同步解鎖音訊（iPhone / LG 電視）
    A.unlock(); sfxUnlock(); Voice.unlock();
    overlay('s4-start', false);
    var tier = EXT ? { name: EXT.label, n: 4, speed: 50 } : TIERS[tierOf(pickedTier)], foeId = pendingFoe, zi = EXT ? 0 : zoneIdx(tier.zone);
    var qs = pickRound(EXT ? EXT.questions : isDragon(foeId) ? DRAGON.questions : 0);
    var lead = A.kt[s.lead], xp = s.mons[s.lead] || 0;
    // 與原 ad()：遇到的怪獸記入圖鑑「看過」
    var seen = {}; for (var k in s.seen) seen[k] = s.seen[k]; if (A.kt[foeId] && !isDragon(foeId)) seen[foeId] = 1;
    A.set(Object.assign({}, s, { seen: seen }));
    S = {
      tier: tier, level: pickedTier, baseN: qs.length, review: {}, reviewCount: 0, foe: foeId, zi: zi, qs: qs, q: 0, combo: 0, maxCombo: 0, mistakes: 0, hints: 0,
      foeMax: EXT ? EXT.foeHp : isDragon(foeId) ? DRAGON.hp : A.Vc(A.kt[foeId], zi), myMax: A.k2(lead, xp), busy: true, frozen: false, results: {}, wrongNow: 0, dead: false
    };
    var noneCleared = !TIER_ORDER.some(function (t) { return Prog.isCleared(t); });
    if (!EXT && noneCleared && pickedTier === TIER_ORDER[0]) HP.restart(4); // 新階段開始：補滿
    var hp = HP.get(hpStage()); S.myHp = hp.hp; S.myMax = hp.max; S.foeHp = S.foeMax;
    if (S.myHp <= 0) { S.myHp = HP.restart(hpStage()); }
    $('s4-q-total').textContent = qs.length;
    var list = qs.map(function (w) { return w.audio; }).concat([AUDIO_DIR + 'try_again.mp3', AUDIO_DIR + 'awesome.mp3', AUDIO_DIR + 'combo.mp3', AUDIO_DIR + 'victory.mp3', AUDIO_DIR + 'intro.mp3']);
    Voice.preload(list);
    updateHud();
    var me = S;
    setPose($('s4-foe'), 'taunt', 650);
    Voice.play(AUDIO_DIR + 'intro.mp3').then(function () { if (me === S && !me.dead) startQuestion(); });
  }

  function updateHud() {
    if (!S) return;
    $('s4-q-now').textContent = Math.min(S.q + 1, S.qs.length);
    $('s4-q-total').textContent = S.qs.length;
    $('s4-my-hp').textContent = S.myHp; $('s4-my-fill').style.width = (100 * S.myHp / S.myMax) + '%';
    var ratio = S.myHp / S.myMax; $('s4-my-fill').className = 's4-hp-fill ' + (ratio > 0.5 ? 's4-hp-good' : ratio > 0.25 ? 's4-hp-mid' : 's4-hp-low');
    $('s4-foe-hp').textContent = S.foeHp;
    $('s4-foe-fill').style.width = (100 * S.foeHp / S.foeMax) + '%'; $('s4-foe-ghost').style.width = (100 * S.foeHp / S.foeMax) + '%';
    $('s4-combo').textContent = S.combo;
    var pn = window.BravePotion.count(), pb = $('s4-potion');
    $('s4-potion-n').textContent = pn; pb.classList.toggle('s4-empty', !pn); pb.classList.toggle('s4-glow', pn > 0 && ratio <= 0.4);
    $('s4-combo-pill').classList.toggle('s4-on', S.combo > 0);
  }
  // 戰鬥中喝紅色藥水（回復 100 HP，不超過上限；藥水存在 bpmf-hp-v1.items）
  function drinkPotion() {
    if (!S || S.dead) return;
    if (!window.BravePotion.count()) { sfx('bad'); try { api().toast('沒有紅色藥水了，可以到商店購買（100 金幣）'); } catch (e) {} return; }
    var h = HP.get(hpStage()); if (h.hp >= h.max) { try { api().toast('夥伴的體力是滿的喔！'); } catch (e) {} return; }
    HP.useItem(hpStage(), 'potion_red'); var nh = HP.get(hpStage()).hp, gain = nh - S.myHp; S.myHp = nh; sfx('coin'); updateHud();
    var f = document.createElement('div'); f.className = 's4-heal'; f.textContent = '+' + gain + ' HP'; $('s4-fx-layer').appendChild(f); setTimeout(function () { f.remove(); }, 1400);
    var hero = $('s4-hero'); hero.classList.add('s4-healing'); setTimeout(function () { hero.classList.remove('s4-healing'); }, 900);
  }
  function cur() { return S.qs[S.q]; }

  /* =========================================================
   * 氣球：裝著題目圖片，從天空慢慢飄落（6 歲孩子的速度，沒有倒數計時）
   * ========================================================= */
  var COLORS = ['#ff6b6b', '#4dabff', '#ffc93c', '#7ed957', '#c77dff', '#ff8fc8'];
  var balloons = [], rafId = 0, lastT = 0;
  function balloonCount() { return Math.max(4, Math.min(8, S.tier.n || 8)); }
  function renderBalloons() {
    var w = cur(), n = Math.min(balloonCount(), learned().length);
    var opts = shuffle([w].concat(distractors(w, n - 1, learned())));
    var box = $('s4-choices'); box.innerHTML = ''; balloons = [];
    // 靜態排列（不飄落、不跑動畫迴圈，電視也不吃效能）：每排最多 4 顆，最多 2 排
    var cols = Math.min(opts.length, 4), rowsN = Math.ceil(opts.length / cols);
    var size = opts.length <= 4 ? 1 : 0.8, colW = 1360 / cols;
    if (EXT) size = 1.3; // 天空之島第四層：只有 4 個選項，整組放大，單字圖片更清楚（森林第四階段不變）
    var slots = shuffle(opts.map(function (_, i) { return i; }));
    opts.forEach(function (o, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 's4-balloon' + (EXT && EXT.crystals ? ' s4-crystal' : '');
      b.setAttribute('data-key', o.key);
      b.setAttribute('aria-label', '氣球 ' + (i + 1));
      b.style.setProperty('--c', COLORS[i % COLORS.length]);
      b.innerHTML = EXT && EXT.crystals
        ? '<span class="s4-skin" style="background-image:url(' + EXT.crystals[i % EXT.crystals.length] + ')"><img src="' + img(o.img) + '" alt=""></span>'
        : '<span class="s4-skin"><img src="' + img(o.img) + '" alt=""></span><span class="s4-knot"></span><span class="s4-string"></span>';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); onPick(b); });
      b.addEventListener('click', function (e) { if (e.detail === 0) onPick(b); }); // 遙控器 OK 鍵
      box.appendChild(b);
      var slot = slots[i], col = slot % cols, row = Math.floor(slot / cols);
      var x = 120 + colW * col + colW / 2 - 95, y = rowsN === 1 ? (EXT ? 330 : 300) : 295 + row * 235;
      b.style.transform = 'translate3d(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px,0) scale(' + size + ')';
      balloons.push({ el: b, key: o.key, s: size, alive: true });
    });
  }
  function stopBalloons() { balloons = []; var b = $('s4-choices'); if (b) b.innerHTML = ''; }
  function balloonOf(el) { for (var i = 0; i < balloons.length; i++) if (balloons[i].el === el) return balloons[i]; return null; }

  // 念題目時，把英文單字的字母一個一個顯示在畫面上
  function showWord() {
    var el = $('s4-wordshow'), w = cur(); if (!el || !w) return;
    el.innerHTML = '<span class="s4-find">Find the</span>' + String(w.en).split('').map(function (ch, i) {
      return '<b style="animation-delay:' + (0.35 + i * 0.12).toFixed(2) + 's">' + ch + '</b>';
    }).join('');
    el.className = ''; void el.offsetWidth; el.className = 's4-show';
  }
  function hideWord() { var el = $('s4-wordshow'); if (el) el.className = ''; }
  function speak() { showWord(); return Voice.play(cur().audio); }
  function startQuestion() {
    S.busy = true; S.wrongNow = 0;
    if (S.q >= S.baseN) banner('REVIEW!');
    updateHud();
    renderBalloons();
    var me = S;
    return wait(700).then(function () { if (me !== S) return; S.busy = false; speak(); focusFirst(); });
  }
  function focusFirst() { var b = $('s4-choices').firstChild; if (b && document.activeElement && document.activeElement.tagName !== 'BODY' && root.contains(document.activeElement)) { try { b.focus(); } catch (e) {} } }

  function onReplay() {
    sfxUnlock();
    if (!S || S.busy || S.q >= S.qs.length) return;
    Stats.replay(cur().key);
    speak();
  }
  function onHint() {
    if (!S || S.busy || S.q >= S.qs.length) return;
    useHint();
    speak();
  }
  function useHint() {
    var w = cur();
    if (!S.results[w.key + ':hint']) { Stats.hint(w.key); S.results[w.key + ':hint'] = 1; S.hints++; }
    balloons.forEach(function (o) { if (o.key === w.key) o.el.classList.add('s4-hint-glow'); });
  }

  function onPick(btn) {
    if (!S || S.busy || btn.classList.contains('s4-wrong') || btn.classList.contains('s4-popped')) return;
    sfx('tap');
    if (btn.getAttribute('data-key') === cur().key) correct(btn); else wrong(btn);
  }

  function wrong(btn) {
    var w = cur();
    S.mistakes++; S.wrongNow++; S.combo = 0;
    S.results[w.key] = 'wrong';
    Stats.answer(w.key, false, EXT && EXT.src || 'stage4');
    S.busy = true; // 同一顆氣球 / 連點只算一次
    var hit = HP.damage(hpStage(), EXT ? EXT.hit : tierDamage(S.level));
    S.myHp = hit.hp; hurtHero(hit.dealt, hit.revived);
    // 錯題稍後在本回合以氣球形式再出現一次（每回合最多 3 題複習）
    if (!S.review[w.key] && S.reviewCount < 3) { S.review[w.key] = 1; S.reviewCount++; S.qs.push(w); }
    updateHud();
    btn.classList.add('s4-wrong');
    if (EXT && EXT.crystals) shatter(btn, true);
    var o = balloonOf(btn);
    sfx('bad');
    setTimeout(function () { if (o) o.alive = false; btn.classList.add('s4-gone'); }, 700);
    banner('TRY AGAIN!', true);
    setPose($('s4-foe'), 'taunt', 650);
    if (S.wrongNow >= 2) useHint();
    // 答錯：不顯示答案圖卡、不重排，繼續選到對為止
    var me = S;
    if (S.myHp <= 0) { // HP 歸零：立即停止本關
      S.busy = true; S.frozen = true;
      return wait(600).then(function () { if (me === S) defeat(); });
    }
    setTimeout(function () { if (me === S) S.busy = false; }, 500);
    if (EXT) setTimeout(function () { if (me === S && !S.frozen) speak(); }, 1300); // 外部關卡：答錯後重新聽一次
  }
  // 水晶碎裂效果（魔王關）
  function shatter(btn, bad) {
    var c = centerOf(btn.querySelector('.s4-skin')), fx = stage;
    for (var i = 0; i < 12; i++) {
      var p = document.createElement('div'); p.className = 's4-shard' + (bad ? ' s4-shard-bad' : '');
      var ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4, r = 110 + Math.random() * 90;
      p.style.left = c.x + 'px'; p.style.top = c.y + 'px';
      p.style.setProperty('--dx', (Math.cos(ang) * r).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(ang) * r).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 360).toFixed(0) + 'deg');
      fx.appendChild(p); (function (q) { setTimeout(function () { q.remove(); }, 900); })(p);
    }
    sfx('pop');
  }
  function hurtHero(n, revived) {
    var fx = $('s4-fx-layer'), c = centerOf($('s4-hero'));
    sfx('hit'); setPose($('s4-hero'), 'hurt', 600); restartAnim($('s4-my-fill').parentNode, 's4-shake');
    var d = document.createElement('div'); d.className = 's4-dmg s4-dmg-me'; d.textContent = '-' + n;
    d.style.left = (c.x - 60) + 'px'; d.style.top = (c.y - 190) + 'px'; fx.appendChild(d);
    setTimeout(function () { d.remove(); }, 1200);
    updateHud();
    if (revived) api().toast('✨ 復活石發光了！夥伴恢復了精神！');
  }
  // 戰敗：夥伴回到治療中心休息（不是受傷或消失）
  function defeat() {
    var me = S; S.busy = true; S.dead = true; S.frozen = true; stopBalloons(); hideWord(); hideAnswerCard(); Voice.stop();
    var A = api(), s = A.get();
    var right = 0, wrongN = 0; Object.keys(S.results).forEach(function (k) { if (k.indexOf(':') > 0) return; if (S.results[k] === 'first') right++; else wrongN++; });
    Stats.endRound(roundResults()); // 學習紀錄保留（熟練度、錯題池不清除）
    var reset = EXT ? false : Prog.resetUnfinished();
    HP.restart(hpStage()); // 重新挑戰時 HP 恢復完整
    $('s4-hero').className = 's4-monster s4-hero s4-rest';
    var box = $('s4-rest');
    box.innerHTML = '<div class="s4-rest-card"><div class="s4-rest-sign">🏥 治療中心</div>' +
      '<div class="s4-rest-bed"><img src="' + img('/game/' + s.lead + '.png') + '" alt=""><span class="s4-zz">Z z z</span><div class="s4-rest-blanket"></div></div>' +
      '<div class="s4-rest-title">' + A.kt[s.lead].n + ' 累了，回治療中心休息一下</div>' +
      '<div class="s4-rest-stat">這次答對 <b>' + right + '</b> 題　答錯 <b>' + wrongN + '</b> 題　（學到的單字都有記下來喔！）</div>' +
      '<div class="s4-rest-note">' + (reset ? '休息好了，從第四階段的第一關重新出發！體力已經補滿 ❤ ' + HP_BASE : '體力已經補滿 ❤ ' + HP_BASE) + '</div>' +
      '<button class="s4-btn-big" id="s4-rest-go" type="button">休息好了，重新出發！</button></div>';
    box.className = 's4-overlay s4-show';
    sfx('bad');
    var ex = EXT;
    $('s4-rest-go').addEventListener('click', function () { box.className = 's4-overlay'; S = null; if (ex) battle(ex); else showStart(TIER_ORDER[0]); });
    setTimeout(function () { try { $('s4-rest-go').focus(); } catch (e) {} }, 60);
  }
  function showAnswerCard(w) {
    var el = $('s4-answer');
    el.innerHTML = '<div class="s4-ans-t">正確答案是</div><img src="' + img(w.img) + '" alt=""><div class="s4-ans-en">' + w.en + '</div><div class="s4-ans-zh">' + w.zh + '</div>';
    el.className = 's4-show';
  }
  function hideAnswerCard() { var el = $('s4-answer'); if (el) el.className = ''; }

  function correct(btn) {
    var A = api(), w = cur(), me = S;
    S.busy = true; Voice.stop();
    if (!S.results[w.key]) S.results[w.key] = 'first';
    Stats.answer(w.key, true, EXT && EXT.src || 'stage4');
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    S.frozen = true;
    Array.prototype.forEach.call($('s4-choices').children, function (c) { if (c !== btn) c.classList.add('s4-leave'); });

    // 原 Gg()：答對 → correct+1、主力夥伴 +5 經驗；傷害 gg()；第 3 題倍數且 Lv.3 以上為大招
    var s = A.get(), xp = s.mons[s.lead] || 0, lead = A.kt[s.lead];
    var crit = A.Kt(xp) >= 3 && (s.correct + 1) % 3 === 0;
    var dmg = A.gg(lead, xp, crit);
    var left = S.qs.length - S.q;
    // 【整合衝突處理】原敵方 HP 不一定能在 5 題內打完 → 「氣球終結補正」：每題至少打掉「剩餘 HP ÷ 剩餘題數」
    dmg = Math.max(dmg, Math.ceil(S.foeHp / left));
    dmg = Math.min(dmg, S.foeHp);
    if (left > 1) dmg = Math.max(1, Math.min(dmg, S.foeHp - (left - 1))); // 還有題目（含錯題複習）時不提早打倒
    var skill = lead.s[crit ? 1 : 0], lvUp = A.Kt(xp + 5) > A.Kt(xp);
    var mons = {}; for (var k in s.mons) mons[k] = s.mons[k]; mons[s.lead] = xp + 5;
    A.set(Object.assign({}, s, { correct: s.correct + 1, mons: mons }));

    var skin = btn.querySelector('.s4-skin'), c = centerOf(skin);
    var ring = document.createElement('div'); ring.className = 's4-pop-ring'; ring.style.left = c.x + 'px'; ring.style.top = c.y + 'px';
    stage.appendChild(ring); setTimeout(function () { ring.remove(); }, 500);
    btn.classList.add('s4-popped', 's4-correct');
    if (EXT && EXT.crystals) shatter(btn, false);
    sfx('pop'); sfx('ok');
    banner('GREAT JOB!');
    wait(450).then(function () {
      if (me !== S) throw 0;
      setPose($('s4-hero'), 'charge');
      return wait(500);
    }).then(function () {
      if (me !== S) throw 0;
      setPose($('s4-hero'), 'attack', 520);
      skillText(skill + (lvUp ? '！升級到 Lv.' + A.Kt(xp + 5) + '！' : '！'));
      A.attack();
      var pr = flyItem(skin, w);
      btn.style.visibility = 'hidden';
      return pr;
    }).then(function () {
      if (me !== S) throw 0;
      hitFoe(dmg, crit);
      S.foeHp -= dmg;
      $('s4-my-lv').textContent = 'Lv.' + A.Kt(xp + 5);
      updateHud();
      if (S.combo >= 2) return wait(350).then(function () { comboFx(S.combo, S.combo >= 4); });
    }).then(function () {
      if (me !== S) throw 0;
      // 原遊戲：沒打倒時敵人會反擊（pg），我方 HP 最低保持 1，不會輸
      // 第四階段 HP 規則：答對不扣夥伴 HP（不再有反擊）
    }).then(function () {
      if (me !== S) throw 0;
      var praise = S.combo >= 3 && S.foeHp > 0 ? 'combo.mp3' : (S.q % 2 ? 'awesome.mp3' : 'great_job.mp3');
      return Voice.play(AUDIO_DIR + praise);
    }).then(function () {
      if (me !== S) throw 0;
      S.q++; S.frozen = false; stopBalloons(); hideWord();
      if (S.q >= S.qs.length) return victory();
      startQuestion();
    }).catch(function () {});
  }

  function flyItem(from, w) {
    return new Promise(function (resolve) {
      var a = centerOf(from), b = centerOf($('s4-foe')); b.y -= 30;
      var f = document.createElement('div'); f.className = 's4-fly';
      f.innerHTML = '<img src="' + img(w.img) + '" alt="">';
      f.style.left = (a.x - 75) + 'px'; f.style.top = (a.y - 75) + 'px';
      stage.appendChild(f); sfx('whoosh');
      var dx = b.x - a.x, dy = b.y - a.y, end = function () { f.remove(); resolve(); };
      if (f.animate) {
        var an = f.animate([
          { transform: 'translate(0,0) scale(1) rotate(0)' },
          { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 220) + 'px) scale(1.3) rotate(200deg)', offset: 0.5 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.7) rotate(420deg)' }
        ], { duration: 650, easing: 'ease-in', fill: 'forwards' });
        an.onfinish = end;
      } else {
        f.style.transition = 'transform .65s ease-in';
        requestAnimationFrame(function () { f.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.7) rotate(420deg)'; });
        setTimeout(end, 680);
      }
    });
  }
  function hitFoe(dmg, crit) {
    var fx = $('s4-fx-layer'), c = centerOf($('s4-foe'));
    sfx('hit');
    setPose($('s4-foe'), 'hit', 600);
    restartAnim($('s4-battlefield'), 's4-shake');
    var b = document.createElement('div'); b.className = 's4-burst'; b.style.left = c.x + 'px'; b.style.top = (c.y - 20) + 'px'; fx.appendChild(b);
    for (var i = 0; i < 10; i++) {
      var s = document.createElement('div'); s.className = 's4-spark';
      var ang = (Math.PI * 2 * i) / 10, r = 140 + Math.random() * 60;
      s.style.left = c.x + 'px'; s.style.top = (c.y - 20) + 'px';
      s.style.setProperty('--dx', Math.cos(ang) * r + 'px'); s.style.setProperty('--dy', Math.sin(ang) * r + 'px');
      s.style.background = i % 2 ? '#ffe14a' : '#ff8a3a';
      fx.appendChild(s);
    }
    var d = document.createElement('div'); d.className = 's4-dmg';
    d.innerHTML = '-' + dmg + (crit ? '<small>大招！</small>' : '');
    d.style.left = (c.x - 70) + 'px'; d.style.top = (c.y - 190) + 'px';
    fx.appendChild(d);
    setTimeout(function () { fx.innerHTML = ''; }, 1200);
  }
  function comboFx(n, mega) {
    var el = $('s4-combo-burst');
    el.textContent = n + ' COMBO!' + (mega ? ' 🔥' : '');
    el.className = mega ? 's4-mega' : '';
    void el.offsetWidth; el.classList.add('s4-show');
    restartAnim($('s4-combo-pill'), 's4-pop');
    sfx('combo');
  }

  /* =========================================================
   * 勝利 → 原遊戲獎勵規則（與野生怪獸戰鬥勝利 qg() 相同數值）
   * ========================================================= */
  function victory() {
    var A = api(), me = S;
    S.busy = true;
    Stats.endRound(roundResults());
    // 解鎖條件：不是答完題數，而是聽力辨識表現 —— 原本 5 題中「第一次就聽對（不用提示）」至少 3 題
    var firstTry = 0, base = S.qs.slice(0, S.baseN);
    base.forEach(function (w) { if (S.results[w.key] === 'first' && !S.results[w.key + ':hint']) firstTry++; });
    S.firstTry = firstTry; S.passNeed = Math.ceil(S.baseN * 0.6); S.passed = EXT ? true : firstTry >= S.passNeed;
    var firstClear = !EXT && S.passed && !Prog.isCleared(S.level);
    if (S.passed && !EXT) Prog.clear(S.level);
    S.unlocked = firstClear && TIER_ORDER.indexOf(S.level) < TIER_ORDER.length - 1 ? TIER_ORDER[TIER_ORDER.indexOf(S.level) + 1] : null;
    $('s4-foe').className = 's4-monster s4-enemy s4-defeat';
    return wait(900).then(function () {
      if (me !== S) return;
      $('s4-hero').className = 's4-monster s4-hero s4-victory';
      banner('VICTORY!'); sfx('win');
      grantReward();
      Voice.play(AUDIO_DIR + 'victory.mp3');
      if (EXT) {
        var ex = EXT;
        return wait(2000).then(function () {
          if (me !== S) return;
          dismissReward();
          var p = ex.onWin ? ex.onWin(S, function (on) { root.classList.toggle('s4-open', !!on); }) : null;
          return Promise.resolve(p).then(function (info) { if (me !== S) return; root.classList.add('s4-open'); S.extInfo = info || {}; showResult(); });
        });
      }
      // 森林龍（魔王關）：第一次打敗 → 三個寶箱抽一個（同天空龍寶箱）→ 解鎖天空之島
      if (S.passed && isDragon(S.foe) && !Prog.drawn() && window.BraveSky4 && window.BraveSky4.chestIn) {
        return wait(2000).then(function () {
          if (me !== S) return;
          dismissReward();
          return window.BraveSky4.chestIn($('s4-chest'), DRAGON.n, function (p) { Prog.setDraw(p.id); }).then(function (p) {
            if (me !== S) return;
            $('s4-chest').className = 's5-overlay'; $('s4-chest').innerHTML = '';
            S.prizeText = p.text; showResult(); unlockSky(firstClear);
          });
        });
      }
      return wait(2000).then(function () { if (me !== S) return; showResult(); if (S.passed && isDragon(S.foe)) unlockSky(firstClear); });
    });
  }
  // 打敗森林龍 → 天空之島解鎖（已經解鎖的舊存檔不再重複）
  function unlockSky(firstClear) {
    if (World.has('sky')) return;
    World.unlock('sky'); HP.restart(5); S.worldPending = true;
  }
  function worldClear() {
    if (S) S.worldPending = false; overlay('s4-result', false);
    var box = $('s4-world');
    box.innerHTML = '<div class="s4-world-card"><div class="s4-world-fw">🎆</div><div class="s4-world-title">第一世界 通關！</div>' +
      '<div class="s4-world-sub">天空浮島王國 解鎖了！</div><div class="s4-isles"><img class="s4-sky-art" src="stage4/img/sky-kingdom.webp" alt="天空浮島王國"></div>' +
      '<button class="s4-btn-big" id="s4-world-go" type="button">前往世界地圖</button></div>';
    box.className = 's4-overlay s4-show'; sfx('win');
    $('s4-world-go').addEventListener('click', function () { showWorldMap(); });
  }
  function showWorldMap() {
    var box = $('s4-world'), sky = World.has('sky');
    box.innerHTML = '<div class="s4-worldmap"><div class="s4-world-title">🌍 世界地圖</div><div class="s4-wm-row">' +
      '<button class="s4-wm" id="s4-wm-1" type="button"><span class="s4-wm-ic">🌳</span>第一世界<small>勇者大陸（可隨時回來）</small></button>' +
      '<button class="s4-wm s4-wm-sky' + (sky ? '' : ' s4-lock') + '" id="s4-wm-2" type="button"><img class="s4-wm-art" src="stage4/img/sky-kingdom.webp" alt="">天空浮島王國<small>' + (sky ? '第五階段・準備中 ❤ ' + HP.get(5).hp + '/' + HP_BASE : '🔒 完成第四階段解鎖') + '</small></button>' +
      '</div><button class="s4-btn-sub" id="s4-wm-back" type="button">關閉</button></div>';
    box.className = 's4-overlay s4-show';
    $('s4-wm-1').addEventListener('click', function () { box.className = 's4-overlay'; close(); });
    $('s4-wm-2').addEventListener('click', function () { if (sky && window.BraveSky) { box.className = 's4-overlay'; close(); window.BraveSky.open(); return; } sfx(sky ? 'tap' : 'bad'); api().toast(sky ? '天空浮島王國的第五階段正在準備中，敬請期待！' : '先完成第四階段才能前往'); });
    $('s4-wm-back').addEventListener('click', function () { box.className = 's4-overlay'; });
  }
  function roundResults() {
    var r = {};
    S.qs.forEach(function (w) { if (!S.results[w.key]) return; /* 提早打倒時沒問到的字不列入 */ r[w.key] = S.results[w.key] === 'first' && !S.results[w.key + ':hint'] ? 'first' : 'retry'; });
    return r;
  }
  function grantReward() {
    var A = api(), v = A.get();
    var ball = (v.wins + 1) % 2 === 0;
    var zk = EXT && EXT.zone || 'balloon';
    var zw = {}; for (var k in (v.zoneWins || {})) zw[k] = v.zoneWins[k]; zw[zk] = (zw[zk] || 0) + 1;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; mons[v.lead] = (mons[v.lead] || 0) + 15;
    A.set(Object.assign({}, v, { zoneWins: zw, wins: v.wins + 1, gold: v.gold + 30, food: v.food + 1, balls: v.balls + (ball ? 1 : 0), mons: mons })); if (window.BraveGear) window.BraveGear.win(EXT && EXT.noCatch ? null : S.foe);
    var items = [{ kind: 'coin', n: 30 }];
    if (ball) items.push({ kind: 'ball', n: 1 });
    items.push({ kind: 'food', n: 1 }, { kind: 'xp', n: 15 });
    S.reward = items;
    A.reward(items, '打贏了！獲得獎勵');
  }
  // 原遊戲的獎勵彈窗（太棒了）若還開著，會蓋住結果畫面，電視遙控器也按不到，所以自動關閉
  function dismissReward() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!root.contains(bs[i]) && /太棒了/.test(bs[i].textContent)) { try { bs[i].click(); } catch (e) {} }
  }
  function showResult() {
    var A = api(), v = A.get();
    var stars = S.mistakes === 0 && S.hints === 0 ? 3 : S.mistakes <= 2 ? 2 : 1;
    var se = $('s4-stars').children;
    for (var i = 0; i < 3; i++) se[i].className = i < stars ? 's4-on' : '';
    $('s4-r-title').textContent = '打贏了 ' + foeName(S.foe) + '！';
    var box = $('s4-r-words'); box.innerHTML = '';
    S.qs.forEach(function (w) {
      if (!S.results[w.key]) return;
      var miss = S.results[w.key] !== 'first';
      var el = document.createElement('div'); el.className = 's4-word' + (miss ? ' s4-miss' : '');
      el.innerHTML = '<img src="' + img(w.img) + '" alt="">' + w.en + ' <b>' + w.zh + '</b>';
      box.appendChild(el);
    });
    $('s4-r-note').textContent = '金幣 +30　怪獸食物 +1　經驗值 +15' + (S.reward && S.reward.length === 4 ? '　衝擊球 +1' : '') + '　（最高 COMBO ' + S.maxCombo + '）';
    if (S.prizeText) $('s4-r-note').textContent += '\n🎁 寶箱禮物：' + S.prizeText;
    $('s4-r-catch').textContent = (S.unlocked ? '🔓 「' + S.unlocked + '」關卡開通了！' : '') +
      (!S.passed ? '第一次就聽對 ' + S.firstTry + '／' + S.baseN + ' 題，要 ' + S.passNeed + ' 題以上才能開通下一關，再挑戰一次吧！' : '');
    var xi = S.extInfo || {};
    if (EXT) { $('s4-r-catch').textContent = xi.msg || ''; if (xi.note) $('s4-r-note').textContent += '\n' + xi.note; }
    $('s4-r-again').textContent = EXT && EXT.againLabel ? EXT.againLabel : '再玩一次';
    var canCatch = S.foe !== 'magicdragon' && !S.caught && !(EXT && EXT.noCatch) && !!A.kt[S.foe] && (!isDragon(S.foe) || !!(window.BraveGear && window.BraveGear.sword()));
    var bb = $('s4-r-ball');
    bb.style.display = canCatch ? '' : 'none';
    bb.disabled = v.balls <= 0;
    bb.textContent = '丟衝擊球（剩 ' + v.balls + ' 顆）・已有 ×' + Catch.count(S.foe);
    dismissReward();
    overlay('s4-result', true);
    setTimeout(function () { try { (canCatch && v.balls > 0 ? bb : $('s4-r-again')).focus(); } catch (e) {} }, 60);
  }
  // 原 rd()：消耗 1 顆衝擊球；敵人 HP 為 0 時必定成功；+20 金幣、加入隊伍、圖鑑登錄
  function throwBall() {
    dismissReward();
    var A = api(), v = A.get();
    if (!S || v.balls <= 0 || S.foe === 'magicdragon' || S.caught) return;
    var foe = S.foe, first = v.mons[foe] == null;
    var mons = {}; for (var m in v.mons) mons[m] = v.mons[m]; if (first) mons[foe] = 0;
    var seen = {}; for (var k in v.seen) seen[k] = v.seen[k]; seen[foe] = 1;
    // 與原 rd() 相同：戰勝後捕捉（敵人 HP 0）必定成功、消耗 1 顆衝擊球；戰勝後捕捉不再另給金幣
    A.set(Object.assign({}, v, { balls: v.balls - 1, mons: mons, seen: seen }));
    S.caught = true;
    var n = Catch.add(foe), name = A.kt[foe].n;
    sfx('catch');
    $('s4-r-ball').style.display = 'none';
    var msg = first ? '🎉 ' + name + ' 加入了你的隊伍！' : '🎉 又抓到一隻 ' + name + '！';
    msg += '　目前 ×' + n;
    var evo = !!window.BraveEvolve.next(foe); // 魔王沒有進化型態
    if (evo) msg += n >= EVOLVE_NEED ? '　🌟 已獲得進化資格！到「夥伴」按進化' : '（再 ' + (EVOLVE_NEED - n) + ' 隻可進化）';
    if (evo && n === EVOLVE_NEED) A.toast('🌟 ' + name + ' 已累積 ' + n + ' 隻，獲得進化資格！到「夥伴」按進化');
    var me = S, ext = !!EXT;
    var done = function () { if (me !== S) return; var xi = me.extInfo || {}; $('s4-r-catch').textContent = msg + (ext ? (xi.msg ? '　' + xi.msg : '') : me.unlocked ? '　🔓 「' + me.unlocked + '」開通了！' : ''); };
    // 衝擊球捕捉小動畫（沿用天空之島的捕捉畫面）
    var sc = window.BraveSky && window.BraveSky.catchScene;
    if (sc) { try { sc(foe, name, $('s4-result')).then(done, done); return; } catch (e) {} }
    done();
  }

  /* ---------- 鍵盤 / 遙控器 ---------- */
  function onKey(e) {
    if (!isOpen) return;
    e.stopPropagation(); // 不讓地圖收到按鍵
    var k = e.key;
    if (document.querySelector('.s8-prize')) return; // 寶箱獎勵視窗：讓「太棒了！」按鈕自己處理
    var chest = $('s4-chest') && $('s4-chest').classList.contains('s5-show');
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); if (!chest) close(); return; } // 抽寶箱時不能跳過
    var scope = chest ? $('s4-chest') : $('s4-start').classList.contains('s4-show') ? $('s4-start') : $('s4-result').classList.contains('s4-show') ? $('s4-result') : null;
    var list = scope ? Array.prototype.slice.call(scope.querySelectorAll('button')).filter(function (b) { return b.offsetParent && !b.disabled; })
      : Array.prototype.slice.call($('s4-choices').children).filter(function (b) { return !b.classList.contains('s4-gone'); }).concat([$('s4-btn-hint'), $('s4-btn-replay')]);
    if (!list.length) return;
    var i = list.indexOf(document.activeElement);
    if (k === 'ArrowRight' || k === 'ArrowDown') { (list[i + 1] || list[0]).focus(); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp') { (list[i - 1] || list[list.length - 1]).focus(); e.preventDefault(); }
  }

  (function seedLoop(n) { var A = api(); if (A && A.get()) { Catch.seed(); return; } if (n < 600) setTimeout(function () { seedLoop(n + 1); }, 1000); })(0);

  /* ---------- 對外 ---------- */
  // 第五階段（天空之島）共用：學習紀錄、單字、語音、音效、HP、世界
  window.BraveShared = { Stats: Stats, words: words, Voice: Voice, sfx: sfx, sfxUnlock: sfxUnlock, img: img, shuffle: shuffle, wait: wait, HP: HP, World: World, isLocked4: isLocked };
  window.BraveStage4 = {
    open: open, close: close, battle: battle, isExt: function () { return !!EXT; }, isLocked: isLocked, catchCount: function (id) { return Catch.count(id); }, canEvolve: function (id) { return Catch.canEvolve(id); },
    tag: function (t) { return (isLocked(t) ? '🔒' : Prog.isCleared(t) ? '⭐' : '') + (t === DRAGON.n ? '魔王・' : '氣球・') + t; },
    // 測試 / 整合報告用（不影響遊戲）
    hp: HP, world: World,
    _debug: { words: words, learned: learned, pickRound: pickRound, score: score, stats: function () { return Stats.load(); }, voiceFailed: Voice.failed, state: function () { return S; } }
  };

  // 正式網址直接進第四階段：…/yuge-adventure/#stage4（不改動原存檔的位置，只開啟第四階段畫面）
  function firstOpenLevel() { for (var i = TIER_ORDER.length - 1; i >= 0; i--) if (!isLocked(TIER_ORDER[i])) return TIER_ORDER[i]; return TIER_ORDER[0]; }
  function routeStage4() {
    if (!/^#stage4$/i.test(location.hash)) return;
    var n = 0;
    (function go() {
      var A = api();
      if (A && A.get() && document.querySelector('.game-root')) { A.toMap(); setTimeout(function () { open(firstOpenLevel()); }, 300); return; }
      if (++n < 300) setTimeout(go, 100);
    })();
  }
  routeStage4();
  window.addEventListener('hashchange', routeStage4);

  // 預覽專用路由（只有預覽版會載入 preview.js 並設定 BRAVE_PREVIEW_ROUTE）
  if (window.BRAVE_PREVIEW_ROUTE) {
    var tries = 0;
    (function waitApp() {
      var A = api();
      if (A && A.get() && document.querySelector('.game-root')) {
        A.toMap();
        if (window.BRAVE_PREVIEW_ROUTE === 'stage4-play') setTimeout(function () { open('初級'); }, 300);
        return;
      }
      if (++tries < 200) setTimeout(waitApp, 100);
    })();
  }
})();
