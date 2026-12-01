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
      head.textContent = '📬 수호 관련 가정통신문';
      const related = data.items.filter(i => i.relevance === 'related');
      function appendNotice(item, parent) {
        const url = new URL(item.url);
        if (url.origin !== 'https://www.goeyi.kr' || url.pathname !== '/eojeong-e/na/ntt/selectNttInfo.do') return;
        const row = document.createElement('details'); row.className = 'school-notice';
        const summary = document.createElement('summary');
        summary.textContent = String(item.date).slice(5) + ' · ' + String(item.title);
        const reason = document.createElement('div'); reason.className = 'school-month-empty';
        reason.textContent = (item.reason || '대상 확인 필요') + (item.bodyStale ? ' · 본문 갱신 실패, 이전 내용일 수 있어요' : '');
        const body = document.createElement('div'); body.className = 'school-notice-body';
        body.textContent = item.body || '게시글에 추출 가능한 본문이 없어요. 첨부파일은 원문에서 확인해 주세요.';
        const warning = document.createElement('div'); warning.className = 'school-month-empty';
        warning.textContent = item.hasImages ? '이미지·첨부 내용은 원문에서 확인해 주세요.' : '첨부파일·상세 대상·신청 마감은 원문을 확인해 주세요.';
        const a = document.createElement('a');
        a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '학교 원문 · 첨부파일 ↗';
        row.append(summary, reason);
        const lines = Array.isArray(item.summary) ? item.summary.filter(x => typeof x === 'string').slice(0, 3) : [];
        if (lines.length) {
          const digest = document.createElement('div'); digest.className = 'school-notice-summary';
          const label = document.createElement('b'); label.textContent = '자동 요약 · 원문 핵심 문장'; digest.append(label);
          lines.forEach(line => { const p = document.createElement('div'); p.textContent = '• ' + line; digest.append(p); });
          const note = document.createElement('div'); note.className = 'school-month-empty'; note.textContent = '첨부파일은 제외돼요. 정확한 내용은 아래 원문을 확인해 주세요.'; digest.append(note);
          row.append(digest);
          const full = document.createElement('b'); full.className = 'school-notice-full-label'; full.textContent = '전체 본문'; row.append(full);
        }
        row.append(body, warning, a); parent.append(row);
      }
      if (!related.length) {
        const empty = document.createElement('div'); empty.className = 'school-month-empty'; empty.textContent = '현재 수집한 글 중 관련 글을 찾지 못했어요.'; box.append(empty);
      }
      related.slice(0, 5).forEach(item => appendNotice(item, box));
      const others = data.items.filter(i => i.relevance !== 'related');
      if (others.length) {
        const all = document.createElement('details'); all.className = 'school-notice';
        const summary = document.createElement('summary'); summary.textContent = '다른 대상 · 대상 확인 필요한 글 (' + others.length + ')'; all.append(summary);
        others.forEach(item => appendNotice(item, all)); box.append(all);
      }
      const note = document.createElement('div');
      note.className = 'school-month-empty';
      const stamp = new Date(data.checkedAt);
      const checked = Number.isNaN(stamp.getTime()) ? '' : ' · ' + stamp.toLocaleDateString('ko-KR', {timeZone:'Asia/Seoul'}) + ' 확인';
      note.textContent = '학교 공개 글 8건 · 1학년/전교생·가정 안내 기준 자동 분류(누락 가능) · 매일 갱신' + checked;
      box.append(note);
      return box;
    } catch (_) { return null; }
  }
  async function fill() {
    const slot = document.getElementById('screenDetailBody');
    const title = document.getElementById('screenDetailTitle');
    if (!slot || !title || !/학교/.test(title.textContent)) return;
    const noticeBox = await notices();
    if (!slot.isConnected || !/학교/.test(title.textContent)) return;
    const dlg = document.getElementById('screenDetail');
    if (dlg && !dlg.open) return;
    slot.querySelectorAll('.school-month-events').forEach((n) => n.remove());
    if (noticeBox) slot.append(noticeBox);
  }
  // Read-only calendar overlay: never write school events to family state.
  const calendarMonths = new Map();
  const pendingMonths = new Set();
  let calendarQueued = false;
  function queueCalendar() {
    if (calendarQueued) return;
    calendarQueued = true;
    requestAnimationFrame(() => { calendarQueued = false; paintCalendar(); });
  }
  function calendarItems(ds) {
    return (calendarMonths.get(ds.slice(0, 7)) || []).filter(i => i.ymd === ds.replaceAll('-', ''));
  }
  function paintCalendar() {
    const grid = document.getElementById('calGrid');
    if (!grid) return;
    const cells = [...grid.querySelectorAll('[data-date]')];
    const months = new Set(cells.map(c => c.dataset.date.slice(0, 7)));
    months.forEach(month => {
      if (calendarMonths.has(month) || pendingMonths.has(month)) return;
      pendingMonths.add(month);
      const [y, m] = month.split('-').map(Number);
      load({y, m, d:1}).then(items => {
        calendarMonths.set(month, items || []);
        pendingMonths.delete(month);
        queueCalendar();
      });
    });
    cells.forEach(cell => {
      const items = calendarItems(cell.dataset.date);
      if (!items.length || cell.dataset.schoolCalendar) return;
      cell.dataset.schoolCalendar = 'true';
      cell.classList.add('has');
      const host = cell.querySelector('.reference-cal-events') || cell;
      const chip = document.createElement('span');
      chip.className = 'reference-cal-chip reference-cal-school';
      chip.dataset.schoolCalendar = 'true';
      const title = items.flatMap(i => i.names).join(', ');
      chip.textContent = '🏫 ' + title;
      if (host.querySelector('.reference-cal-chip')) {
        let more = host.querySelector('.reference-cal-more');
        if (!more) { more = document.createElement('span'); more.className = 'reference-cal-more'; host.append(more); }
        const count = Number((more.textContent.match(/\d+/) || ['0'])[0]);
        more.textContent = '+' + (count + items.length);
      } else host.append(chip);
      cell.setAttribute('aria-label', cell.getAttribute('aria-label') + ' · 학교 ' + title);
    });
    const selected = grid.querySelector('[aria-pressed="true"]');
    const day = document.getElementById('calDay');
    if (!selected || !day || day.querySelector('[data-school-calendar]')) return;
    const items = calendarItems(selected.dataset.date);
    if (!items.length) return;
    const list = day.querySelector('.cal-day-list');
    if (!list) return;
    const empty = list.querySelector('.cal-empty');
    if (empty) empty.remove();
    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'event'; row.dataset.schoolCalendar = 'true';
      const time = document.createElement('div'); time.className = 'event-time'; time.textContent = '종일';
      const main = document.createElement('div'); main.className = 'event-main';
      const title = document.createElement('div'); title.className = 'event-title'; title.textContent = item.names.join(', ');
      const sub = document.createElement('div'); sub.className = 'event-sub'; sub.textContent = '🏫 어정초등학교 · 나이스';
      main.append(title, sub); row.append(time, main); list.append(row);
    });
    const count = day.querySelector('.cal-day-count');
    if (count) count.textContent = list.querySelectorAll('.event').length + '개';
  }
  function init() {
    const grid = document.getElementById('calGrid'), day = document.getElementById('calDay');
    if (grid) new MutationObserver(queueCalendar).observe(grid, {childList:true});
    if (day) new MutationObserver(queueCalendar).observe(day, {childList:true});
    queueCalendar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  root.FamilySchoolCalendar = Object.freeze({ parseRows, section });
})(globalThis);
