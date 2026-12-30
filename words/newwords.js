/* 新增單字（天空之島第一層、第三層、單字魔法卡共用）
 * 圖片：words/img/<key>.webp（使用者提供）；Lauren 單字語音：audio/english/words/<key>.mp3
 * 不加入原遊戲題庫，所以第一～四階段的題目不受影響。 */
window.BraveNewWords = [
  { key: 'lion', label: 'LION', zh: '獅子', article: 'a', img: 'words/img/lion.webp' },
  { key: 'giraffe', label: 'GIRAFFE', zh: '長頸鹿', article: 'a', img: 'words/img/giraffe.webp' },
  { key: 'egg', label: 'EGG', zh: '雞蛋', article: 'an', img: 'words/img/egg.webp' },
  { key: 'chickenleg', label: 'CHICKEN LEG', zh: '雞腿', article: 'a', img: 'words/img/chickenleg.webp' },
  { key: 'bicycle', label: 'BICYCLE', zh: '腳踏車', article: 'a', img: 'words/img/bicycle.webp' },
  // 天空之島第一層起才出現的新單字（太陽、月亮、星星）；森林第四階段不出這三題
  { key: 'sun', label: 'SUN', zh: '太陽', article: 'a', img: 'words/img/sun.webp', sky: true },
  { key: 'moon', label: 'MOON', zh: '月亮', article: 'a', img: 'words/img/moon.webp', sky: true },
  { key: 'star', label: 'STAR', zh: '星星', article: 'a', img: 'words/img/star.webp', sky: true },
  // 2026-12-28 使用者選定的 6 個新單字：天空之島起；fresh＝優先出現
  { key: 'mouth', label: 'MOUTH', zh: '嘴巴', article: 'a', img: 'words/img/mouth.webp', sky: true, fresh: true },
  { key: 'hair', label: 'HAIR', zh: '頭髮', article: '', img: 'words/img/hair.webp', sky: true, fresh: true },
  { key: 'leg', label: 'LEG', zh: '腿', article: 'a', img: 'words/img/leg.webp', sky: true, fresh: true },
  { key: 'bear', label: 'BEAR', zh: '熊', article: 'a', img: 'words/img/bear.webp', sky: true, fresh: true },
  { key: 'duck', label: 'DUCK', zh: '鴨子', article: 'a', img: 'words/img/duck.webp', sky: true, fresh: true },
  { key: 'rice', label: 'RICE', zh: '米飯', article: 'some', img: 'words/img/rice.webp', sky: true, fresh: true },
  // 2026-12-30 使用者加眼睛、刀子（圖由原題庫的 en2-eye、en2-knife 修補）
  { key: 'eye', label: 'EYE', zh: '眼睛', article: 'an', img: 'words/img/eye.webp', sky: true, fresh: true },
  { key: 'knife', label: 'KNIFE', zh: '刀子', article: 'a', img: 'words/img/knife.webp', sky: true, fresh: true }
];
// 天空之島以後共用的出題規則
window.BraveWordRule = (function () {
  var NOPIC = ['cat', 'dog', 'rabbit', 'bird', 'fish', 'apple', 'banana', 'orange', 'milk', 'water']; // 選圖片的遊戲不再出現（拼字母的遊戲照常）
  var ALIKE = [['chair', 'hair'], ['bear', 'hair'], ['leg', 'egg'], ['leg', 'chickenleg']]; // 聲音太像，不同時出現
  var FRESH = window.BraveNewWords.filter(function (w) { return w.fresh; }).map(function (w) { return w.key; });
  function fresh(w) { return FRESH.indexOf(w.key || w) >= 0; }
  return {
    fresh: FRESH, isFresh: fresh, alike: ALIKE,
    pic: function (l) { return l.filter(function (w) { return NOPIC.indexOf(w.key) < 0; }); },
    // 出題順序（從尾端 pop）：先抽到的 4 題裡保證有 2 題新單字，其餘隨機
    deck: function (l, shuffle) {
      var f = shuffle(l.filter(fresh)), two = f.slice(0, 2), rest = shuffle(l.filter(function (w) { return two.indexOf(w) < 0; }));
      return rest.slice(0, -2).concat(shuffle(rest.slice(-2).concat(two)));
    }
  };
})();
