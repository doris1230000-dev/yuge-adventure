/* 勇者的單字魔法卡（第四階段起）
 * 出發冒險前，認識一個新單字！ — 不是測驗：不拼字、不作答、不影響 HP / 金幣 / 分數。
 * 對外：window.BraveWordCard = { gate(cb), show(opts), setEnabled(b), isEnabled(), bank, _debug }
 * 存檔：只存輪替順序、目前位置、最後一張、功能開關（localStorage 'bpmf-wordcards-v1'），絕不碰玩家進度。
 * 音檔：預先產生的 mp3（英文 Lauren／中文台灣國語女聲），執行時不即時生成、不用瀏覽器 TTS。 */
(function () {
  'use strict';
  var DIR = 'audio/wordcard/';
  var KEY = 'bpmf-wordcards-v1';
  var GAP = 500; // 兩段語音之間的停頓（毫秒）

  /* ---------- 單字資料庫（之後加字只要加一筆） ---------- */
  function W(id, en, zh, anim, enabled) {
    return { id: id, en: en, zh: zh, enAudio: DIR + id + '_en.mp3', zhAudio: DIR + id + '_zh.mp3',
      img: ({ egg: 1, chickenleg: 1, bicycle: 1, sun: 1, moon: 1, star: 1, mouth: 1, hair: 1, leg: 1, bear: 1, duck: 1, rice: 1, eye: 1, knife: 1 })[id] ? 'words/img/' + id + '.webp' : '/game/en2-' + id + '.png', anim: anim, enabled: enabled };
  }
  var BANK = [
    W('table', 'Table', '桌子', 'table', true),
    W('chair', 'Chair', '椅子', 'chair', true),
    W('fork', 'Fork', '叉子', 'fork', true),
    W('plate', 'Plate', '盤子', 'plate', true),
    W('cup', 'Cup', '杯子', 'cup', true),
    W('socks', 'Socks', '襪子', 'socks', true),
    W('shoes', 'Shoes', '鞋子', 'shoes', true),
    W('egg', 'Egg', '雞蛋', 'egg', true),
    W('chickenleg', 'Chicken Leg', '雞腿', 'chickenleg', true),
    W('bicycle', 'Bicycle', '腳踏車', 'bicycle', true),
    W('spoon', 'Spoon', '湯匙', 'spoon', true),
    // 太陽、月亮、星星：天空之島解鎖後才出現（sky: true）
    sky(W('sun', 'Sun', '太陽', 'sun', true)),
    sky(W('moon', 'Moon', '月亮', 'moon', true)),
    sky(W('star', 'Star', '星星', 'star', true)),
    // 2026-12-28 新單字：優先出現（見 drawNext）
    sky(W('mouth', 'Mouth', '嘴巴', 'pop', true)),
    sky(W('hair', 'Hair', '頭髮', 'pop', true)),
    sky(W('leg', 'Leg', '腿', 'pop', true)),
    sky(W('bear', 'Bear', '熊', 'pop', true)),
    sky(W('duck', 'Duck', '鴨子', 'pop', true)),
    sky(W('rice', 'Rice', '米飯', 'pop', true)),
    sky(W('eye', 'Eye', '眼睛', 'pop', true)),
    sky(W('knife', 'Knife', '刀子', 'pop', true)),
    // 之後預計加入（目前「不啟用」，也尚未備音檔）
    { id: 'bed', en: 'Bed', zh: '床', enAudio: null, zhAudio: null, img: '/game/en2-bed.png', anim: 'generic', enabled: false },
    { id: 'bowl', en: 'Bowl', zh: '碗', enAudio: null, zhAudio: null, img: '/game/en2-bowl.png', anim: 'generic', enabled: false },
    { id: 'hat', en: 'Hat', zh: '帽子', enAudio: null, zhAudio: null, img: '/game/en2-hat.png', anim: 'generic', enabled: false },
    { id: 'nose', en: 'Nose', zh: '鼻子', enAudio: null, zhAudio: null, img: '/game/en2-nose.png', anim: 'generic', enabled: false },
    { id: 'eyes', en: 'Eyes', zh: '眼睛', enAudio: null, zhAudio: null, img: '/game/en2-eyes.png', anim: 'generic', enabled: false },
    { id: 'ears', en: 'Ears', zh: '耳朵', enAudio: null, zhAudio: null, img: '/game/en2-ears.png', anim: 'generic', enabled: false }
  ];
  function sky(w) { w.sky = true; return w; }
  function skyOpen() { var h = window.BraveShared; try { return !!(h && h.World && h.World.has('sky')); } catch (e) { return false; } }
  function enabledIds() { var so = skyOpen(); return BANK.filter(function (w) { return w.enabled && (!w.sky || so); }).map(function (w) { return w.id; }); }
  function byId(id) { for (var i = 0; i < BANK.length; i++) if (BANK[i].id === id) return BANK[i]; return null; }

  /* ---------- 輪替（隨機輪，每輪 7 張各一次，換輪時頭尾不重複） ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || s.v !== 1 || !Array.isArray(s.order)) s = { v: 1, on: true, order: [], pos: 0, last: null };
    if (typeof s.on !== 'boolean') s.on = true;
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function sameSet(a, b) { if (a.length !== b.length) return false; var x = a.slice().sort().join(','), y = b.slice().sort().join(','); return x === y; }
  // 取得下一張（並把位置往前推；略過也算看過）
  function drawNext() {
    var s = load(), R = window.BraveWordRule, all = enabledIds(), ids = all.filter(function (i) { return !R || !R.isFresh(i); }), nw = all.filter(function (i) { return ids.indexOf(i) < 0; });
    // 新單字優先：先連續看兩輪新單字卡，之後新舊輪流
    if (nw.length) {
      var f = s.nw && Array.isArray(s.nw.order) ? s.nw : { order: [], pos: 0, n: 0, t: 0 };
      if (f.n < nw.length * 2 || (f.t = f.t ? 0 : 1)) {
        if (!sameSet(f.order, nw) || f.pos >= f.order.length) { f.order = shuffle(nw); if (f.order[0] === s.last && nw.length > 1) f.order.push(f.order.shift()); f.pos = 0; }
        s.last = f.order[f.pos++]; f.n++; s.nw = f; save(s); return byId(s.last);
      }
      s.nw = f;
    }
    if (!ids.length) return null;
    if (!sameSet(s.order, ids) || s.pos >= s.order.length || s.pos < 0) {
      var o = shuffle(ids);
      if (ids.length > 1 && o[0] === s.last) { var k = 1 + Math.floor(Math.random() * (o.length - 1)); var t = o[0]; o[0] = o[k]; o[k] = t; }
      s.order = o; s.pos = 0;
    }
    var id = s.order[s.pos]; s.pos++; s.last = id;
    save(s);
    return byId(id);
  }

  /* ---------- 小工具 ---------- */
  function $(id) { return document.getElementById(id); }
  function SH() { return window.BraveShared || null; }
  function api() { return window.__braveApi || null; }
  function imgSrc(path) { var h = SH(); try { return h && h.img ? h.img(path) : path; } catch (e) { return path; } }
  function heroSrc() { var a = api(), s = a && a.get && a.get(); return imgSrc(window.BraveGear ? window.BraveGear.hero(s) : '/game/' + ((s && s.hero) || 'boy') + '.png'); }
  function wordImg(id) { var w = byId(id); return w ? imgSrc(w.img) : ''; }
  function muted() { var a = api(); return !!(a && a.muted && a.muted()); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- 畫面 ---------- */
  var root = null, card = null, scene = null, busy = false, cur = null, token = 0, audio = null, hadOverlay = false;
  // 「Go ⚔️」要等英文→中文→英文語音唸完才出現；玩家按下才進入戰鬥（不會自動進入）
  var goReady = false, goTimer = 0;
  function showGo() {
    if (!cur || goReady) return;
    goReady = true; clearTimeout(goTimer);
    root.classList.add('wc-go-ready');
    try { $('wc-go').focus(); } catch (e) {}
  }
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'wc-root';
    root.innerHTML = '<div class="wc-card" id="wc-card">' +
      '<div class="wc-head"><div class="wc-title"><img src="wordcard/e_spark.webp" alt=""> 勇者的單字魔法卡 <img src="wordcard/e_spark.webp" alt=""></div><div class="wc-sub">出發冒險前，認識一個新單字！</div></div>' +
      '<div class="wc-speak"><img src="wordcard/e_speak.webp" alt=""></div>' +
      '<div class="wc-frame"></div><div class="wc-scene" id="wc-scene"></div><canvas id="wc-cv" width="870" height="280"></canvas>' +
      '<div class="wc-tap" id="wc-tap"><button type="button" id="wc-tapbtn">👆 點一下開始聽單字</button></div>' +
      '<div class="wc-en" id="wc-en"></div><div class="wc-zh" id="wc-zh"></div>' +
      '<div class="wc-btns"><button class="wc-btn" id="wc-replay" type="button">🔁 再聽一次</button><button class="wc-btn wc-go" id="wc-go" type="button">Go ⚔️</button></div>' +
      '</div>';
    document.body.appendChild(root);
    card = $('wc-card'); scene = $('wc-scene'); cv = $('wc-cv');
    $('wc-replay').addEventListener('click', function () { if (cur) play(); });
    $('wc-go').addEventListener('click', function () { if (goReady) finish(false); });
    $('wc-tapbtn').addEventListener('click', function () { $('wc-tap').classList.remove('wc-on'); if (cur) play(); });
    // 遙控器：左右切換按鈕、Enter 確認；其他按鍵不外漏給底下的遊戲
    root.addEventListener('keydown', function (e) {
      if (!root.classList.contains('wc-open')) return;
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
        var cur2 = (document.activeElement === $('wc-go') || !goReady) ? $('wc-replay') : $('wc-go'); cur2.focus(); e.preventDefault();
      } else if (k === 'Escape' || k === 'Backspace' || k === 'GoBack') { if (goReady) finish(false); e.preventDefault(); }
      e.stopPropagation();
    }, true);
    window.addEventListener('resize', fit);
  }
  function fit() {
    if (!card) return;
    var s = Math.min(window.innerWidth / 1040, window.innerHeight / 690, 1.5);
    card.style.transform = 'scale(' + s + ')'; return s;
  }

  /* 每個單字的場景（用既有圖片 + 勇者） */
  // LG 電視會把「各自在動的圖」畫成黑色 → 圖先解開縮小，全部畫在同一張畫布上；表情符號也用圖檔，不靠電視的字型。
  // 位置和動作仍寫在 CSS：.wc-scene 只負責算（看不見），paint() 每一格照算出來的位置畫到 #wc-cv。
  var small = {}, EMO = { '⭐': 'star', '✨': 'spark', '🍎': 'apple', '💧': 'drop', '🍚': 'rice' };
  function shrink(src) {
    if (!src || small[src]) return Promise.resolve();
    return new Promise(function (res) {
      var i = new Image(), again = 1, t = setTimeout(res, 2500);
      function make() {
        try {
          var k = Math.min(1, 420 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
          var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height);
          // 每張圖的左上角都是透明的；變成實心就是電視解圖失敗，等一下再試一次
          if (x.getImageData(0, 0, 1, 1).data[3] > 200 && again--) return setTimeout(make, 250);
          small[src] = c; if (late) late(); // 動畫開始後圖才到：補畫上去
        } catch (e) {}
        clearTimeout(t); res();
      }
      i.onload = make;
      i.onerror = function () { clearTimeout(t); res(); };
      i.src = src;
    });
  }
  function ready(w) { return Promise.all((sceneHtml(w).match(/data-s="[^"]+"/g) || []).map(function (x) { return shrink(x.slice(8, -1)); })); }
  function pic(cls, css, src) { var c = small[src]; return '<i class="' + cls + '" data-s="' + src + '" style="' + css + (c ? c.height / c.width * 100 : 100) + '%"></i>'; }
  function im(cls, src) { return '<div class="wc-i ' + cls + '">' + pic('wc-s', 'padding-top:', src) + '</div>'; }
  function em(cls, ch) { return '<div class="wc-i ' + cls + '"><i class="wc-e" data-s="wordcard/e_' + EMO[ch] + '.webp"></i></div>'; }
  var raf = 0, cv = null, late = null;
  function paint(until) {
    cancelAnimationFrame(raf); late = null;
    var x = cv.getContext('2d'), W0 = 870, H0 = 280, k = Math.max(1, Math.min(2, fit() * (window.devicePixelRatio || 1)));
    if (cv.width !== Math.round(W0 * k)) { cv.width = Math.round(W0 * k); cv.height = Math.round(H0 * k); }
    // 版面只量一次；每一格只讀動作（transform／opacity）
    var items = [].map.call(scene.querySelectorAll('.wc-s,.wc-e,.glow'), function (e) {
      var ch = [], n = e;
      while (n && n !== scene) { ch.unshift({ cs: getComputedStyle(n), x: n.offsetLeft, y: n.offsetTop, o: getComputedStyle(n).transformOrigin.split(' ').map(parseFloat) }); n = n.offsetParent; }
      return { ch: ch, w: e.offsetWidth, h: e.offsetHeight, k: e.getAttribute('data-s'), glow: e.classList.contains('glow') };
    });
    late = function () { cancelAnimationFrame(raf); frame(); };
    frame();
    function frame() {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      items.forEach(function (it) {
        var a = 1; x.setTransform(cv.width / W0, 0, 0, cv.height / H0, 0, 0);
        it.ch.forEach(function (c) {
          a *= +c.cs.opacity; x.translate(c.x, c.y); var m = c.cs.transform, v = /^matrix\(([^)]+)\)/.exec(m);
          if (v) { v = v[1].split(',').map(Number); x.translate(c.o[0], c.o[1]); x.transform(v[0], v[1], v[2], v[3], v[4], v[5]); x.translate(-c.o[0], -c.o[1]); }
        });
        if (a < .01) return; x.globalAlpha = a;
        if (it.glow) { x.fillStyle = 'rgba(255,240,130,.55)'; x.save(); x.translate(it.w / 2, it.h / 2); x.scale(it.w / 2, it.h / 2); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.restore(); x.fill(); }
        else if (it.k && small[it.k]) { var s = small[it.k], h = it.w * s.height / s.width; x.drawImage(s, 0, it.h - h, it.w, h); } // 對齊底部
      });
      x.globalAlpha = 1; if (Date.now() < until) raf = requestAnimationFrame(frame);
    }
  }
  function sceneHtml(w) {
    var me = wordImg(w.id), hero = heroSrc(), snack = '';
    switch (w.anim) {
      case 'table': return im('m', me) + im('p1', wordImg('plate')) + im('p2', wordImg('cup')) + im('p3', wordImg('fork')) + em('s1', '⭐') + em('s2', '✨') + em('s3', '⭐');
      case 'chair': return '<div class="wc-i g">' + im('m', me) + im('h', hero) + '</div>' + em('s1', '⭐') + em('s2', '✨');
      case 'fork': return '<div class="wc-i glow"></div>' + im('m', me) + em('p1', '🍎') + em('s1', '✨') + em('s2', '✨');
      case 'plate': return im('m', me) + em('p1', '🍎') + em('s1', '⭐') + em('s2', '✨');
      case 'cup': return im('m', me) + em('w1', '💧') + em('w2', '💧') + em('w3', '💧') + em('s1', '✨') + em('s2', '✨');
      case 'socks': return im('h', hero) + im('m', me) + im('m2', me) + em('s1', '⭐') + em('s2', '✨');
      case 'egg': return im('m', me) + im('h', hero) + em('s1', '⭐') + em('s2', '✨') + em('s3', '⭐');
      case 'chickenleg': return im('pl', wordImg('plate')) + im('m', me) + im('h', hero) + em('s1', '⭐') + em('s2', '✨');
      case 'bicycle': return '<div class="wc-i g">' + im('h', hero) + im('m', me) + '</div>' + em('s1', '⭐') + em('s2', '✨');
      case 'sun': return im('m', me) + im('h', hero) + em('s1', '✨') + em('s2', '⭐') + em('s3', '✨');
      case 'moon': return im('m', me) + im('h', hero) + em('s1', '⭐') + em('s2', '✨') + em('s3', '⭐');
      case 'star': return im('m', me) + im('m2', me) + im('h', hero) + em('s1', '✨') + em('s2', '✨');
      case 'spoon': return im('pl', wordImg('plate')) + im('m', me) + em('p1', '🍚') + em('s1', '⭐') + em('s2', '✨');
      case 'shoes': return im('h', hero) + im('m', me) + im('m2', me) + em('s1', '⭐') + em('s2', '✨');
      default: return im('m', me) + em('s1', '⭐') + em('s2', '✨');
    }
  }
  function restartAnim(w) {
    scene.className = 'wc-scene wc-a-' + w.anim;
    scene.innerHTML = sceneHtml(w);
    void scene.offsetWidth;
    scene.className = 'wc-scene wc-play wc-a-' + w.anim;
    paint(Date.now() + 9000); // 最長的動作約 7.2 秒
  }

  /* ---------- 播放：英文 → 0.5 秒 → 中文 → 0.5 秒 → 英文（不重疊；失敗就跳過） ---------- */
  function playClip(src, my) {
    return new Promise(function (resolve) {
      if (!src || muted()) return resolve('skip');
      if (!audio) { audio = new Audio(); audio.preload = 'auto'; }
      var a = audio, done = false, t;
      function end(r) { if (done) return; done = true; clearTimeout(t); a.onended = a.onerror = null; resolve(r); }
      a.onended = function () { end('ok'); };
      a.onerror = function () { end('fail'); };
      try { a.pause(); a.src = src; a.currentTime = 0; } catch (e) {}
      var p;
      try { p = a.play(); } catch (e) { return end('fail'); }
      if (p && p.catch) p.catch(function (e) { end(e && e.name === 'NotAllowedError' ? 'blocked' : 'fail'); });
      t = setTimeout(function () { end('fail'); }, 7000); // 保險：單段最多等 7 秒
      if (my !== token) end('skip');
    });
  }
  function play() {
    if (!cur) return Promise.resolve();
    var my = ++token, w = cur.word;
    try { if (audio) audio.pause(); } catch (e) {}
    ready(w).then(function () { if (my === token) restartAnim(w); }); // 聲音不等圖片（iPhone 要在點擊當下播放）
    root.classList.add('wc-playing'); $('wc-tap').classList.remove('wc-on');
    var t0 = Date.now(), blocked = false, log = [];
    return (async function () {
      var seq = [w.enAudio, w.zhAudio, w.enAudio];
      for (var i = 0; i < seq.length; i++) {
        if (my !== token) return;
        var r = await playClip(seq[i], my);
        log.push(r);
        if (my !== token) return;
        if (r === 'blocked') { blocked = true; break; }
        if (i < seq.length - 1) await wait(GAP);
      }
      if (my !== token) return;
      root.classList.remove('wc-playing');
      API._lastLog = log;
      if (blocked) { $('wc-tap').classList.add('wc-on'); try { $('wc-tapbtn').focus(); } catch (e) {} return; }
      // 語音唸完（動畫至少約 3.6 秒）→ 出現「Go ⚔️」；音檔失敗或靜音也會出現，不會卡住遊戲
      var left = 3600 - (Date.now() - t0); if (left > 0) await wait(left);
      if (my !== token) return;
      showGo();
    })();
  }

  var resolver = null;
  function finish(skipped) {
    if (!cur) return;
    token++; try { if (audio) audio.pause(); } catch (e) {}
    var c = cur; cur = null; busy = false; goReady = false; clearTimeout(goTimer);
    root.classList.remove('wc-open', 'wc-playing', 'wc-go-ready'); scene.innerHTML = ''; cancelAnimationFrame(raf); late = null; cv.width = cv.width; // 清空畫布
    document.documentElement.classList.remove('wc-on');
    if (!hadOverlay) document.documentElement.classList.remove('brave-overlay');
    var r = resolver; resolver = null;
    if (r) r({ id: c.id, skipped: !!skipped });
  }

  /* opts: { word: id（指定就不抽輪替）, preview: true（預覽選單用：播完不自動關閉） } */
  function show(opts) {
    opts = opts || {};
    if (busy) return Promise.resolve({ id: null, skipped: true, busy: true }); // 防止重複觸發
    var w = opts.word ? byId(opts.word) : drawNext();
    if (!w) return Promise.resolve({ id: null, skipped: true });
    build(); busy = true;
    cur = { id: w.id, word: w, preview: !!opts.preview };
    hadOverlay = document.documentElement.classList.contains('brave-overlay');
    document.documentElement.classList.add('brave-overlay');
    $('wc-en').textContent = w.en; $('wc-zh').textContent = w.zh;
    goReady = false; root.classList.remove('wc-go-ready');
    fit(); root.classList.add('wc-open'); document.documentElement.classList.add('wc-on');
    try { $('wc-replay').focus(); } catch (e) {}
    clearTimeout(goTimer); goTimer = setTimeout(showGo, 25000); // 最後保險：25 秒後一定出現 Go（只顯示按鈕，不自動進入）
    var p = new Promise(function (res) { resolver = res; });
    play();
    return p;
  }

  /* ---------- 掛在「選好關卡 → 開始」之前 ---------- */
  function isOn() { return load().on !== false; }
  // 第四階段起的關卡開始時呼叫：先看字卡，看完（或略過）自動執行 cb（原本的開始關卡），不重新載入、不重置狀態
  function gate(cb) {
    if (!isOn() || busy) { return cb(); } // 功能關閉，或字卡正在顯示（防重複）→ 直接進原關卡；
    var a = api(); try { a && a.unlock && a.unlock(); } catch (e) {}
    var called = false;
    function go() { if (called) return; called = true; try { cb(); } catch (e) { console.error(e); } }
    try {
      show().then(go, go);
    } catch (e) { go(); }
  }

  /* ---------- 預覽選單（網址 #cards） ---------- */
  function menu() {
    var m = document.createElement('div'); m.id = 'wc-menu';
    var btns = BANK.filter(function (w) { return w.enabled; }).map(function (w) { return '<button type="button" data-w="' + w.id + '">' + w.en + ' ' + w.zh + '</button>'; }).join('');
    m.innerHTML = '<div class="wcm-box"><h2>✨ 勇者的單字魔法卡（範本預覽）</h2><p>點單字看動畫＋三段語音（英→中→英）。這裡不會影響遊戲存檔。</p>' +
      '<div class="wcm-grid">' + btns + '</div>' +
      '<div class="wcm-grid"><button class="o" id="wcm-rand" type="button">🎲 輪替抽下一張</button><button class="g" id="wcm-flow" type="button">▶ 模擬進入關卡（看完自動出發）</button><button id="wcm-reset" type="button">重置輪替</button><button id="wcm-close" type="button">關閉選單</button></div>' +
      '<div id="wcm-state"></div></div>';
    document.body.appendChild(m);
    function st() { var s = load(); $('wcm-state').textContent = '輪替：順序 [' + s.order.join(', ') + ']　位置 ' + s.pos + '　最後一張 ' + (s.last || '—'); }
    m.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.id === 'wcm-close') { m.classList.remove('wc-open'); return; }
      if (b.id === 'wcm-reset') { try { localStorage.removeItem(KEY); } catch (er) {} st(); return; }
      if (b.id === 'wcm-flow') { show().then(function (r) { $('wcm-state').textContent = '（原關卡會從這裡開始）結果：' + JSON.stringify(r); setTimeout(st, 1500); }); return; }
      if (b.id === 'wcm-rand') { show({ preview: true }).then(st); return; }
      var id = b.getAttribute('data-w'); if (id) show({ word: id, preview: true }).then(st);
    });
    m.classList.add('wc-open'); st();
    return m;
  }

  var API = window.BraveWordCard = {
    bank: BANK, gate: gate, show: show, isEnabled: isOn,
    setEnabled: function (b) { var s = load(); s.on = !!b; save(s); },
    _debug: { state: load, drawNext: drawNext, reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} }, busy: function () { return busy; }, enabledIds: enabledIds, key: KEY, lastLog: function () { return API._lastLog; } }
  };

  if (/^#cards$/i.test(location.hash) || window.BRAVE_PREVIEW_ROUTE === 'cards') {
    var tries = 0;
    (function w() { if (window.BraveShared && document.body && api() && api().get && api().get()) { menu(); } else if (++tries < 200) setTimeout(w, 100); })();
  }
})();
