// Isolated candidate for the FirebaseSync adapter. Do not install on the live board.
export function durableTransport({sdk,db,household,uid,isCurrent}) {
 const root=`households/${household}`;
 const log=id=>sdk.doc(db,`${root}/logs/${id}`);
 const row=id=>sdk.doc(db,`${root}/missionCatchReceipts/${id}`);
 const current=()=>{if(!isCurrent())throw Error('session changed');};
 const fresh=async id=>{current();if(sdk.getDocFromServer)await sdk.getDocFromServer(log(id));current();};
 return {
  async complete(payload,{id,species}){
   await fresh(payload.id);
   return sdk.runTransaction(db,async tx=>{
    current(); const l=log(payload.id),r=row(id);const [a,b]=await Promise.all([tx.get(l),tx.get(r)]);current();
    if(a.exists()||b.exists()) {
     const x=b.data();if(a.data()?.catchReceipt===id&&x?.logId===payload.id&&x.uid===uid&&x.species===species&&x.status==='active')return 'already saved';
     throw Error('completion exists or operation reused');
    }
    tx.set(l,{...payload,catchReceipt:id});tx.set(r,{logId:payload.id,uid,species,status:'active',date:payload.date});return 'saved';
   });
  },
  async cancel({logId,id}){
   await fresh(logId);
   return sdk.runTransaction(db,async tx=>{
    current(); const l=log(logId),r=row(id);const [a,b]=await Promise.all([tx.get(l),tx.get(r)]);current();
    const x=b.data(),y=a.data();if(!a.exists()&&x?.status==='cancelled'&&x.logId===logId&&x.uid===uid)return 'already cancelled';
    if(y?.catchReceipt!==id||y.createdBy!==uid||y.settled!==false||x?.uid!==uid||x.logId!==logId||x.status!=='active')throw Error('stale or ineligible completion');
    tx.delete(l);tx.update(r,{status:'cancelled'});return 'cancelled';
   });
  }
 };
}
