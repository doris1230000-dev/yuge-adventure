/* 大地圖選單：原始森林（各區域）／天空之島（各層）。有開放（已解鎖）才能過去。 */
(function () {
  'use strict';
  var A = function () { return window.__braveApi; };
  var SH = function () { return window.BraveShared; };
  var FOREST = ['dawn', 'creek', 'castle', 'frost']; // 原始森林的四個地圖區域（'balloon' 只是氣球戰鬥的場景）
  var btn, menu, isMenu = false;

  function $(id) { return document.getElementById(id); }
  function preview() { return !!window.BRAVE_PREVIEW_ROUTE; }
  function zoneOpen(i) { // 第一區一直開放；之後要先擊敗前一區的魔法龍王
    if (i === 0) return true;
    var s = A() && A().get(); return !!(s && s.bossDefeated && s.bossDefeated[FOREST[i - 1]]) || (preview() && i <= 3);
  }
  function skyOpen() { return !!(SH() && SH().World.has('sky')) || preview(); }
  function sky3Open() { return !!(window.BraveSky2 && window.BraveSky2._prog && window.BraveSky2._prog.allDone()) || preview(); }
  function sky4Open() { return !!(window.BraveSky3 && window.BraveSky3._prog && window.BraveSky3._prog.allDone()) || preview(); }
  function sky2Open() { return !!(window.BraveSky && window.BraveSky.allDone && window.BraveSky.allDone()) || preview(); }

  function closeOverlays() {
    if (window.BraveSky && window.BraveSky.close) window.BraveSky.close();
    if (window.BraveSky2 && window.BraveSky2.close) window.BraveSky2.close();
    if (window.BraveSky3 && window.BraveSky3.close) window.BraveSky3.close();
    if (window.BraveSky4 && window.BraveSky4.close) window.BraveSky4.close();
    if (window.BraveStage4 && window.BraveStage4.close) window.BraveStage4.close();
    document.documentElement.classList.remove('brave-overlay');
  }
  function say(t) { var a = A(); if (a) a.toast(t); }
  function sfx(n) { var s = SH(); if (s) { try { s.sfxUnlock(); s.sfx(n); } catch (e) {} } }

  function goZone(id) {
    var a = A(); closeMenu(); closeOverlays();
    var s = a.get();
    var go = function () { if (a.get().zone !== id) a.goZone(id); else say('你已經在這裡了'); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 350); } else go();
  }
  function goSky(n) {
    closeMenu(); closeOverlays();
    var a = A(); var go = function () { (n === 1 ? window.BraveSky : n === 2 ? window.BraveSky2 : n === 3 ? window.BraveSky3 : window.BraveSky4).open(n); };
    if (a.screen() !== 'map') { a.toMap(); setTimeout(go, 350); } else go();
  }

  function item(label, sub, cls, ok, why, fn, here) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = 'wm-item ' + cls + (ok ? '' : ' wm-lock') + (here ? ' wm-here' : '');
    b.innerHTML = (ok ? '' : '🔒 ') + label + '<small>' + (ok ? sub : why) + '</small>';
    b.addEventListener('click', function () { if (!ok) { sfx('bad'); say(why); return; } sfx('tap'); fn(); });
    return b;
  }
  function render() {
    var a = A(), s = a.get(), names = {};
    a.Pa.forEach(function (z) { names[z.id] = z.name; });
    var f = $('wm-forest'), k = $('wm-sky'); f.innerHTML = ''; k.innerHTML = '';
    FOREST.forEach(function (id, i) {
      var ok = zoneOpen(i);
      f.appendChild(item(names[id], s.zone === id ? '目前位置' : '點一下前往', '', ok, '先擊敗「' + names[FOREST[i - 1]] + '」的魔法龍王', function () { goZone(id); }, s.zone === id));
    });
    k.appendChild(item('天空之島 第一層', '居民委託', 'wm-sky', skyOpen(), '先打贏冰霜山谷的氣球「高級」關卡', function () { goSky(1); }));
    k.appendChild(item('天空之島 第二層', '字母方塊大作戰', 'wm-sky', sky2Open(), '先完成天空之島第一層的七個關卡', function () { goSky(2); }));
    if (window.BraveSky3) k.appendChild(item('天空之島 第三層', '英文翻翻樂', 'wm-sky', sky3Open(), '先完成天空之島第二層的七個關卡', function () { goSky(3); }));
    if (window.BraveSky4) k.appendChild(item('天空之島 第四層', '火山大砲', 'wm-sky', sky4Open(), '先完成天空之島第三層的七個關卡', function () { goSky(4); }));
    if (window.BraveSky4) k.appendChild(item('天空之島 第五層', '混合・魔王天空龍', 'wm-sky', window.BraveSky4.layerOpen(5), '先完成天空之島第四層的九個關卡', function () { goSky(5); }));
  }
  function build() {
    if (btn) return;
    btn = document.createElement('button'); btn.id = 'wm-btn'; btn.type = 'button'; btn.setAttribute('aria-label', '大地圖');
    btn.innerHTML = '🗺️ 大地圖';
    btn.addEventListener('click', openMenu);
    document.body.appendChild(btn);
    menu = document.createElement('div'); menu.id = 'wm'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', '大地圖選單');
    menu.innerHTML = '<div class="wm-card"><h1>🗺️ 大地圖</h1><div class="wm-sec"><h2>🌲 原始森林</h2><div class="wm-row" id="wm-forest"></div></div>' +
      '<div class="wm-sec"><h2>☁️ 天空之島</h2><div class="wm-row" id="wm-sky"></div></div><button id="wm-close" type="button">關閉</button></div>';
    document.body.appendChild(menu);
    $('wm-close').addEventListener('click', closeMenu);
    menu.addEventListener('click', function (e) { if (e.target === menu) closeMenu(); });
    window.addEventListener('keydown', onKey, true);
    setInterval(update, 400);
  }
  function openMenu() { sfx('tap'); render(); isMenu = true; menu.classList.add('wm-open'); var f = menu.querySelector('.wm-item:not(.wm-lock)') || $('wm-close'); setTimeout(function () { try { f.focus(); } catch (e) {} }, 40); }
  function closeMenu() { isMenu = false; if (menu) menu.classList.remove('wm-open'); }
  function onKey(e) {
    if (!isMenu) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); e.stopImmediatePropagation(); closeMenu(); return; }
    if (/^Arrow/.test(k)) {
      e.preventDefault(); e.stopImmediatePropagation();
      var list = [].slice.call(menu.querySelectorAll('button')), i = list.indexOf(document.activeElement);
      var n = (k === 'ArrowRight' || k === 'ArrowDown') ? (list[i + 1] || list[0]) : (list[i - 1] || list[list.length - 1]);
      try { n.focus(); } catch (er) {}
    } else if (k === 'Enter' || k === ' ') { e.stopImmediatePropagation(); }
  }
  // 只在「地圖畫面」顯示按鈕（原遊戲地圖、天空之島第一層／第二層地圖）
  function update() {
    var a = A(); if (!a || !a.get()) return;
    var s5 = $('s5') && $('s5').classList.contains('s5-open') && $('s5-map') && $('s5-map').classList.contains('s5-on');
    var s6 = $('s6') && $('s6').classList.contains('s6-open') && $('s6-map') && $('s6-map').classList.contains('s5-on');
    var orig = a.screen() === 'map' && !document.documentElement.classList.contains('brave-overlay');
    btn.classList.toggle('wm-show', !!orig);
    // 天空之島地圖：按鈕放進地圖畫面裡（跟著畫面縮放，不會蓋到原本的右上角按鈕）
    ['s5-map', 's6-map', 's7-map', 's8-map'].forEach(function (id) {
      var m = $(id); if (!m || m.querySelector('.wm-inmap')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'wm-inmap'; b.setAttribute('aria-label', '大地圖'); b.innerHTML = '🗺️ 大地圖';
      b.addEventListener('click', openMenu); m.appendChild(b);
    });
  }
  function start() { if (A() && A().get && SH()) build(); else setTimeout(start, 400); }
  start();
  window.BraveWorldMap = { open: function () { build(); openMenu(); }, close: closeMenu, _render: function () { build(); render(); } };
})();
