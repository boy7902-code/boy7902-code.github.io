import {emptyWallet,transition,eligibleMission,pendingMission,shopDay,shopIsOpen} from './adventure-shop-core.mjs';
const prefix='households/main/';
export function shopStore({sdk:s,db,uid,valid=()=>true}){
 const doc=p=>s.doc(db,prefix+p), col=p=>s.collection(db,prefix+p),wallet=doc('adventureShop/wallet'),config=doc('adventureShop/config');
 const ensure=()=>{if(!valid())throw Error('다시 로그인해 주세요.');};
 async function apply({id,kind,item='',logId=''}){
  ensure();if(typeof id!=='string'||!/^(E-[a-zA-Z0-9_-]{4,112}|[BU]-[a-zA-Z0-9_-]{16,64})$/.test(id))throw Error('잘못된 요청 번호');
  const opRef=doc('adventureShopOps/'+id);return s.runTransaction(db,async tx=>{
   ensure();const [cfg,before,prev]=await Promise.all([tx.get(config),tx.get(wallet),tx.get(opRef)]);ensure();
   if(!cfg.exists()||!shopIsOpen(cfg.data()))throw Error('상점 준비 중이에요.');
   const current=before.exists()?before.data():emptyWallet();
   if(prev.exists()){
    const old=prev.data();if(old.kind!==kind||old.item!==item||old.logId!==logId)throw Error('이미 쓴 요청 번호예요.');
    return current;
   }
   const next=transition(current,{id,kind,item});
   tx.set(wallet,{...next,updatedAt:s.serverTimestamp()});
   tx.set(opRef,{id,kind,item,logId,uid,revision:next.revision,createdAt:s.serverTimestamp()});return next;
  });
 }
 async function creditMissions(policy){
  ensure();if(!shopIsOpen(policy)||!policy.startOn)return 0;
  const [logs,defs,ops]=await Promise.all([
   s.getDocsFromServer(s.query(col('logs'),s.where('date','>=',policy.startOn))),
   s.getDocsFromServer(col('missions')),
   s.getDocsFromServer(s.query(col('adventureShopOps'),s.where('kind','==','earn')))
  ]);ensure();
  const present=new Set(ops.docs.map(x=>x.id)), map=new Map(defs.docs.map(x=>[x.id,x.data()]));let added=0;
  for(const row of logs.docs){const log=row.data(),id='E-'+row.id;
   if(present.has(id)||!eligibleMission(log,map.get(log.mid),policy,shopDay()))continue;
   try{await apply({id,kind:'earn',logId:row.id});added++;}
   catch(e){if(e?.code==='permission-denied')continue;throw e;}
  }return added;
 }
 function subscribePending(policy,next,err){
  const today=shopDay();let logs=null,defs=null;
  function update(){if(valid()&&logs&&defs)next(logs.filter(row=>pendingMission(row,defs.get(row.mid),policy,today)).length);}
  const stopLogs=s.onSnapshot(s.query(col('logs'),s.where('date','==',today)),{includeMetadataChanges:true},snap=>{logs=snap.metadata.fromCache?null:snap.docs.map(x=>x.data());update();},err);
  const stopDefs=s.onSnapshot(col('missions'),{includeMetadataChanges:true},snap=>{defs=snap.metadata.fromCache?null:new Map(snap.docs.map(x=>[x.id,x.data()]));update();},err);
  return ()=>{stopLogs();stopDefs();};
 }
 return {apply,creditMissions,subscribePending,subscribeConfig:(next,err)=>s.onSnapshot(config,next,err),subscribeWallet:(next,err)=>s.onSnapshot(wallet,next,err),
  readOp:async id=>{ensure();return (await s.getDocFromServer(doc('adventureShopOps/'+id))).exists();}};
}
