/* 이번 달 학교 일정 — 나이스(교육정보 공개 포털) 학사일정 공개 API를 브라우저에서 직접 읽어
   '학교 상세 보기' 창 맨 아래에 작은 목록으로 붙입니다. 키 불필요, 읽은 값은 이 브라우저 localStorage에만 둡니다.
   앱 데이터·점수·완료 기록은 건드리지 않고, 못 읽으면 아무것도 붙이지 않습니다. */
(function (root) {
  'use strict';
  const KEY = 'family-neis-schedule-v1';
  const ATPT = 'J10', SCHOOL = '7751100';
  const REFRESH_MS = 6 * 60 * 60 * 1000;
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const pad = (n) => String(n).padStart(2, '0');

  function today() {
    const n = (root.FamilyBoardClock && root.FamilyBoardClock.now && root.FamilyBoardClock.now()) || new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
  }
  function parseRows(json) {
    const rows = json && json.SchoolSchedule && json.SchoolSchedule[1] && json.SchoolSchedule[1].row;
    if (!Array.isArray(rows)) return [];
    const byDate = {};
    rows.forEach((r) => {
      const ymd = String(r.AA_YMD || '');
      const name = String(r.EVENT_NM || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!/^\d{8}$/.test(ymd) || !name) return;
      (byDate[ymd] = byDate[ymd] || []).push(name);
    });
    return Object.keys(byDate).sort().map((ymd) => ({ ymd, names: byDate[ymd].filter((v, i, a) => a.indexOf(v) === i) }));
  }
  function readCache(month) {
    try {
      const c = JSON.parse(root.localStorage.getItem(KEY) || '{}');
      const e = c[month];
      if (e && Array.isArray(e.items) && Date.now() - Date.parse(e.at) < REFRESH_MS) return e.items;
    } catch (_) {}
    return null;
  }
  function writeCache(month, items) {
    try { root.localStorage.setItem(KEY, JSON.stringify({ [month]: { at: new Date().toISOString(), items } })); } catch (_) {}
  }
  async function load(t) {
    const month = `${t.y}${pad(t.m)}`;
    const cached = readCache(month);
    if (cached) return cached;
    const last = new Date(t.y, t.m, 0).getDate();
    const url = `https://open.neis.go.kr/hub/SchoolSchedule?Type=json&ATPT_OFCDC_SC_CODE=${ATPT}&SD_SCHUL_CODE=${SCHOOL}&AA_FROM_YMD=${month}01&AA_TO_YMD=${month}${pad(last)}`;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await root.fetch(url, { signal: ctl.signal });
      if (!res.ok) return null;
      const items = parseRows(await res.json());
      writeCache(month, items);
      return items;
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }
  function section(items, t) {
    const box = document.createElement('section');
    box.className = 'school-month-events';
    box.setAttribute('aria-label', '이번 달 학교 일정');
    const head = document.createElement('div');
    head.className = 'school-month-head';
    head.textContent = `🗓 ${t.m}월 학교 일정`;
    box.append(head);
    const now = `${t.y}${pad(t.m)}${pad(t.d)}`;
    const upcoming = items.filter((i) => i.ymd >= now);
    if (!upcoming.length) {
      const empty = document.createElement('div');
      empty.className = 'school-month-empty';
      empty.textContent = '이번 달 남은 학교 일정이 없어요';
      box.append(empty);
      return box;
    }
    const list = document.createElement('div');
    list.className = 'school-month-list';
    upcoming.slice(0, 8).forEach((i) => {
      const d = new Date(+i.ymd.slice(0, 4), +i.ymd.slice(4, 6) - 1, +i.ymd.slice(6, 8));
      const chip = document.createElement('span');
      chip.className = 'school-month-chip' + (i.ymd === now ? ' today' : '');
      const when = document.createElement('b');
      when.textContent = `${d.getMonth() + 1}/${d.getDate()}(${DOW[d.getDay()]})`;
      chip.append(when, document.createTextNode(' ' + i.names.join(', ')));
      list.append(chip);
    });
    box.append(list);
    return box;
  }
  async function notices() {
    try {
      const res = await root.fetch('data/school-notices.json', { cache: 'no-cache' });
      if (!res.ok) return null;
      const data = await res.json();
      if (!Array.isArray(data.items) || !data.items.length) return null;
      const box = document.createElement('section');
      box.className = 'school-month-events';
      box.dataset.schoolNotices = 'true';
      const head = document.createElement('div');
      head.className = 'school-month-head';
      head.textContent = '📬 최근 가정통신문';
      box.append(head);
      data.items.slice(0, 5).forEach((item) => {
        const url = new URL(item.url);
        if (url.origin !== 'https://www.goeyi.kr' || url.pathname !== '/eojeong-e/na/ntt/selectNttInfo.do') return;
        const row = document.createElement('div');
        row.style.cssText = 'font-size:13px;margin:6px 0;line-height:1.5';
        const a = document.createElement('a');
        a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = String(item.date).slice(5) + ' · ' + String(item.title);
        row.append(a); box.append(row);
      });
      const note = document.createElement('div');
      note.className = 'school-month-empty';
      const stamp = new Date(data.checkedAt);
      const checked = Number.isNaN(stamp.getTime()) ? '' : ' · ' + stamp.toLocaleDateString('ko-KR', {timeZone:'Asia/Seoul'}) + ' 확인';
      note.textContent = '학교 전체 공개 게시판 · 매일 갱신' + checked;
      box.append(note);
      return box;
    } catch (_) { return null; }
  }
  async function fill() {
    const slot = document.getElementById('screenDetailBody');
    const title = document.getElementById('screenDetailTitle');
    if (!slot || !title || !/학교/.test(title.textContent)) return;
    const t = today();
    const [items, noticeBox] = await Promise.all([load(t), notices()]);
    if (!slot.isConnected || !/학교/.test(title.textContent)) return;
    const dlg = document.getElementById('screenDetail');
    if (dlg && !dlg.open) return;
    slot.querySelectorAll('.school-month-events').forEach((n) => n.remove());
    if (items) slot.append(section(items, t));
    if (noticeBox) slot.append(noticeBox);
  }
  function init() {
    const btn = document.getElementById('schoolDetailsBtn');
    if (btn) btn.addEventListener('click', () => setTimeout(fill, 0));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.FamilySchoolCalendar = Object.freeze({ parseRows, section });
})(globalThis);
