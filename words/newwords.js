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
  { key: 'star', label: 'STAR', zh: '星星', article: 'a', img: 'words/img/star.webp', sky: true }
];
