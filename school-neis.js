/* 오늘 급식·시간표 — 나이스(교육정보 공개 포털) 공개 API를 브라우저에서 직접 읽습니다.
   서비스 키가 필요 없는 공개 데이터만 쓰고, 읽은 값은 이 브라우저 localStorage에만 둡니다.
   부모가 직접 적은 날짜별 값이 항상 우선이고, 이 모듈은 비어 있는 날만 채웁니다.
   학교·학년·반이 바뀌면 아래 설정만 고치면 됩니다 (나이스 schoolInfo 기준). */
(function (root) {
  'use strict';
  const KEY = 'family-neis-school-v1';
  const CONFIG_KEY = 'family-neis-school-config-v1';
  const KEEP_DATES = 14;         // 캐시에 남길 최근 날짜 수
  const REFRESH_MS = 60 * 60 * 1000; // 같은 날짜라도 이 시간이 지나면 다시 확인
  const MAX_LEN = 600;           // 앱의 학교 저장 한도와 같게

  function readConfig() {
    const fromGlobal = root.FAMILY_SCHOOL_CONFIG && typeof root.FAMILY_SCHOOL_CONFIG === 'object'
      ? root.FAMILY_SCHOOL_CONFIG : null;
    let fromStorage = null;
    try {
      const raw = root.localStorage && root.localStorage.getItem(CONFIG_KEY);
      if (raw) fromStorage = JSON.parse(raw);
    } catch (_) {}
    const src = fromGlobal || fromStorage || {};
    const atpt = String(src.atpt || '').trim();
    const school = String(src.school || '').trim();
    const grade = String(src.grade || '').trim();
    const classNm = String(src.classNm || '').trim();
    if (!/^[A-Z0-9]{2,6}$/.test(atpt) || !/^\d{5,10}$/.test(school)) return null;
    return {
      atpt,
      school,
      grade: /^\d{1,2}$/.test(grade) ? grade : '',
      classNm: /^[0-9A-Za-z가-힣-]{1,10}$/.test(classNm) ? classNm : '',
    };
  }
  function configure(cfg) {
    if (!cfg || typeof cfg !== 'object') return false;
    try {
      root.localStorage.setItem(CONFIG_KEY, JSON.stringify({
        atpt: String(cfg.atpt || '').trim(),
        school: String(cfg.school || '').trim(),
        grade: String(cfg.grade || '').trim(),
        classNm: String(cfg.classNm || '').trim(),
      }));
      return !!readConfig();
    } catch (_) { return false; }
  }

  let cache = {}; // { 'YYYY-MM-DD': { meal, timetable, fetchedAt } }

  function todayStr() {
    const now = (root.FamilyBoardClock && root.FamilyBoardClock.now && root.FamilyBoardClock.now()) || new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  function compact(ymd) { return String(ymd || '').replace(/-/g, ''); }
  function validDate(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }
  function clean(text) { return String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN); }

  /* "친환경강황밥(초)* <br/>아욱된장국(초)* (5.6.9)" → "친환경강황밥, 아욱된장국" */
  function parseMeal(json) {
    const rows = json && json.mealServiceDietInfo && json.mealServiceDietInfo[1] && json.mealServiceDietInfo[1].row;
    if (!Array.isArray(rows)) return '';
    const lunch = rows.filter((r) => !r.MMEAL_SC_NM || r.MMEAL_SC_NM === '중식');
    const dishes = [];
    lunch.forEach((r) => {
      String(r.DDISH_NM || '').split(/<br\s*\/?>/i).forEach((part) => {
        const name = clean(part.replace(/\([\d.]+\)/g, '').replace(/\(초\)\*?/g, ''));
        if (name) dishes.push(name);
      });
    });
    return dishes.join(', ').slice(0, MAX_LEN);
  }

  /* 시간표 행을 교시 순으로 "국어, 국어, 즐거운생활" */
  function parseTimetable(json) {
    const rows = json && json.elsTimetable && json.elsTimetable[1] && json.elsTimetable[1].row;
    if (!Array.isArray(rows)) return '';
    return rows
      .slice()
      .sort((a, b) => (parseInt(a.PERIO, 10) || 0) - (parseInt(b.PERIO, 10) || 0))
      .map((r) => clean(r.ITRT_CNTNT))
      .filter(Boolean)
      .join(', ')
      .slice(0, MAX_LEN);
  }

  function validEntry(entry) {
    return !!entry && typeof entry.meal === 'string' && entry.meal.length <= MAX_LEN
      && typeof entry.timetable === 'string' && entry.timetable.length <= MAX_LEN
      && Number.isFinite(Date.parse(entry.fetchedAt));
  }
  function load() {
    try {
      const raw = JSON.parse(root.localStorage.getItem(KEY) || '{}');
      cache = {};
      Object.keys(raw).filter(validDate).forEach((d) => { if (validEntry(raw[d])) cache[d] = raw[d]; });
    } catch (_) { cache = {}; }
  }
  function save() {
    try {
      const dates = Object.keys(cache).sort().slice(-KEEP_DATES);
      const out = {};
      dates.forEach((d) => { out[d] = cache[d]; });
      cache = out;
      root.localStorage.setItem(KEY, JSON.stringify(out));
    } catch (_) {}
  }
  function get(date) {
    const entry = cache[date];
    if (!entry || (!entry.meal && !entry.timetable)) return null;
    return { meal: entry.meal, timetable: entry.timetable };
  }

  function fetchJson(url) {
    return root.fetch(url, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw Error('Unavailable');
      return r.json();
    });
  }
  let lastTry = 0;
  function refresh() {
    const cfg = readConfig();
    if (!cfg) return Promise.resolve(false);
    const date = todayStr();
    const now = Date.now();
    if (now - lastTry < 5 * 60 * 1000) return Promise.resolve(false); // 실패 연속 호출 방지
    lastTry = now;
    const day = compact(date);
    const base = 'https://open.neis.go.kr/hub';
    const mealUrl = `${base}/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${encodeURIComponent(cfg.atpt)}&SD_SCHUL_CODE=${encodeURIComponent(cfg.school)}&MLSV_YMD=${day}`;
    const ttPromise = (cfg.grade && cfg.classNm)
      ? fetchJson(`${base}/elsTimetable?Type=json&ATPT_OFCDC_SC_CODE=${encodeURIComponent(cfg.atpt)}&SD_SCHUL_CODE=${encodeURIComponent(cfg.school)}&GRADE=${encodeURIComponent(cfg.grade)}&CLASS_NM=${encodeURIComponent(cfg.classNm)}&TI_FROM_YMD=${day}&TI_TO_YMD=${day}`).catch(() => null)
      : Promise.resolve(null);
    return Promise.all([fetchJson(mealUrl).catch(() => null), ttPromise]).then(([mealJson, ttJson]) => {
      if (!mealJson && !ttJson) return false; // 둘 다 실패면 지난 캐시를 그대로 둡니다
      const meal = mealJson ? parseMeal(mealJson) : (cache[date] ? cache[date].meal : '');
      const timetable = ttJson ? parseTimetable(ttJson) : (cache[date] ? cache[date].timetable : '');
      const prev = cache[date];
      if (prev && prev.meal === meal && prev.timetable === timetable) return false;
      cache[date] = { meal, timetable, fetchedAt: new Date(now).toISOString() };
      save();
      root.dispatchEvent(new Event('school-neis-updated'));
      return true;
    }).catch(() => false);
  }
  function fresh(date) {
    const entry = cache[date];
    return !!entry && (Date.now() - Date.parse(entry.fetchedAt)) < REFRESH_MS;
  }
  function boot() {
    load();
    const kick = () => { if (!fresh(todayStr())) refresh(); };
    kick();
    root.setInterval(kick, 30 * 60 * 1000); // 자정 넘김·당일 메뉴 정정을 따라갑니다
    root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden) kick(); });
  }

  root.FamilySchoolNeis = Object.freeze({ get, refresh, configure, parseMeal, parseTimetable });
  try { load(); } catch (_) {}
  if (typeof root.fetch === 'function' && root.document) boot();
})(globalThis);
