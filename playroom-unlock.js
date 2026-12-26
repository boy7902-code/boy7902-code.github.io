/* Per-device playroom milestones. This does not spend any mission cards or points. */
(() => {
  'use strict';
  const first = 5, every = 12;
  const count = value => Number.isSafeInteger(value) && value>=0 ? value : 0;
  const standard = (needs,i) => Number.isInteger(i) && i>=0 && i<needs.length && i!==11 && i!==13;
  function normalize(raw,done,rooms,needs) {
    const baseline=raw?.v===1 && Number.isSafeInteger(raw.base) && raw.base>=0 ? raw.base : count(done);
    const claims=[], ids=new Set();
    for(const pair of (Array.isArray(raw?.claims) ? raw.claims : [])) {
      if(!Array.isArray(pair)||pair.length!==2||!rooms.includes(pair[0])||!standard(needs,pair[1])||needs[pair[1]]<=baseline)continue;
      const key=`${pair[0]}:${pair[1]}`;
      if(!ids.has(key)){ids.add(key);claims.push(pair.slice());}
    }
    return {v:1,base:baseline,claims};
  }
  const isOpen=(state,needs,legacy,room,i)=>standard(needs,i)&&(legacy.includes(i)||needs[i]<=state.base||state.claims.some(([k,n])=>k===room&&n===i));
  function progress(state,done,remaining) {
    const c=count(done), n=state.claims.length, built=Math.max(0,Math.floor((c-state.base-first)/every)+1);
    return {remaining,available:Math.min(remaining,Math.max(0,built-n)),nextIn:Math.max(0,state.base+first+every*Math.max(built,n)-c)};
  }
  function pick(state,done,rooms,needs,legacy,room,i) {
    if(!rooms.includes(room)||!standard(needs,i)||isOpen(state,needs,legacy,room,i)||!progress(state,done,1).available)return null;
    return {...state,claims:[...state.claims,[room,i]]};
  }
  globalThis.FamilyPlayroomUnlock=Object.freeze({standard,normalize,isOpen,progress,pick});
})();
