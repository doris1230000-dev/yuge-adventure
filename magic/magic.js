/* 魔法卷：商店買一次就永久擁有，任何夥伴都能學；學會後攻擊時會放出該魔法（只有畫面效果，傷害和題目不變）。
 * 紀錄另存 bpmf-magic-v1 = { v:1, own:{fire:1}, learn:{fox:'fire'} }，不改原存檔欄位。進化後沿用同一個魔法。
 * 電視順暢：每次最多約 11 張預先載入的小圖，只動 transform / opacity；播放時量張數，太慢就自動改精簡版。
 * 對外：window.BraveMagic = { cast, open(夥伴), cell, btn, own, of } */
(function () {
  'use strict';
  var KEY = 'bpmf-magic-v1', DIR = 'magic/', PRICE = 1000;
  var M = { fire: '烈焰流星', ice: '冰晶風暴', bolt: '天雷降臨', star: '彩虹星光' }, IDS = ['fire', 'ice', 'bolt', 'star'];
  var layer, lite = false, warm = {}, root, who, opener;
  function A() { return window.__braveApi; }
  function load() { var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} d = d && typeof d === 'object' ? d : {}; return { v: 1, own: d.own || {}, learn: d.learn || {} }; }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function base(id) { return String(id || '').replace(/_evo2?$/, ''); }
  function of(id) { var m = load().learn[base(id)]; return M[m] ? m : null; }
  function preload(k) { if (!k || warm[k]) return; warm[k] = ['ring', 'shot', 'burst', 'bit'].map(function (n) { var i = new Image(); i.src = DIR + k + '_' + n + '.webp'; if (i.decode) i.decode().catch(function () {}); return i; }); }

  /* ---------- 特效 ---------- */
  function seen(sel) { var e = document.querySelector(sel), r = e && e.getBoundingClientRect(); return r && r.width > 20 && getComputedStyle(e).visibility !== 'hidden' ? r : null; }
  function mid(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.max(r.height, r.width * .8) }; }
  function find() {
    var l = ['s4', 's5', 's6', 's7', 's9', 'dn'], i, f, h;
    for (i = 0; i < l.length; i++) if ((f = seen('#' + l[i] + '-foe-img'))) { h = seen('#' + l[i] + '-hero-img'); return [h && mid(h), mid(f)]; }
    f = seen('.battle .fighter.foe>img'); h = seen('.battle .fighter:not(.foe)>img'); return f ? [h && mid(h), mid(f)] : null;
  }
  // 一張圖：在 (x,y) 置中、寬 w，照 frames 播放一次
  function sprite(n, x, y, w, ratio, frames, ms, delay, ease, origin) {
    var e = document.createElement('img'); e.src = DIR + n + '.webp'; e.alt = '';
    e.style.cssText = 'left:' + (x - w * (origin ? origin[0] : .5)) + 'px;top:' + (y - w * ratio * (origin ? origin[1] : .5)) + 'px;width:' + w + 'px;height:' + w * ratio + 'px;' + (origin ? 'transform-origin:' + origin[0] * 100 + '% ' + origin[1] * 100 + '%' : '');
    layer.appendChild(e); e.animate(frames, { duration: ms, delay: delay || 0, easing: ease || 'linear', fill: 'both' });
  }
  function f(o, t, at) { var r = { opacity: o, transform: t }; if (at != null) r.offset = at; return r; }
  function play(k, h, t) {
    if (!layer) { layer = document.createElement('div'); layer.id = 'mg-fx'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
    if (!layer.animate) return; layer.innerHTML = '';
    var s = Math.max(110, Math.min(t.h, window.innerHeight * .42)), i, n = lite ? 1 : 3, dx, dy, d, a;
    if (!h) h = { x: t.x - s * 3, y: t.y, h: s };
    dx = t.x - h.x; dy = t.y - h.y; d = Math.sqrt(dx * dx + dy * dy); a = Math.atan2(dy, dx) * 180 / Math.PI;
    if (!lite) sprite(k + '_ring', h.x, h.y, s * 1.5, 1, [f(0, 'scale(.3) rotate(0deg)'), f(1, 'scale(1) rotate(50deg)', .35), f(0, 'scale(1.25) rotate(110deg)')], 620);
    if (k === 'fire') for (i = 0; i < n; i++) { var ox = (i - (n - 1) / 2) * s * .5, q = 'translate(' + (-s * 2.1) + 'px,' + (-s * 2.1) + 'px)'; sprite('fire_shot', t.x + ox, t.y - Math.abs(ox) * .3, s * 1.1, 1, [f(0, q), f(1, q, .05), f(1, 'translate(0px,0px)', .92), f(0, 'translate(0px,0px)')], 330, i * 90, 'ease-in', [.7, .7]); }
    if (k === 'ice') for (i = 0; i < n; i++) { var oy = (i - (n - 1) / 2) * s * .42; sprite('ice_shot', h.x, h.y + oy, s * .95, .467, [f(0, 'rotate(' + a + 'deg) scale(.4)'), f(1, 'rotate(' + a + 'deg) scale(1)', .2), f(1, 'translate(' + dx + 'px,' + (dy - oy * .6) + 'px) rotate(' + a + 'deg)', .95), f(0, 'translate(' + dx + 'px,' + (dy - oy * .6) + 'px) rotate(' + a + 'deg)')], 340, i * 60, 'ease-in'); }
    if (k === 'bolt') for (i = 0; i < (lite ? 1 : 2); i++) { var bh = Math.max(s, t.y + s * .35); sprite('bolt_shot', t.x + (i ? s * .22 : -s * .1), t.y + s * .35, bh / 2.69, 2.69, [f(0, 'scaleY(.2)'), f(1, 'scaleY(1)', .15), f(.25, 'scaleY(1)', .4), f(1, 'scaleY(1)', .55), f(0, 'scaleY(1)')], 380, 190 + i * 130, 'linear', [.5, 1]); layer.lastChild.style.transformOrigin = '50% 0'; }
    if (k === 'star') sprite('star_shot', h.x, h.y, d, .16, [f(0, 'rotate(' + a + 'deg) scale(.1,.8)'), f(1, 'rotate(' + a + 'deg) scale(.5,1.4)', .3), f(1, 'rotate(' + a + 'deg) scale(1,1.4)', .65), f(0, 'rotate(' + a + 'deg) scale(1,.3)')], 620, 0, 'linear', [0, .5]);
    sprite(k + '_burst', t.x, t.y, s * 1.9, 1, [f(0, 'scale(.15) rotate(-25deg)'), f(1, 'scale(.85) rotate(0deg)', .28), f(1, 'scale(1) rotate(8deg)', .6), f(0, 'scale(1.2) rotate(16deg)')], 640, 320, 'ease-out');
    for (i = 0; i < (lite ? 0 : 6); i++) { var g = Math.PI * 2 * i / 6 + .4, r = s * 1.15; sprite(k + '_bit', t.x, t.y, s * .34, 1, [f(0, 'scale(.4)'), f(1, 'translate(' + Math.cos(g) * r * .5 + 'px,' + Math.sin(g) * r * .5 + 'px) scale(1.1)', .35), f(0, 'translate(' + Math.cos(g) * r + 'px,' + (Math.sin(g) * r + s * .2) + 'px) scale(.6) rotate(140deg)')], 700, 380, 'ease-out'); }
    watch();
  }
  // 播放時數畫面張數：這台機器跟不上（每秒不到 28 張）→ 之後改精簡版
  var tok = 0;
  function watch() {
    var me = ++tok, c = 0, t0 = 0;
    requestAnimationFrame(function step(t) { if (me !== tok) return; if (!t0) t0 = t; else c++; if (t - t0 < 1080) return requestAnimationFrame(step); if (c / (t - t0) * 1000 < 28) lite = true; layer.innerHTML = ''; });
  }
  function cast() { try { var a = A(), s = a && a.get(), k = s && of(s.lead), p; if (!k || !(p = find())) return; preload(k); play(k, p[0], p[1]); } catch (e) {} }

  /* ---------- 商店、夥伴畫面的按鈕 ---------- */
  function cell(x, xs) {
    return xs('button', { className: 'shop-cell', type: 'button', onClick: function (e) { open(null, e.currentTarget); }, children: [
      x('img', { className: 'pack-ico', src: DIR + 'fire_scroll.webp', alt: '' }), x('span', { className: 'pack-name', children: '魔法卷' }),
      x('small', { className: 'gear-tip', children: '夥伴學魔法' }), x('b', { className: 'shop-price', children: PRICE + ' 金幣' })] });
  }
  function btn(id, x) { var k = of(id); return x('button', { className: 'btn btn-small mg-btn', type: 'button', onClick: function (e) { open(id, e.currentTarget); }, children: k ? '魔法：' + M[k] : '學魔法' }, 'mg'); }

  /* ---------- 魔法書 ---------- */
  function team() { var a = A(), s = a.get(); return Object.keys(a.kt).filter(function (k) { return s.mons[k] != null; }); }
  function $(q) { return root.querySelector(q); }
  function build() {
    root = document.createElement('div'); root.id = 'mg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '魔法卷');
    root.innerHTML = '<div class="mg-top"><button type="button" class="mg-back">返回</button><b>魔法卷</b><span class="mg-gold"></span></div>' +
      '<div class="mg-show"><button type="button" class="mg-turn" data-d="-1" aria-label="上一個夥伴">◀</button><div class="mg-pal"><img alt=""><b></b></div><button type="button" class="mg-turn" data-d="1" aria-label="下一個夥伴">▶</button><div class="mg-foe"><img alt=""></div></div>' +
      '<div class="mg-say" role="status"></div><div class="mg-list">' + IDS.map(function (k) { return '<button type="button" data-k="' + k + '"><img src="' + DIR + k + '_scroll.webp" alt=""><b>' + M[k] + '</b><i></i></button>'; }).join('') + '</div>';
    document.body.appendChild(root);
    $('.mg-back').addEventListener('click', close);
    [].forEach.call(root.querySelectorAll('.mg-turn'), function (b) { b.addEventListener('click', function () { var l = team(), i = l.indexOf(who); who = l[(i + +b.dataset.d + l.length) % l.length]; A().sfx('tap'); draw(); }); });
    [].forEach.call(root.querySelectorAll('[data-k]'), function (b) { b.addEventListener('click', function () { pick(b.dataset.k); }); });
    window.addEventListener('keydown', onKey, true);
  }
  function draw(t) {
    var a = A(), s = a.get(), d = load(), n = a.kt[who].n;
    $('.mg-gold').textContent = '金幣：' + s.gold; $('.mg-pal img').src = a.img('/game/' + who + '.png'); $('.mg-pal b').textContent = n;
    $('.mg-foe img').src = a.img('/game/rockgiant.png');
    $('.mg-say').textContent = t || '選一個魔法，讓 ' + n + ' 學會！';
    IDS.forEach(function (k) { var b = $('[data-k="' + k + '"]'), on = of(who) === k; b.className = on ? 'mg-on' : d.own[k] ? 'mg-own' : ''; b.querySelector('i').textContent = on ? '✔ 已學會' : d.own[k] ? '學這個' : PRICE + ' 金幣'; });
  }
  function pick(k) {
    var a = A(), s = a.get(), d = load(), n = a.kt[who].n, t;
    if (of(who) === k) t = n + ' 的 ' + M[k] + '！';
    else {
      if (!d.own[k]) {
        if (s.gold < PRICE) { a.sfx('bad'); draw('金幣還不夠哦，再去打怪獸吧！'); return; }
        d.own[k] = 1; d.learn[base(who)] = k; if (!save(d)) return; a.set(Object.assign({}, s, { gold: s.gold - PRICE })); a.sfx('coin');
      } else { d.learn[base(who)] = k; if (!save(d)) return; a.set(Object.assign({}, s)); a.sfx('ok'); }
      t = n + ' 學會了 ' + M[k] + '！';
    }
    draw(t); preload(k); setTimeout(function () { if (!root.classList.contains('mg-open')) return; play(k, mid($('.mg-pal img').getBoundingClientRect()), mid($('.mg-foe img').getBoundingClientRect())); }, 120);
  }
  function open(id, el) {
    var a = A(); if (!a || !a.get()) return; if (!root) build(); var l = team(); who = l.indexOf(id) >= 0 ? id : a.get().lead; opener = el || null;
    a.sfx('tap'); root.className = 'mg-open'; draw(); setTimeout(function () { try { $('[data-k]').focus(); } catch (e) {} }, 60);
  }
  function close() { root.className = ''; if (layer) layer.innerHTML = ''; tok++; A().sfx('tap'); if (opener && opener.isConnected) try { opener.focus(); } catch (e) {} }
  function onKey(e) {
    if (!root.classList.contains('mg-open')) return; var k = e.key; e.stopPropagation();
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); return close(); }
    if (!/^Arrow/.test(k)) return; e.preventDefault();
    var cur = document.activeElement, all = [].slice.call(root.querySelectorAll('button')), c, best, bs = 1e9, v = /Up|Down/.test(k), sg = /Right|Down/.test(k) ? 1 : -1;
    if (all.indexOf(cur) < 0) return $('[data-k]').focus(); c = mid(cur.getBoundingClientRect());
    all.forEach(function (b) { if (b === cur) return; var m = mid(b.getBoundingClientRect()), p = (v ? m.y - c.y : m.x - c.x) * sg, o = Math.abs(v ? m.x - c.x : m.y - c.y); if (p < 12) return; var q = p + o * (v ? .4 : 3); if (q < bs) { bs = q; best = b; } });
    if (best) best.focus();
  }
  window.BraveMagic = { cast: cast, open: open, cell: cell, btn: btn, of: of, own: function () { return load().own; }, price: PRICE, isLite: function () { return lite; }, _lite: function (v) { lite = v; }, _play: play };
  // 出戰夥伴的魔法圖先載好
  setTimeout(function w() { var a = A(), s = a && a.get(); if (s) preload(of(s.lead)); else setTimeout(w, 1500); }, 2500);
})();
