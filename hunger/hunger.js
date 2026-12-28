/* 夥伴肚子餓：每隻 4 格肚子；出戰的夥伴過一關少 1 格，0 格就餓了，要餵到飽（4 格）才能再出戰。
 * 紀錄另存 bpmf-hunger-v1 = { v:1, u:{fox:2}, h:{fox:1} }（u＝少了幾格、h＝餓了還沒餵飽），不改原存檔欄位；沒有紀錄＝飽的。
 * 食物、價錢、餵食 +20 經驗都沿用原本設定：1 份食物補 2 格。
 * 語音：英文 Lauren（audio/life/lauren/），中文整句（audio/life/zh/）；中文檔還沒有時只顯示文字。
 * 對外：window.BraveHunger = { block(cb, 夥伴) → 餓了就跳出餵食畫面並回傳 true, spent(), fed(夥伴), evolved(舊, 新), cell(夥伴, jsx) } */
(function () {
  'use strict';
  var KEY = 'bpmf-hunger-v1', MAX = 4, BITE = 2, PRICE = 100;
  var EN = 'audio/life/lauren/', ZH = 'audio/life/zh/';
  var T = { hungry: '我肚子餓了，餵我吃東西，吃飽才能去戰鬥喔！', peckish: '我有點餓了。', full: '我吃飽了！' };
  var root, who, cb, opener, lock = 0, tok = 0, picking = false, bub, bt;
  function A() { return window.__braveApi; }
  function V() { return window.BraveShared && window.BraveShared.Voice; }
  function now() { return A() && A().get(); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function load() {
    var d = null, s = now(); try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!d || typeof d !== 'object' || s && !s.wins) d = {}; // 重新開始的新存檔：大家都是飽的
    return { v: 1, u: d.u || {}, h: d.h || {} };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function left(id, d) { return MAX - Math.max(0, Math.min(MAX, +(d || load()).u[id] || 0)); }
  function hungry(id, d) { return !!(d || load()).h[id]; }
  function pic(id) { return A().img('/game/' + id + '.png'); }
  function apple() { return A().img('/assets/ui/food/12_apple.png'); }
  function name(id) { return A().kt[id].n; }

  /* ---------- 記錄 ---------- */
  function spent() { // 過一關
    var s = now(), id, d, n; if (!s) return; id = s.lead; d = load();
    d.u[id] = n = Math.min(MAX, (+d.u[id] || 0) + 1); if (n >= MAX) d.h[id] = 1; save(d);
    if (n === MAX - 1) setTimeout(function () { peckish(id); }, 3000);
  }
  function eat(id, k) { var d = load(), was = d.h[id], n = Math.max(0, (+d.u[id] || 0) - k); if (n) d.u[id] = n; else { delete d.u[id]; delete d.h[id]; } save(d); return was && !n; }
  function fed(id) { if (eat(id, BITE)) setTimeout(function () { A().toast(name(id) + ' 吃飽了，可以出戰！'); talk('full', EN + 'im_full.mp3'); }, 60); } // 「夥伴」畫面、背包的餵食
  function evolved(a, b) { var d = load(), s = now(); if (d.u[a]) d.u[b] = d.u[a]; if (d.h[a]) d.h[b] = 1; if (!s || s.mons[a] == null) { delete d.u[a]; delete d.h[a]; } save(d); }

  /* ---------- 說話：先英文再中文 ---------- */
  function talk(id, en) { var me = ++tok, v = V(); if (!v) return wait(600); return v.play(en).then(function () { return me === tok ? v.play(ZH + id + '.mp3') : false; }); }
  function winOn() { return !!document.querySelector('.s5-overlay.s5-show .s5-ribbon,#s4-result.s4-show,.qcard .ribbon,.reward-overlay'); }
  function peckish(id) { // 過關後剩 1 格：冒泡泡提醒，還可以出戰
    if (!now() || root && root.classList.contains('hg-open')) return;
    if (!bub) { bub = document.createElement('div'); bub.id = 'hg-bub'; bub.setAttribute('role', 'status'); document.body.appendChild(bub); }
    bub.innerHTML = '<img alt=""><b></b><img alt="">'; bub.firstChild.src = pic(id); bub.children[1].textContent = T.peckish; bub.lastChild.src = apple();
    bub.className = 'hg-on'; clearTimeout(bt); bt = setTimeout(function () { bub.className = ''; }, 3600);
    if (winOn() && V()) V().play(ZH + 'peckish.mp3'); // 已經進下一關就不出聲，不蓋掉題目
  }

  /* ---------- 餵食畫面 ---------- */
  function $(q) { return root.querySelector(q); }
  function apples(id, d) { var n = left(id, d), h = ''; for (var i = 0; i < MAX; i++) h += '<img src="' + apple() + '" alt=""' + (i < n ? '' : ' class="hg-no"') + '>'; return h; }
  function build() {
    root = document.createElement('div'); root.id = 'hg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '夥伴肚子餓了');
    root.innerHTML = '<div class="hg-top"><button type="button" class="hg-back">返回</button><b></b><span class="hg-food"><img alt=""><i></i></span></div>' +
      '<div class="hg-main"><div class="hg-say"><b></b><span></span></div><div class="hg-pal"><img alt=""><img class="hg-bite" alt=""></div><div class="hg-belly"></div>' +
      '<div class="hg-row"><button type="button" class="hg-feed"></button><button type="button" class="hg-swap">換夥伴</button></div></div><div class="hg-list"></div>';
    document.body.appendChild(root); $('.hg-food img').src = $('.hg-bite').src = apple();
    $('.hg-back').addEventListener('click', function () { if (picking) { pick(false); return; } A().sfx('tap'); close(); });
    $('.hg-feed').addEventListener('click', feed); $('.hg-swap').addEventListener('click', function () { if (Date.now() > lock) { A().sfx('tap'); pick(true); } });
  }
  function team() { var s = now(), d = load(); return Object.keys(A().kt).filter(function (k) { return s.mons[k] != null && k !== who; }).sort(function (a, b) { return hungry(a, d) - hungry(b, d) || s.mons[b] - s.mons[a]; }); }
  function mode() { var s = now(); return s.food > 0 ? 'feed' : s.gold >= PRICE ? 'buy' : 'gift'; }
  function say(en, zh) { $('.hg-say b').textContent = en; $('.hg-say span').textContent = zh; }
  function draw() {
    var s = now(); $('.hg-top b').textContent = picking ? '換誰出戰？' : name(who); $('.hg-pal img').src = pic(who); $('.hg-belly').innerHTML = apples(who); $('.hg-food i').textContent = '× ' + s.food;
    $('.hg-feed').textContent = { feed: '餵 1 份食物', buy: '買 1 份食物（100 金幣）', gift: '領村長的免費便當' }[mode()];
    $('.hg-swap').style.display = cb && team().length ? '' : 'none';
  }
  function pick(on) {
    picking = on; root.classList.toggle('hg-pick', on); draw();
    if (!on) return $('.hg-feed').focus();
    tok++; if (V()) V().stop();
    var box = $('.hg-list'), d = load(), s = now(); box.innerHTML = ''; box.scrollTop = 0;
    team().forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.className = hungry(k, d) ? 'hg-is' : '';
      b.innerHTML = '<img class="hg-face" loading="lazy" alt=""><b></b><span class="hg-belly">' + apples(k, d) + '</span>'; b.firstChild.src = pic(k); b.children[1].textContent = 'Lv.' + A().Kt(s.mons[k] || 0) + ' ' + name(k);
      b.addEventListener('click', function () {
        A().sfx('tap'); who = k; picking = false; root.classList.remove('hg-pick');
        if (hungry(k)) { draw(); hello(); $('.hg-feed').focus(); return; }
        done();
      }); box.appendChild(b);
    });
    box.firstChild.focus();
  }
  function hello() { say("I'm hungry!", T.hungry); talk('hungry', EN + 'im_hungry.mp3'); }
  function done() { var c = cb; A().set(Object.assign({}, now(), { lead: who })); close(true); if (c) c(); }
  function feed() {
    if (Date.now() < lock) return; var a = A(), s = now(), m = mode(), full, x;
    if (m === 'buy') { lock = Date.now() + 300; a.set(Object.assign({}, s, { gold: s.gold - PRICE, food: s.food + 1 })); a.sfx('coin'); draw(); return; }
    lock = Date.now() + 700;
    if (m === 'gift') full = eat(who, MAX);
    else { full = eat(who, BITE); x = Object.assign({}, s.mons); x[who] = (x[who] || 0) + 20; a.set(Object.assign({}, s, { food: s.food - 1, mons: x })); }
    a.sfx('ok'); root.classList.remove('hg-eat'); void root.offsetWidth; root.classList.add('hg-eat'); draw();
    if (!full) { say('Yummy!', '好好吃！再吃一點就飽了！'); tok++; if (V()) V().play(EN + 'yummy.mp3'); return; }
    lock = Date.now() + 9e4; say("I'm full!", T.full + (cb ? '出發！' : '可以出戰了！')); // 說完直接進關卡（最多等 5 秒）
    var me = who; Promise.race([Promise.all([talk('full', EN + 'im_full.mp3'), wait(1500)]), wait(5000)]).then(function () { if (me === who && root.classList.contains('hg-open')) done(); });
  }
  function block(next, id) {
    var s = now(); if (!s) return false; id = id || s.lead; if (!A().kt[id] || !hungry(id)) return false;
    if (!root) build(); if (root.classList.contains('hg-open')) return true;
    who = id; cb = next || null; opener = document.activeElement; picking = false; lock = Date.now() + 400; root.className = 'hg-open'; draw(); hello();
    if (bub) bub.className = ''; setTimeout(function () { try { $('.hg-feed').focus(); } catch (e) {} }, 60); return true;
  }
  function close(go) { root.className = ''; cb = null; lock = 0; tok++; if (V()) V().stop(); if (!go && opener && opener.isConnected) try { opener.focus(); } catch (e) {} }

  /* ---------- 遙控器：比底下的關卡先收到按鍵 ---------- */
  function mid(e) { var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  window.addEventListener('keydown', function (e) {
    if (!root || !root.classList.contains('hg-open')) return; var k = e.key; e.stopImmediatePropagation();
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); $('.hg-back').click(); return; }
    var all = [].slice.call(root.querySelectorAll('button')).filter(function (b) { return b.offsetWidth; }), cur = document.activeElement;
    if (all.indexOf(cur) < 0) { e.preventDefault(); ($('.hg-list button') && picking ? $('.hg-list button') : $('.hg-feed')).focus(); return; }
    if (!/^Arrow/.test(k)) return; e.preventDefault();
    var c = mid(cur), best, bs = 1e9, v = /Up|Down/.test(k), sg = /Right|Down/.test(k) ? 1 : -1;
    all.forEach(function (b) { if (b === cur) return; var m = mid(b), p = (v ? m.y - c.y : m.x - c.x) * sg, o = Math.abs(v ? m.x - c.x : m.y - c.y); if (p < 12) return; var q = p + o * (v ? .4 : 3); if (q < bs) { bs = q; best = b; } });
    if (best) { best.focus(); if (best.scrollIntoView && picking) best.scrollIntoView({ block: 'nearest' }); }
  }, true);

  /* ---------- 「夥伴」畫面每隻的蘋果 ---------- */
  function cell(id, x) {
    var d = load(), n = left(id, d), l = []; for (var i = 0; i < MAX; i++) l.push(x('img', { src: apple(), alt: '', className: i < n ? '' : 'hg-no' }, i));
    if (hungry(id, d)) l.push(x('b', { children: '餓了' }, 'h'));
    return x('span', { className: 'hg-belly hg-cell', role: 'img', 'aria-label': '肚子 ' + n + '／' + MAX, children: l });
  }
  window.BraveHunger = { block: block, spent: spent, fed: fed, evolved: evolved, cell: cell, left: function (id) { return left(id); }, hungry: function (id) { return hungry(id); }, isOpen: function () { return !!root && root.classList.contains('hg-open'); } };
})();
