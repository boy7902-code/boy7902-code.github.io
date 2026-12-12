// The caller must be an authenticated guardian. This adapter never rewrites existing
// receipt identities; only exact matches and monotonic cancellations are accepted.
export const listReceipts=async ({sdk,db,household})=>{
 const snap=await sdk.getDocsFromServer(sdk.collection(db,`households/${household}/missionCatchReceipts`));
 return snap.docs.map(x=>({id:x.id,data:x.data()})).sort((a,b)=>a.id.localeCompare(b.id));
};
const keys=['logId','uid','species','date'];
export async function mergeReceiptBackup({sdk,db,household,backup}){
 if(!Array.isArray(backup))throw Error('receipt backup missing');
 const seen=new Set();for(const x of backup){
  if(!/^[a-z0-9-]{8,80}$/.test(x?.id)||seen.has(x.id)||!['active','cancelled'].includes(x.data?.status)||Object.keys(x.data).sort().join(',')!=='date,logId,species,status,uid')throw Error('invalid receipt backup');
  seen.add(x.id);
 }
 // Deliberately bounded; larger backups must be preflighted and partitioned before UI integration.
 if(backup.length>400)throw Error('backup too large for one transaction');
 const refs=backup.map(x=>sdk.doc(db,`households/${household}/missionCatchReceipts/${x.id}`));
 return sdk.runTransaction(db,async tx=>{
  const snapshots=await Promise.all(refs.map(r=>tx.get(r)));
  for(let i=0;i<backup.length;i++){const {data}=backup[i];const cur=snapshots[i].data();if(cur&&keys.some(k=>cur[k]!==data[k]))throw Error('conflicting receipt identity');}
  let changed=0;
  for(let i=0;i<backup.length;i++){const {data}=backup[i],cur=snapshots[i].data();if(!cur){tx.set(refs[i],data);changed++;}else if(cur.status==='active'&&data.status==='cancelled'){tx.update(refs[i],{status:'cancelled'});changed++;}}
  return changed;
 });
}
// Wrapper for the familiar guardian backup: the new receipt section is additive.
export async function exportWithReceipts(baseCreate, deps) {
 const base=await baseCreate();if(base.skipped)return base;
 const missionCatchReceipts=await listReceipts(deps);
 return {...base,missionCatchReceipts};
}
export async function restoreWithReceipts(baseRestore, backup, deps){
 if(!Object.hasOwn(backup,'missionCatchReceipts'))return {...await baseRestore(backup),missionCatchReceiptsMerged:0,receiptsPreserved:true};
 // Restore receipts first so a restored mission cannot appear without the saved catch ledger.
 // If ordinary restore later fails, retry is monotonic and cannot revive a cancelled receipt.
 const merged=await mergeReceiptBackup({...deps,backup:backup.missionCatchReceipts});
 return {...await baseRestore(backup),missionCatchReceiptsMerged:merged};
}
