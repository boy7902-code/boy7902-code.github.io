/* dex-merge-core.js — 잡은 포켓몬(caught)·도감(dex)을 기기 사이에서 합치는 순수 함수.
   원칙: 합집합만 한다. 어느 기기에서도 포켓몬이 사라지지 않는다.
   - caught: { '92': '2026-12-06' }  이미 서버에 있는 날짜가 이긴다(기기끼리 같은 값이 되도록)
   - caughtTimes: { '92': 2 }        큰 값이 이긴다
   - caughtSrc: { '92': 'mission:ms-x@2026-12-06' }  어디서 언제 들어왔는지(추적용). 이미 있으면 바꾸지 않는다
   - dex: { [파트너키]: {key,label,finalName,finalId,tint,at,times} }  times 가 큰 쪽이 이긴다 */
(function (root) {
  'use strict';
  var ID = /^\d{1,5}$/;
  var DATE = /^\d{4}-\d{2}-\d{2}$/;
  var FAKE_IDS = [1,2,3,43,44,45,69,70,71,102,103,114,152,153,154,187,188,189,191,192,389,465,470];
  var SRC = /^[\w:|.@-]{1,60}$/;
  function str(v, n) { return String(v == null ? '' : v).slice(0, n); }
  function int(v, lo, hi) { var n = Math.round(+v || 0); return Math.max(lo, Math.min(hi, n)); }
  function normDex(e) {
    if (!e || typeof e !== 'object') return null;
    var key = str(e.key, 40);
    if (!key) return null;
    return { key: key, label: str(e.label, 60), finalName: str(e.finalName, 40), finalId: int(e.finalId, 0, 99999), tint: str(e.tint, 20), at: DATE.test(String(e.at || '')) ? String(e.at) : '', times: int(e.times, 1, 999) };
  }
  function normalize(s) {
    var out = { caught: {}, caughtTimes: {}, caughtSrc: {}, dex: {} };
    if (!s || typeof s !== 'object') return out;
    var c = s.caught && typeof s.caught === 'object' ? s.caught : {};
    Object.keys(c).forEach(function (id) {
      if (!ID.test(id) || +id <= 0) return;
      out.caught[id] = DATE.test(String(c[id] || '')) ? String(c[id]) : '';
    });
    var sc = s.caughtSrc && typeof s.caughtSrc === 'object' ? s.caughtSrc : {};
    Object.keys(sc).forEach(function (id) {
      if (!ID.test(id) || +id <= 0) return;
      var v = String(sc[id] == null ? '' : sc[id]);
      if (SRC.test(v)) out.caughtSrc[id] = v;
    });
    var t = s.caughtTimes && typeof s.caughtTimes === 'object' ? s.caughtTimes : {};
    Object.keys(t).forEach(function (id) {
      if (!ID.test(id) || +id <= 0) return;
      var n = int(t[id], 0, 9999);
      if (n > 0) out.caughtTimes[id] = n;
    });
    /* 2026-12-09 테스트 때 잘못 섞여 들어간 가짜 23마리(번호+날짜+출처가 모두 맞을 때만)를 걸러낸다. 진짜 기록은 건드리지 않는다. */
    FAKE_IDS.forEach(function (n) {
      var id = String(n), want = n % 3 === 0 ? 'egg@2026-12-05' : 'battle@2026-12-01';
      if (out.caught[id] === '2026-12-09' && out.caughtSrc[id] === want) { delete out.caught[id]; delete out.caughtSrc[id]; delete out.caughtTimes[id]; }
    });
    var d = s.dex;
    var list = Array.isArray(d) ? d : (d && typeof d === 'object' ? Object.keys(d).map(function (k) { var e = d[k]; return e && typeof e === 'object' ? Object.assign({ key: k }, e) : null; }) : []);
    list.forEach(function (e) { var n = normDex(e); if (n && (!out.dex[n.key] || n.times > out.dex[n.key].times)) out.dex[n.key] = n; });
    return out;
  }
  function sig(x) {
    var o = { c: {}, t: {}, s: {}, d: {} };
    Object.keys(x.caught).sort().forEach(function (k) { o.c[k] = x.caught[k]; });
    Object.keys(x.caughtTimes).sort().forEach(function (k) { o.t[k] = x.caughtTimes[k]; });
    Object.keys(x.caughtSrc).sort().forEach(function (k) { o.s[k] = x.caughtSrc[k]; });
    Object.keys(x.dex).sort().forEach(function (k) { o.d[k] = x.dex[k]; });
    return JSON.stringify(o);
  }
  /* local: 이 기기 값, remote: 서버 값. 결과 merged 와 어느 쪽을 고쳐야 하는지 돌려준다. */
  function merge(local, remote) {
    var L = normalize(local), R = normalize(remote), M = { caught: {}, caughtTimes: {}, caughtSrc: {}, dex: {} };
    // Only discard the stale local receipt once a server read no longer has it.
    var discard = root.FamilyDexCompat?.isOld(L,'256') && !root.FamilyDexCompat?.hasLegacy(R,'256');
    if (discard) { delete L.caught[256]; delete L.caughtSrc[256]; delete L.caughtTimes[256]; }
    Object.keys(L.caught).concat(Object.keys(R.caught)).forEach(function (id) {
      M.caught[id] = R.caught[id] || L.caught[id] || '';
    });
    Object.keys(L.caughtSrc).concat(Object.keys(R.caughtSrc)).forEach(function (id) {
      M.caughtSrc[id] = R.caughtSrc[id] || L.caughtSrc[id];
    });
    Object.keys(M.caught).forEach(function (id) { if (!M.caughtSrc[id]) M.caughtSrc[id] = 'unknown'; });
    Object.keys(L.caughtTimes).concat(Object.keys(R.caughtTimes)).forEach(function (id) {
      M.caughtTimes[id] = Math.max(L.caughtTimes[id] || 0, R.caughtTimes[id] || 0);
    });
    // The retired receipt may leave only its old count during field-by-field cleanup.
    // If there is any real catch, preserve the merged source and count as before.
    if (root.FamilyDexCompat?.isRetiredOrphan(M,'256')) { delete M.caughtTimes[256]; }
    Object.keys(L.dex).concat(Object.keys(R.dex)).forEach(function (k) {
      var a = L.dex[k], b = R.dex[k];
      M.dex[k] = !a ? b : !b ? a : (a.times > b.times ? a : b);
    });
    // 날짜를 모르는 caught 는 빈 날짜로 둔다(화면에는 날짜 없이 "만났어요"만 표시)
    var sM = sig(M), remoteWrite = M;
    // Child writes cannot remove existing server counts. Preserve this one only
    // for the outbound write until the guardian clears it, then never re-add it.
    if (root.FamilyDexCompat?.isRetiredOrphan(R,'256') && root.FamilyDexCompat?.isRetiredOrphan({ ...M, caughtTimes:{...M.caughtTimes,256:1} },'256')) {
      remoteWrite = { ...M, caughtTimes:{ ...M.caughtTimes, 256:1 } };
    }
    return { merged:M, remoteWrite, toLocal:sM !== sig(L) || !!discard, toRemote:sig(remoteWrite) !== sig(R) };
  }
  var api = { compatVersion: 'dex-20261212-v4', normalize: normalize, merge: merge, sig: sig };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FamilyDexMergeCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
