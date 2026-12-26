(()=>{"use strict";
const css=`
.play-deco #tabPlayYard{position:absolute!important;left:0;right:0;top:0;bottom:0;height:auto!important;pointer-events:none}
.play-deco #tabPlayYard .dp-mon{pointer-events:auto;left:0!important;top:0;bottom:auto!important;margin-left:0!important;animation:none!important;transform-origin:50% 100%;will-change:transform}
.play-deco #tabPlayYard .dp-mon:first-child .dp-bubble,.play-deco #tabPlayYard .dp-mon:last-child .dp-bubble{left:50%!important;right:auto!important;transform:translate(-50%,6px) scale(.86)}
.play-deco #tabPlayYard .dp-mon.jump .dp-bubble{transform:translate(-50%,-2px) scale(1)!important}
@media(max-width:767px){#tabPlayPrs .dc-pcell>span:last-child{font-size:11px!important;line-height:1.25!important;word-break:keep-all!important;overflow-wrap:break-word!important}}
@media (prefers-reduced-motion:reduce){.play-deco #tabPlayYard .dp-mon{transition:none!important}}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const R=(a,b)=>a+Math.random()*(b-a);
const mons=new Map();
const quiet=matchMedia("(prefers-reduced-motion:reduce)");
function area(y){const W=y.clientWidth,H=y.clientHeight;return{W,H,top:W<520?H*.28:H*.5}}
function place(m){const y=m.el.parentElement,A=area(y),w=m.el.offsetWidth,h=m.el.offsetHeight||w;
  const s=.62+.4*Math.max(0,Math.min(1,m.fy));
  const px=m.fx*Math.max(0,A.W-w*s)+ (w*(1-s))/2*0;
  const py=A.top+m.fy*(A.H-A.top-h*s)-h*(1-s)*0;
  m.el.style.zIndex=String(2+Math.round(m.fy*100));
  m.el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${s.toFixed(3)})`;
  return{px,py}}
function pick(m){const others=[];for(const o of mons.values()){if(o!==m&&o.el.parentElement===m.el.parentElement)others.push(o);if(others.length===12)break;}let best=null,bd=-1;
  const y=m.el.parentElement,A=area(y),sx=A.W/100,sy=(A.H-A.top)/100;for(let i=0;i<40;i++){const c={fx:R(0,1),fy:R(0,1)};const d=Math.min(...others.map(o=>Math.hypot((o.fx-c.fx)*A.W*.8,(o.fy-c.fy)*(A.H-A.top)*1.6)),9999);if(d>bd){bd=d;best=c}}return best}
function step(m){if(!m.el.isConnected){mons.delete(m.el);return}
  if(quiet.matches||m.hold||m.el.closest("#tabPlay[hidden]")){m.t=setTimeout(()=>step(m),800);return}
  if(Math.random()<.3){m.t=setTimeout(()=>step(m),R(1500,4000));return}
  const c=pick(m),y=m.el.parentElement,A=area(y);
  const dist=Math.hypot((c.fx-m.fx)*A.W,(c.fy-m.fy)*(A.H-A.top)),dur=Math.max(2,dist/Math.max(30,A.W*.06));
  m.el.style.transition=`transform ${dur.toFixed(2)}s linear`;m.fx=c.fx;m.fy=c.fy;place(m);
  m.t=setTimeout(()=>step(m),dur*1000+R(300,2500))}
function adopt(el){if(mons.has(el))return;const m={el,fx:R(0,1),fy:R(.1,1),hold:false};mons.set(el,m);
  el.style.transition="none";place(m);
  const frz=()=>{const t=getComputedStyle(el).transform;el.style.transition="none";el.style.transform=t;m.hold=true;clearTimeout(m.hold2);m.hold2=setTimeout(()=>{m.hold=false;},2600)};
  el.addEventListener("pointerdown",frz);
  m.t=setTimeout(()=>step(m),R(300,2500))}
function scan(){for(const [el,m] of mons)if(!el.isConnected){clearTimeout(m.t);clearTimeout(m.hold2);mons.delete(el);}document.querySelectorAll(".play-deco #tabPlayYard .dp-mon").forEach(adopt)}
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
addEventListener("resize",()=>mons.forEach(m=>{m.el.style.transition="none";place(m)}));
scan();
})();
