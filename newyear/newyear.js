/* 新年禮物（使用者 2027-01-01）：1/1 當天打開主畫面跳出視窗，三個禮物選一個
 * 每個禮物都是：金幣雨 100～500 ＋ 抽夥伴一隻（沒有的優先）。一份存檔只送一次，記在 bpmf-newyear-v1
 * 夥伴範圍跟注音寶箱一樣（BraveBpmf.pool），語音只用 Lauren */
(function () {
  'use strict';
  var KEY = 'bpmf-newyear-v1', YEAR = 2027, VOICE = 'newyear/happy_new_year_en.mp3';
  var A = function () { return window.__braveApi; }, SH = function () { return window.BraveShared; };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var ov = null;
  var COIN = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffc928" stroke="#a86400" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="#e8a317" stroke-width="3"/><path d="M32 17l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L32 40.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="#fff6c2" stroke="#d98a00" stroke-width="1.5"/></svg>';
  function gift(c, d, r) { // 禮物盒：盒身 c、陰影 d、緞帶 r
    return '<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="186" rx="76" ry="9" fill="#000" opacity=".15"/><path d="M28 92h144v82a10 10 0 0 1-10 10H38a10 10 0 0 1-10-10z" fill="' + c + '" stroke="#5b2c1a" stroke-width="5"/><path d="M28 92h144v20H28z" fill="' + d + '"/><path d="M84 92h32v92H84z" fill="' + r + '" stroke="#5b2c1a" stroke-width="4"/>' +
      '<g class="ny-lid"><rect x="18" y="62" width="164" height="36" rx="9" fill="' + c + '" stroke="#5b2c1a" stroke-width="5"/><path d="M82 62h36v36H82z" fill="' + r + '" stroke="#5b2c1a" stroke-width="4"/><path d="M100 60C78 18 38 14 40 40c2 20 38 22 60 20zM100 60c22-42 62-46 60-20-2 20-38 22-60 20z" fill="' + r + '" stroke="#5b2c1a" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="58" r="13" fill="' + r + '" stroke="#5b2c1a" stroke-width="5"/></g></svg>';
  }
  var GIFTS = [gift('#f0503c', '#cf3a2a', '#ffd23f'), gift('#3f9df0', '#2b7fcb', '#fff1b8'), gift('#58bf5a', '#3f9f45', '#ff8fb3')];
  function isDay(d) { d = d || new Date(); return d.getFullYear() === YEAR && d.getMonth() === 0 && d.getDate() === 1; }
  function got() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(d && d[YEAR]); } catch (e) { return false; } }

  // 一選好就馬上存進去（中途關掉也不會不見、也不會重複領）
  function give() {
    var a = A(), v = a.get(), gold = 100 + 10 * Math.floor(Math.random() * 41), l = window.BraveBpmf.pool(''), nw = l.filter(function (m) { return v.mons[m] == null; });
    l = nw.length ? nw : l; var mon = l[Math.floor(Math.random() * l.length)], first = v.mons[mon] == null, n = Object.assign({}, v, { gold: v.gold + gold, mons: Object.assign({}, v.mons), seen: Object.assign({}, v.seen) });
    if (first) n.mons[mon] = 0; n.seen[mon] = 1;
    var d = {}; d[YEAR] = { at: Date.now(), gold: gold, mon: mon }; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    a.set(n); if (window.__braveCatch) window.__braveCatch(mon);
    return { gold: gold, mon: mon, first: first, list: l };
  }
  function close() { if (!ov) return; ov.remove(); ov = null; SH().Voice.stop(); }
  function card(title, body, btn) { // 換一頁；回傳「按下按鈕」
    var c = ov.querySelector('.ny-card'); c.innerHTML = '<div class="ny-title">' + title + '</div>' + body + (btn ? '<button type="button" class="reward-btn ny-btn">' + btn + '</button>' : '');
    var b = c.querySelector('.ny-btn'); if (!b) return null;
    return new Promise(function (r) { var t0 = Date.now(); b.onclick = function () { if (Date.now() - t0 < 350) return; b.onclick = null; SH().sfx('tap'); r(); }; b.focus({ preventScroll: true }); });
  }
  function pick(me) {
    card('🎉 Happy New Year!<small>新年快樂！選一個禮物吧！</small>', '<div class="ny-gifts">' + GIFTS.map(function (g, i) { return '<button type="button" class="ny-gift" aria-label="禮物 ' + (i + 1) + '">' + g + '</button>'; }).join('') + '</div>');
    var bs = [].slice.call(ov.querySelectorAll('.ny-gift')); bs[1].focus({ preventScroll: true }); SH().Voice.play(VOICE);
    return new Promise(function (r) { bs.forEach(function (b) { b.onclick = function () {
      bs.forEach(function (o) { o.onclick = null; if (o !== b) o.classList.add('ny-off'); }); var g = give(); SH().sfx('coin'); b.classList.add('ny-open');
      wait(900).then(function () { if (me === ov) r(g); });
    }; }); });
  }
  function rain(me, g) {
    var done = false, p = card('💰 金幣雨！', '<div class="ny-coin">' + COIN + '<b>+100</b></div>', '抽夥伴！'), nb = ov.querySelector('.ny-coin b'), r = document.createElement('div');
    r.className = 'bp-rain'; r.setAttribute('aria-hidden', 'true'); r.innerHTML = [4, 14, 24, 33, 43, 54, 64, 74, 84, 93].map(function (x, i) { return '<i style="left:' + x + '%;animation-delay:' + (i * 7 % 10) * .11 + 's">' + COIN + '</i>'; }).join(''); ov.insertBefore(r, ov.firstChild);
    var tm = setInterval(function () { nb.textContent = '+' + (100 + 10 * Math.floor(Math.random() * 41)); }, 80);
    function stop() { if (done) return; done = true; clearInterval(tm); if (me !== ov) return; nb.textContent = '+' + g.gold; nb.classList.add('ny-pop'); SH().sfx('win'); }
    setTimeout(stop, 1900); return p.then(function () { stop(); r.remove(); });
  }
  function draw(me, g) {
    var img = function (m) { return SH().img('/game/' + m + '.png'); }, rest = SH().shuffle(g.list.filter(function (m) { return m !== g.mon; })).slice(0, 5), i = 0;
    card('🐾 抽夥伴！', '<div class="ny-mon ny-dark">' + rest.concat(g.mon).map(function (m) { return '<img src="' + img(m) + '" alt="">'; }).join('') + '</div><p class="ny-name">是誰呢？</p>');
    var box = ov.querySelector('.ny-mon'), im = [].slice.call(box.children), n = im.length; im[0].className = 'ny-on';
    return new Promise(function (r) { // 剪影輪流出現，最後停在抽到的夥伴
      (function step() {
        if (me !== ov) return; if (i >= n * 2 - 1) return r();
        im[i % n].className = ''; i++; im[i % n].className = 'ny-on'; SH().sfx('tap'); setTimeout(step, 90 + i * 16);
      })();
    }).then(function () { return wait(350); }).then(function () {
      if (me !== ov) return new Promise(function () {});
      var nm = A().kt[g.mon].n, E = window.BraveEvolve, have = E ? E.have(g.mon) : 0;
      SH().sfx('catch');
      return card('🎉 新夥伴！', '<div class="ny-mon"><img class="ny-on ny-pop" src="' + img(g.mon) + '" alt=""></div><p class="ny-name"><b>' + nm + '</b>' + (g.first ? ' 加入了你的隊伍！' : ' 又來了一隻！') + (!g.first && E ? '<small>' + (have < E.need ? '收服 ' + have + '/' + E.need + ' 可進化' : '可以進化了！到「夥伴」看看') + '</small>' : '') + '</p>', '太棒了！');
    });
  }
  function open() {
    if (ov || !A() || !A().get()) return; var me = ov = document.createElement('div'); ov.id = 'ny'; ov.className = 'reward-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '新年禮物');
    ov.innerHTML = '<div class="reward-card ny-card"></div>'; document.body.appendChild(ov);
    // 第一頁先請孩子按一下：瀏覽器要先碰過畫面才准出聲音
    return card('🎉 Happy New Year!<small>新年快樂！勇者有新年禮物喔！</small>', '<div class="ny-first">' + GIFTS[0] + '</div>', '打開看看！').then(function () { SH().Voice.unlock(); return pick(me); })
      .then(function (g) { return rain(me, g).then(function () { return draw(me, g); }); }).then(function () { if (me === ov) close(); });
  }
  window.addEventListener('keydown', function (e) { // 遙控器
    if (!ov) return; var k = e.key, l = [].slice.call(ov.querySelectorAll('button:not(.ny-off)')), i = l.indexOf(document.activeElement);
    if (/^Arrow/.test(k) || k === 'Tab') { e.preventDefault(); if (l.length) l[i < 0 ? 0 : (i + (/Left|Up/.test(k) ? l.length - 1 : 1)) % l.length].focus(); }
    else if (k === 'Enter' || k === ' ') { if (i < 0) { e.preventDefault(); if (l[0]) l[0].focus(); } }
    else if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) e.preventDefault(); // 禮物要選完才關
    e.stopImmediatePropagation();
  }, true);
  (function start() {
    if (!document.body || !A() || !SH() || !window.BraveBpmf || !window.BraveDino || !window.BraveSea || !window.BraveMars) return setTimeout(start, 200);
    setInterval(function () { // 主畫面或森林地圖（新玩家、測試網址直接進地圖）才跳；沒有存檔先不跳；等別的視窗關掉
      if (ov || !isDay() || got() || !A().get() || !(A().screen() === 'title' || A().screen() === 'map' && A().get().coach && !document.documentElement.classList.contains('brave-overlay')) || [].some.call(document.querySelectorAll('.sheet,.overlay,.reward-overlay,[role=dialog]'), function (e) { return e.offsetWidth > 0; })) return; open();
    }, 500);
    (function add() { if (!window.BRAVE_UNLOCK_ALL) return; var t = document.getElementById('gr-try'); if (!t) return setTimeout(add, 300); var b = document.createElement('button'); b.type = 'button'; b.textContent = '🎁 新年禮物'; b.onclick = open; t.appendChild(b); })(); // 測試網址：隨時再試
  })();
  window.BraveNewYear = { open: open, isDay: isDay, got: got, isOpen: function () { return !!ov; } };
})();
