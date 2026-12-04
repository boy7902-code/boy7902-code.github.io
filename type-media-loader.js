(()=>{"use strict";
const FILES={fire:"evolution-fire.js?v=1",electric:"evolution-electric.js?v=1",water:"evolution-water.js?v=1",ice:"evolution-ice.js?v=1",dragon:"evolution-dragon.js?v=1",psychic:"evolution-psychic.js?v=1",ghost:"evolution-ghost.js?v=1",normal:"evolution-normal.js?v=1",fighting:"evolution-fighting.js?v=1",flying:"evolution-flying.js?v=1",poison:"evolution-poison.js?v=1",grass:"evolution-extra.js?v=grass-rock-20261204-1",rock:"evolution-extra.js?v=grass-rock-20261204-1"};
window.TypeEvolutionMedia=window.TypeEvolutionMedia||{};
const loading={};
function ensure(key){
  const M=window.TypeEvolutionMedia;
  if(M[key])return Promise.resolve(M[key]);
  const f=FILES[key];if(!f)return Promise.reject(new Error("no media "+key));
  if(!loading[f])loading[f]=new Promise((ok,no)=>{
    const s=document.createElement("script");s.src=f;s.async=true;
    s.onload=()=>ok();s.onerror=()=>{delete loading[f];s.remove();no(new Error("load fail "+f))};
    document.head.appendChild(s);
  });
  return loading[f].then(()=>{if(!M[key])throw new Error("missing "+key);return M[key]});
}
function warm(){
  const c=navigator.connection;
  if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||"")))return;
  const order=["fire","water","electric","grass","rock","normal","fighting","flying","poison","ice","dragon","psychic","ghost"];
  let i=0;
  const next=()=>{
    if(i>=order.length)return;
    const k=order[i++];
    ensure(k).catch(()=>{}).then(()=>setTimeout(()=>idle(next),1200));
  };
  idle(next);
}
function idle(fn){if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:4000});else setTimeout(fn,1500)}
function start(){setTimeout(warm,2500)}
if(document.readyState==="complete")start();else window.addEventListener("load",start,{once:true});
window.TypeMediaLazy=Object.freeze({ensure,has:k=>!!window.TypeEvolutionMedia[k],files:Object.keys(FILES)});
})();
