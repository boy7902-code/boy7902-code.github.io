import test from 'node:test';
import assert from 'node:assert/strict';
import { shopStore } from '../battle/adventure-shop-store.mjs';

function makeFakeSdk({ logs, missions, ops = [], failLogId = '', failCode = 'permission-denied' }) {
  const wallet = { balance: 0, stock: {}, revision: 0, last: '' };
  const applied = [];
  const sdk = {
    doc: (_db, p) => ({ path: p }),
    collection: (_db, p) => ({ path: p }),
    query: (c) => c,
    where: () => ({}),
    serverTimestamp: () => 'SERVER_TS',
    getDocsFromServer: async (ref) => {
      if (ref.path.endsWith('/logs')) {
        return { docs: logs.map((l) => ({ id: l.id, data: () => l })) };
      }
      if (ref.path.endsWith('/missions')) {
        return { docs: missions.map((m) => ({ id: m.id, data: () => m })) };
      }
      if (ref.path.endsWith('/adventureShopOps')) {
        return { docs: ops.map((o) => ({ id: o.id, data: () => o })) };
      }
      return { docs: [] };
    },
    runTransaction: async (_db, fn) => {
      const tx = {
        get: async (ref) => {
          if (ref.path.endsWith('/config')) {
            return { exists: () => true, data: () => ({ enabled: true, startOn: '2026-12-01', startAfterMs: 1000 }) };
          }
          if (ref.path.endsWith('/wallet')) {
            return { exists: () => wallet.revision > 0, data: () => ({ ...wallet }) };
          }
          return { exists: () => false, data: () => null };
        },
        set: (ref, data) => {
          if (ref.path.endsWith('/adventureShopOps/' + failLogId)) {
            const err = new Error('Simulated failure');
            err.code = failCode;
            throw err;
          }
          if (ref.path.endsWith('/wallet')) {
            Object.assign(wallet, data);
          } else if (ref.path.includes('/adventureShopOps/')) {
            applied.push(data.id);
          }
        },
      };
      return fn(tx);
    },
  };
  return { sdk, wallet, applied };
}

test('creditMissions skips a single permission-denied poison log and credits subsequent logs', async () => {
  const policy = { enabled: true, startOn: '2026-12-01', startAfterMs: 1000 };
  const logs = [
    { id: '2026-12-10_m1_m3', date: '2026-12-10', mid: 'm1', member: 'm3', earned: 3, createdAt: { toMillis: () => 5000 } },
    { id: '2026-12-11_m1_m3', date: '2026-12-11', mid: 'm1', member: 'm3', earned: 3, createdAt: { toMillis: () => 6000 } },
  ];
  const missions = [{ id: 'm1', member: 'm3', special: false, archived: false }];
  const { sdk, applied } = makeFakeSdk({
    logs,
    missions,
    failLogId: 'E-2026-12-10_m1_m3',
    failCode: 'permission-denied',
  });
  const store = shopStore({ sdk, db: {}, uid: 'u1' });
  const added = await store.creditMissions(policy);
  assert.equal(added, 1);
  assert.deepEqual(applied, ['E-2026-12-11_m1_m3']);
});

test('creditMissions rethrows transient network errors instead of silently skipping', async () => {
  const policy = { enabled: true, startOn: '2026-12-01', startAfterMs: 1000 };
  const logs = [
    { id: '2026-12-10_m1_m3', date: '2026-12-10', mid: 'm1', member: 'm3', earned: 3, createdAt: { toMillis: () => 5000 } },
  ];
  const missions = [{ id: 'm1', member: 'm3', special: false, archived: false }];
  const { sdk } = makeFakeSdk({
    logs,
    missions,
    failLogId: 'E-2026-12-10_m1_m3',
    failCode: 'unavailable',
  });
  const store = shopStore({ sdk, db: {}, uid: 'u1' });
  await assert.rejects(() => store.creditMissions(policy), { code: 'unavailable' });
});
