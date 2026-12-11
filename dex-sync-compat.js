/* Inert in this release. The exact receipt guard is not activated. */
(() => {
 'use strict';
 const version = 'dex-20261212-v2';
 // The future live switch is independent of acquisition and undo logic.
 let exclude = false;
 const isOld = (data,id) => exclude && String(id)==='256' && data.caught?.[id]==='2026-12-12' && data.caughtSrc?.[id]==='mission:ms-bab@2026-12-12' && (data.caughtTimes?.[id]||1)===1;
 function verify() {
   const flag = document.getElementById('dexSyncCompatMarker');
   if (flag && window.FamilyDexMergeCore?.compatVersion === version && window.FamilyDashboard && window.FamilyDexSync) {
     flag.dataset.version = version;
     flag.hidden = false;
   }
 }
 window.FamilyDexCompat = Object.freeze({version,isOld,verify});
 window.addEventListener('DOMContentLoaded',verify,{once:true});
})();
