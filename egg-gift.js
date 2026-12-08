/* egg-gift.js — 오늘 미션 카드가 모두 완료되면 알 1개를 주고 부화 연출을 띄운다.
   규칙(사용자 확정): 하루 1개, 3성60/4성30/5성10, 이미 가진 포켓몬 제외,
   7일 연속 전부 완료면 4성 이상 확정(4성30:5성10).
   저장: 뽑힌 포켓몬은 기존 도감 동기화 경로(fe.pokemon.caught/caughtSrc, dex-sync)로
   올라가 폰·태블릿이 공유한다. 같은 날 중복 지급은 caughtSrc의 "egg@날짜" 표시와
   기기 안 기록으로 막는다. 새 Firestore 필드/규칙은 쓰지 않는다. */
(function () {
  'use strict';
  var LS_KEY = 'family-dashboard:egg-gift';
  var IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
  var TC = { '노말': '#a8a77a', '불꽃': '#ee8130', '물': '#6390f0', '전기': '#e7b800', '풀': '#4fb34f', '얼음': '#74cec0', '격투': '#c22e28', '독': '#a33ea1', '땅': '#c9a24a', '비행': '#8f9be8', '에스퍼': '#f95587', '벌레': '#a6b91a', '바위': '#b6a136', '고스트': '#735797', '드래곤': '#6f35fc', '악': '#705746', '강철': '#8a8aa8', '페어리': '#e87aa8' };

  function today() {
    var d = (window.FamilyBoardClock && window.FamilyBoardClock.now) ? window.FamilyBoardClock.now() : new Date();
    var t = new Date(d.getTime() + 9 * 3600 * 1000);
    return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + t.getUTCDate()).slice(-2);
  }
  function prevDay(v) { var d = new Date(v + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  function rec() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveRec(r) { try { localStorage.setItem(LS_KEY, JSON.stringify(r)); } catch (e) {} }

  /* 보유 목록: 동기화된 도감 + 배틀 대기분 + 놀이방 캐시까지 전부 본다 */
  function ownedIds() {
    var s = new Set(), i, o;
    try {
      var snap = window.FamilyDexSync && window.FamilyDexSync.snapshot ? window.FamilyDexSync.snapshot() : null;
      if (snap && snap.caught) Object.keys(snap.caught).forEach(function (k) { if (+k > 0) s.add(+k); });
      if (snap && snap.caughtSrc) Object.keys(snap.caughtSrc).forEach(function (k) { if (+k > 0) s.add(+k); });
    } catch (e) {}
    try { o = JSON.parse(localStorage.getItem('battle:caught') || '{}') || {}; Object.keys(o).forEach(function (k) { if (+k > 0) s.add(+k); }); } catch (e) {}
    try { var a = JSON.parse(localStorage.getItem('family-dashboard:playroom') || '[]') || []; for (i = 0; i < a.length; i++) if (+a[i] > 0) s.add(+a[i]); } catch (e) {}
    return s;
  }
  /* 오늘 알이 이미 지급됐는지: 동기화된 출처 표시(다른 기기 포함) 또는 기기 안 기록 */
  function grantedToday() {
    var t = today();
    try {
      var snap = window.FamilyDexSync && window.FamilyDexSync.snapshot ? window.FamilyDexSync.snapshot() : null;
      if (snap && snap.caughtSrc) {
        var vals = Object.values(snap.caughtSrc);
        for (var i = 0; i < vals.length; i++) if (String(vals[i]).indexOf('egg@' + t) === 0) return true;
      }
    } catch (e) {}
    var r = rec();
    return !!(r.grants && r.grants[t]);
  }

  function starsOf(id) {
    var b = window.PokemonStats && window.PokemonStats[String(id)];
    if (!b || b.length !== 4) return 1;
    var t = b[0] + b[1] + b[2] + b[3];
    return { t: t, n: t >= 400 ? 5 : t >= 360 ? 4 : t >= 320 ? 3 : t >= 241 ? 2 : 1 };
  }
  function loadDexScripts(cb) {
    if (window.PokemonEncyclopediaData && window.PokemonStats) return cb();
    var n = 0;
    [['battle/pokemon-dex-lite.js', 'PokemonEncyclopediaData'], ['battle/pokemon-stats.js', 'PokemonStats']].forEach(function (p) {
      if (window[p[1]]) { if (++n === 2) cb(); return; }
      var s = document.createElement('script');
      s.src = p[0] + '?v=egg1';
      s.onload = function () { if (++n === 2) cb(); };
      s.onerror = function () { if (++n === 2) cb(); };
      document.head.appendChild(s);
    });
  }
  /* 7일 연속: 기기 안에 기록한 '전부 완료한 날'들로 계산 */
  function streakDays() {
    var r = rec(), days = (r.days || []).slice(-30), n = 0, cur = today();
    var set = {};
    days.forEach(function (d) { set[d] = true; });
    if (!set[cur]) return 0;
    while (set[cur]) { n++; cur = prevDay(cur); }
    return n;
  }
  function markDay() {
    var r = rec(); r.days = r.days || [];
    var t = today();
    if (r.days.indexOf(t) < 0) { r.days.push(t); r.days = r.days.slice(-30); }
    saveRec(r);
  }
  function roll() {
    var have = ownedIds(), sp = window.PokemonEncyclopediaData.species, pool = { 3: [], 4: [], 5: [] };
    Object.keys(sp).forEach(function (k) {
      var id = +k;
      if (!(id > 0) || id > 10000) return;
      var st = starsOf(id).n;
      if (st >= 3 && !have.has(id)) pool[st].push(id);
    });
    var guaranteed = streakDays() >= 6; /* 오늘을 포함해 7일째가 되는 날 */
    var w = guaranteed ? { 4: 30, 5: 10 } : { 3: 60, 4: 30, 5: 10 };
    Object.keys(w).forEach(function (k) { if (!pool[k].length) delete w[k]; });
    var keys = Object.keys(w), tot = 0, tier, r, i;
    if (!keys.length) { /* 3성 이상을 다 모았으면 아무 3성 이상이나(중복 허용) */
      Object.keys(sp).forEach(function (k) { var id = +k; if (id > 0 && id <= 10000 && starsOf(id).n >= 3) pool[3].push(id); });
      w = { 3: 1 }; keys = ['3'];
    }
    keys.forEach(function (k) { tot += w[k]; });
    r = Math.random() * tot; tier = +keys[0];
    for (i = 0; i < keys.length; i++) { if (r < w[keys[i]]) { tier = +keys[i]; break; } r -= w[keys[i]]; }
    var a = pool[tier];
    return { id: a[Math.floor(Math.random() * a.length)], star: tier, guaranteed: guaranteed };
  }
  /* 뽑힌 포켓몬을 기존 도감 동기화 경로로 저장 (dex-sync가 Firestore로 올림) */
  function commitCaught(id) {
    var t = today();
    try {
      var st = window.FamilyDashboard && window.FamilyDashboard.state;
      if (st && st.pokemon) {
        var p = st.pokemon;
        p.caught = p.caught || {}; p.caughtSrc = p.caughtSrc || {}; p.caughtTimes = p.caughtTimes || {};
        if (!p.caught[String(id)]) {
          p.caught[String(id)] = t;
          p.caughtSrc[String(id)] = 'egg@' + t;
          p.caughtTimes[String(id)] = Math.max(1, Math.round(+p.caughtTimes[String(id)] || 0));
          if (window.FamilyDashboard.refreshSaveLocal) window.FamilyDashboard.refreshSaveLocal();
        }
        return true;
      }
    } catch (e) {}
    /* 앱 상태에 못 쓰면 배틀 경유 키에라도 남긴다(다음 열 때 합쳐짐) */
    try {
      var o = JSON.parse(localStorage.getItem('battle:caught') || '{}') || {};
      if (!o[id]) { o[id] = t; localStorage.setItem('battle:caught', JSON.stringify(o)); }
    } catch (e) {}
    return false;
  }

  /* ─────────────── 화면 ─────────────── */
  var ov = null, grant = null, busy = false;
  function build() {
    ov = document.createElement('div');
    ov.id = 'eggGift'; ov.hidden = true;
    ov.innerHTML =
      '<div class="eg-rays"></div><div class="eg-flash"></div>' +
      '<div class="eg-row" id="egGiftRow">' +
      ' <div class="eg-panel" id="egGiftPanel">' +
      '  <span class="eg-chip" id="egChip" hidden>7일 연속 달성! 4성 이상 확정</span>' +
      '  <h1>오늘 미션 완료! 알이 도착했어요</h1>' +
      '  <p class="eg-sub">알을 눌러서 열어봐요</p>' +
      '  <span class="eg-hint" id="egHint">알을 톡 눌러요</span>' +
      ' </div>' +
      ' <div class="eg-wrap" id="egWrap"><div class="eg-halo"></div>' +
      '  <div class="eg-egg"><div class="eg-half bot"></div><div class="eg-half top"></div>' +
      '  <svg class="eg-cracks" viewBox="0 0 100 133" preserveAspectRatio="none"><path d="M50 18 L45 36 L55 48 L46 64"/><path d="M30 52 L40 60 L35 76 L47 86"/><path d="M72 46 L62 58 L68 72 L56 84"/></svg></div></div>' +
      '</div>' +
      '<div class="eg-row" id="egRevRow" hidden>' +
      ' <div class="eg-art"><div class="eg-aura"></div><img id="egImg" alt=""><div class="eg-sparks" id="egSparks"></div></div>' +
      ' <div class="eg-panel">' +
      '  <div class="eg-banner" id="egBanner"></div>' +
      '  <h2 class="eg-pname" id="egName"></h2>' +
      '  <div class="eg-types" id="egTypes"></div>' +
      '  <div class="eg-stars" id="egStars"></div>' +
      '  <div class="eg-sub eg-fade" id="egPower"></div>' +
      '  <div class="eg-fade" style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">' +
      '   <button class="eg-btn" id="egOk">도감에 넣기</button>' +
      '  </div>' +
      ' </div>' +
      '</div>' +
      '<button class="eg-btn eg-ghost" id="egLater" style="position:absolute;right:14px;bottom:14px;z-index:5">나중에 열기</button>';
    document.body.appendChild(ov);
    ov.querySelector('#egWrap').addEventListener('click', hatch);
    ov.querySelector('#egHint').addEventListener('click', hatch);
    ov.querySelector('#egOk').addEventListener('click', close);
    ov.querySelector('#egLater').addEventListener('click', function () { ov.hidden = true; });
  }
  function show(g) {
    grant = g; busy = false;
    if (!ov) build();
    ov.hidden = false; ov.className = g.star ? 'r' + g.star : '';
    ov.querySelector('#egGiftRow').hidden = false;
    ov.querySelector('#egRevRow').hidden = true;
    ov.querySelector('#egChip').hidden = !g.guaranteed;
    ov.querySelector('#egLater').style.display = '';
  }
  function hatch() {
    if (busy || !grant) return; busy = true;
    ov.querySelector('#egHint').style.visibility = 'hidden';
    ov.querySelector('#egLater').style.display = 'none';
    ov.classList.add('shake');
    setTimeout(function () { ov.classList.add('hard'); }, 900);
    setTimeout(function () { ov.classList.remove('shake', 'hard'); ov.classList.add('hatch'); }, 1900);
    setTimeout(reveal, 2650);
  }
  function reveal() {
    var sp = (window.PokemonEncyclopediaData.species || {})[String(grant.id)] || {};
    var st = starsOf(grant.id);
    ov.querySelector('#egGiftRow').hidden = true;
    var rr = ov.querySelector('#egRevRow'); rr.hidden = false;
    ov.querySelector('#egImg').src = IMG + grant.id + '.png';
    ov.querySelector('#egName').textContent = sp.name || ('No.' + grant.id);
    ov.querySelector('#egTypes').innerHTML = (sp.types || []).map(function (t) { return '<b style="background:' + (TC[t] || '#999') + '">' + t + '</b>'; }).join('');
    ov.querySelector('#egStars').innerHTML = [0, 1, 2, 3, 4].map(function (i) {
      return '<span class="' + (i < grant.star ? 'on' : 'off') + '" style="--i:' + i + '">' + (i < grant.star ? '★' : '☆') + '</span>';
    }).join('');
    ov.querySelector('#egBanner').textContent = grant.star === 5 ? '5성! 전설급 포켓몬이 나왔어요' : grant.star === 4 ? '4성! 멋진 포켓몬이 나왔어요' : '3성 포켓몬이 나왔어요';
    ov.querySelector('#egPower').textContent = '전투력 ' + st.t + (grant.guaranteed ? ' · 연속 달성 보너스' : '');
    var sk = ov.querySelector('#egSparks'); sk.innerHTML = '';
    for (var i = 0; i < 14; i++) {
      var e = document.createElement('i');
      e.style.left = (Math.random() * 90 + 2) + '%'; e.style.top = (Math.random() * 90 + 2) + '%';
      e.style.animationDelay = (Math.random() * 1.8) + 's'; sk.appendChild(e);
    }
    ov.classList.remove('hatch'); ov.classList.add('reveal');
    /* 열어본 것으로 표시하고 도감에 저장 */
    var r = rec(); r.grants = r.grants || {};
    if (r.grants[today()]) { r.grants[today()].opened = true; saveRec(r); }
    commitCaught(grant.id);
  }
  function close() {
    ov.hidden = true; ov.classList.remove('reveal');
    ov.querySelector('#egHint').style.visibility = '';
  }

  /* ─────────────── 지급 감지: #choreList 의 카드가 모두 완료 ─────────────── */
  var wasAllDone = null, settleTimer = null;
  function missionState() {
    var list = document.getElementById('choreList');
    if (!list) return null;
    var cards = list.querySelectorAll('.chore:not(.offday)');
    if (!cards.length) return { total: 0, done: 0 };
    var done = 0;
    cards.forEach(function (c) { if (c.classList.contains('done')) done++; });
    return { total: cards.length, done: done };
   규칙(사용자 확정): 하루 1개, 3성60/4성30/5성10, 이미 가진 포켓몬 제외,
   7일 연속 전부 완료면 4성 이상 확정(4성30:5성10).
   저장: 뽑힌 포켓몬은 기존 도감 동기화 경로(fe.pokemon.caught/caughtSrc, dex-sync)로
   올라가 폰·태블릿이 공유한다. 같은 날 중복 지급은 caughtSrc의 "egg@날짜" 표시와
   기기 안 기록으로 막는다. 새 Firestore 필드/규칙은 쓰지 않는다. */
(function () {
  'use strict';
  var LS_KEY = 'family-dashboard:egg-gift';
  var IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
  var TC = { '노말': '#a8a77a', '불꽃': '#ee8130', '물': '#6390f0', '전기': '#e7b800', '풀': '#4fb34f', '얼음': '#74cec0', '격투': '#c22e28', '독': '#a33ea1', '땅': '#c9a24a', '비행': '#8f9be8', '에스퍼': '#f95587', '벌레': '#a6b91a', '바위': '#b6a136', '고스트': '#735797', '드래곤': '#6f35fc', '악': '#705746', '강철': '#8a8aa8', '페어리': '#e87aa8' };

  function today() {
    var d = (window.FamilyBoardClock && window.FamilyBoardClock.now) ? window.FamilyBoardClock.now() : new Date();
    var t = new Date(d.getTime() + 9 * 3600 * 1000);
    return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + t.getUTCDate()).slice(-2);
  }
  function prevDay(v) { var d = new Date(v + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  function rec() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveRec(r) { try { localStorage.setItem(LS_KEY, JSON.stringify(r)); } catch (e) {} }

  /* 보유 목록: 동기화된 도감 + 배틀 대기분 + 놀이방 캐시까지 전부 본다 */
  function ownedIds() {
    var s = new Set(), i, o;
    try {
      var snap = window.FamilyDexSync && window.FamilyDexSync.snapshot ? window.FamilyDexSync.snapshot() : null;
      if (snap && snap.caught) Object.keys(snap.caught).forEach(function (k) { if (+k > 0) s.add(+k); });
      if (snap && snap.caughtSrc) Object.keys(snap.caughtSrc).forEach(function (k) { if (+k > 0) s.add(+k); });
    } catch (e) {}
    try { o = JSON.parse(localStorage.getItem('battle:caught') || '{}') || {}; Object.keys(o).forEach(function (k) { if (+k > 0) s.add(+k); }); } catch (e) {}
    try { var a = JSON.parse(localStorage.getItem('family-dashboard:playroom') || '[]') || []; for (i = 0; i < a.length; i++) if (+a[i] > 0) s.add(+a[i]); } catch (e) {}
    return s;
  }
  /* 오늘 알이 이미 지급됐는지: 동기화된 출처 표시(다른 기기 포함) 또는 기기 안 기록 */
  function grantedToday() {
    var t = today();
    try {
      var snap = window.FamilyDexSync && window.FamilyDexSync.snapshot ? window.FamilyDexSync.snapshot() : null;
      if (snap && snap.caughtSrc) {
        var vals = Object.values(snap.caughtSrc);
        for (var i = 0; i < vals.length; i++) if (String(vals[i]).indexOf('egg@' + t) === 0) return true;
      }
    } catch (e) {}
    var r = rec();
    return !!(r.grants && r.grants[t]);
  }

  function starsOf(id) {
    var b = window.PokemonStats && window.PokemonStats[String(id)];
    if (!b || b.length !== 4) return 1;
    var t = b[0] + b[1] + b[2] + b[3];
    return { t: t, n: t >= 400 ? 5 : t >= 360 ? 4 : t >= 320 ? 3 : t >= 241 ? 2 : 1 };
  }
  function loadDexScripts(cb) {
    if (window.PokemonEncyclopediaData && window.PokemonStats) return cb();
    var n = 0;
    [['battle/pokemon-dex-lite.js', 'PokemonEncyclopediaData'], ['battle/pokemon-stats.js', 'PokemonStats']].forEach(function (p) {
      if (window[p[1]]) { if (++n === 2) cb(); return; }
      var s = document.createElement('script');
      s.src = p[0] + '?v=egg1';
      s.onload = function () { if (++n === 2) cb(); };
      s.onerror = function () { if (++n === 2) cb(); };
      document.head.appendChild(s);
    });
  }
  /* 7일 연속: 기기 안에 기록한 '전부 완료한 날'들로 계산 */
  function streakDays() {
    var r = rec(), days = (r.days || []).slice(-30), n = 0, cur = today();
    var set = {};
    days.forEach(function (d) { set[d] = true; });
    if (!set[cur]) return 0;
    while (set[cur]) { n++; cur = prevDay(cur); }
    return n;
  }
  function markDay() {
    var r = rec(); r.days = r.days || [];
    var t = today();
    if (r.days.indexOf(t) < 0) { r.days.push(t); r.days = r.days.slice(-30); }
    saveRec(r);
  }
  function roll() {
    var have = ownedIds(), sp = window.PokemonEncyclopediaData.species, pool = { 3: [], 4: [], 5: [] };
    Object.keys(sp).forEach(function (k) {
      var id = +k;
      if (!(id > 0) || id > 10000) return;
      var st = starsOf(id).n;
      if (st >= 3 && !have.has(id)) pool[st].push(id);
    });
    var guaranteed = streakDays() >= 6; /* 오늘을 포함해 7일째가 되는 날 */
    var w = guaranteed ? { 4: 30, 5: 10 } : { 3: 60, 4: 30, 5: 10 };
    Object.keys(w).forEach(function (k) { if (!pool[k].length) delete w[k]; });
    var keys = Object.keys(w), tot = 0, tier, r, i;
    if (!keys.length) { /* 3성 이상을 다 모았으면 아무 3성 이상이나(중복 허용) */
      Object.keys(sp).forEach(function (k) { var id = +k; if (id > 0 && id <= 10000 && starsOf(id).n >= 3) pool[3].push(id); });
      w = { 3: 1 }; keys = ['3'];
    }
    keys.forEach(function (k) { tot += w[k]; });
    r = Math.random() * tot; tier = +keys[0];
    for (i = 0; i < keys.length; i++) { if (r < w[keys[i]]) { tier = +keys[i]; break; } r -= w[keys[i]]; }
    var a = pool[tier];
    return { id: a[Math.floor(Math.random() * a.length)], star: tier, guaranteed: guaranteed };
  }
  /* 뽑힌 포켓몬을 기존 도감 동기화 경로로 저장 (dex-sync가 Firestore로 올림) */
  function commitCaught(id) {
    var t = today();
    try {
      var st = window.FamilyDashboard && window.FamilyDashboard.state;
      if (st && st.pokemon) {
        var p = st.pokemon;
        p.caught = p.caught || {}; p.caughtSrc = p.caughtSrc || {}; p.caughtTimes = p.caughtTimes || {};
        if (!p.caught[String(id)]) {
          p.caught[String(id)] = t;
          p.caughtSrc[String(id)] = 'egg@' + t;
          p.caughtTimes[String(id)] = Math.max(1, Math.round(+p.caughtTimes[String(id)] || 0));
          if (window.FamilyDashboard.refreshSaveLocal) window.FamilyDashboard.refreshSaveLocal();
        }
        return true;
      }
    } catch (e) {}
    /* 앱 상태에 못 쓰면 배틀 경유 키에라도 남긴다(다음 열 때 합쳐짐) */
    try {
      var o = JSON.parse(localStorage.getItem('battle:caught') || '{}') || {};
      if (!o[id]) { o[id] = t; localStorage.setItem('battle:caught', JSON.stringify(o)); }
    } catch (e) {}
    return false;
  }

  /* ─────────────── 화면 ─────────────── */
  var ov = null, grant = null, busy = false;
  function build() {
    ov = document.createElement('div');
    ov.id = 'eggGift'; ov.hidden = true;
    ov.innerHTML =
      '<div class="eg-rays"></div><div class="eg-flash"></div>' +
      '<div class="eg-row" id="egGiftRow">' +
      ' <div class="eg-panel" id="egGiftPanel">' +
      '  <span class="eg-chip" id="egChip" hidden>7일 연속 달성! 4성 이상 확정</span>' +
      '  <h1>오늘 미션 완료! 알이 도착했어요</h1>' +
      '  <p class="eg-sub">알을 눌러서 열어봐요</p>' +
      '  <span class="eg-hint" id="egHint">알을 톡 눌러요</span>' +
      ' </div>' +
      ' <div class="eg-wrap" id="egWrap"><div class="eg-halo"></div>' +
      '  <div class="eg-egg"><div class="eg-half bot"></div><div class="eg-half top"></div>' +
      '  <svg class="eg-cracks" viewBox="0 0 100 133" preserveAspectRatio="none"><path d="M50 18 L45 36 L55 48 L46 64"/><path d="M30 52 L40 60 L35 76 L47 86"/><path d="M72 46 L62 58 L68 72 L56 84"/></svg></div></div>' +
      '</div>' +
      '<div class="eg-row" id="egRevRow" hidden>' +
      ' <div class="eg-art"><div class="eg-aura"></div><img id="egImg" alt=""><div class="eg-sparks" id="egSparks"></div></div>' +
      ' <div class="eg-panel">' +
      '  <div class="eg-banner" id="egBanner"></div>' +
      '  <h2 class="eg-pname" id="egName"></h2>' +
      '  <div class="eg-types" id="egTypes"></div>' +
      '  <div class="eg-stars" id="egStars"></div>' +
      '  <div class="eg-sub eg-fade" id="egPower"></div>' +
      '  <div class="eg-fade" style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">' +
      '   <button class="eg-btn" id="egOk">도감에 넣기</button>' +
      '  </div>' +
      ' </div>' +
      '</div>' +
      '<button class="eg-btn eg-ghost" id="egLater" style="position:absolute;right:14px;bottom:14px;z-index:5">나중에 열기</button>';
    document.body.appendChild(ov);
    ov.querySelector('#egWrap').addEventListener('click', hatch);
    ov.querySelector('#egHint').addEventListener('click', hatch);
    ov.querySelector('#egOk').addEventListener('click', close);
    ov.querySelector('#egLater').addEventListener('click', function () { ov.hidden = true; });
  }
  function show(g) {
    grant = g; busy = false;
    if (!ov) build();
    ov.hidden = false; ov.className = g.star ? 'r' + g.star : '';
    ov.querySelector('#egGiftRow').hidden = false;
    ov.querySelector('#egRevRow').hidden = true;
    ov.querySelector('#egChip').hidden = !g.guaranteed;
    ov.querySelector('#egLater').style.display = '';
  }
  function hatch() {
    if (busy || !grant) return; busy = true;
    ov.querySelector('#egHint').style.visibility = 'hidden';
    ov.querySelector('#egLater').style.display = 'none';
    ov.classList.add('shake');
    setTimeout(function () { ov.classList.add('hard'); }, 900);
    setTimeout(function () { ov.classList.remove('shake', 'hard'); ov.classList.add('hatch'); }, 1900);
    setTimeout(reveal, 2650);
  }
  function reveal() {
    var sp = (window.PokemonEncyclopediaData.species || {})[String(grant.id)] || {};
    var st = starsOf(grant.id);
    ov.querySelector('#egGiftRow').hidden = true;
    var rr = ov.querySelector('#egRevRow'); rr.hidden = false;
    ov.querySelector('#egImg').src = IMG + grant.id + '.png';
    ov.querySelector('#egName').textContent = sp.name || ('No.' + grant.id);
    ov.querySelector('#egTypes').innerHTML = (sp.types || []).map(function (t) { return '<b style="background:' + (TC[t] || '#999') + '">' + t + '</b>'; }).join('');
    ov.querySelector('#egStars').innerHTML = [0, 1, 2, 3, 4].map(function (i) {
      return '<span class="' + (i < grant.star ? 'on' : 'off') + '" style="--i:' + i + '">' + (i < grant.star ? '★' : '☆') + '</span>';
    }).join('');
    ov.querySelector('#egBanner').textContent = grant.star === 5 ? '5성! 전설급 포켓몬이 나왔어요' : grant.star === 4 ? '4성! 멋진 포켓몬이 나왔어요' : '3성 포켓몬이 나왔어요';
    ov.querySelector('#egPower').textContent = '전투력 ' + st.t + (grant.guaranteed ? ' · 연속 달성 보너스' : '');
    var sk = ov.querySelector('#egSparks'); sk.innerHTML = '';
    for (var i = 0; i < 14; i++) {
      var e = document.createElement('i');
      e.style.left = (Math.random() * 90 + 2) + '%'; e.style.top = (Math.random() * 90 + 2) + '%';
      e.style.animationDelay = (Math.random() * 1.8) + 's'; sk.appendChild(e);
    }
    ov.classList.remove('hatch'); ov.classList.add('reveal');
    /* 열어본 것으로 표시하고 도감에 저장 */
    var r = rec(); r.grants = r.grants || {};
    if (r.grants[today()]) { r.grants[today()].opened = true; saveRec(r); }
    commitCaught(grant.id);
  }
  function close() {
    ov.hidden = true; ov.classList.remove('reveal');
    ov.querySelector('#egHint').style.visibility = '';
  }

  /* ─────────────── 지급 감지: #choreList 의 카드가 모두 완료 ─────────────── */
  var wasAllDone = null, settleTimer = null;
  function missionState() {
    var list = document.getElementById('choreList');
    if (!list) return null;
    var cards = list.querySelectorAll('.chore:not(.offday)');
    if (!cards.length) return { total: 0, done: 0 };
    var done = 0;
    cards.forEach(function (c) { if (c.classList.contains('done')) done++; });
    return { total: cards.length, done: done };
  }
  function maybeGrant(fromLoad) {
    if (grantedToday()) return;
    loadDexScripts(function () {
      if (grantedToday()) return;
      var g = roll();
      var r = rec(); r.grants = r.grants || {};
      r.grants[today()] = { id: g.id, star: g.star, guaranteed: g.guaranteed, opened: false };
      saveRec(r); markDay();
      show(g);
    });
  }
  function check() {
    var ms = missionState();
    if (!ms || !ms.total) { wasAllDone = null; return; }
    var allDone = ms.done >= ms.total;
    if (allDone && wasAllDone === false) { /* 방금 마지막 카드가 끝났다 */
      wasAllDone = true;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { maybeGrant(false); }, 1200);
    } else if (allDone && wasAllDone === null) { /* 열었을 때 이미 전부 완료: 동기화 한 번 기다렸다 판단 */
      wasAllDone = true;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { maybeGrant(true); }, 8000);
    } else if (!allDone) {
      wasAllDone = false;
    }
    /* 전부 완료한 날은 알 여부와 무관하게 연속 기록에 남긴다(지급은 1일 1개) */
    if (allDone) markDay();
  }
  function watch() {
    var list = document.getElementById('choreList');
    if (!list) return setTimeout(watch, 1500);
    new MutationObserver(function () { check(); }).observe(list, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    check();
    setInterval(check, 5000);
  }
  /* 재접속 시 아직 안 연 알 다시 띄우기 */
  function reopenPending() {
    var r = rec(), g = r.grants && r.grants[today()];
    if (g && !g.opened) show({ id: g.id, star: g.star, guaranteed: !!g.guaranteed });
  }
  function boot() {
    if (!document.body) return setTimeout(boot, 300);
    watch();
    setTimeout(reopenPending, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.FamilyEggGift = { check: check, today: today, grantedToday: grantedToday };
})();
