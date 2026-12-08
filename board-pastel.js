(function(){
'use strict';
var K={'노말':'normal','불꽃':'fire','물':'water','전기':'electric','풀':'grass','얼음':'ice','격투':'fighting','독':'poison','땅':'ground','비행':'flying','에스퍼':'psychic','벌레':'bug','바위':'rock','고스트':'ghost','드래곤':'dragon','악':'dark','강철':'steel','페어리':'fairy'};
function typeOf(id){try{var s=window.PokemonEncyclopediaData&&window.PokemonEncyclopediaData.species[String(id)];var t=s&&s.types&&s.types[0];return K[t]||'normal'}catch(e){return 'normal'}}
function setT(el,id){if(!el)return;var c='tbg-'+typeOf(id);if(el.classList.contains(c)&&el.dataset.bpT===c)return;[].slice.call(el.classList).forEach(function(x){if(x.indexOf('tbg-')===0)el.classList.remove(x)});el.classList.add(c);el.dataset.bpT=c}
var busy=false;
function paint(){if(busy)return;busy=true;try{
document.querySelectorAll('#choreList .chore').forEach(function(c){var a=c.querySelector('.mission-art');var id=c.getAttribute('data-mission-art-species')||(a&&a.getAttribute('src')||'').replace(/^.*\/(\d+)\.png.*$/,'$1');setT(c,id);if(a&&!a.classList.contains('mission-egg')&&a.style.getPropertyValue('width')!=='140px'){a.style.setProperty('width','140px','important');a.style.setProperty('height','140px','important');a.style.setProperty('max-width','none','important');a.style.setProperty('max-height','none','important');a.style.setProperty('filter','saturate(.8) drop-shadow(0 4px 4px rgba(0,0,0,.2))','important')}});
var img=document.querySelector('.char-panel .poke-img');var p=document.querySelector('.char-panel');if(p&&img)setT(p,img.getAttribute('data-poke'));
function addC(sel,c){var e=document.querySelector(sel);if(e&&!e.classList.contains(c))e.classList.add(c)}
addC('.wd-dialog','tbg-flying');var wh=document.querySelector('.wd-hero');if(wh){var wt=wh.textContent||'';var wc=/눈/.test(wt)?'tbg-ice':/비|소나기|이슬/.test(wt)?'tbg-water':/맑/.test(wt)?'tbg-flying':'tbg-normal';if(!wh.classList.contains(wc)){[].slice.call(wh.classList).forEach(function(x){if(x.indexOf('tbg-')===0)wh.classList.remove(x)});wh.classList.add(wc)}}
addC('#cardSchedule','tbg-grass');addC('#standby','tbg-psychic');
var b=document.getElementById('schoolBoardBtn'),t=document.querySelector('.top-actions');if(b&&t&&b.parentNode!==t)t.insertBefore(b,t.firstChild);
}finally{busy=false}}
var timer=0;function sched(){clearTimeout(timer);timer=setTimeout(paint,60)}
function start(){paint();setInterval(paint,2000);new MutationObserver(sched).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-poke','class','style']})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();

(function(){function arrows(){var l=document.getElementById('choreList'),m=document.getElementById('missionScroll');if(!l||!m)return;var L=m.querySelector('.m-arrow.l'),R=m.querySelector('.m-arrow.r');
if(!L){L=document.createElement('button');L.className='m-arrow l';L.textContent='\u2039';R=document.createElement('button');R.className='m-arrow r';R.textContent='\u203a';m.appendChild(L);m.appendChild(R);
L.onclick=function(){l.scrollBy({left:-l.clientWidth*0.8,behavior:'smooth'})};R.onclick=function(){l.scrollBy({left:l.clientWidth*0.8,behavior:'smooth'})};l.addEventListener('scroll',arrows)}
var ov=l.scrollWidth>l.clientWidth+4;L.classList.toggle('show',ov&&l.scrollLeft>4);R.classList.toggle('show',ov&&l.scrollLeft<l.scrollWidth-l.clientWidth-4)}
setInterval(arrows,700)})();
})();
