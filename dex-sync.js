/* dex-sync.js — 폰·태블릿이 같은 도감(잡은 포켓몬·졸업 도감)을 보게 하는 동기화.
   저장: households/main/child_state/dex  { caught, caughtTimes, caughtSrc, dex, updatedAt }
   합집합만 한다(지우지 않음). 쓰기는 트랜잭션으로 서버 값과 합쳐서 하므로 두 기기가 동시에 써도 잃지 않는다.
   권한이 아직 없거나 오프라인이면 조용히 건너뛰고 나중에 다시 시도한다. 앱 동작은 막지 않는다. */
const PATH = 'households/main/child_state/dex';
const POLL_MS = 20000;
const RETRY_MS = [30000, 120000, 600000];

export function startDexSync({ sdk, auth, db, core = globalThis.FamilyDexMergeCore, app = () => globalThis.FamilyDexSync, now = () => Date.now() }) {
  let unsub = null, timer = null, uid = '', remote = null, lastSig = '', failures = 0, nextOk = 0, busy = false, stopped = false;
  const ref = () => sdk.doc(db, PATH);

  const applyLocal = (merged) => { try { const a = app(); if (a && a.apply) a.apply(merged); } catch (e) { /* 화면은 계속 */ } };
  const snapshot = () => { try { const a = app(); return a && a.snapshot ? a.snapshot() : null; } catch (e) { return null; } };

  /* 미션 보상으로 잡은 개체는 서버 영수증(FamilyDurableReceipt)으로 집계된다.
     영수증을 반영한 값을 로컬·서버 저장에 같이 써야 중복 포획 강화(+1)가 남는다. */
  const receiptsOf = () => {
    try {
      const R = globalThis.FamilyDurableReceipt;
      if (R && R.maps) { const m = R.maps(); return m && m.receipts ? m.receipts : (m || null); }
      return globalThis.FamilyReceiptView || null;
    } catch (e) { return null; }
  };
  const withReceipts = (s) => {
    try {
      const R = globalThis.FamilyDurableReceipt, v = receiptsOf();
      if (!s || !R || !R.project || !v) return s;
      const p = R.project({ caught: s.caught || {}, caughtSrc: s.caughtSrc || {}, caughtTimes: s.caughtTimes || {}, dex: s.dex || {} }, v);
      return { ...s, caught: p.caught, caughtSrc: p.caughtSrc, caughtTimes: p.caughtTimes };
    } catch (e) { return s; }
  };

  async function pushIfNeeded() {
    if (busy || stopped || !uid || now() < nextOk) return;
    const local = withReceipts(snapshot());
    if (!local || !core) return;
    const sig = core.sig(core.normalize(local));
    if (remote !== null && !core.merge(local, remote).toRemote) { lastSig = sig; return; }
    busy = true;
    try {
      const merged = await sdk.runTransaction(db, async (tx) => {
        const snap = await tx.get(ref());
        const cur = snap.exists() ? snap.data() : {};
        const res = core.merge(withReceipts(snapshot()) || local, cur);
        const data = res.remoteWrite || res.merged;
        if (res.toRemote) tx.set(ref(), { caught: data.caught, caughtTimes: data.caughtTimes, caughtSrc: data.caughtSrc, dex: data.dex, updatedAt: sdk.serverTimestamp() });
        return res.merged;
      });
      failures = 0;
      applyLocal(merged);
    } catch (e) {
      nextOk = now() + RETRY_MS[Math.min(failures, RETRY_MS.length - 1)];
      failures += 1;
    } finally { busy = false; }
  }

  function onRemote(snap) {
    // A stale/missing cache is not evidence of the exact server cleanup.
    if (globalThis.FamilyDexCompat?.isOld(snapshot() || {}, "256") && (snap.metadata?.fromCache || snap.metadata?.hasPendingWrites)) return;
    remote = snap.exists() ? snap.data() : {};
    const local = withReceipts(snapshot());
    if (!local) return;
    const res = core.merge(local, remote);
    if (res.toLocal) applyLocal(res.merged);
    if (res.toRemote) pushIfNeeded();
  }

  function attach(user) {
    if (unsub) { try { unsub(); } catch (e) { /* noop */ } unsub = null; }
    remote = null; failures = 0; nextOk = 0;
    uid = user ? user.uid : '';
    if (!uid) return;
    unsub = sdk.onSnapshot(ref(), { includeMetadataChanges: true }, onRemote, () => { /* 읽기 실패는 조용히 */ });
  }

  const offAuth = sdk.onAuthStateChanged(auth, attach);
  timer = setInterval(() => { pushIfNeeded(); }, POLL_MS);
  const onVis = () => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') pushIfNeeded(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  return function stop() {
    stopped = true; clearInterval(timer);
    if (unsub) unsub();
    if (offAuth) offAuth();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
  };
}
