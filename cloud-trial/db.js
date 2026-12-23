/* 雲端備份的資料庫連線（遊戲和家長手機頁共用）。
 * 只存遊戲進度；沒有名字、照片、錄音。每個家庭一組 16 碼隨機還原碼，沒有還原碼就讀不到。 */
(function () {
  'use strict';
  var NAME = 'projects/brave-adventure-f2597/databases/(default)/documents', BASE = 'https://firestore.googleapis.com/v1/' + NAME;
  var ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 個字，沒有容易看錯的 I O 0 1
  var KIND = { tv: '📺 電視', phone: '📱 手機', pad: '📱 平板', pc: '💻 電腦' };
  // 看瀏覽器資訊判斷是哪一種裝置（只記種類，不記型號）
  function kind() { var u = navigator.userAgent, m = 'ontouchend' in document; return /Web0S|webOS\.TV|NetCast|Tizen|SMART-?TV|SmartTV|BRAVIA|GoogleTV|Google TV|Android TV|AFT[A-Z]|CrKey|HbbTV|\bTV\b/i.test(u) ? 'tv' : /iPhone|iPod|Android.*Mobile/i.test(u) ? 'phone' : /iPad|Android/i.test(u) || (/Macintosh/.test(u) && m) ? 'pad' : 'pc'; }
  function rnd(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += ABC[a[i] & 31]; return s; }
  function call(url, opt) {
    var to = new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, 20000); });
    return Promise.race([fetch(url, opt), to]).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function post(path, body, keep) { return call(BASE + path, { method: 'POST', body: JSON.stringify(body), keepalive: !!keep, headers: { 'Content-Type': 'application/json' } }); }
  function save(x) {
    var f = x.fields || {}, i = {}; try { i = JSON.parse(f.info.stringValue) || {}; } catch (e) {}
    return { d: x.name.split('/').pop(), at: +(f.at && f.at.integerValue) || 0, gold: +i.g || 0, mons: +i.m || 0, correct: +i.c || 0, on: KIND[i.t] || '', data: f.data && f.data.stringValue };
  }
  window.BraveDB = {
    rnd: rnd, kind: kind,
    clean: function (t) { t = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z2-9]{16}$/.test(t) ? t : null; },
    show: function (k) { return k.match(/.{4}/g).join('-'); },
    put: function (k, slots, info, data, keep) {
      return post(':commit', { writes: slots.map(function (d) { return { update: { name: NAME + '/saves/' + k + '/days/' + d, fields: { at: { integerValue: String(Date.now()) }, info: { stringValue: JSON.stringify(info) }, data: { stringValue: data } } } }; }) }, keep);
    },
    list: function (k) { return call(BASE + '/saves/' + k + '/days?pageSize=100&mask.fieldPaths=at&mask.fieldPaths=info').then(function (r) { return ((r && r.documents) || []).map(save).sort(function (a, b) { return b.at - a.at; }); }); },
    get: function (k, d) { return call(BASE + '/saves/' + k + '/days/' + encodeURIComponent(d)).then(function (r) { return r && save(r); }); },
    send: function (p, k, d) { return post(':commit', { writes: [{ update: { name: NAME + '/pairs/' + p, fields: { k: { stringValue: k }, d: { stringValue: d } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }); },
    pair: function (p) { return call(BASE + '/pairs/' + p).then(function (r) { return r && { k: r.fields.k.stringValue, d: r.fields.d.stringValue }; }); },
    unpair: function (p) { return call(BASE + '/pairs/' + p, { method: 'DELETE' }); }
  };
})();
