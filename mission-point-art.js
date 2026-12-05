/* Decorative mission art only. Never changes rewards, partner, caught species or storage. */
(()=>{
 /* Non-evolving species placed by base-stat tier (1=basic, 2=middle, 3=final). */
 const SOLO_TIER={"115":2,"127":2,"128":2,"131":3,"132":1,"142":2,"144":3,"145":3,"146":3,"150":3,"151":3,"201":1,"213":2,"214":2,"225":1,"227":2,"235":1,"241":2,"243":3,"244":3,"245":3,"249":3,"250":3,"251":3,"302":1,"303":1,"311":1,"312":1,"313":1,"314":1,"324":2,"327":1,"335":2,"336":2,"337":2,"338":2,"351":1,"352":1,"357":2,"359":2,"369":2,"370":1,"377":3,"378":3,"379":3,"380":3,"381":3,"382":3,"383":3,"384":3,"385":3,"386":3,"417":1,"441":1,"442":2,"455":2,"479":1,"480":3,"481":3,"482":3,"483":3,"484":3,"485":3,"486":3,"487":3,"488":3,"491":3,"492":3,"493":3,"494":3,"531":1,"538":2,"539":2,"556":2,"561":2,"587":1,"594":2,"615":2,"618":2,"621":2,"626":2,"631":2,"632":2,"638":3,"639":3,"640":3,"641":3,"642":3,"643":3,"644":3,"645":3,"646":3,"647":3,"648":3,"649":3,"676":2,"701":2,"702":1,"703":2,"707":2,"716":3,"717":3,"718":3,"719":3,"720":3,"721":3,"741":2,"746":1,"764":2,"765":2,"766":2,"771":1,"774":1,"775":2,"776":2,"777":1,"778":2,"779":2,"780":2,"781":2,"785":3,"786":3,"787":3,"788":3,"793":3,"794":3,"795":3,"796":3,"797":3,"798":3,"799":3,"800":3,"801":3,"802":3,"805":3,"806":3,"807":3,"845":2,"870":2,"871":1,"874":2,"875":2,"876":2,"877":1,"880":2,"881":2,"882":2,"883":2,"888":3,"889":3,"890":3,"893":3,"894":3,"895":3,"896":3,"897":3,"898":2,"905":3,"931":1,"950":2,"962":2,"967":2,"968":2,"973":2,"976":2,"977":3,"978":2,"984":3,"985":3,"986":3,"987":3,"988":3,"989":3,"990":3,"991":3,"992":3,"993":3,"994":3,"995":3,"1001":3,"1002":3,"1003":3,"1004":3,"1005":3,"1006":3,"1007":3,"1008":3,"1009":3,"1010":3,"1014":3,"1015":3,"1016":3,"1017":3,"1020":3,"1021":3,"1022":3,"1023":3,"1024":2,"1025":3};
 function buildPools(){
  const b=[],m=[],f=[];
  (window.PokemonGrowthPaths||[]).forEach(ch=>{
   const ids=ch.ids||[];
   if(ids.length===1){const t=SOLO_TIER[String(ids[0])]||3;(t===1?b:t===2?m:f).push(ids[0]);return;}
   ids.forEach((id,ix)=>{
    if(ix===0){if(b.indexOf(id)<0)b.push(id);}
    else if(ix===ids.length-1){if(f.indexOf(id)<0)f.push(id);}
    else if(m.indexOf(id)<0)m.push(id);
   });
  });
  const cmp=(x,y)=>x-y;b.sort(cmp);m.sort(cmp);f.sort(cmp);
  const tierOf={};b.forEach(id=>tierOf[id]=1);m.forEach(id=>tierOf[id]=2);f.forEach(id=>tierOf[id]=3);
  return{b,m,f,tierOf};
 }
 function todayKey(){
  const n=(window.FamilyBoardClock&&window.FamilyBoardClock.now&&window.FamilyBoardClock.now())||new Date();
  return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
 }
 function hashOf(text){
  let h=Array.from(String(text)).reduce((x,ch)=>(x*31+ch.codePointAt(0))>>>0,0);
  h=Math.imul(h^h>>>16,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0;
 }
 let _cache=null;
 function getPools(){return _cache||(_cache=buildPools());}
 window.FamilyMissionArt={
  pick(points,seed){
   const p=getPools();
   const pts=Math.max(0,Math.round(Number(points)||0));
   const tier=pts>=3?3:pts===2?2:1;
   const pool=tier===3?p.f:tier===2?p.m:p.b;
   const id=pool.length?pool[hashOf(String(seed))%pool.length]:1;
   return{id,tier};
  },
  tierOf(id){return getPools().tierOf[id]||3;}
 };
 function install(){
  const list=document.querySelector('#choreList');if(!list||!window.FamilyDashboard)return;
  const pools=buildPools();
  let queued=false;
  function update(){
   queued=false;
   const day=todayKey();
   const data=new Map((FamilyDashboard.state.missions||[]).map(m=>[String(m.id),m]));
   list.querySelectorAll('.chore[data-id]').forEach(card=>{
    const mission=data.get(card.dataset.id),img=card.querySelector('.mission-art');if(!mission||!img)return;
    const stored=Math.round(Number(mission.artSpecies||0));
    if(mission.special===true&&stored>0){
     card.dataset.missionArtSpecies=String(stored);
     card.dataset.missionArtStage=String(pools.tierOf[stored]||3);
     const storedSrc=img.src.replace(/\/\d+\.png$/,'/'+stored+'.png');if(img.src!==storedSrc){img.hidden=false;img.src=storedSrc;}
     return;
    }
    // Match original basePtsOf rounding, not earned total or early bonus.
    const points=Math.max(0,Math.round(Number(mission.points)||0));
    const tier=points>=3?3:points===2?2:1;
    const pool=tier===3?pools.f:tier===2?pools.m:pools.b;
    const id=pool.length?pool[hashOf((mission.id||mission.title)+'|'+day)%pool.length]:1;
    card.dataset.missionArtSpecies=String(id);
    card.dataset.missionArtStage=String(tier);
    const src=img.src.replace(/\/\d+\.png$/,'/'+id+'.png');if(img.src!==src){img.hidden=false;img.src=src;}
   });
  }
  function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}
  new MutationObserver(queue).observe(list,{childList:true});update();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
