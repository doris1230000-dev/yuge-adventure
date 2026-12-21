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
  window.BRAVE_PREVIEW_ROUTE = h;
})();
