/* 학교 알림판 — 학교 공개 가정통신문 자동 수집분(data/school-notices.json)을 따로 모아 보는 전체화면.
   '확인했어요' 상태는 이 브라우저 localStorage에만 저장합니다. 가족 데이터·점수·완료 기록은 읽지도 쓰지도 않습니다.
   처음 수집분은 기준점만 저장하고, 이후 새로 올라온 글은 NEW, 내용이 바뀐 글은 업데이트로 표시합니다. */
(function (root) {
  'use strict';
  const KEY = 'family-school-board-v1';
  const DATA_URL = 'data/school-notices.json';
  const ORIGIN = 'https://www.goeyi.kr';
  const PATH_RE = /^\/[a-z0-9-]+\/na\/ntt\/selectNttInfo\.do$/;
  const REFRESH_MS = 30 * 60 * 1000;
  const doc = root.document;
  let items = [];
  let filter = 'related';
  let loaded = false;

  function hash(text) {
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function noticeId(item) {
    try { const n = new URL(item.url).searchParams.get('nttSn'); if (n) return 'n' + n; } catch (_) {}
    return 't' + hash(String(item.title) + String(item.date));
  }
  function fingerprint(item) {
    const s = Array.isArray(item.summary) ? item.summary.join('|') : '';
    return hash([item.title, item.date, item.body || '', s].join('\u0001'));
  }
  function safeUrl(item) {
    try {
      const u = new URL(item.url);
      return u.origin === ORIGIN && PATH_RE.test(u.pathname) ? u.href : '';
    } catch (_) { return ''; }
  }
  function readState() {
    try {
      const s = JSON.parse(root.localStorage.getItem(KEY) || 'null');
      if (s && s.seen && typeof s.seen === 'object') return s;
    } catch (_) {}
    return null;
  }
  function writeState(s) { try { root.localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) {} }
  function state() {
    let s = readState();
    if (!s) {
      s = { seen: {}, baselineAt: new Date().toISOString() };
      items.forEach((i) => { s.seen[i.id] = i.fp; });
      writeState(s);
    }
    return s;
  }
  function status(item, s) {
    const seen = s.seen[item.id];
    if (seen === undefined) return 'new';
    return seen === item.fp ? 'read' : 'updated';
  }
  function unreadCount() {
    const s = state();
    return items.filter((i) => i.relevance !== 'other' && status(i, s) !== 'read').length;
  }

  function el(tag, cls, text) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function updateBadge() {
    const btn = doc.getElementById('schoolBoardBtn');
    if (!btn) return;
    const n = loaded ? unreadCount() : 0;
    const badge = btn.querySelector('.sb-badge');
    badge.hidden = n === 0;
    badge.textContent = 'NEW ' + n;
    btn.setAttribute('aria-label', '학교 알림판' + (n ? ', 새 글 ' + n + '건' : ''));
  }

  function card(item, s) {
    const st = status(item, s);
    const art = el('article', 'sb-item' + (st === 'read' ? ' is-read' : ''));
    const top = el('div', 'sb-top');
    if (st !== 'read') top.append(el('span', 'sb-flag', st === 'new' ? 'NEW' : '업데이트'));
    top.append(el('span', 'sb-date', String(item.date)));
    if (item.relevance === 'related') top.append(el('span', 'sb-tag', '아이 관련'));
    else if (item.relevance === 'unknown') top.append(el('span', 'sb-tag sb-tag-unk', '대상 확인 필요'));
    else top.append(el('span', 'sb-tag sb-tag-other', '다른 대상'));
    art.append(top);
    art.append(el('h3', 'sb-title', String(item.title)));
    if (item.reason) art.append(el('div', 'sb-reason', String(item.reason)));
    const lines = Array.isArray(item.summary) ? item.summary.filter((x) => typeof x === 'string' && x.trim()).slice(0, 3) : [];
    if (lines.length) {
      const box = el('div', 'sb-summary');
      box.append(el('b', '', '자동 요약 · 원문 핵심 문장'));
      lines.forEach((l) => box.append(el('div', '', '• ' + l)));
      art.append(box);
    }
    const hasBody = typeof item.body === 'string' && item.body.trim();
    if (hasBody) {
      const d = el('details', 'sb-full');
      d.append(el('summary', '', '전체 본문 펼치기'));
      d.append(el('div', 'sb-body', item.body));
      art.append(d);
    } else {
      art.append(el('div', 'sb-note', '본문이 글에 없거나 첨부파일 중심의 글이에요. 학교 원문에서 확인해 주세요.'));
    }
    if (item.hasImages) art.append(el('div', 'sb-note', '이미지·첨부 내용은 원문에서 확인해 주세요.'));
    const foot = el('div', 'sb-foot');
    const url = safeUrl(item);
    if (url) {
      const a = el('a', 'sb-link', '학교 원문 · 첨부파일 ↗');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      foot.append(a);
    }
    if (st === 'read') foot.append(el('span', 'sb-done', '✓ 확인함'));
    else {
      const b = el('button', 'sb-confirm', '✓ 확인했어요');
      b.type = 'button';
      b.addEventListener('click', () => {
        const cur = state();
        cur.seen[item.id] = item.fp;
        writeState(cur);
        render();
        updateBadge();
      });
      foot.append(b);
    }
    art.append(foot);
    return art;
  }

  function render() {
    const dlg = doc.getElementById('schoolBoard');
    if (!dlg) return;
    const s = state();
    const list = dlg.querySelector('.sb-list');
    const counts = {
      related: items.filter((i) => i.relevance === 'related').length,
      unread: items.filter((i) => status(i, s) !== 'read').length,
      all: items.length
    };
    dlg.querySelectorAll('.sb-tab').forEach((t) => {
      const k = t.dataset.filter;
      t.setAttribute('aria-pressed', String(k === filter));
      t.querySelector('span').textContent = counts[k];
    });
    list.replaceChildren();
    const shown = items.filter((i) => filter === 'all' || (filter === 'related' && i.relevance === 'related') || (filter === 'unread' && status(i, s) !== 'read'));
    if (!loaded) list.append(el('div', 'sb-empty', '알림을 불러오는 중이에요.'));
    else if (!shown.length) list.append(el('div', 'sb-empty', filter === 'unread' ? '확인하지 않은 알림이 없어요.' : '표시할 알림이 없어요.'));
    shown.forEach((i) => list.append(card(i, s)));
    const meta = dlg.querySelector('.sb-meta');
    meta.textContent = '학교 공개 글 자동 수집(최근 ' + items.length + '건) · 해당 학년/전교생·가정 안내 기준 자동 분류로 누락될 수 있어요 · 확인 표시는 이 기기에만 저장돼요'
      + (root.__schoolBoardChecked ? ' · ' + root.__schoolBoardChecked + ' 수집' : '');
  }

  async function load() {
    try {
      const res = await root.fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !Array.isArray(data.items)) return;
      items = data.items.filter((i) => i && i.title && i.date).map((i) => Object.assign({}, i, { id: noticeId(i), fp: fingerprint(i) }));
      const stamp = new Date(data.checkedAt);
      root.__schoolBoardChecked = Number.isNaN(stamp.getTime()) ? '' : stamp.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
      loaded = true;
      state();
      updateBadge();
      render();
    } catch (_) {}
  }

  function build() {
    const dlg = el('dialog', 'sb-dialog');
    dlg.id = 'schoolBoard';
    dlg.setAttribute('aria-labelledby', 'schoolBoardTitle');
    const head = el('div', 'sb-head');
    const h = el('h2', '', '🔔 학교 알림판');
    h.id = 'schoolBoardTitle';
    const close = el('button', 'sb-close', '닫기');
    close.type = 'button';
    close.addEventListener('click', () => dlg.close());
    head.append(h, close);
    const tabs = el('div', 'sb-tabs');
    [['related', '아이 관련'], ['unread', '미확인'], ['all', '전체']].forEach(([k, label]) => {
      const t = el('button', 'sb-tab');
      t.type = 'button'; t.dataset.filter = k;
      t.append(doc.createTextNode(label + ' '), el('span', '', '0'));
      t.addEventListener('click', () => { filter = k; render(); });
      tabs.append(t);
    });
    dlg.append(head, tabs, el('div', 'sb-list'), el('div', 'sb-meta'));
    doc.body.append(dlg);
    return dlg;
  }

  function open() {
    const dlg = doc.getElementById('schoolBoard') || build();
    render();
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    load();
  }

  function install() {
    const head = doc.querySelector('#cardSchool > .card-head');
    if (!head || doc.getElementById('schoolBoardBtn')) return;
    const card = doc.getElementById('cardSchool');
    card.classList.add('sb-host');
    const btn = el('button', 'sb-entry');
    btn.id = 'schoolBoardBtn';
    btn.type = 'button';
    const label = el('span', 'sb-entry-label');
    label.append(el('span', 'sb-bell', '🔔'), doc.createTextNode('알림판'));
    const badge = el('span', 'sb-badge', 'NEW');
    badge.hidden = true;
    btn.append(badge, label);
    btn.addEventListener('click', open);
    card.append(btn);
    const title = doc.getElementById('tSchool');
    if (title) {
      title.classList.add('sb-title-link');
      title.setAttribute('role', 'button');
      title.tabIndex = 0;
      const go = () => { const b = doc.getElementById('schoolDetailsBtn'); if (b) b.click(); };
      title.addEventListener('click', go);
      title.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }
    load();
    root.setInterval(load, REFRESH_MS);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) load(); });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', install); else install();
  root.FamilySchoolBoard = Object.freeze({ fingerprint, noticeId });
})(globalThis);
