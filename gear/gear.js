/* 勇者的裝備：皇冠（原本就有，存在 crown）、寶劍（存在同一份存檔的 items.sword）
 * 皇冠：每張地圖多一個「皇冠寶箱」（第 3 個注音寶箱）、每次過關多送一瓶紅色藥水。
 * 寶劍：打贏魔王後可以用衝擊球收服（打過的魔王可以回去再打）、過關時 20% 機率多送一隻怪獸。不影響戰鬥數值與題目。
 * 對外：window.BraveGear = { hero(存檔), cell, bag, text, buy, win(打敗的怪獸), rate } */
(function () {
  'use strict';
  var PRICE = 5000;
  function A() { return window.__braveApi; }
  function hasSword(s) { return !!(s && s.items && s.items.sword); }
  var BOSS = /^(magicdragon|forest_dragon|sky_dragon|space_dragon|dino_boss)$/;
  function now() { var a = A(); return a && a.get(); }
  // 主角圖：沒有裝備＝原圖
  function hero(s) {
    if (!s) { var a = A(); s = a && a.get(); }
    var h = s && s.hero === 'girl' ? 'girl' : 'boy', k = (s && s.crown ? 'c' : '') + (hasSword(s) ? 's' : '');
    return k ? 'gear/' + h + '_' + k + '.webp' : '/game/' + h + '.png';
  }
  function buy() {
    var a = A(), s = a && a.get(); if (!s) return false;
    if (hasSword(s)) { a.toast('勇者寶劍已經拿在手上了'); return false; }
    if (s.gold < PRICE) { a.toast('金幣還不夠哦'); a.sfx('bad'); return false; }
    a.set(Object.assign({}, s, { gold: s.gold - PRICE, items: Object.assign({}, s.items, { sword: true }) }));
    a.sfx('coin'); a.toast('拿到勇者寶劍了！'); return true;
  }
  function cell(s, x, xs) {
    var own = hasSword(s);
    return xs('button', { className: 'shop-cell' + (own ? ' gear-own' : ''), type: 'button', onClick: buy, children: [
      x('img', { className: 'pack-ico', src: 'gear/sword.webp', alt: '' }),
      x('span', { className: 'pack-name', children: '勇者寶劍' }),
      x('small', { className: 'gear-tip', children: '可以收服魔王' }),
      x('b', { className: 'shop-price', children: own ? '✔ 已經有了' : PRICE + ' 金幣' })] });
  }
  function bag(s, x) {
    var l = [];
    l.push({ key: 'potion', name: '紅色藥水', n: window.BravePotion ? window.BravePotion.count() : 0, desc: '戰鬥中可以喝，夥伴體力 +100。', icon: x('img', { className: 'pack-ico', src: 'stage4/img/potion_red.webp', alt: '' }) });
    if (s && s.crown) l.push({ key: 'crown', name: '勇者皇冠', n: 1, desc: '每張地圖多一個皇冠寶箱！每次過關，還會多送一瓶紅色藥水。', icon: x('img', { className: 'pack-ico', src: 'gear/crown.webp', alt: '' }) });
    if (hasSword(s)) l.push({ key: 'sword', name: '勇者寶劍', n: 1, desc: '打贏魔王後，可以用衝擊球收服牠！過關時還有 20% 的機會，多送一隻怪獸。', icon: x('img', { className: 'pack-ico', src: 'gear/sword.webp', alt: '' }) });
    return l;
  }
  function text(s) { var l = []; if (s.crown) l.push('勇者皇冠'); if (hasSword(s)) l.push('勇者寶劍'); return l.join('、') || '尚無裝備'; }
  // 過關（各世界發完獎勵後呼叫）。foe：剛打敗的怪獸；魔王不能捕捉 → 傳 null，改送一隻已經有的怪獸
  function win(foe) {
    try {
      var a = A(), s = a.get(), l = [];
      if (s.crown && window.BraveHP) { window.BraveHP.addItem('potion_red', 1); l.push(['stage4/img/potion_red.webp', '皇冠送你', '紅色藥水 +1']); }
      if (hasSword(s) && Math.random() < G.rate) {
        if (!foe || BOSS.test(foe) || !a.kt[foe]) { var own = Object.keys(s.mons).filter(function (k) { return a.kt[k] && !BOSS.test(k) && !/_evo2?$/.test(k); }); foe = own[Math.floor(Math.random() * own.length)]; }
        if (foe) {
          var m = Object.assign({}, s.mons); if (m[foe] == null) m[foe] = 0;
          var seen = Object.assign({}, s.seen); seen[foe] = 1; a.set(Object.assign({}, s, { mons: m, seen: seen }));
          if (window.__braveCatch) window.__braveCatch(foe);
          l.push([a.img('/game/' + foe + '.png'), '寶劍多送你一隻', a.kt[foe].n + '！']);
        }
      }
      if (l.length) setTimeout(function () { show(l); }, 1300);
    } catch (e) {}
  }
  var box = null, timer = 0;
  function show(l) {
    if (!box) { box = document.createElement('div'); box.id = 'gear-bonus'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    box.innerHTML = l.map(function (x) { return '<div><img src="' + x[0] + '" alt=""><span>' + x[1] + '<b>' + x[2] + '</b></span></div>'; }).join('');
    box.className = ''; void box.offsetWidth; box.className = 'on'; clearTimeout(timer); timer = setTimeout(function () { box.className = ''; }, l.length > 1 ? 6000 : 4000);
  }
  var G = window.BraveGear = { rate: .2, sword: function () { return hasSword(now()); }, crown: function () { var s = now(); return !!(s && s.crown); }, boss: function (id) { return BOSS.test(id); }, win: win, hero: hero, cell: cell, bag: bag, text: text, buy: buy, price: PRICE };
})();
