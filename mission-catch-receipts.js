(()=>{'use strict';
// Local candidate domain layer. Production adapter must run these checks in a
// server-backed transaction and bind actor and today to authenticated inputs.
const maps=()=>Object.create(null);
const idOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const dayOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const docKey=(date,mission)=>`${date}:${mission}:m3`;
function complete(db,{date,mission,operation,species=null,uid,today}){
 if(!dayOK(date)||date!==today||!idOK(mission)||!idOK(operation)||!idOK(uid))return false;
 if(species!==null&&(!Number.isInteger(species)||species<1||species>1025))return false;
 const key=docKey(date,mission);
 if(Object.hasOwn(db.logs,key)||Object.hasOwn(db.receipts,operation))return false;
 db.logs[key]={date,mission,operation,species,uid,settled:false};
 if(species!==null)db.receipts[operation]={operation,key,date,mission,species,uid,status:'active'};
 return true;
}
function cancel(db,{date,mission,operation,uid,today}){
 if(!dayOK(date)||date!==today||!idOK(mission)||!idOK(operation)||!idOK(uid))return false;
 const key=docKey(date,mission), e=db.logs[key];
 if(!e||e.uid!==uid||e.settled!==false||e.operation!==operation||e.date!==today)return false;
 if(e.species!=null){
  const r=db.receipts[operation];
  if(!r||r.key!==key||r.species!==e.species||r.uid!==uid||r.status!=='active')return false;
  db.receipts[operation]={...r,status:'cancelled'};
 }
 delete db.logs[key];
 return true;
}
// Apply receipt snapshots in any order. Missing rows do not revoke captures.
// A cancelled generation can never be reactivated by an older snapshot.
function merge(device,rows){
 for(const r of rows){
  const x=device[r.operation];
  if(x&&(x.key!==r.key||x.species!==r.species||x.uid!==r.uid))throw Error('receipt identity mismatch');
  if(!x||x.status!=='cancelled')device[r.operation]={...r};
 }
 return device;
}
function project(legacy,receipts){
 const caught={...legacy.caught}, caughtSrc={...legacy.caughtSrc}, caughtTimes={...legacy.caughtTimes};
 const active=Object.values(receipts).filter(x=>x.status==='active').sort((a,b)=>a.date.localeCompare(b.date)||a.operation.localeCompare(b.operation));
 for(const {species:id,date,mission} of active){
  const owned=Object.hasOwn(caught,id);
  caughtTimes[id]=Math.max(owned?1:0,Number(caughtTimes[id])||0)+1;
  if(!owned){caught[id]=date;caughtSrc[id]=`mission:${mission}@${date}`;}
 }
 return {caught,caughtSrc,caughtTimes,dex:legacy.dex};
}
globalThis.FamilyDurableReceipt={maps,docKey,complete,cancel,merge,project};globalThis.FamilyReceiptView=maps();
})();
