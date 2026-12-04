(()=>{"use strict";
const EVO={fire:"evolution-fire.js?v=1",electric:"evolution-electric.js?v=1",water:"evolution-water.js?v=1",ice:"evolution-ice.js?v=1",dragon:"evolution-dragon.js?v=1",psychic:"evolution-psychic.js?v=1",ghost:"evolution-ghost.js?v=1"};
const CATCH={normal:1,fire:1,water:1,electric:1,grass:1,ice:1,fighting:1,poison:1,ground:1,flying:1,psychic:1,bug:1,rock:1,ghost:1,dragon:1,dark:1,steel:1,fairy:1};
const CV="v=catch-20261204-1";
window.TypeEvolutionMedia=window.TypeEvolutionMedia||{};
window.TypeCatchMedia=window.TypeCatchMedia||{};
const loading={};
function load(store,key,file){
  const M=window[store];
  if(M[key])return Promise.resolve(M[key]);
  if(!file)return Promise.reject(new Error("no media "+key));
  if(!loading[file])loading[file]=new Promise((ok,no)=>{
    const s=document.createElement("script");s.src=file;s.async=true;
    s.onload=()=>ok();s.onerror=()=>{delete loading[file];s.remove();no(new Error("load fail "+file))};
    document.head.appendChild(s);
  });
  return loading[file].then(()=>{if(!M[key])throw new Error("missing "+key);return M[key]});
}
const ensure=k=>load("TypeEvolutionMedia",k,EVO[k]);
const ensureCatch=k=>load("TypeCatchMedia",k,CATCH[k]?"catch-"+k+".js?"+CV:"");
function idle(fn){if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:4000});else setTimeout(fn,1500)}
function warm(){
  const c=navigator.connection;
  if(c&&c.saveData)return;
  const order=Object.keys(CATCH);
  let i=0;
  const next=()=>{
    if(i>=order.length)return;
    const k=order[i++];
    ensureCatch(k).catch(()=>{}).then(()=>setTimeout(()=>idle(next),1200));
  };
  idle(next);
}
function start(){setTimeout(warm,2500)}
if(document.readyState==="complete")start();else window.addEventListener("load",start,{once:true});
window.TypeMediaLazy=Object.freeze({ensure,ensureCatch,has:k=>!!window.TypeEvolutionMedia[k],hasCatch:k=>!!window.TypeCatchMedia[k],catchTypes:Object.keys(CATCH),evolutionTypes:Object.keys(EVO)});
})();
