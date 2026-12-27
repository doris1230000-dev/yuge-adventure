/* 勇者的裝備：皇冠（原本就有，存在 crown）、寶劍（存在同一份存檔的 items.sword）
 * 只換外觀，不影響戰鬥。對外：window.BraveGear = { hero(存檔), cell, bag, text, buy } */
(function () {
  'use strict';
  var PRICE = 5000;
  function A() { return window.__braveApi; }
  function hasSword(s) { return !!(s && s.items && s.items.sword); }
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
      x('b', { className: 'shop-price', children: own ? '✔ 已經有了' : PRICE + ' 金幣' })] });
  }
  function bag(s, x) {
    var l = [];
    if (s && s.crown) l.push({ key: 'crown', name: '勇者皇冠', n: 1, desc: '戴在勇者頭上的皇冠，閃亮亮！', icon: x('img', { className: 'pack-ico', src: 'gear/crown.webp', alt: '' }) });
    if (hasSword(s)) l.push({ key: 'sword', name: '勇者寶劍', n: 1, desc: '勇者拿在手上的寶劍，會發光！', icon: x('img', { className: 'pack-ico', src: 'gear/sword.webp', alt: '' }) });
    return l;
  }
  function text(s) { var l = []; if (s.crown) l.push('勇者皇冠'); if (hasSword(s)) l.push('勇者寶劍'); return l.join('、') || '尚無裝備'; }
  window.BraveGear = { hero: hero, cell: cell, bag: bag, text: text, buy: buy, price: PRICE };
})();
