import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import * as authSDK from 'firebase/auth';
import * as fs from 'firebase/firestore';
import { initializeApp as adminInit, deleteApp as adminDelete } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createFamilySync, FAMILY_ROOT } from '../firebase-sync.js';
const projectId = 'demo-family-dashboard';
if (!process.env.FIREBASE_AUTH_EMULATOR_HOST || !process.env.FIRESTORE_EMULATOR_HOST || process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT !== projectId) throw new Error('Disposable local emulators only');
const admin = adminInit({ projectId }, 'bonus-test-admin');
const apps = [];
async function client(label, user) {
  const app = initializeApp({ apiKey: 'demo-emulator-placeholder', authDomain: 'localhost', projectId }, 'bonus-' + label); apps.push(app);
  const auth = authSDK.getAuth(app), db = fs.getFirestore(app);
  authSDK.connectAuthEmulator(auth, 'http://' + process.env.FIREBASE_AUTH_EMULATOR_HOST, { disableWarnings: true });
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':'); fs.connectFirestoreEmulator(db, host, Number(port));
  await authSDK.signInWithEmailAndPassword(auth, user.email, 'EmulatorOnly!bonus123'); await auth.currentUser.getIdToken(true);
  const sync = createFamilySync({ sdk: { ...authSDK, ...fs }, auth, db });
  await sync.applyAuthUser(auth.currentUser);
  return { app, auth, db, sync, ref: path => fs.doc(db, `${FAMILY_ROOT}/${path}`) };
}
async function user(role) { const u = await getAuth(admin).createUser({ email: `bonus-${role}-${Date.now()}@example.test`, password: 'EmulatorOnly!bonus123' }); await getAuth(admin).setCustomUserClaims(u.uid, { role }); return u; }
const denied = e => e.code === 'permission-denied';
const stamp = () => { const t = new Date(Date.now() + (9 * 60 + 5) * 60000); return { date: t.toISOString().slice(0, 10), at: t.toISOString().slice(11, 16) }; };

test('child device may create a valid bonus log; every other shape is denied', async () => {
  try {
    const p = await client('parent', await user('parent')), c = await client('child', await user('child'));
    const { date, at } = stamp();
    const made = async (mid, extra = {}) => c.sync.writeBonusLog({ date, at, mid, title: '보너스 테스트', points: 3, ...extra });
    // a real mission the child could try to shadow
    await fs.setDoc(p.ref('missions/real-mission'), { id: 'real-mission', title: '진짜 미션', points: 3, due: '', bonus: 0, member: 'm3', days: [] });
    const ok = await made('dbl_real-mission_' + date); assert.equal(ok.ok, true, JSON.stringify(ok));
    const saved = (await fs.getDoc(p.ref(`logs/${date}_dbl_real-mission_${date}_m3`))).data();
    assert.equal(saved.kind, 'bonus'); assert.equal(saved.earned, 3); assert.equal(saved.settled, false);
    for (const [points, label] of [[20, 'cap'], [1, 'floor']]) { const r = await made('edge_' + label + date, { points }); assert.equal(r.ok, true, label + JSON.stringify(r)); }
    for (const points of [21, 0, -3]) { const r = await made('over_' + points, { points }); assert.equal(r.ok, false, 'points ' + points); }
    assert.equal((await made('real-mission')).ok, false, 'cannot shadow a real mission id');
    assert.equal((await made('old_day', { date: '2020-01-01' })).ok, false, 'only today');
    // forged shapes written directly
    const base = { id: 'f1', date, at, mid: 'f1', title: 'x', kind: 'bonus', member: 'm3', base: 3, bonus: 0, earned: 3, due: '', goalMet: false, settled: false, createdAt: fs.serverTimestamp(), createdBy: c.auth.currentUser.uid };
    const put = (id, d) => fs.setDoc(c.ref(`logs/${date}_${id}_m3`), d);
    await put('f1', base);
    await assert.rejects(put('f2', { ...base, id: 'f2', mid: 'f2', member: 'm1' }), denied);
    await assert.rejects(put('f3', { ...base, id: 'f3', mid: 'f3', settled: true }), denied);
    await assert.rejects(put('f4', { ...base, id: 'f4', mid: 'f4', earned: 9 }), denied);
    await assert.rejects(put('f5', { ...base, id: 'f5', mid: 'f5', extra: 1 }), denied);
    await assert.rejects(put('f6', { ...base, id: 'f6', mid: 'f6', createdBy: 'someone-else' }), denied);
    await assert.rejects(put('f7', { ...base, id: 'f7', mid: 'f7', kind: 'use' }), denied);
    // child cannot edit a bonus log after the fact
    await assert.rejects(fs.updateDoc(c.ref(`logs/${date}_f1_m3`), { earned: 20, base: 20 }), denied);
    // parent path is unchanged
    const pr = await p.sync.writeBonusLog({ date, at, mid: 'surprise_1', title: '부모 보너스', points: 5 }); assert.equal(pr.ok, true, JSON.stringify(pr));
    console.log('Verified child bonus create boundaries.');
  } finally { for (const app of apps) await deleteApp(app); await adminDelete(admin); }
});
