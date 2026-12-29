/* 發亮的注音寶箱：每張地圖 2 個，打開是注音小遊戲（沒有戰鬥、答錯不扣任何東西）
 * 看圖、看國字、聽中文 → 射中正確方塊：子音 → 韻母／結合韻 → 聲調；拼完 5 個詞 → 三個寶箱抽一個。
 * 每個寶箱只能完成一次；中途離開不算，可以再來。紀錄另存 bpmf-special-v1，不改原存檔欄位。
 * 對外：window.BraveBpmf = { open(id), close, opened(id), words, spots, prizes, _state } */
(function () {
  'use strict';
  var DIR = 'bpmf/', KEY = 'bpmf-special-v1', COUNT = 5, W0 = 'audio/wordcard/', EN = '/game/';
  // 天空之島、宇宙世界地圖上的位置（1600×900）；森林四區的位置在地圖資料（patch_bundle.py --bpmf）
  var SPOTS = {
    1: [['sky1-a', 1020, 632], ['sky1-b', 1290, 300]],
    2: [['sky2-a', 890, 680], ['sky2-b', 1480, 470]],
    3: [['sky3-a', 960, 190], ['sky3-b', 1410, 720]],
    4: [['sky4-a', 1175, 200], ['sky4-b', 1530, 480]], 5: [['sky5-a', 1175, 200], ['sky5-b', 1530, 480]],
    space1: [['space1-a', 760, 570], ['space1-b', 1420, 570]],
    space2: [['space2-a', 700, 610], ['space2-b', 1440, 610]],
    space3: [['space3-a', 910, 665], ['space3-b', 1490, 625]],
    space4: [['space4-a', 1175, 200], ['space4-b', 1530, 480]], space5: [['space5-a', 1165, 235], ['space5-b', 1510, 480]]
  };
  // 有勇者皇冠時，每張地圖多一個（第 3 個）：皇冠寶箱
  var CROWN = { 1: [1270, 560], 2: [1290, 680], 3: [605, 600], 4: [66, 455], 5: [66, 455], space1: [1090, 590], space2: [1070, 640], space3: [1200, 640], space4: [66, 455], space5: [66, 505],
    dino1: [1100, 660], dino2: [620, 580], dino3: [1035, 712], dino4: [1015, 700], dino5: [1030, 705],
    sea1: [1113, 308], sea2: [458, 98], sea3: [458, 538], sea4: [463, 118], sea5: [458, 128],
    mars1: [428, 392], mars2: [1010, 200], mars3: [735, 240], mars4: [610, 170], mars5: [690, 680] };
  // c：國字、a：子音（ㄧㄨㄩ開頭的字沒有）、b：韻母（兩個符號是結合韻；ㄕㄗㄔ 等自己成音，沒有）、t：聲調 1～4，0＝輕聲
  // lv 1：兩音組合　2：混合　3：結合韻較多。全部是遊戲裡原有的單字與圖片
  function w(zh, img, voice, lv, x, y) { function c(ch, z) { return { c: ch, a: z[0], b: z[1], t: z[2] }; } return { zh: zh, img: img, voice: voice, lv: lv, s: [c(zh[0], x), c(zh[1], y)] }; }
  var ZI = ['ㄗ', '', 0];
  var WORDS = [
    w('杯子', EN + 'en2-cup.png', W0 + 'cup_zh.mp3', 1, ['ㄅ', 'ㄟ', 1], ZI),
    w('獅子', 'words/img/lion.webp', DIR + 'audio/lion_zh.mp3', 1, ['ㄕ', '', 1], ZI),
    w('叉子', EN + 'en2-fork.png', W0 + 'fork_zh.mp3', 1, ['ㄔ', 'ㄚ', 1], ZI),
    w('盤子', EN + 'en2-plate.png', W0 + 'plate_zh.mp3', 1, ['ㄆ', 'ㄢ', 2], ZI),
    w('兔子', EN + 'en-rabbit.png', DIR + 'audio/rabbit_zh.mp3', 1, ['ㄊ', 'ㄨ', 4], ZI),
    w('帽子', EN + 'en2-hat.png', DIR + 'audio/hat_zh.mp3', 1, ['ㄇ', 'ㄠ', 4], ZI),
    w('鼻子', EN + 'en2-nose.png', DIR + 'audio/nose_zh.mp3', 1, ['ㄅ', 'ㄧ', 2], ZI),
    w('雞蛋', 'words/img/egg.webp', W0 + 'egg_zh.mp3', 1, ['ㄐ', 'ㄧ', 1], ['ㄉ', 'ㄢ', 4]),
    w('湯匙', EN + 'en2-spoon.png', W0 + 'spoon_zh.mp3', 1, ['ㄊ', 'ㄤ', 1], ['ㄔ', '', 2]),
    w('汽車', EN + 'en-car.png', DIR + 'audio/car_zh.mp3', 1, ['ㄑ', 'ㄧ', 4], ['ㄔ', 'ㄜ', 1]),
    w('椅子', EN + 'en2-chair.png', W0 + 'chair_zh.mp3', 2, ['', 'ㄧ', 3], ZI),
    w('桌子', EN + 'en2-table.png', W0 + 'table_zh.mp3', 2, ['ㄓ', 'ㄨㄛ', 1], ZI),
    w('襪子', EN + 'en2-socks.png', W0 + 'socks_zh.mp3', 2, ['', 'ㄨㄚ', 4], ZI),
    w('鞋子', EN + 'en2-shoes.png', W0 + 'shoes_zh.mp3', 2, ['ㄒ', 'ㄧㄝ', 2], ZI),
    w('雞腿', 'words/img/chickenleg.webp', W0 + 'chickenleg_zh.mp3', 2, ['ㄐ', 'ㄧ', 1], ['ㄊ', 'ㄨㄟ', 3]),
    w('太陽', 'words/img/sun.webp', W0 + 'sun_zh.mp3', 2, ['ㄊ', 'ㄞ', 4], ['', 'ㄧㄤ', 2]),
    w('牛奶', EN + 'en-milk.png', DIR + 'audio/milk_zh.mp3', 2, ['ㄋ', 'ㄧㄡ', 2], ['ㄋ', 'ㄞ', 3]),
    w('蘋果', EN + 'en-apple.png', DIR + 'audio/apple_zh.mp3', 3, ['ㄆ', 'ㄧㄥ', 2], ['ㄍ', 'ㄨㄛ', 3]),
    w('月亮', 'words/img/moon.webp', W0 + 'moon_zh.mp3', 3, ['', 'ㄩㄝ', 4], ['ㄌ', 'ㄧㄤ', 4]),
    w('眼睛', EN + 'en2-eye.png', DIR + 'audio/eyes_zh.mp3', 3, ['', 'ㄧㄢ', 3], ['ㄐ', 'ㄧㄥ', 1]),
    w('香蕉', EN + 'en-banana.png', DIR + 'audio/banana_zh.mp3', 3, ['ㄒ', 'ㄧㄤ', 1], ['ㄐ', 'ㄧㄠ', 1]),
    w('果汁', EN + 'en-juice.png', DIR + 'audio/juice_zh.mp3', 3, ['ㄍ', 'ㄨㄛ', 3], ['ㄓ', '', 1]),
    // 第二批（2026-12-25）：遊戲裡原有的圖片；兩個三聲相連的詞（小狗、小鳥）會變調，不放
    w('書本', EN + 'en-book.png', DIR + 'audio/book_zh.mp3', 1, ['ㄕ', 'ㄨ', 1], ['ㄅ', 'ㄣ', 3]),
    w('刀子', EN + 'en2-knife.png', DIR + 'audio/knife_zh.mp3', 1, ['ㄉ', 'ㄠ', 1], ZI),
    w('蜜蜂', EN + 'bee.png', DIR + 'audio/bee_zh.mp3', 1, ['ㄇ', 'ㄧ', 4], ['ㄈ', 'ㄥ', 1]),
    w('岩石', EN + 'rock.png', DIR + 'audio/rock_zh.mp3', 2, ['', 'ㄧㄢ', 2], ['ㄕ', '', 2]),
    w('企鵝', EN + 'icepenguin.png', DIR + 'audio/penguin_zh.mp3', 1, ['ㄑ', 'ㄧ', 4], ['', 'ㄜ', 2]),
    w('大樹', 'stage10/img/tree.webp', DIR + 'audio/tree_zh.mp3', 1, ['ㄉ', 'ㄚ', 4], ['ㄕ', 'ㄨ', 4]),
    w('男孩', EN + 'boy.png', DIR + 'audio/boy_zh.mp3', 1, ['ㄋ', 'ㄢ', 2], ['ㄏ', 'ㄞ', 2]),
    w('女孩', EN + 'girl.png', DIR + 'audio/girl_zh.mp3', 1, ['ㄋ', 'ㄩ', 3], ['ㄏ', 'ㄞ', 2]),
    w('地鼠', 'stage9/img/mole.webp', DIR + 'audio/mole_zh.mp3', 1, ['ㄉ', 'ㄧ', 4], ['ㄕ', 'ㄨ', 3]),
    w('草帽', 'stage5/img/hat.webp', DIR + 'audio/strawhat_zh.mp3', 1, ['ㄘ', 'ㄠ', 3], ['ㄇ', 'ㄠ', 4]),
    w('耳朵', EN + 'en2-ear.png', DIR + 'audio/ear_zh.mp3', 2, ['', 'ㄦ', 3], ['ㄉ', 'ㄨㄛ', 0]),
    w('皮球', EN + 'en-ball.png', DIR + 'audio/ball_zh.mp3', 2, ['ㄆ', 'ㄧ', 2], ['ㄑ', 'ㄧㄡ', 2]),
    w('大碗', EN + 'en2-bowl.png', DIR + 'audio/bowl_zh.mp3', 2, ['ㄉ', 'ㄚ', 4], ['', 'ㄨㄢ', 3]),
    w('大床', EN + 'en2-bed.png', DIR + 'audio/bed_zh.mp3', 2, ['ㄉ', 'ㄚ', 4], ['ㄔ', 'ㄨㄤ', 2]),
    w('開水', EN + 'en-water.png', DIR + 'audio/water_zh.mp3', 2, ['ㄎ', 'ㄞ', 1], ['ㄕ', 'ㄨㄟ', 3]),
    w('章魚', EN + 'octopus.png', DIR + 'audio/octopus_zh.mp3', 2, ['ㄓ', 'ㄤ', 1], ['', 'ㄩ', 2]),
    w('烏龜', EN + 'turtle.png', DIR + 'audio/turtle_zh.mp3', 2, ['', 'ㄨ', 1], ['ㄍ', 'ㄨㄟ', 1]),
    w('火山', 'stage10/img/volcano.webp', DIR + 'audio/volcano_zh.mp3', 2, ['ㄏ', 'ㄨㄛ', 3], ['ㄕ', 'ㄢ', 1]),
    w('怪獸', EN + 'cyclops.png', DIR + 'audio/monster_zh.mp3', 2, ['ㄍ', 'ㄨㄞ', 4], ['ㄕ', 'ㄡ', 4]),
    w('飛船', 'stage9/img/ship.webp', DIR + 'audio/ship_zh.mp3', 2, ['ㄈ', 'ㄟ', 1], ['ㄔ', 'ㄨㄢ', 2]),
    w('小貓', EN + 'en-cat.png', DIR + 'audio/cat_zh.mp3', 2, ['ㄒ', 'ㄧㄠ', 3], ['ㄇ', 'ㄠ', 1]),
    w('小魚', EN + 'en-fish.png', DIR + 'audio/fish_zh.mp3', 2, ['ㄒ', 'ㄧㄠ', 3], ['', 'ㄩ', 2]),
    w('柳橙', EN + 'en-orange.png', DIR + 'audio/orange_zh.mp3', 3, ['ㄌ', 'ㄧㄡ', 3], ['ㄔ', 'ㄥ', 2]),
    w('恐龍', EN + 'dino.png', DIR + 'audio/dino_zh.mp3', 3, ['ㄎ', 'ㄨㄥ', 3], ['ㄌ', 'ㄨㄥ', 2]),
    w('星球', 'stage9/img/planet.webp', DIR + 'audio/planet_zh.mp3', 3, ['ㄒ', 'ㄧㄥ', 1], ['ㄑ', 'ㄧㄡ', 2]),
    w('寶箱', 'bpmf/chest.webp', DIR + 'audio/chest_zh.mp3', 3, ['ㄅ', 'ㄠ', 3], ['ㄒ', 'ㄧㄤ', 1]),
    w('藥水', 'stage4/img/potion_red.webp', DIR + 'audio/potion_zh.mp3', 3, ['', 'ㄧㄠ', 4], ['ㄕ', 'ㄨㄟ', 3]),
    w('水晶', 'stage8/img/crystal_blue.webp', DIR + 'audio/crystal_zh.mp3', 3, ['ㄕ', 'ㄨㄟ', 3], ['ㄐ', 'ㄧㄥ', 1]),
    w('果凍', EN + 'jelly.png', DIR + 'audio/jelly_zh.mp3', 3, ['ㄍ', 'ㄨㄛ', 3], ['ㄉ', 'ㄨㄥ', 4])
  ];
  var POOL = {
    a: 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ'.split(''),
    b: 'ㄚㄛㄜㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ'.split(''),
    bb: ['ㄧㄥ', 'ㄨㄛ', 'ㄧㄠ', 'ㄧㄚ', 'ㄨㄞ', 'ㄨㄢ', 'ㄧㄡ', 'ㄧㄝ', 'ㄨㄟ', 'ㄨㄚ', 'ㄧㄤ', 'ㄧㄢ', 'ㄩㄝ', 'ㄨㄥ', 'ㄨㄤ']
  };
  // 聽起來太像的不會同時出現
  var ALIKE = [['ㄓ', 'ㄗ'], ['ㄔ', 'ㄘ'], ['ㄕ', 'ㄙ'], ['ㄋ', 'ㄌ'], ['ㄌ', 'ㄖ'], ['ㄈ', 'ㄏ'], ['ㄢ', 'ㄤ'], ['ㄣ', 'ㄥ'], ['ㄛ', 'ㄜ'], ['ㄧㄢ', 'ㄧㄤ'], ['ㄨㄢ', 'ㄨㄤ'], ['ㄜ', 'ㄦ'], ['ㄧㄝ', 'ㄩㄝ']];
  // 完成後三選一：八種獎品每次隨機放三種（怪獸：遊戲裡原有的基本型；宇宙怪獸只會在宇宙世界的寶箱抽到）
  var PRIZES = [
    { id: 'gold_food', gold: 200, food: 10, text: '200 金幣 ＋ 10 份怪獸食物' },
    { id: 'monster', mon: 1, text: '隨機 1 隻怪獸' },
    { id: 'balls', balls: 5, text: '5 顆衝擊球' },
    { id: 'potion', potion: 5, text: '5 瓶紅色藥水' },
    { id: 'gift', gold: 100, food: 5, balls: 2, potion: 2, text: '星星大禮包' },
    { id: 'rain', rain: 1, text: '幸運金幣雨' },
    { id: 'feast', food: 20, text: '食物大餐：20 份怪獸食物' },
    { id: 'buddy', mon: 1, buddy: 1, text: '進化好夥伴' }
  ];
  var COSMIC = ['star_baby', 'nebula_owl', 'bubble_fish', 'clock_beast', 'origami_bird', 'lantern_beast', 'dice_beast', 'umbrella_beast', 'peacock_beast'];

  function load() { var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (!d || typeof d.opened !== 'object' || !d.opened) d = { v: 1, opened: {} }; if (!Array.isArray(d.recent)) d.recent = []; return d; }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function opened(id) { return !!load().opened[id]; }
  // 依地圖選 5 個詞：森林＝第 1～2 級、其他世界＝全部；沒玩過的先出，再來是最久沒玩到的，全部輪完才會重複；「某子」一次最多 2 個
  function pick(id) {
    var lv = /^(sky|space|dino|sea)/.test(id) ? 3 : 2, rec = load().recent, zi = 0, out = [];
    function age(x) { var i = rec.indexOf(x.zh); return i < 0 ? 999 : i; } // 越大＝越久沒玩
    var l = SH().shuffle(WORDS.filter(function (x) { return x.lv <= lv; })).sort(function (x, y) { return age(y) - age(x); });
    l.forEach(function (x) { var z = x.zh[1] === '子'; if (out.length < COUNT && (!z || zi < 2)) { out.push(x); if (z) zi++; } });
    return SH().shuffle(out);
  }
  var TONE = { 1: ['一聲', 'M8 50H92'], 2: ['二聲', 'M18 84L82 16'], 3: ['三聲', 'M10 22L50 80L90 22'], 4: ['四聲', 'M18 16L82 84'], 0: ['輕聲', ''] };
  var COLORS = [['#ff7a8a', '#d8365a'], ['#ffa93a', '#d9700a'], ['#5fc552', '#2f8f2a'], ['#5ab0ff', '#2468c8'], ['#b98aff', '#7040c8']];
  function SH() { return window.BraveShared; } function A() { return window.__braveApi; }
  function $(id) { return document.getElementById(id); }
  function wait(ms) { return SH().wait(ms); }
  function svg(t) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + (t === 0 ? '<circle cx="50" cy="50" r="24" fill="currentColor"/>' : '<path d="' + TONE[t][1] + '" fill="none" stroke="currentColor" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg>'; }

  var root, stage, S = null, isOpen = false;
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'bp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '注音打方塊');
    root.innerHTML = '<div id="bp-stage"><img class="s5-bg" src="stage6/img/sky2-battle.webp" alt="">' +
      '<div id="bp-steps"></div><div id="bp-blocks"></div><div id="bp-msg" role="status"></div>' +
      '<div id="bp-hero"><img id="bp-hero-img" alt=""></div><div id="bp-box"><img src="' + DIR + 'chest.webp" alt=""><div id="bp-stars"></div></div>' +
      '<div id="bp-card"><button id="bp-say" type="button" aria-label="再聽一次">🔊</button><img id="bp-pic" alt=""><div id="bp-c0"></div><div id="bp-c1"></div></div>' +
      '<button class="s5-back" id="bp-back" type="button">← 回地圖</button><div id="bp-fx"></div><div id="bp-result" class="s5-overlay"></div></div>';
    document.body.appendChild(root); stage = $('bp-stage');
    $('bp-say').addEventListener('click', function () { if (S && S.w) say(); });
    $('bp-back').addEventListener('click', function () { SH().sfx('tap'); close(); });
    window.addEventListener('resize', fit); window.addEventListener('keydown', onKey, true); // window：比底下的地圖先收到按鍵
  }
  function fit() { if (stage) stage.style.transform = 'scale(' + Math.min(window.innerWidth / 1600, window.innerHeight / 900) + ')'; }
  var had = false, from = null;
  function open(id) {
    if (isOpen || !A() || !A().get()) return;
    if (opened(id)) { SH().sfx('tap'); A().toast('這個寶箱已經空了'); return; }
    build(); SH().sfxUnlock(); SH().Voice.unlock(); isOpen = true; from = document.activeElement;
    var h = document.documentElement.classList; had = h.contains('brave-overlay'); h.add('brave-overlay'); root.classList.add('bp-open'); h.add('bp-playing'); fit(); start(id, from && from.matches && from.matches(':focus-visible'));
  }
  function close() {
    if (!isOpen) return; SH().Voice.stop(); S = null; isOpen = false; root.classList.remove('bp-open'); document.documentElement.classList.remove('bp-playing'); if (!had) document.documentElement.classList.remove('brave-overlay');
    refresh(); if (from && from.isConnected) try { from.focus({ preventScroll: true }); } catch (e) {}
  }
  // 地圖上的寶箱換成「空寶箱」（森林地圖由原遊戲重畫）
  function refresh() {
    [].forEach.call(document.querySelectorAll('.bp-mapbox'), function (b) { mark(b); });
    A().set(Object.assign({}, A().get()));
  }
  function mark(b) { var id = b.getAttribute('data-special'), o = opened(id), c = /-c$/.test(id); b.classList.toggle('bp-crown', c); b.classList.toggle('bp-empty', o); b.setAttribute('aria-label', o ? '空寶箱' : c ? '發亮的皇冠寶箱' : '發亮的注音寶箱'); b.lastChild.textContent = o ? '空寶箱' : c ? '皇冠寶箱' : '注音寶箱'; }
  function say() { S.vt = (S.vt || 0) + 1; return SH().Voice.play(S.w.voice); }
  // 單一注音的真人錄音（bpmf/audio/zy/）；還沒錄的注音不會出現在這裡，改唸中文詞
  var ZY = { 'ㄅ': 'b', 'ㄆ': 'p', 'ㄇ': 'm', 'ㄈ': 'f', 'ㄉ': 'd', 'ㄊ': 't', 'ㄋ': 'n', 'ㄌ': 'l', 'ㄍ': 'g', 'ㄎ': 'k', 'ㄏ': 'h', 'ㄐ': 'j',
    'ㄑ': 'q', 'ㄒ': 'x', 'ㄓ': 'zh', 'ㄔ': 'ch', 'ㄕ': 'sh', 'ㄖ': 'r', 'ㄗ': 'z', 'ㄘ': 'c', 'ㄙ': 's', 'ㄚ': 'a', 'ㄛ': 'o', 'ㄜ': 'e' };
  function zySrc(z) { return ZY[z] ? DIR + 'audio/zy/' + ZY[z] + '.mp3' : ''; }
  // 只有選錯才唸注音：先唸正確的注音，再唸一次中文詞
  function sayHint(z) {
    var me = S, src = zySrc(z), t; if (!src) return say();
    t = S.vt = (S.vt || 0) + 1;
    return SH().Voice.play(src).then(function () { return wait(250); }).then(function () { if (me === S && S.vt === t) return say(); });
  }
  function msg(t, bad) { var m = $('bp-msg'); m.textContent = t; m.className = ''; void m.offsetWidth; m.className = 'bp-show' + (bad ? ' bp-bad' : ''); }
  function cls(id, c) { var e = $(id); e.className = ''; void e.offsetWidth; e.className = c; }
  function stars() { $('bp-stars').innerHTML = S.list.map(function (x, i) { return '<i class="' + (i < S.done ? 'bp-on' : '') + '">★</i>'; }).join(''); }

  /* ---------- 流程 ---------- */
  function start(id, keys) {
    $('bp-result').classList.remove('s5-show'); $('bp-result').innerHTML = '';
    S = { id: id, list: pick(id), q: -1, done: 0, busy: true, w: null, ci: 0, step: '', keys: keys, blocks: [] };
    $('bp-hero-img').src = SH().img('/game/' + A().get().lead + '.png'); $('bp-hero').className = $('bp-box').className = '';
    SH().Voice.preload(S.list.map(function (x) { return x.voice; }).concat(S.list.reduce(function (l, x) { return l.concat(x.s.map(function (c) { return zySrc(c.a); }), x.s.map(function (c) { return zySrc(c.b); })); }, []).filter(function (x, i, l) { return x && l.indexOf(x) === i; })));
    stars(); next();
  }
  function next() {
    S.q++; S.w = S.list[S.q]; S.ci = 0; S.step = steps(S.w.s[0])[0];
    $('bp-pic').src = SH().img(S.w.img); $('bp-pic').alt = S.w.zh; ask(); say();
  }
  function steps(c) { return (c.a ? ['a'] : []).concat(c.b ? ['b'] : [], ['t']); }
  // 國字旁邊的直寫注音；done：已經拼好的步驟數，here：正在拼
  function charHtml(c, done, here) {
    var st = steps(c), rows = '', n = c.a.length + c.b.length, h = 72, ta = done >= st.length, bi = c.a ? 1 : 0;
    if (c.a) rows += done > 0 ? '<i>' + c.a + '</i>' : '<i class="bp-q' + (here ? ' bp-here' : '') + '">?</i>';
    if (c.b) for (var i = 0; i < c.b.length; i++) rows += done > bi ? '<i>' + c.b[i] + '</i>' : '<i class="bp-q' + (here && done === bi ? ' bp-here' : '') + '">?</i>';
    // 聲調位置：輕聲在最上面，其他在最後一個符號右上
    var top = 131 - n * h / 2, y = top + (n - 1) * h - 4, mark = '';
    if (ta) mark = c.t === 1 ? '' : c.t === 0 ? '<span style="position:absolute;left:16px;top:' + (top - 34) + 'px;width:42px;height:42px;display:block">' + svg(0) + '</span>' : svg(c.t).replace('<svg', '<svg style="top:' + y + 'px"');
    else mark = '<i class="bp-tq' + (here && done === st.length - 1 ? ' bp-here' : '') + '" style="top:' + y + 'px">?</i>';
    return '<div class="bp-char' + (here ? ' bp-cur' : '') + (ta ? ' bp-done' : '') + '"><b>' + c.c + '</b><div class="bp-col">' + rows + mark + '</div></div>';
  }
  function draw() {
    S.w.s.forEach(function (c, i) { var st = steps(c); $('bp-c' + i).innerHTML = charHtml(c, i < S.ci ? 9 : i > S.ci ? 0 : st.indexOf(S.step), i === S.ci && !S.all); });
    if (S.all) return;
    var c = S.w.s[S.ci], st = steps(c), now = st.indexOf(S.step), nm = { a: '子音', b: c.b.length > 1 ? '結合韻' : '韻母', t: '聲調' };
    $('bp-steps').innerHTML = st.map(function (k, i) { return '<span class="' + (i === now ? 'bp-now' : i < now ? 'bp-ok' : '') + '">' + (i < now ? '✓ ' : '') + nm[k] + '</span>'; }).join('<i>▶</i>');
  }
  function answer() { return S.w.s[S.ci][S.step]; }
  function choices() {
    var ans = answer(); if (S.step === 't') return [1, 2, 3, 4, 0];
    var p = S.step === 'a' ? POOL.a : ans.length > 1 ? POOL.bb : POOL.b;
    var out = [ans]; SH().shuffle(p).forEach(function (x) {
      if (out.length < 4 && out.indexOf(x) < 0 && !out.some(function (o) { return ALIKE.some(function (g) { return g.indexOf(x) >= 0 && g.indexOf(o) >= 0; }); })) out.push(x);
    });
    return SH().shuffle(out);
  }
  function ask() {
    S.all = false; draw(); var box = $('bp-blocks'); box.innerHTML = '';
    S.blocks = choices().map(function (v, i) {
      var b = document.createElement('button'), t = S.step === 't'; b.type = 'button'; b._v = v;
      b.className = 'bp-block' + (t ? ' bp-tone' : String(v).length > 1 ? ' bp-two' : ''); b.style.setProperty('--c1', COLORS[i][0]); b.style.setProperty('--c2', COLORS[i][1]);
      b.setAttribute('aria-label', t ? TONE[v][0] : v);
      b.innerHTML = t ? svg(v) + '<small>' + TONE[v][0] + '</small>' : '<span>' + String(v).split('').map(function (x) { return '<em style="font-style:normal">' + x + '</em>'; }).join('') + '</span>';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (S) S.keys = false; shoot(b); });
      b.addEventListener('click', function (e) { if (e.detail === 0) shoot(b); }); // 遙控器確認鍵
      box.appendChild(b); return b;
    });
    S.busy = false; if (S.keys) S.blocks[0].focus();
  }
  function beam(b) {
    var x0 = 250, y0 = 600, x = b.offsetLeft + b.offsetWidth / 2, y = 172 + b.offsetHeight / 2, e = document.createElement('div');
    e.className = 'bp-beam'; e.style.left = x0 + 'px'; e.style.top = y0 + 'px'; e.style.width = Math.hypot(x - x0, y - y0) + 'px'; e.style.transform = 'rotate(' + Math.atan2(y - y0, x - x0) + 'rad)';
    $('bp-fx').appendChild(e); setTimeout(function () { e.remove(); }, 330);
  }
  function shoot(b) {
    if (!S || S.busy) return;
    var me = S; SH().sfxUnlock(); beam(b); cls('bp-hero', 'bp-shoot');
    if (b._v !== answer()) { // 選錯：不扣任何東西，正確的方塊動一下當提示，再唸一次
      SH().sfx('tap'); msg('再聽一次，看看哪個方塊在動！'); sayHint(answer());
      S.blocks.forEach(function (x) { if (x._v === answer()) { x.classList.remove('bp-hint'); void x.offsetWidth; x.classList.add('bp-hint'); } });
      return;
    }
    S.vt = (S.vt || 0) + 1; S.busy = true; SH().sfx('pop'); SH().Voice.stop(); // 答對：只有音效，不唸注音（使用者說連續打會覺得延遲）
    b.classList.add('bp-pop'); S.blocks.forEach(function (x) { if (x !== b) x.classList.add('bp-off'); });
    var st = steps(S.w.s[S.ci]), i = st.indexOf(S.step);
    if (i < st.length - 1) S.step = st[i + 1];
    else if (S.ci < S.w.s.length - 1) { S.ci++; S.step = steps(S.w.s[S.ci])[0]; msg('「' + S.w.s[S.ci - 1].c + '」拼好了！'); SH().sfx('ok'); }
    else return wordDone();
    draw(); wait(480).then(function () { if (me === S) ask(); });
  }
  function wordDone() {
    var me = S; S.all = true; S.ci = 9; draw(); SH().sfx('combo'); /* 整個詞拼完：上升的四個小音 */ msg(S.w.zh + '，答對了！');
    wait(500).then(function () { if (me === S) return say(); })
      .then(function () { if (me !== S) return; S.done++; stars(); SH().sfx('coin'); cls('bp-box', 'bp-shake'); return wait(800); })
      .then(function () { if (me !== S) return; if (S.done < S.list.length) return next(); S.w = null; SH().sfx('win'); msg('注音都拼好了，寶箱打開了！'); cls('bp-box', 'bp-open'); return wait(1300).then(function () { if (me === S) prize(); }); });
  }

  /* ---------- 完成：三個寶箱抽一個 ---------- */
  var COIN = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffc928" stroke="#a86400" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="#e8a317" stroke-width="3"/><path d="M32 17l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L32 40.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="#fff6c2" stroke="#d98a00" stroke-width="1.5"/></svg>';
  function pool(id) { var kt = A().kt, l = window.BraveEvolve ? window.BraveEvolve.bases : []; return l.filter(function (m) { return kt[m] && (/^space/.test(id) || COSMIC.indexOf(m) < 0) && !(window.BraveDino && window.BraveDino.mons.concat(window.BraveSea.mons, window.BraveMars.mons).indexOf(m) >= 0); /* 火星、恐龍、海底怪獸只在自己的世界遇到 */ }); }
  // 進化好夥伴：已經有的基本型怪獸，優先挑還沒集滿進化數量的
  function buddies() {
    var E = window.BraveEvolve, v = A().get(); if (!E) return [];
    var l = E.bases.filter(function (m) { return v.mons[m] != null && A().kt[m]; }), need = l.filter(function (m) { return E.have(m) < E.need; });
    return need.length ? need : l;
  }
  function icons(p, mon) {
    if (p.mon) return mon ? '<img class="bp-mon" src="' + SH().img('/game/' + mon + '.png') + '" alt="">' : '<em>' + (p.buddy ? '🐾' : '❓') + '</em>';
    return (p.gold || p.rain ? COIN : '') + (p.food ? '<em>🍖</em>' : '') + (p.balls ? '<img src="' + SH().img('/game/ball-shock.png') + '" alt="">' : '') + (p.potion ? '<img src="stage4/img/potion_red.webp" alt="">' : '');
  }
  function give(p) {
    if (p.rain) p = Object.assign({}, p, { gold: 100 + 10 * Math.floor(Math.random() * 41) }); // 100～500
    var a = A(), v = a.get(), n = Object.assign({}, v, { gold: v.gold + (p.gold || 0), food: v.food + (p.food || 0), balls: v.balls + (p.balls || 0) }), mon = null, first = false;
    if (p.mon) {
      var l = p.buddy ? buddies() : pool(S.id); mon = l[Math.floor(Math.random() * l.length)]; first = v.mons[mon] == null;
      n.mons = Object.assign({}, v.mons); if (first) n.mons[mon] = 0; n.seen = Object.assign({}, v.seen); n.seen[mon] = 1;
    }
    var d = load(); d.opened[S.id] = { prize: p.id, mon: mon || undefined, at: Date.now() }; d.recent = S.list.map(function (x) { return x.zh; }).concat(d.recent).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, WORDS.length); save(d);
    if (p.potion) SH().HP.addItem('potion_red', p.potion);
    a.set(n); if (mon && window.__braveCatch) window.__braveCatch(mon);
    var E = window.BraveEvolve, have = mon && E ? E.have(mon) : 0;
    return { p: p, mon: mon, evo: mon && E ? (have < E.need ? '收服 ' + have + '/' + E.need + ' 可進化' : '可以進化了！到「夥伴」看看') : '', text: mon ? a.kt[mon].n + (first ? ' 加入了你的隊伍！' : ' 又來了一隻！') : p.text };
  }
  // 跟其他寶箱一樣的「打開寶箱！」彈跳視窗：獎品圖示＋數量，按「太棒了！」關閉
  function popup(r) {
    var p = r.p, stop = null;
    return new Promise(function (res) {
      function row(ic, n, t) { return '<div class="reward-row">' + ic + '<span class="reward-text">' + (n ? '<b>+' + n + '</b> ' : '') + t + '</span></div>'; }
      var ov = document.createElement('div'), rows = '', a = A(); ov.className = 'reward-overlay bp-popup'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '打開寶箱！');
      if (p.gold) rows += row(COIN, p.gold, '金幣'); if (p.food) rows += row('<em>🍖</em>', p.food, '怪獸食物');
      if (p.balls) rows += row('<img src="' + SH().img('/game/ball-shock.png') + '" alt="">', p.balls, '衝擊球');
      if (p.potion) rows += row('<img src="stage4/img/potion_red.webp" alt="">', p.potion, '紅色藥水');
      if (r.mon) rows = '<img class="bp-popmon" src="' + SH().img('/game/' + r.mon + '.png') + '" alt=""><div class="reward-row"><span class="reward-text"><b>' + a.kt[r.mon].n + '</b><br>' + r.text.slice(a.kt[r.mon].n.length + 1) + (r.evo ? '<br><small>' + r.evo + '</small>' : '') + '</span></div>';
      if (p.id === 'gift') { ov.classList.add('bp-gift'); rows = '<div class="bp-rows">' + rows + '</div>'; }
      ov.innerHTML = '<div class="reward-card"><div class="reward-title">打開寶箱！' + (/^(gift|rain|feast|buddy)$/.test(p.id) ? '<br>' + p.text.split('：')[0] : '') + '</div>' + rows + '<button type="button" class="reward-btn">太棒了！</button></div>';
      if (p.rain) { // 金幣雨：十枚金幣落下一次、數字滾動後停下（按一下可以直接停）
        ov.insertAdjacentHTML('afterbegin', '<div class="bp-rain" aria-hidden="true">' + [4, 14, 24, 33, 43, 54, 64, 74, 84, 93].map(function (x, i) { return '<i style="left:' + x + '%;animation-delay:' + (i * 7 % 10) * .11 + 's">' + COIN + '</i>'; }).join('') + '</div>');
        var nb = ov.querySelector('.reward-text b'), tm = setInterval(function () { nb.textContent = '+' + (100 + 10 * Math.floor(Math.random() * 41)); }, 80);
        stop = function () { clearInterval(tm); clearTimeout(te); stop = null; nb.textContent = '+' + p.gold; nb.classList.add('bp-stop'); SH().sfx('win'); };
        nb.textContent = '+100'; var te = setTimeout(function () { if (stop) stop(); }, 1900);
      }
      document.body.appendChild(ov); var b = ov.querySelector('.reward-btn'), t0 = Date.now(), shut = false;
      b.addEventListener('click', function () { if (shut || Date.now() - t0 < 350) return; if (stop) { stop(); t0 = Date.now(); return; } shut = true; SH().sfx('tap'); ov.remove(); res(); }); b.focus({ preventScroll: true });
    });
  }
  function prize() {
    var me = S, ps = SH().shuffle(PRIZES.filter(function (p) { return !p.buddy || buddies().length; })).slice(0, 3), box = $('bp-result'); S.prizes = ps;
    box.innerHTML = '<div class="s5-card-big"><div class="s5-ribbon">🎁 來抽寶箱！</div><div class="bp-ptitle" id="bp-ptitle">注音都拼對了！選一個寶箱打開吧！</div><div class="bp-picks">' + ps.map(function (p, i) {
      return '<button class="bp-pick" type="button" aria-label="寶箱 ' + (i + 1) + '"><img class="bp-pbox" src="' + DIR + 'chest.webp" alt=""><div class="bp-pin"></div><b></b></button>';
    }).join('') + '</div><button class="s5-btn s5-go" id="bp-ok" type="button">太好了！</button></div>';
    box.classList.add('s5-show'); $('bp-ok').addEventListener('click', function () { SH().sfx('tap'); close(); });
    var bs = [].slice.call(box.querySelectorAll('.bp-pick')); if (S.keys) bs[0].focus();
    function show(b, p, r) { b.querySelector('.bp-pin').innerHTML = icons(p, r && r.mon); b.querySelector('b').textContent = r ? r.text : p.text; b.classList.add('bp-shown'); }
    bs.forEach(function (b, i) { b.addEventListener('click', function () {
      if (me !== S || S.got) return; var r = S.got = give(ps[i]); S.gotId = ps[i].id; SH().Voice.stop(); SH().sfx('coin'); b.classList.add('bp-shake');
      wait(700).then(function () { if (me !== S) return; b.classList.remove('bp-shake'); b.classList.add('bp-win'); show(b, ps[i], r); $('bp-ptitle').textContent = '🎉 ' + (r.mon ? r.text : '抽到了：' + r.text + '！'); SH().sfx(r.mon ? 'catch' : 'win'); return wait(500); })
        .then(function () { if (me === S) return popup(r); })
        .then(function () { if (me === S && r.p.rain) { var t = '幸運金幣雨 ' + r.p.gold + ' 金幣'; b.querySelector('b').textContent = t; $('bp-ptitle').textContent = '🎉 抽到了：' + t + '！'; } })
        .then(function () { if (me !== S) return; bs.forEach(function (o, j) { if (o !== b) { o.classList.add('bp-lose'); show(o, ps[j]); } }); $('bp-ok').classList.add('bp-on'); if (S.keys) $('bp-ok').focus(); });
    }); });
    SH().Voice.play('audio/sky4/pick_chest_zh.mp3').then(function () { if (me === S && !S.got) SH().Voice.play('audio/sky4/pick_chest_en.mp3'); });
  }
  /* ---------- 遙控器 ---------- */
  function onKey(e) {
    if (!isOpen) return; var k = e.key, res = $('bp-result').classList.contains('s5-show'), cur = document.activeElement, pop = document.querySelector('.bp-popup'); e.stopImmediatePropagation();
    if (pop) { var pb = pop.querySelector('.reward-btn'); if (cur !== pb || !/^(Enter| )$/.test(k)) { e.preventDefault(); pb.focus(); } if (S) S.keys = true; return; } // 獎品視窗：只有「太棒了！」
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); if (!res || $('bp-ok').classList.contains('bp-on')) close(); return; } // 抽寶箱時不能跳過
    if (!root.contains(cur) && /^(Enter| )$/.test(k)) { e.preventDefault(); return; }
    if (!/^Arrow/.test(k)) return; e.preventDefault(); if (!S) return; S.keys = true;
    if (!res && k === 'ArrowDown') return $(cur === $('bp-say') ? 'bp-back' : 'bp-say').focus();
    if (!res && k === 'ArrowUp' && cur === $('bp-back')) return $('bp-say').focus();
    var l = !res ? S.blocks : $('bp-ok').classList.contains('bp-on') ? [$('bp-ok')] : [].slice.call(root.querySelectorAll('.bp-pick')), i = l.indexOf(cur);
    if (i < 0) return l[0] && l[0].focus(); if (/Up|Down/.test(k)) return;
    l[(i + (k === 'ArrowRight' ? 1 : l.length - 1)) % l.length].focus();
  }
  // 天空之島、宇宙世界：跟著原本的地圖寶箱一起畫上去
  (function hook() {
    var C = window.BraveSkyChest; if (!C) return setTimeout(hook, 200); var old = C.render;
    C.render = function (box, layer) {
      old.call(C, box, layer); if (!box) return;
      var cr = CROWN[layer], l = SPOTS[layer] || [];
      if (cr && window.BraveGear && window.BraveGear.crown()) l = l.concat([[(/^\d/.test(layer) ? 'sky' : '') + layer + '-c', cr[0], cr[1]]]);
      l.forEach(function (sp) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'bp-mapbox'; b.setAttribute('data-special', sp[0]); b.style.left = sp[1] + 'px'; b.style.top = sp[2] + 'px';
        b.innerHTML = '<img alt="" src="' + DIR + 'chest.webp"><span></span>'; mark(b); b.addEventListener('click', function () { open(sp[0]); }); box.appendChild(b);
      });
    };
  })();
  window.BraveBpmf = { open: open, close: close, opened: opened, words: WORDS, spots: SPOTS, prizes: PRIZES, pick: pick, pool: pool, _state: function () { return S; }, _answer: answer, _zy: ZY };
})();
