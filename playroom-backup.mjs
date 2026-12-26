import {classifyClient} from './automatic-pairing.mjs?v=1';
import {normalizeExport} from './playroom-migration.mjs?v=1';

const KEY_DECO='family-dashboard:playroom-deco';
const KEY_LAYOUT='family-dashboard:playroom-layout-v1';
const KEY_INSTALL='family-dashboard:playroom-backup-install-v1';
const KEY_FIRST='family-dashboard:playroom-backup-v1:';
function getJSON(store,key){const v=store.getItem(key);return v===null?null:JSON.parse(v);}
export function snapshotPlayroom(device,store) {
  const src=getJSON(store,KEY_DECO), dst=getJSON(store,KEY_LAYOUT);
  // Export only the explicitly scoped playroom fields, never a localStorage dump.
  const deco=src===null?null:{done:src.done,lo:src.lo,props:src.props,...(src.pick?{pick:{v:src.pick.v,base:src.pick.base,claims:src.pick.claims}}:{})};
  const layout=dst===null?null:{out:dst.out,props:dst.props};
  const normalized=normalizeExport({version:1,device,deco,layout});
  const payload=JSON.stringify(normalized.original);
  if(payload.length>48000)throw new Error('playroom backup too large');
  return payload;
}
export async function browserKind(user,sdk,n=globalThis.navigator) {
  const token=await sdk.getIdTokenResult(user);
  const role=token.claims?.role;
  if(role!=='child'&&role!=='parent')return 'unknown';
  const hints=n?.userAgentData;
  let model='';
  if(hints?.getHighEntropyValues&&hints.platform==='Android')try{
     const r=await hints.getHighEntropyValues(['model']);model=r?.model||'';
  }catch(_){/* No hardware hint: fall back to explicit model in UA. */}
  return classifyClient({authenticated:true,role,platform:hints?.platform||'',model,ua:n?.userAgent||'',mobile:hints?.mobile});
}
function installFor(store,uid,uuid) {
  const k=`${KEY_INSTALL}:${uid}`;
  const old=store.getItem(k);
  if(old&&/^[a-f0-9]{32}$/.test(old))return old;
  const id=uuid().replace(/-/g,'');
  if(!/^[a-f0-9]{32}$/.test(id))throw new Error('playroom install ID unavailable');
  store.setItem(k,id);
  return id;
}
/** Passive staging only: no existing family/playroom state gets overwritten. */
export function startPlayroomBackup({sdk,auth,db,store=localStorage,navigator=globalThis.navigator,browser=window,uuid=()=>crypto.randomUUID()}={}) {
  let generation=0, timer=null, stop=false, current=null, sent=null, busy=false, again=false;
  const valid=session=>!stop&&session&&session===current&&session.generation===generation&&auth.currentUser?.uid===session.uid;
  async function save(){
    const session=current;if(!valid(session))return;
    if(busy){again=true;return;}
    busy=true;
    try {
      const payload=snapshotPlayroom(session.kind,store);
      if(payload===sent)return;
      const firstKey=KEY_FIRST+session.install;
      if(store.getItem(firstKey)===null)store.setItem(firstKey,payload);
      if(!valid(session))return;
      // A blind `setDoc` without merge could replace somebody else's first snapshot. The transaction keeps the first server backup fixed.
      const ref=sdk.doc(db,`households/main/playroom_backups/${session.install}`);
      await sdk.runTransaction(db,async tx=>{
        if(!valid(session))return;
        let previous=null;
        try{const snap=await tx.get(ref);previous=snap.exists()?snap.data():null;}catch(err){
          if(err.code==='permission-denied')throw err;throw err;
        }
        if(!valid(session))return;
        if(previous&&previous.kind!==session.kind)return;
        if(previous?.current===payload)return;
        tx.set(ref,{v:1,kind:session.kind,owner:session.uid,first:previous?.first||payload,current:payload,capturedAt:sdk.serverTimestamp()});
      });
      if(valid(session))sent=payload;
    } catch (_) { /* Leave the original device records and the normal playroom untouched. */ }
    finally {busy=false;if(again){again=false;queue();}}
  }
  function queue(){clearTimeout(timer);if(current)timer=setTimeout(save,1100);}
  const off=sdk.onAuthStateChanged(auth,async user=>{
    const turn=++generation;clearTimeout(timer);current=null;sent=null;
    if(!user||stop)return;
    try {
      const kind=await browserKind(user,sdk,navigator);
      if(kind==='unknown'||generation!==turn||stop||auth.currentUser?.uid!==user.uid)return;
      current={uid:user.uid,install:installFor(store,user.uid,uuid),kind,generation:turn};queue();
    }catch(_){/* A missing role or unavailable storage is not a reason to infer a device. */}
  });
  const vis=()=>{if(browser.document?.visibilityState==='visible')queue();};
  browser.addEventListener('family-playroom-local-change',queue);
  browser.document?.addEventListener('visibilitychange',vis);
  return ()=>{stop=true;generation++;clearTimeout(timer);off();browser.removeEventListener('family-playroom-local-change',queue);browser.document?.removeEventListener('visibilitychange',vis);};
}
