import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import * as authSdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import * as sdk from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {firebaseConfigForRuntime} from '../firebase-runtime.js';
import {shopStore} from './adventure-shop-store.mjs';
import {connectShopUI} from './adventure-shop-ui.mjs';
import {emptyWallet,shopDay,shopIsOpen} from './adventure-shop-core.mjs';
const ui=connectShopUI({});
if(ui){
 window.FamilyAdventureShop=ui;
 try{
  const cfg=firebaseConfigForRuntime({hostname:location.hostname,configured:window.FAMILY_FIREBASE_CONFIG});
  const already=getApps().find(a=>a.name==='[DEFAULT]');
  const app=already||initializeApp(cfg),auth=authSdk.getAuth(app),db=sdk.getFirestore(app);
  if(cfg.emulator&&!already){
   try{authSdk.connectAuthEmulator(auth,'http://127.0.0.1:19199',{disableWarnings:true});}catch(e){if(e?.code!=='auth/emulator-config-failed')throw e;}
   try{sdk.connectFirestoreEmulator(db,'127.0.0.1',18883);}catch(e){if(e?.code!=='failed-precondition')throw e;}
  }
  let g=0,stop=()=>{},refresh=()=>{};
  authSdk.onAuthStateChanged(auth,async user=>{
   const gen=++g;stop();stop=()=>{};refresh=()=>{};ui.update({ready:false,store:null,policy:null,wallet:emptyWallet(),pendingCards:null});if(!user)return;
   const role=(await user.getIdTokenResult().catch(()=>null))?.claims?.role;
   const valid=()=>g===gen&&auth.currentUser?.uid===user.uid;
   if(!valid()||!['parent','child'].includes(role))return;
   const store=shopStore({sdk,db,uid:user.uid,valid});let policy=null,walletOff=()=>{},pendingOff=()=>{},pendingDay='',onlineWallet=false,processing=false;
   const renewPending=()=>{if(!valid()||!shopIsOpen(policy)||pendingDay===shopDay())return;pendingOff();pendingDay=shopDay();pendingOff=store.subscribePending(policy,pendingCards=>ui.update({pendingCards}),()=>ui.update({pendingCards:null}));};
   const credit=async()=>{if(!valid()||!shopIsOpen(policy)||!navigator.onLine||processing)return;processing=true;try{await store.creditMissions(policy);}catch(e){console.warn('Adventure shop credit sync pending',e?.code||'unavailable');}finally{processing=false;}};
   refresh=()=>{renewPending();credit();};
   let launchTimer;const dayTimer=setInterval(()=>{if(pendingDay!==shopDay()&&shopIsOpen(policy)){renewPending();credit();}},20000);
   const applyPolicy=()=>{
    if(!valid())return;clearTimeout(launchTimer);const open=shopIsOpen(policy);ui.update({policy:open?policy:null,ready:!!(open&&onlineWallet&&navigator.onLine),store});
    if(!open&&policy?.enabled&&Number.isSafeInteger(policy.startAfterMs)&&policy.startAfterMs>Date.now())launchTimer=setTimeout(applyPolicy,Math.min(1800000,policy.startAfterMs-Date.now()+100));
    walletOff();onlineWallet=false;
    if(!open){pendingOff();pendingDay='';ui.update({pendingCards:null});return;}
    renewPending();
    walletOff=sdk.onSnapshot(sdk.doc(db,'households','main','adventureShop','wallet'),{includeMetadataChanges:true},row=>{
     if(!valid())return;onlineWallet=!row.metadata.fromCache;ui.update({wallet:row.exists()?row.data():emptyWallet(),ready:onlineWallet&&navigator.onLine});
    },()=>ui.update({ready:false}));credit();
   };
   const configOff=store.subscribeConfig(snap=>{if(!valid())return;policy=snap.exists()?snap.data():null;applyPolicy();},()=>ui.update({policy:null,ready:false}));
   stop=()=>{configOff();walletOff();pendingOff();clearInterval(dayTimer);clearTimeout(launchTimer);};
  });
  window.addEventListener('online',()=>refresh());window.addEventListener('offline',()=>ui.update({ready:false,pendingCards:null}));
  window.addEventListener('focus',()=>refresh());
  window.addEventListener('family-adventure-shop-open',()=>refresh());
 }catch(e){ui.update({policy:null,ready:false});}
}
