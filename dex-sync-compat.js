/* One-time retired breakfast receipt. Future mission undo is independent. */
(() => {
 'use strict';
 const version = 'dex-20261212-v4';
 // The future live switch is independent of acquisition and undo logic.
 const exclude = true;
 const hasLegacy = (data,id) => exclude && String(id)==='256' && data.caught?.[id]==='2026-12-12' && data.caughtSrc?.[id]==='mission:ms-bab@2026-12-12';
 const isOld = (data,id) => hasLegacy(data,id) && (data.caughtTimes?.[id]||1)===1;
 const isRetiredOrphan = (data,id) => exclude && String(id)==='256' && !Object.hasOwn(data.caught||{},id) && !Object.hasOwn(data.caughtSrc||{},id) && data.caughtTimes?.[id]===1;
 function verify() {
   const flag = document.getElementById('dexSyncCompatMarker');
   if (flag && window.FamilyDexMergeCore?.compatVersion === version && window.FamilyDashboard && window.FamilyDexSync) {
     flag.dataset.version = version;
     flag.hidden = false;
   }
 }
 window.FamilyDexCompat = Object.freeze({version,hasLegacy,isOld,isRetiredOrphan,verify});
 window.addEventListener('DOMContentLoaded',verify,{once:true});
})();
