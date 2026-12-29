/* 預覽版專用（正式 ZIP 的 index.html 不會載入此檔）
 * 網址 #stage4-map：直接進入第四階段地圖；#stage4-play：直接開啟氣球戰鬥
 * 只寫入「預覽網站自己網域」的 localStorage，不會碰到正式網址的玩家存檔。 */
(function () {
  var h = location.hash.replace('#', '');
  var OK = { 'stage4-map': 1, 'stage4-play': 1, 'sky': 1, 'sky2': 1, 'cards': 1, 'sky3': 1, 'sky4': 1 };
  if (!OK[h]) h = window.BRAVE_PREVIEW_DEFAULT || '';
  if (!OK[h]) return;
  var K = 'bpmf-hero-v2', s = null;
  try { s = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
  if (!s || s.v !== 2 || !s.lead) {
    s = { v: 2, hero: 'boy', lead: 'fox', mons: { fox: 0 }, seen: { fox: 1 }, gold: 50, balls: 5, food: 2, correct: 0, wins: 0,
      crown: false, done: {}, coach: true, zoneWins: {}, items: {}, bossDefeated: { dawn: true, creek: true, castle: true },
      zone: 'frost', x: 0.1, y: 0.58, areas: {} };
  } else { s.zone = 'frost'; s.x = 0.1; }
  try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {}
  // 測試用「關卡全開放」：預覽網址加上 BRAVE_UNLOCK_ALL 時，森林第四階段與天空之島第 1～4 層所有關卡都開放
  // （只寫入預覽網站自己的 localStorage，保留原本的抽寶箱 / 地圖寶箱紀錄）
  if (window.BRAVE_UNLOCK_ALL) {
    var put = function (k, fill) { var d = null; try { d = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {} if (!d || typeof d.cleared !== 'object') d = { v: 1, cleared: {} }; fill(d.cleared); try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} };
    put('bpmf-stage4-v1', function (c) { ['初級1', '初級2', '初級3', '中級1', '中級2', '中級3', '進階', '高級'].forEach(function (t) { c[t] = true; }); });
    ['bpmf-stage5-v1', 'bpmf-sky2-v1', 'bpmf-sky3-v1', 'bpmf-sky4-v1', 'bpmf-sky5-v1'].forEach(function (k) { put(k, function (c) { for (var n = 1; n <= (/sky[45]/.test(k) ? 9 : 7); n++) c[n] = true; }); });
    var w = null; try { w = JSON.parse(localStorage.getItem('bpmf-world-v1') || 'null'); } catch (e) {}
    if (!w || !(w.unlocked instanceof Array)) w = { v: 1, unlocked: ['world1'], current: 'world1' };
    if (w.unlocked.indexOf('sky') < 0) w.unlocked.push('sky');
    try { localStorage.setItem('bpmf-world-v1', JSON.stringify(w)); } catch (e) {}
  }
  // 測試用「第二次進化」：關卡全開放測試網址送第一次進化怪獸，每種 2 隻（每一批只送一次，只寫入測試網站自己的存檔）
  if (window.BRAVE_UNLOCK_ALL) {
    var GIFTS = [['bpmf-preview-evo2-gift', ['fox_evo', 'turtle_evo', 'horndino_evo']],
                 ['bpmf-preview-evo2-gift2', ['rabbit_evo', 'amber_beetle_evo', 'coral_deer_evo']]];
    GIFTS.forEach(function (g) {
      if (localStorage.getItem(g[0])) return;
      var c = null; try { c = JSON.parse(localStorage.getItem('bpmf-catches-v1') || 'null'); } catch (e) {}
      if (!c || typeof c.counts !== 'object') c = { v: 1, counts: {}, seeded: false };
      s.mons = s.mons || {}; s.seen = s.seen || {};
      g[1].forEach(function (id) { c.counts[id] = Math.max(c.counts[id] || 0, 2); if (s.mons[id] == null) s.mons[id] = 0; s.seen[id] = 1; s.seen[id.slice(0, -4)] = 1; });
      try { localStorage.setItem('bpmf-catches-v1', JSON.stringify(c)); localStorage.setItem(K, JSON.stringify(s)); localStorage.setItem(g[0], '1'); } catch (e) {}
    });
  }
  window.BRAVE_PREVIEW_ROUTE = h;
})();
