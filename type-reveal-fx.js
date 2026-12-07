/* 획득 팝업: 배경 영상(일러스트) 위에서 진짜 포켓몬 이미지가 흰 실루엣 → 번쩍 → 컬러로 등장.
   영상 타이밍(catch-*.js): 0.6s 첫 번쩍, 0.6–2.2s 실루엣 깜빡임, 2.2s 큰 번쩍 후 공개.
   영상이 실제로 재생될 때만 동작하고, 재생이 안 되면 기존 등장 애니메이션 그대로 둡니다. */
(function(root){
  'use strict';
  const SIL_AT=0.6, REVEAL_AT=2.2;
  const GLOW={fire:'#ff8c28',water:'#3ca0ff',grass:'#5ac83c',electric:'#ffd728',ice:'#8cdcff',fighting:'#e65a32',poison:'#aa46dc',ground:'#d29646',flying:'#96beff',psychic:'#f050aa',bug:'#a0d228',rock:'#bea064',ghost:'#825adc',dragon:'#5a5af0',dark:'#aa3c50',steel:'#a0b4d2',fairy:'#ff82c8',normal:'#f0be6e'};
  const ease=k=>{k=Math.max(0,Math.min(1,k));return 1-Math.pow(1-k,3)};
  const reduced=()=>root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function typeOf(src){const M=root.TypeCatchMedia||{};for(const k in M)if(M[k]===src)return k;return''}
  function attach(card){
    if(card.__tfx)return; const v=card.querySelector('video.catch-video'), img=card.querySelector('.levelup-poke img.catch-late');
    if(!v||!img||reduced())return; card.__tfx=true;
    const glow=GLOW[typeOf(v.currentSrc||v.src)]; if(glow)card.style.setProperty('--tfx-glow',glow);
    let last=-1, stallAt=0, raf=0, done=false;
    const finish=()=>{if(done)return;done=true;cancelAnimationFrame(raf);img.style.transform='';img.classList.remove('tfx-sil','tfx-warm','tfx-wait');img.classList.add('tfx-reveal')};
    const tick=now=>{
      if(done||!card.isConnected)return;
      const t=v.currentTime;
      if(t<last-0.5||t>=REVEAL_AT){finish();return}          // looped or reached the big flash
      if(t===last){if(!stallAt)stallAt=now;else if(now-stallAt>1500){finish();return}}else stallAt=0;
      last=t;
      if(t<SIL_AT){img.classList.add('tfx-wait')}
      else{
        const u=(t-SIL_AT)/(REVEAL_AT-SIL_AT), d=t-SIL_AT, ph=Math.sin(2*Math.PI*(1.2*d+2.2*d*d));
        const s=(0.4+0.6*ease(d/0.35))*(1+0.05*u*ph);
        img.classList.remove('tfx-wait');img.classList.add('tfx-sil');img.classList.toggle('tfx-warm',ph<=0);
        img.style.transform=`translateY(${(Math.sin(t*3)*1.2).toFixed(2)}%) scale(${s.toFixed(3)})`;
      }
      raf=requestAnimationFrame(tick);
    };
    const go=()=>{if(card.classList.contains('tfx-on'))return;card.classList.add('tfx-on');raf=requestAnimationFrame(tick)};
    if(!v.paused&&v.currentTime>0)go();else v.addEventListener('playing',go,{once:true});
  }
  function scan(host){host.querySelectorAll('.levelup-card.catch.has-video').forEach(attach)}
  function init(){
    const host=document.getElementById('levelup'); if(!host||!root.MutationObserver)return;
    new MutationObserver(()=>scan(host)).observe(host,{childList:true,subtree:true});
    scan(host);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  root.TypeRevealFx=Object.freeze({attach,SIL_AT,REVEAL_AT});
})(window);
