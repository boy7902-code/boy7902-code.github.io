import test from 'node:test';
import assert from 'node:assert/strict';
import '../dex-merge-core.js';
import { startDexSync } from '../dex-sync.js';
const core = globalThis.FamilyDexMergeCore;

test('merge keeps everything and prefers server dates', () => {
  const r = core.merge(
    { caught: { 92: '2026-12-06', 25: '2026-11-20' }, caughtTimes: { 92: 1 }, caughtSrc: { 92: 'mission:a@2026-12-06' }, dex: [{ key: 'L1', times: 2, at: '2026-11-30' }] },
    { caught: { 25: '2026-11-18', 133: '2026-12-01' }, caughtTimes: { 25: 3 }, caughtSrc: { 25: 'legacy', 133: 'mission:b@2026-12-01' }, dex: { L1: { times: 1, at: '2026-11-25' } } });
  assert.deepEqual(Object.keys(r.merged.caught).sort(), ['133', '25', '92']);
  assert.equal(r.merged.caught['25'], '2026-11-18');
  assert.equal(r.merged.caughtTimes['25'], 3);
  assert.equal(r.merged.caughtSrc['92'], 'mission:a@2026-12-06');
  assert.equal(r.merged.dex.L1.times, 2);
  assert.ok(r.toLocal && r.toRemote);
});
test('empty and invalid input never throws and never drops valid entries', () => {
  assert.equal(core.merge({}, {}).toRemote, false);
  assert.equal(core.merge(null, undefined).toLocal, false);
  const r = core.merge({ caught: { x: '2026-01-01', 7: 'bad' } }, { caught: { 0: '2026-01-01' } });
  assert.deepEqual(Object.keys(r.merged.caught), ['7']);
});
test('idempotent and commutative on the set of ids', () => {
  const a = { caught: { 1: '2026-11-01', 2: '2026-11-02' } }, b = { caught: { 2: '2026-11-09', 3: '2026-11-03' } };
  const ab = core.merge(a, b).merged, ba = core.merge(b, a).merged;
  assert.deepEqual(Object.keys(ab.caught).sort(), Object.keys(ba.caught).sort());
  assert.equal(core.merge(ab, ab).toLocal, false);
});

function fakeFirestore() {
  const store = { doc: null };
  const sdk = {
    doc: () => 'ref', serverTimestamp: () => 'TS',
    onAuthStateChanged: (_a, cb) => { setTimeout(() => cb({ uid: 'u1' }), 0); return () => {}; },
    onSnapshot: (_r, cb) => { store.cb = cb; setTimeout(() => cb({ exists: () => !!store.doc, data: () => store.doc }), 0); return () => {}; },
    runTransaction: async (_db, fn) => fn({ get: async () => ({ exists: () => !!store.doc, data: () => store.doc }), set: (_r, d) => { store.doc = { ...d }; } }),
  };
  return { sdk, store };
}
function device(initial) {
  let st = { caught: { ...initial.caught }, caughtTimes: {}, caughtSrc: {}, dex: {} };
  return { snapshot: () => JSON.parse(JSON.stringify(st)), apply: (m) => { st = JSON.parse(JSON.stringify(m)); }, get st() { return st; } };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('first sync from two devices unions both sets without loss', async () => {
  const { sdk, store } = fakeFirestore();
  const phone = device({ caught: { 25: '2026-11-18', 26: '2026-11-19' } });
  const tablet = device({ caught: { 25: '2026-11-18', 92: '2026-12-06' } });
  const stop1 = startDexSync({ sdk, auth: {}, db: {}, core, app: () => phone });
  await wait(50);
  const stop2 = startDexSync({ sdk, auth: {}, db: {}, core, app: () => tablet });
  await wait(50);
  assert.deepEqual(Object.keys(store.doc.caught).sort(), ['25', '26', '92']);
  assert.deepEqual(Object.keys(tablet.st.caught).sort(), ['25', '26', '92']);
  stop1(); stop2();
});
test('permission denied is silent and retried later without breaking the app', async () => {
  const { sdk } = fakeFirestore();
  sdk.runTransaction = async () => { throw Object.assign(new Error('denied'), { code: 'permission-denied' }); };
  const dev = device({ caught: { 7: '2026-12-01' } });
  const stop = startDexSync({ sdk, auth: {}, db: {}, core, app: () => dev });
  await wait(50);
  assert.deepEqual(Object.keys(dev.st.caught), ['7']);
  stop();
});
