/* 測試網址專用：送宇宙怪獸 9 種，讓家長直接測試進化（每一批只送一次；正式版不會載入）
 * 第一批：基本型各 5 隻（可第一次進化）；第二批：第一次進化各 2 隻（可第二次進化） */
(function () {
  var K = 'bpmf-hero-v2', C = 'bpmf-catches-v1';
  var B = ['star_baby', 'nebula_owl', 'bubble_fish', 'clock_beast', 'origami_bird', 'lantern_beast', 'dice_beast', 'umbrella_beast', 'peacock_beast'];
  var D = ['flame_trex', 'thunder_trike', 'frost_stego', 'forest_brachio', 'sea_mosa', 'rock_ankylo', 'mist_raptor', 'crystal_ptero', 'desert_spino', 'shadow_dragon', 'gold_ankylo', 'ancient_rex']; // 恐龍：基本型各 5 隻、第一次進化各 2 隻
  var M = ['rainbow_seabird', 'ice_narwhal', 'crown_crab', 'glow_manta', 'gem_nautilus', 'tide_dragon', 'armor_shark', 'flame_lobster', 'castle_turtle', 'crystal_axolotl', 'gold_seahorse', 'star_angler']; // 海底怪獸
  var R = ['red_beetle', 'radar_fox', 'rover_turtle', 'lava_miner', 'gold_pangolin', 'obsidian_cub', 'crystal_gecko', 'comet_bunny', 'nebula_cat', 'sprout_robot', 'solar_manta', 'rocket_crab']; // 火星怪獸
  [['bpmf-preview-mars-gift', '', 5, R], ['bpmf-preview-mars-gift2', '_evo', 2, R.slice(0, 6)], ['bpmf-preview-mars-gift3', '_evo', 2, R.slice(6)], ['bpmf-preview-space-gift', '', 5, B], ['bpmf-preview-space-gift2', '_evo', 2, B], ['bpmf-preview-dino-gift', '', 5, D], ['bpmf-preview-dino-gift2', '_evo', 2, D], ['bpmf-preview-sea-gift', '', 5, M], ['bpmf-preview-sea-gift2', '_evo', 2, M]].forEach(function (g) {
    try {
      if (localStorage.getItem(g[0])) return;
      var s = JSON.parse(localStorage.getItem(K) || 'null'); if (!s || !s.mons) return;
      var c = JSON.parse(localStorage.getItem(C) || 'null'); if (!c || typeof c.counts !== 'object') c = { v: 1, counts: {}, seeded: false };
      s.seen = s.seen || {};
      g[3].forEach(function (b) { var id = b + g[1]; c.counts[id] = Math.max(c.counts[id] || 0, g[2]); if (s.mons[id] == null) s.mons[id] = 0; s.seen[id] = 1; s.seen[b] = 1; });
      localStorage.setItem(C, JSON.stringify(c)); localStorage.setItem(K, JSON.stringify(s)); localStorage.setItem(g[0], '1');
    } catch (e) {}
  });
})();
/* 測試網址專用：送 12000 金幣一次，讓家長試買皇冠和寶劍 */
(function () { try { var K = 'bpmf-hero-v2', G = 'bpmf-preview-gear-gold', s = JSON.parse(localStorage.getItem(K) || 'null'); if (!s || localStorage.getItem(G)) return; s.gold = Math.max(s.gold || 0, 12000); localStorage.setItem(K, JSON.stringify(s)); localStorage.setItem(G, '1'); } catch (e) {} })();
