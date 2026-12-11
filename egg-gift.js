/* egg-gift.js — 오늘 미션 카드가 모두 완료되면 알 1개를 주고 부화 연출을 띄운다.
   규칙(사용자 확정): 하루 1개, 3성60/4성30/5성10, 이미 가진 포켓몬 제외,
   7일 연속 전부 완료면 4성 이상 확정(4성30:5성10).
   저장: 뽑힌 포켓몬은 기존 도감 동기화 경로(fe.pokemon.caught/caughtSrc, dex-sync)로
   올라가 폰·태블릿이 공유한다. 같은 날 중복 지급은 caughtSrc의 "egg@날짜" 표시와
   기기 안 기록으로 막는다. 새 Firestore 필드/규칙은 쓰지 않는다.
   연출(2026-12-09 v2): 알 도착·부화 화면은 pokemon-evolution-effect.js의
   showHatch(hatch/ 그림)를 그대로 쓴다. 도감 저장은 연출을 여는 순간 확정한다
   (연출을 닫아도 포켓몬은 도감에 남는다). */
(function () {
  'use strict';
  var LS_KEY = 'family-dashboard:egg-gift';

  /* ───── 일회성 정리(2026-12-09): 테스트 항목과 잘못 들어온 뮤츠를 기기 로컬에서 지운다.
     - src가 "test@"로 시작하는 항목: 동기화 실측 때 넣은 테스트 포켓몬.
     - id 150(뮤츠)이고 src가 정확히 "battle@2026-12-07": 사용자가 제거를 지시한 항목.
     이후 정상 경로로 다시 잡힌 포켓몬은 출처·날짜가 달라 지워지지 않는다.
     원격(Firestore) 정리는 부모 세션에서 따로 한다(아이 기기는 규칙상 삭제 불가). */
  /* 2026-12-09 추가: 테스트 때 섞여 들어간 가짜 풀 포켓몬 23마리(번호+날짜+출처가 모두 맞을 때만) */
  var FAKE_IDS = [1,2,3,43,44,45,69,70,71,102,103,114,152,153,154,187,188,189,191,192,389,465,470];
  function isFake(k, p) {
    var n = +k;
    if (FAKE_IDS.indexOf(n) < 0) return false;
    var want = n % 3 === 0 ? 'egg@2026-12-05' : 'battle@2026-12-01';
    return p.caught[k] === '2026-12-09' && p.caughtSrc && p.caughtSrc[k] === want;
  }
  function scrubPokemon(p) {
    if (!p || !p.caught) return false;
    var ch = false;
    Object.keys(p.caught).forEach(function (k) {
      var src = p.caughtSrc && p.caughtSrc[k];
      var bad = (typeof src === 'string' && src.indexOf('test@') === 0) ||
                (String(k) === '150' && src === 'battle@2026-12-07') || isFake(k, p);
      if (bad) {
        delete p.caught[k];
        if (p.caughtTimes) delete p.caughtTimes[k];
        if (p.caughtSrc) delete p.caughtSrc[k];
        ch = true;
      }
    });
    return ch;
  }
  function scrubLocal() {
    var changed = false;
    try {
      var st = window.FamilyDashboard && window.FamilyDashboard.state;
      if (scrubPokemon(st && st.pokemon)) {
        changed = true;
        if (window.FamilyDashboard.refreshSaveLocal) window.FamilyDashboard.refreshSaveLocal();
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem('family-dashboard:v1');
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.pokemon && scrubPokemon(s.pokemon)) {
          localStorage.setItem('family-dashboard:v1', JSON.stringify(s));
          changed = true;
        }
      }
    } catch (e) {}
    try {
      /* 놀이방은 도감에서 파생된 캐시: 도감에 없는 150/133만 지운다
         (나중에 다시 잡히면 도감에 있으므로 여기서도 살아난다) */
      var have = {};
      try {
        var snap = window.FamilyDexSync && window.FamilyDexSync.snapshot ? window.FamilyDexSync.snapshot() : null;
        if (snap && snap.caught) have = snap.caught;
      } catch (e2) {}
      var a = JSON.parse(localStorage.getItem('family-dashboard:playroom') || '[]') || [];
      if (Array.isArray(a)) {
        var keep = a.filter(function (x) {
          var id = String(x && typeof x === 'object' && x.id != null ? x.id : x);
          if (FAKE_IDS.indexOf(+id) >= 0 && !have[id]) return false;
          if (id !== '150' && id !== '133') return true;
          return !!have[id];
        });
        if (keep.length !== a.length) {
          localStorage.setItem('family-dashboard:playroom', JSON.stringify(keep));
          changed = true;
        }
      }
    } catch (e) {}
    try {
      var bc = JSON.parse(localStorage.getItem('battle:caught') || '{}') || {};
      var bcCh = false;
      if (bc['150'] === '2026-12-07') { delete bc['150']; bcCh = true; }
      if (bc['133']) { delete bc['133']; bcCh = true; }
      FAKE_IDS.forEach(function (n) { if (bc[n] === '2026-12-09' && !have[n]) { delete bc[n]; bcCh = true; } });
      if (bcCh) { localStorage.setItem('battle:caught', JSON.stringify(bc)); changed = true; }
    } catch (e) {}
    return changed;
  }
  /* 동기화가 되살린 항목도 잡도록 열고 나서 10분간 5초 간격으로 돌린다 */
  var scrubTimer = null, scrubUntil = 0;
  function scrubBoot() {
    scrubLocal();
    scrubUntil = Date.now() + 10 * 60 * 1000;
    if (!scrubTimer) scrubTimer = setInterval(function () {
      scrubLocal();
      if (Date.now() > scrubUntil) { clearInterval(scrubTimer); scrubTimer = null; }
    }, 5000);
  }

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
    var guaranteed = streakDays() >= 7; /* check()가 오늘 완료를 이미 기록했으므로 오늘을 포함해 7일 */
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

  /* ─────────────── 화면: hatch/ 그림 부화 연출(showHatch)로 연결 ─────────────── */
  function show(g) {
    /* 도감 저장은 연출을 여는 순간 확정한다(연출을 닫아도 도감에는 남는다) */
    var r = rec(); r.grants = r.grants || {};
    if (r.grants[today()]) { r.grants[today()].opened = true; saveRec(r); }
    commitCaught(g.id);
    var sp = (window.PokemonEncyclopediaData.species || {})[String(g.id)] || {};
    var badge = g.guaranteed ? '7일 연속 달성! 4성 이상 확정' : '오늘 미션 전부 완료!';
    if (window.PokemonEvolutionEffect && window.PokemonEvolutionEffect.show) {
      window.PokemonEvolutionEffect.show({
        hatch: true,
        from: { egg: true },
        to: { id: g.id, name: sp.name || ('No.' + g.id) },
        badge: badge
      });
    }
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
    scrubBoot();
    watch();
    setTimeout(reopenPending, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.FamilyEggGift = { check: check, today: today, grantedToday: grantedToday, scrub: scrubLocal };
})();
