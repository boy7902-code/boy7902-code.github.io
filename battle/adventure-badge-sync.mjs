export const TYPES=['grass','fairy','water','normal','bug','flying','rock','ground','electric','steel','fighting','poison','fire','ice','ghost','psychic','dark','dragon'];
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
export const clean=(raw)=>Object.fromEntries(TYPES.filter(k=>Object.hasOwn(raw??{},k)&&dateOK(raw[k])).map(k=>[k,raw[k]]));
export const union=(local,remote)=>({...clean(remote),...clean(local)});
export function attachBadgeSync({sdk,db,valid,local,show,onStatus=()=>{}}){
 let running=true,busy=false,again=false;const live=()=>running&&valid();const ref=k=>sdk.doc(db,'households','main','adventureBadges',k);
 const cat=sdk.collection(db,'households','main','adventureBadges');
 const stop=sdk.onSnapshot(cat,{includeMetadataChanges:true},s=>{
  if(!live()||s.metadata.fromCache||s.metadata.hasPendingWrites)return;
  show(clean(Object.fromEntries(s.docs.map(d=>[d.id,d.data().date]))));onStatus('server-read');
 },()=>{if(live())onStatus('unavailable');});
 async function flush(){if(!live())return;if(busy){again=true;return;}busy=true;
  try{do{again=false;const snapshot=clean(local());for(const [id,date] of Object.entries(snapshot)){if(!live())return;await sdk.runTransaction(db,async tx=>{if(!live())return;const p=ref(id);const before=await tx.get(p);if(!before.exists()&&live())tx.set(p,{mode:'earned',date});});}}while(again&&live());if(live())onStatus('uploaded');}
  catch(e){if(live())onStatus('pending');}finally{busy=false;}}
 return {flush,stop(){running=false;stop();show({});}};
}
export async function restoreGrass({sdk,db,date,valid}){if(!dateOK(date)||!valid())throw Error('guardian confirmation required');const p=sdk.doc(db,'households','main','adventureBadges','grass');return sdk.runTransaction(db,async t=>{const s=await t.get(p);if(!valid())throw Error('session changed');if(s.exists())return 'already';t.set(p,{mode:'restored',date});return 'saved';});}

export function connectBadgeSession({auth,authSdk,sdk,db,readLocal,render,status,target=window,enabled=false}){
 if(!enabled){status('off');return ()=>{};}
 let watched=null,generation=0,remote={},alive=true;
 const refresh=()=>render(union(readLocal(),remote));
 const schedule=()=>{if(target.navigator?.onLine!==false)watched?.flush();};
 const change=()=>{refresh();schedule();};
 const storage=(event)=>{if(event.key==='family-dashboard:badges')change();};
 const unsubscribe=authSdk.onIdTokenChanged(auth,async user=>{
  const g=++generation;watched?.stop();watched=null;remote={};refresh();
  if(!user){status('signed-out');return;}
  let role;try{role=(await user.getIdTokenResult()).claims.role;}catch{if(alive&&g===generation)status('unavailable');return;}
  const valid=()=>alive&&g===generation&&user.uid===auth.currentUser?.uid;
  if(!valid())return;
  if(role!=='parent'&&role!=='child'){status('unavailable');return;}
  watched=attachBadgeSync({sdk,db,valid,local:readLocal,show:x=>{remote=x;refresh();},onStatus:status});
  schedule();
 });
 target.addEventListener('online',schedule);target.addEventListener('storage',storage);target.addEventListener('family-adventure-badge-saved',change);
 return ()=>{alive=false;generation++;unsubscribe();watched?.stop();remote={};refresh();target.removeEventListener('online',schedule);target.removeEventListener('storage',storage);target.removeEventListener('family-adventure-badge-saved',change);};
}

import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import * as authSdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import * as sdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {firebaseConfigForRuntime} from '../firebase-runtime.js';
const ui=window.FamilyAdventureBadges;
if(ui){try{
 const config=firebaseConfigForRuntime({hostname:location.hostname,configured:window.FAMILY_FIREBASE_CONFIG});
 const app=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp(config);
 const auth=authSdk.getAuth(app),db=sdk.getFirestore(app);
 if(config.emulator){authSdk.connectAuthEmulator(auth,'http://127.0.0.1:19199',{disableWarnings:true});sdk.connectFirestoreEmulator(db,'127.0.0.1',18883);}
 connectBadgeSession({auth,authSdk,sdk,db,readLocal:ui.local,render:ui.render,status:ui.status,enabled:true});
}catch{ui.status('unavailable');}}
