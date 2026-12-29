/* 天空之島 第 1～4 層地圖寶箱：每層 1 個，只能打開一次（另有 2 個注音寶箱）
 * 獎勵與原遊戲寶箱相同（50 金幣 + 1 份怪獸食物），開過的紀錄另存 bpmf-skychest-v1，不改原存檔欄位
 * 對外：window.BraveSkyChest = { render(box, layer), opened(id), key }
 */
(function () {
  var KEY = 'bpmf-skychest-v1', GOLD = 50, FOOD = 1;
  var IMG = '/assets/ui/treasure/11_treasure_chest.png';
  // 位置（1600×900 地圖座標，避開關卡按鈕與道路）
  var SPOTS = {
    1: [['1a', 425, 660]],
    2: [['2a', 150, 390]],
    3: [['3a', 240, 600]],
    4: [['4a', 728, 250]], 5: [['5a', 728, 250]]
  };
  // 2026-12-25 家長要求：天空之島第二層的寶箱（1 個金幣、2 個注音）重新開啟一次；每份存檔只做一次，其他紀錄都不動
  (function () {
    var ONCE = 'bpmf-reopen-sky2-v1';
    try {
      if (localStorage.getItem(ONCE) || !localStorage.getItem('bpmf-hero-v2')) return;
      [[KEY, /^2a$/], ['bpmf-special-v1', /^sky2-/]].forEach(function (x) {
        var d = JSON.parse(localStorage.getItem(x[0]) || 'null'); if (!d || !d.opened) return;
        var ids = Object.keys(d.opened).filter(function (id) { return x[1].test(id); }); if (!ids.length) return;
        ids.forEach(function (id) { delete d.opened[id]; }); localStorage.setItem(x[0], JSON.stringify(d));
      });
      localStorage.setItem(ONCE, '1');
    } catch (e) {}
  })();
  function load() { var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (!d || typeof d.opened !== 'object' || !d.opened) d = { v: 1, opened: {} }; return d; }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function api() { return window.__braveApi || null; }
  function img(p) { var a = api(); try { return a && a.img ? a.img(p) : p; } catch (e) { return p; } }
  function opened(id) { return !!load().opened[id]; }
  function open(id, b) {
    var a = api(); if (!a) return;
    if (opened(id)) { try { a.sfx('tap'); a.toast('這個寶箱已經空了'); } catch (e) {} return; }
    var d = load(); d.opened[id] = Date.now(); save(d);   // 先記錄，連點也只會拿一次
    var s = a.get();
    a.set(Object.assign({}, s, { gold: s.gold + GOLD, food: s.food + FOOD }));
    b.classList.add('sc-opening');
    try { a.sfx('coin'); } catch (e) {}
    setTimeout(function () {
      b.classList.remove('sc-opening'); b.classList.add('sc-open');
      b.querySelector('.sc-tag').textContent = '空寶箱'; b.setAttribute('aria-label', '空寶箱');
      try { a.reward([{ kind: 'coin', n: GOLD }, { kind: 'food', n: FOOD }], '打開寶箱！'); } catch (e) {}
    }, 650);
  }
  function render(box, layer) {
    if (!box) return;
    (SPOTS[layer] || []).forEach(function (sp) {
      var id = sp[0], done = opened(id);
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'sc-chest' + (done ? ' sc-open' : '');
      b.setAttribute('data-chest', id);
      b.style.left = sp[1] + 'px'; b.style.top = sp[2] + 'px';
      b.setAttribute('aria-label', done ? '空寶箱' : '寶箱');
      b.innerHTML = '<img alt="" src="' + img(IMG) + '"><span class="sc-tag">' + (done ? '空寶箱' : '寶箱') + '</span>';
      b.addEventListener('click', function () { open(id, b); });
      box.appendChild(b);
    });
  }
  window.BraveSkyChest = { render: render, opened: opened, key: KEY, spots: SPOTS };
})();
