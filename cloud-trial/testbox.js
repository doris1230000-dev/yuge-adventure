/* 雲端備份測試頁專用：和正式遊戲同一個網域，所以把所有存檔改存到「cloudtest:」開頭，完全不讀寫正式進度 */
(function () {
  var P = Storage.prototype, X = 'cloudtest:', g = P.getItem, s = P.setItem, r = P.removeItem, k = P.key;
  P.getItem = function (n) { return g.call(this, X + n); };
  P.setItem = function (n, v) { return s.call(this, X + n, v); };
  P.removeItem = function (n) { return r.call(this, X + n); };
  P.key = function (i) { var n = k.call(this, i); return n === null ? n : n.indexOf(X) === 0 ? n.slice(X.length) : 'other:' + n; };
  P.clear = function () {};
  window.BRAVE_CLOUD_TEST = 1; window.BRAVE_CLOUD_DIR = 'cloud-trial/';
  document.addEventListener('DOMContentLoaded', function () { var d = document.createElement('div'); d.textContent = '雲端備份測試頁｜和正式進度分開'; d.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:9999;pointer-events:none;background:#7a3cc8;color:#fff;font:700 12px/1 sans-serif;padding:4px 10px;border-radius:0 0 10px 10px'; document.body.appendChild(d); });
})();
