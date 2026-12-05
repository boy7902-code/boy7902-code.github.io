import test from 'node:test';
import fs from 'node:fs';
import '../holiday-core.js';
import '../streak-core.js';
import '../mission-deadline-migration.js';
globalThis.FamilyHolidays.install(JSON.parse(fs.readFileSync(new URL('../data/kr-holidays.json',import.meta.url))));
import assert from 'node:assert/strict';
import { initializeApp as initializeClientApp, deleteApp as deleteClientApp } from 'firebase/app';
import * as authSdk from 'firebase/auth';
import * as firestoreSdk from 'firebase/firestore';
import { initializeApp as initializeAdminApp, deleteApp as deleteAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { computeScreenStats, createFamilySync, migrateFromLegacyJson, FAMILY_ROOT } from '../firebase-sync.js';

const PROJECT_ID = 'demo-family-dashboard';
const AUTH_EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const FIRESTORE_EMULATOR = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const password = 'Emulator-only-Password-123!';

for (const key of ['FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST']) {
  if (!process.env[key]) throw new Error(`Missing ${key}; start tests with npm run test:emulator.`);
}
if (process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT !== PROJECT_ID) {
  throw new Error(`Unexpected project ${process.env.GCLOUD_PROJECT}; expected ${PROJECT_ID}.`);
}

const clientApp = initializeClientApp({
  apiKey: 'demo-emulator-placeholder',
  authDomain: 'localhost',
  projectId: PROJECT_ID,
  appId: '1:000000000000:web:0000000000000000000000',
}, 'family-dashboard-child-special-test');
const auth = authSdk.getAuth(clientApp);
authSdk.connectAuthEmulator(auth, `http://${AUTH_EMULATOR}`, { disableWarnings: true });
const db = firestoreSdk.getFirestore(clientApp);
firestoreSdk.connectFirestoreEmulator(db, FIRESTORE_EMULATOR.split(':')[0], Number(FIRESTORE_EMULATOR.split(':')[1]));
const adminApp = initializeAdminApp({ projectId: PROJECT_ID }, 'family-dashboard-child-special-admin');
const adminAuth = getAdminAuth(adminApp);
const sdk = { ...authSdk, ...firestoreSdk };
const sync = createFamilySync({ sdk, auth, db });
let serial = 0;

async function createClaimedUser(role) {
  const n = ++serial;
  const user = await adminAuth.createUser({
    email: `${role}-cs-${n}@example.test`,
    password,
    displayName: `Emulator ${role}`,
  });
  await adminAuth.setCustomUserClaims(user.uid, { role });
  await authSdk.signInWithEmailAndPassword(auth, user.email, password);
  await auth.currentUser.getIdToken(true);
  const result = await sync.applyAuthUser(auth.currentUser);
  assert.equal(result.state, 'ready');
  assert.equal(result.role, role);
  return { user, result };
}

async function clearSignedInUser() {
  sync.stopAll();
  if (auth.currentUser) await authSdk.signOut(auth);
}

function kstToday() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
const sealed = (over = {}) => ({
  id: 'cs-secret-1', title: '비밀 특별 미션', points: 3, due: '', weekendDue: '', bonus: 0,
  member: 'm3', days: [new Date().getDay()], special: true, specialSealed: true, secret: true,
  specialDate: kstToday(), specialPolicyVersion: 'special-mission-20261127-sealed-v1', artSpecies: 25, specialDue: '',
  ...over,
});

test('Child role may only create sealed special missions; edit and delete stay parent-only', async () => {
  try {
    const { user: parent } = await createClaimedUser('parent');
    await sync.pushPatch({ prev: {}, next: { missions: [{ id: 'cs-regular', title: '일반', points: 2, due: '', bonus: 0, member: 'm3', days: [] }] }, by: parent.uid, r: 'parent', skipLogs: true });
    await clearSignedInUser();
    const { user: child } = await createClaimedUser('child');
    const ref = (id) => firestoreSdk.doc(db, `${FAMILY_ROOT}/missions/${id}`);
    const denied = (p) => assert.rejects(p, (e) => e.code === 'permission-denied');

    // allowed: sealed special mission, via the sync layer and directly
    const ok = await sync.pushPatch({ prev: {}, next: { missions: [sealed()] }, by: child.uid, r: 'child', skipLogs: true });
    assert.equal(ok.denied.length, 0);
    assert.equal(ok.written.length, 1);
    assert.equal((await firestoreSdk.getDoc(ref('cs-secret-1'))).exists(), true);

    // sync layer refuses everything else before it reaches the server
    const plain = await sync.pushPatch({ prev: {}, next: { missions: [{ id: 'cs-plain', title: '일반', points: 2, due: '', bonus: 0, member: 'm3', days: [] }] }, by: child.uid, r: 'child', skipLogs: true });
    assert.equal(plain.written.length, 0);
    const edit = await sync.pushPatch({ prev: { missions: [sealed()] }, next: { missions: [sealed({ title: '바꿈' })] }, by: child.uid, r: 'child', skipLogs: true });
    assert.equal(edit.written.length, 0);
    const del = await sync.pushPatch({ prev: { missions: [sealed()] }, next: { missions: [] }, by: child.uid, r: 'child', skipLogs: true });
    assert.equal(del.written.length, 0);

    // server rules deny direct attempts
    await denied(firestoreSdk.setDoc(ref('cs-points6'), sealed({ id: 'cs-points6', points: 6 })));
    await denied(firestoreSdk.setDoc(ref('cs-points0'), sealed({ id: 'cs-points0', points: 0 })));
    await denied(firestoreSdk.setDoc(ref('cs-old'), sealed({ id: 'cs-old', specialDate: '2020-01-01' })));
    await denied(firestoreSdk.setDoc(ref('cs-adult'), sealed({ id: 'cs-adult', member: 'm1' })));
    await denied(firestoreSdk.setDoc(ref('cs-unsealed'), sealed({ id: 'cs-unsealed', specialSealed: false })));
    await denied(firestoreSdk.setDoc(ref('cs-due'), sealed({ id: 'cs-due', due: '09:00' })));
    await denied(firestoreSdk.setDoc(ref('cs-extra'), { ...sealed({ id: 'cs-extra' }), archived: false }));
    await denied(firestoreSdk.setDoc(ref('cs-idmismatch'), sealed({ id: 'other-id' })));
    await denied(firestoreSdk.setDoc(ref('cs-regular2'), { id: 'cs-regular2', title: '일반', points: 2, due: '', bonus: 0, member: 'm3', days: [] }));
    await denied(firestoreSdk.setDoc(ref('cs-secret-1'), sealed({ title: '덮어쓰기' })));
    await denied(firestoreSdk.setDoc(ref('cs-regular'), { id: 'cs-regular', title: '바꿈', points: 5 }));
    await denied(firestoreSdk.deleteDoc(ref('cs-secret-1')));
    await denied(firestoreSdk.deleteDoc(ref('cs-regular')));
  } finally {
    sync.stopAll();
    if (auth.currentUser) await authSdk.signOut(auth);
    await deleteClientApp(clientApp);
    await deleteAdminApp(adminApp);
  }
});
