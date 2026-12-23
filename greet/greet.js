/* 生活用語：每天和夥伴打招呼、進關卡／過關／寶箱／餵食／收服時說一句、說再見
 * 不改題目、獎勵、經濟；只多一個記錄 bpmf-greet-v1（今天打過招呼了沒）
 * 語音：Lauren 和男孩（audio/life/）；男生勇者用男孩聲音、夥伴用 Lauren，女生勇者相反 */
(function () {
  var BOY = 1, KEY = 'bpmf-greet-v1';
  var L = { good_morning: 'Good morning!', good_afternoon: 'Good afternoon!', good_evening: 'Good evening!', good_night: 'Good night!', hello: 'Hello!', how_are_you: 'How are you?', im_fine: "I'm fine!", nice_to_meet_you: 'Nice to meet you!', thank_you: 'Thank you!', lets_go: "Let's go!", i_did_it: 'I did it!', yummy: 'Yummy!', goodbye: 'Goodbye!' };
  var A = function () { return window.__braveApi; }, SH = function () { return window.BraveShared; }, g = function () { return A() && A().get(); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var play0, stop0, busy = null, cur = null, tok = 0, box = null, bub = null, bt = 0;

  // 語音排隊：生活用語說完，才輪到遊戲原本的題目語音（同一個播放器，不會兩個聲音疊在一起）
  function hook() {
    var V = SH().Voice, un = V.unlock; play0 = V.play; stop0 = V.stop;
    function run(src) { var p = play0(src); cur = p; p.then(function () { if (cur === p) cur = null; }); return p; }
    V.play = function (src) { var my = ++tok; return busy ? busy.then(function () { return my === tok ? run(src) : false; }) : run(src); };
    V.stop = function () { tok++; if (!busy) { cur = null; stop0(); } };
    V.unlock = function () { if (!busy) un(); };
  }
  function file(id, who) { var boy = (who === 'hero') === (g().hero === 'boy'); return 'audio/life/' + (BOY && boy ? 'boy' : 'lauren') + '/' + id + '.mp3'; } // 勇者和夥伴用不同聲音
  function face(who, foe) { return A().img('/game/' + (foe || (who === 'hero' ? g().hero : g().lead)) + '.png'); }
  function speak(id, who) { // 說一句（最多 2 秒），說完才放行
    if (A().muted()) return wait(500);
    var p = Promise.race([play0(file(id, who)), wait(2000)]).then(function () { if (busy === p) busy = null; }); return busy = p;
  }
  function bubble(id, who, foe) {
    if (!bub) { bub = document.createElement('div'); bub.id = 'gr-bub'; bub.setAttribute('aria-hidden', 'true'); document.body.appendChild(bub); }
    bub.innerHTML = '<img alt=""><b></b>'; bub.firstChild.src = face(who, foe); bub.lastChild.textContent = L[id]; bub.className = ''; void bub.offsetWidth; bub.className = 'gr-on';
    clearTimeout(bt); bt = setTimeout(function () { bub.className = ''; }, 2000);
  }
  function say(id, who, foe) { if (!g() || !play0 || box) return Promise.resolve(); bubble(id, who, foe); return speak(id, who); }
  // 等正在唸的語音說完再說（過關、寶箱、收服）
  function later(id, who, foe) { return Promise.race([cur || Promise.resolve(), wait(2500)]).then(function () { return say(id, who, foe); }); }

  /* ---------- 進關卡：Let's go! ---------- */
  var GO = '.s5-node,.s6-node,.s7-node,.s8-node,.s9-node,#s4-st-go,#s4-rest-go,#s5-r-next,#s6-r-next,#s7-r-next,#s9-r-next,#dn-r-next,#s4-r-again,#s9-again,#dn-again,#s9-how-go,#dn-how-go,#s9-go';
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('button'); if (!t || !play0 || !g()) return;
    if (/^(餵食|使用（餵食夥伴）)$/.test(t.textContent.trim())) { var f = g().food, m = g().mons, a = Object.assign({}, m); setTimeout(function () { // 真的吃到才說
      var n = g(); if (n.food >= f) return; var id = Object.keys(n.mons).filter(function (k) { return n.mons[k] !== a[k]; })[0]; say('yummy', 'lead', id); }, 0); return; }
    if (!t.matches(GO) || t.disabled || /locked/.test(t.className) || busy) return;
    var open, gate = new Promise(function (r) { open = r; }); busy = gate; // 先把題目語音擋住，看是不是真的進關卡了
    setTimeout(function () {
      busy = null; if (!document.querySelector('#s9-how.s5-show,#dn-how.s5-show,#s9-intro.s5-show') && document.documentElement.classList.contains('brave-overlay')) say('lets_go', 'hero').then(open); else open();
    }, 0);
  }, true);
  function go(cb) { if (!play0 || A().muted()) return cb(); say('lets_go', 'hero').then(cb); } // 森林一般戰鬥（主程式呼叫）

  /* ---------- 過關、寶箱、收服：每 0.25 秒看一次畫面，剛出現時說一句 ---------- */
  var seen = {};
  function edge(k, on) { var r = on && !seen[k]; seen[k] = on; return r; }
  function txt(sel, re) { var e = document.querySelector(sel); return !!e && re.test(e.textContent); }
  function watch() {
    if (!g() || document.hidden) return;
    if (edge('win', txt('.s5-overlay.s5-show .s5-ribbon', /過關|關完成/) || !!document.querySelector('#s4-result.s4-show') || txt('.qcard .ribbon', /贏了/))) later('i_did_it', 'hero');
    if (edge('chest', txt('.reward-title', /打開寶箱/))) later('thank_you', 'hero');
    if (edge('catch', !!document.querySelector('#s5-catch.s5-c-done') || txt('.overlay .ribbon', /成為|加入|朋友|收服/) && !!document.querySelector('[data-screen=battle]'))) later('nice_to_meet_you', 'hero');
  }

  /* ---------- 每天打招呼、說再見 ---------- */
  function hi() { var h = new Date().getHours(); return h >= 5 && h < 12 ? 'good_morning' : h >= 12 && h < 18 ? 'good_afternoon' : h >= 18 && h < 22 ? 'good_evening' : 'hello'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shut() { if (!box) return; box.remove(); box = null; tok++; stop0(); }
  function card(cls) {
    shut(); box = document.createElement('div'); box.id = 'gr'; box.className = cls || ''; box.setAttribute('role', 'dialog');
    box.innerHTML = '<div class="gr-in"><div class="gr-side" id="gr-lead"><div class="gr-say"></div><img alt=""></div><div class="gr-side" id="gr-hero"><div class="gr-say"></div><img alt=""></div></div><div class="gr-row"><button type="button" id="gr-main"></button><button type="button" id="gr-skip">跳過</button></div>';
    box.querySelector('#gr-lead img').src = face('lead'); box.querySelector('#gr-hero img').src = face('hero'); document.body.appendChild(box);
    box.querySelector('#gr-skip').onclick = shut; setTimeout(function () { if (box && !box.querySelector('#gr-main.gr-on')) box.querySelector('#gr-skip').focus(); }, 30);
  }
  function talk(id, who) {
    var me = box, s = me.querySelector('#gr-' + who); [].forEach.call(me.querySelectorAll('.gr-side'), function (x) { x.classList.remove('gr-talk'); }); s.querySelector('.gr-say').textContent = L[id]; void s.offsetWidth; s.classList.add('gr-talk');
    return speak(id, who).then(function () { return wait(250); }).then(function () { return me === box ? true : new Promise(function () {}); }); // 跳過後就停在這裡
  }
  function ask(label) { return new Promise(function (r) { var b = box.querySelector('#gr-main'); b.textContent = label; b.classList.add('gr-on'); b.focus(); b.onclick = function () { b.onclick = null; b.classList.remove('gr-on'); r(); }; }); }
  function greet(id) {
    id = id || hi(); card();
    return (touched ? Promise.resolve() : ask('👋 和夥伴打招呼')).then(function () { return talk(id, 'lead'); }).then(function () { return ask('👋 ' + L[id]); }).then(function () { return talk(id, 'hero'); })
      .then(function () { return talk('how_are_you', 'lead'); }).then(function () { return ask("😊 I'm fine!"); }).then(function () { return talk('im_fine', 'hero'); })
      .then(function () { box.classList.add('gr-dance'); return ask("🚀 Let's go!"); }).then(function () { return talk('lets_go', 'hero'); }).then(shut);
  }
  function bye(id) {
    var h = new Date().getHours(); id = id || (h >= 19 || h < 5 ? 'good_night' : 'goodbye'); card(id === 'good_night' ? 'gr-night' : ''); var s = box.querySelector('#gr-skip'); s.textContent = '再玩一下';
    return talk(id, 'lead').then(function () { return ask('👋 ' + L[id]); }).then(function () { return talk(id, 'hero'); }).then(function () { box.classList.add(id === 'good_night' ? 'gr-sleep' : 'gr-dance'); box.querySelector('.gr-row').insertAdjacentHTML('afterbegin', '<p>進度都存好了，可以關掉遊戲囉！</p>'); s.focus(); });
  }
  document.addEventListener('keydown', function (e) { // 遙控器
    if (!box) return; var k = e.key, l = [].slice.call(box.querySelectorAll('button')).filter(function (b) { return b.id === 'gr-skip' || b.classList.contains('gr-on'); });
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { e.preventDefault(); shut(); }
    else if (/^Arrow/.test(k)) { e.preventDefault(); l[(l.indexOf(document.activeElement) + 1) % l.length].focus(); }
    e.stopPropagation();
  }, true);
  // 進到森林地圖才打招呼：今天第一次 → 對話；同一天再打開 → 夥伴只說一聲 Hello!
  var greeted = false, touched = false; // 還沒點過畫面時瀏覽器不准出聲音
  ['pointerdown', 'keydown'].forEach(function (k) { document.addEventListener(k, function () { touched = true; }, true); });
  function daily() {
    if (greeted || box || !g() || !g().coach || A().screen() !== 'map' || document.documentElement.classList.contains('brave-overlay') || document.querySelector('.sheet,.reward-overlay')) return;
    greeted = true; var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (d && d.day === today()) { if (touched) say('hello', 'lead'); return; }
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, day: today() })); } catch (e) {} greet();
  }

  (function start() {
    if (!document.body || !A() || !SH()) return setTimeout(start, 200); hook(); setInterval(watch, 250); var n = 0, t = setInterval(function () { daily(); if (greeted) clearInterval(t); }, 400);
    document.addEventListener('pointerdown', function u() { document.removeEventListener('pointerdown', u, true); if (!busy && !cur) SH().Voice.unlock(); }, true);
    if (!window.BRAVE_UNLOCK_ALL) return; // 測試網址：隨時試玩各種招呼
    var b = document.createElement('div'); b.id = 'gr-try'; b.innerHTML = '<span>👋 生活用語試玩</span>' + [['good_morning', '早上'], ['good_afternoon', '下午'], ['good_evening', '晚上'], ['goodbye', '再見'], ['good_night', '晚安']].map(function (x) { return '<button type="button" data-id="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button type="button" data-v="lauren">🔊 聽 Lauren</button><button type="button" data-v="boy">🔊 聽男孩</button>'; document.body.appendChild(b);
    b.addEventListener('click', function (e) { var id = e.target.dataset.id, v = e.target.dataset.v, t = e.target, old = t.textContent;
      if (v) { // 比較兩種聲音：同樣三句連著播，放不出來會寫在按鈕上
        if (busy) return; if (A().muted()) return A().toast('遊戲目前是靜音，請先到設定打開聲音'); t.textContent = '播放中…';
        return ['good_morning', 'lets_go', 'i_did_it'].reduce(function (p, k) { return p.then(function (ok) { return ok && (busy = play0('audio/life/' + v + '/' + k + '.mp3')); }); }, Promise.resolve(true)).then(function (ok) { busy = null; t.textContent = ok ? old : '⚠️ 放不出來'; });
      } if (id) (/bye|night/.test(id) ? bye : greet)(id); });
  })();
  window.BraveGreet = { greet: greet, bye: function () { return bye(); }, go: go, say: say, isOpen: function () { return !!box; }, _lines: L };
})();
