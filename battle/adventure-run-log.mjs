/* 모험 결과 기록(서버)
   판이 끝났을 때(보스 클리어 · 전멸 · 포기 · 전설 조우) 결과를 Firestore에 남긴다.
   목적: 실측 달성률·보스 도달률을 뽑을 수 있게 하는 것.
   원칙: 기록 실패가 게임 진행을 막지 않는다. 오프라인이면 기기에 쌓아 두고 나중에 올린다. */
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import * as authSdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import * as sdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {firebaseConfigForRuntime} from '../firebase-runtime.js';

const KEY = 'family-dashboard:adventureRuns';
const MAX_QUEUE = 60;
const status = s => { try { document.documentElement.dataset.adventureRunLog = s; } catch (e) {} };

function readQueue() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(r => r && typeof r.id === 'string').slice(-MAX_QUEUE) : [];
  } catch (e) { return []; }
}
function writeQueue(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX_QUEUE))); } catch (e) {}
}
function newId() {
  try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
  return 'run-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}
function cleanRun(detail) {
  if (!detail || typeof detail !== 'object') return null;
  const date = String(detail.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const wave = Number(detail.wave);
  if (!Number.isInteger(wave) || wave < 1 || wave > 10) return null;
  const team = Array.isArray(detail.team) ? detail.team.map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 6) : [];
  if (!team.length) return null;
  return {
    id: newId(),
    date: date,
    at: String(detail.at || '').slice(0, 5),
    wave: wave,
    bossReached: !!detail.bossReached,
    bossWon: !!detail.bossWon,
    gaveUp: !!detail.gaveUp,
    legend: !!detail.legend,
    best: Math.max(wave, Number(detail.best) || 0),
    team: team,
    field: String(detail.field || '').slice(0, 24),
    isle: Math.max(0, Math.min(3, Number(detail.isle) || 0)),
    v: 1
  };
}
function pushRun(detail) {
  const run = cleanRun(detail);
  if (!run) return null;
  const list = readQueue();
  list.push(run);
  writeQueue(list);
  return run;
}

let flushRuns = null;
/* 1) 먼저 기기에 쌓는다(파이어베이스 준비 실패해도 기록은 남는다) */
window.addEventListener('family-adventure-run', event => {
  pushRun(event && event.detail);
  status('queued');
  if (typeof flushRuns === 'function') flushRuns();
});

/* 2) 로그인된 가족 계정이면 서버로 올린다(문서 ID를 그대로 써서 중복 없이) */
try {
  const config = firebaseConfigForRuntime({ hostname: location.hostname, configured: window.FAMILY_FIREBASE_CONFIG });
  const app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(config);
  const auth = authSdk.getAuth(app);
  const db = sdk.getFirestore(app);
  let alive = true, busy = false, again = false, generation = 0;

  flushRuns = async function () {
    if (!alive) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      do {
        again = false;
        const list = readQueue();
        if (!list.length) { status('empty'); break; }
        const keep = [];
        for (const run of list) {
          if (!alive) break;
          const id = run.id;
          const data = { date: run.date, at: run.at, wave: run.wave, bossReached: run.bossReached, bossWon: run.bossWon, gaveUp: run.gaveUp, legend: run.legend, best: run.best, team: run.team, field: run.field, isle: run.isle, v: 1 };
          try { await sdk.setDoc(sdk.doc(db, 'households', 'main', 'adventureRuns', id), data); }
          catch (e) { keep.push(run); }
        }
        writeQueue(keep);
        status(keep.length ? 'pending' : 'saved');
      } while (again && alive);
    } catch (e) { status('unavailable'); }
    finally { busy = false; }
  };

  authSdk.onIdTokenChanged(auth, async user => {
    const g = ++generation;
    if (!user) { status('signed-out'); return; }
    let role;
    try { role = (await user.getIdTokenResult()).claims.role; } catch (e) { status('unavailable'); return; }
    if (g !== generation) return;
    if (role !== 'parent' && role !== 'child') { status('unavailable'); return; }
    flushRuns();
  });
  window.addEventListener('online', () => flushRuns());
  if (readQueue().length) flushRuns();
} catch (e) { status('unavailable'); }
