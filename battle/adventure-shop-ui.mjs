import {shopArt} from './adventure-shop-art.mjs';
import {emptyWallet,itemOf,stoneTypes,nextStoneState} from './adventure-shop-core.mjs';
const supplies=['potion','ball','super','revive','lump'];
const desc={potion:'한 마리 HP 50% 회복',ball:'야생 포켓몬 잡기',super:'살아 있는 팀원 HP 30% 회복',revive:'한 마리 HP 50%로 부활 · 모험당 한 번',lump:'쓰러진 모든 포켓몬 HP 50%로 부활 · 모험당 한 번'};
export function connectShopUI({doc=document,battle=window.FamilyAdventureShopBattle}){
 if(!battle)return null;
 const pane=doc.getElementById('adventure-shop'), content=doc.getElementById('shop-content'),title=doc.getElementById('shop-title'),notice=doc.getElementById('shop-notice');
 const launch=[...doc.querySelectorAll('[data-shop-open]')], add=(tag,text,parent)=>{const x=doc.createElement(tag);if(text)x.textContent=text;parent.append(x);return x;};
 function art(item,parent){const img=add('img','',parent);img.src=shopArt(item.art);img.alt='';img.width=46;img.height=46;}
 let policy, wallet=emptyWallet(),store=null,ready=false, selection=null,tabs=0,mode='', pendingCards=null, working=false,status='',activeChoice=null,lastFocus=null;
 const stock=id=>ready?(wallet.stock?.[id]||0):0;
 const buyKey='battle:shop:buy';
 function pendingBuy(){try{return JSON.parse(localStorage.getItem(buyKey)||'null');}catch{return null;}}
 function saveBuy(p){try{if(p)localStorage.setItem(buyKey,JSON.stringify(p));else localStorage.removeItem(buyKey);return true;}catch{return false;}}
 async function buy(id){
  if(working||!ready)return;
  const cur=pendingBuy();if(cur&&cur.item!==id)return;
  const pending=cur||{id:'B-'+crypto.randomUUID(),item:id};
  if(!saveBuy(pending)){status='이 기기에 요청을 저장할 수 없어 구매하지 않았어요.';draw();return;}
  working=true;status='구매 확인 중…';draw();
  try{wallet=await store.apply({...pending,kind:'buy'});saveBuy(null);status=itemOf(id).name+'을 보관함에 넣었어요.';}
  catch(e){const final=['permission-denied','invalid-argument'].includes(e?.code)||/부족|준비/.test(e?.message||'');if(final)saveBuy(null);status=final?(e.message?.includes('부족')?e.message:'지금은 구매할 수 없어요.'):'연결을 확인한 뒤 같은 아이템에서 구매 확인을 눌러 주세요.';}
  finally{working=false;draw();}
 }
 function row(id,parent){
  const item=itemOf(id),line=add('div','',parent);line.className='shop-item';art(item,line);const text=add('div','',line);add('strong',item.name,text);
  add('small',item.duration?(item.duration==='wave'?'한 전투':'이번 모험 끝까지')+(stock(id)?' · '+stock(id)+'개 보유':''):desc[id]+(stock(id)?' · '+stock(id)+'개 보유':''),text);
  const pend=pendingBuy(),btn=add('button',pend?.item===id?'구매 확인':item.price+'장',line);btn.type='button';btn.disabled=working||!ready||(pend?pend.item!==id:wallet.balance<item.price);btn.setAttribute('aria-label',item.name+' '+(item.duration==='wave'?'한 전투 ':item.duration==='run'?'이번 모험 ':'')+btn.textContent);btn.onclick=()=>buy(id);
 }
 function closeChoice(result){const r=activeChoice;activeChoice=null;pane.close();if(r)r(result);}
 function draw(){
  for(const x of launch)x.hidden=!policy?.enabled;
  if(!pane.open||mode!=='shop')return;
  const focused=content.contains(doc.activeElement)?doc.activeElement?.getAttribute('aria-label'):null;
  title.textContent='모험 상점';content.replaceChildren();notice.textContent=status||(!ready?'보관함 연결 중…':'');
  const balance=add('h3',ready?'지금 쓸 카드 '+wallet.balance+'장':'미션 카드 확인 중',content);balance.className='shop-balance';
  if(Number.isSafeInteger(pendingCards)){const sub=add('p','내일 쓸 카드 '+pendingCards+'장',content);sub.className='shop-pending';}
  const tabRow=add('div','',content);tabRow.className='shop-toolbar';
  ['아이템','속성돌','보관함'].forEach((text,i)=>{const btn=add('button',text,tabRow);btn.type='button';btn.setAttribute('aria-pressed',i===tabs?'true':'false');btn.onclick=()=>{tabs=i;draw();content.scrollTop=0;content.querySelector('.shop-toolbar button:nth-child('+(i+1)+')')?.focus({preventScroll:true});};});
  if(tabs===0)supplies.forEach(x=>row(x,content));
  else if(tabs===1){
   add('p','전투 전에 골라요. 맞는 기술을 처음 쓰면 켜지고, 턴은 쓰지 않아요.',content);
   const recommended=new Set(battle.teamTiles().flatMap(m=>m.types));
   if(recommended.size)add('h3','내 팀이 쓰는 타입',content);else add('p','팀을 고르면 사용하는 기술 타입을 먼저 보여줘요.',content);
   for(const [slug,type] of Object.entries(stoneTypes))if(recommended.has(type)){row('wave-'+slug,content);row('run-'+slug,content);}
   const exp=add('details','',content);add('summary','전체 타입 보기',exp);
   exp.open=draw.expanded||false;exp.ontoggle=()=>{if(exp.isConnected)draw.expanded=exp.open;};
   for(const slug of Object.keys(stoneTypes)){row('wave-'+slug,exp);row('run-'+slug,exp);}
  } else {
   const owned=Object.keys(wallet.stock||{}).filter(key=>stock(key)>0&&itemOf(key));
   if(!owned.length)add('p','아직 보관함이 비어 있어요.',content);
   for(const key of owned){const item=itemOf(key),line=add('div','',content);line.className='shop-item';art(item,line);add('strong',item.name+(item.duration==='wave'?' · 한 전투':item.duration==='run'?' · 이번 모험':''),line);add('b',stock(key)+'개',line);}
   add('p','쓰지 않은 아이템은 다음 모험에도 남아요.',content);
  }
  if(focused){const same=[...content.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===focused);same?.focus();}
 }
 function choose(titleText,body,rows){
  if(!rows.length||pane.open)return Promise.resolve(null);
  mode='choose';content.scrollTop=0;lastFocus=doc.activeElement;title.textContent=titleText;notice.textContent='';content.replaceChildren();add('p',body,content);
  const result=new Promise(resolve=>{activeChoice=resolve;});
  for(const r of rows){const button=add('button',r.text,content);button.type='button';button.className='shop-select';button.onclick=()=>closeChoice(r.value);}
  pane.showModal();return result;
 }
 for(const x of launch)x.onclick=()=>{mode='shop';lastFocus=x;status='';draw.expanded=false;pane.showModal();draw();content.scrollTop=0;window.dispatchEvent(new Event('family-adventure-shop-open'));};
 pane.addEventListener('close',()=>{if(pane.open)return;const r=activeChoice;activeChoice=null;if(r)r(null);mode='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});});
 doc.getElementById('shop-close').onclick=()=>closeChoice(null);
 return {stock,art:shopArt, update(v){if(Object.hasOwn(v,'policy'))policy=v.policy;if(Object.hasOwn(v,'store'))store=v.store;if(Object.hasOwn(v,'wallet')&&(v.wallet.revision>=wallet.revision||v.wallet.revision===0))wallet=v.wallet;if(Object.hasOwn(v,'ready'))ready=v.ready;if(Object.hasOwn(v,'pendingCards'))pendingCards=v.pendingCards;
  if(!policy?.enabled&&pane.open&&mode==='shop')pane.close();draw();battle.refresh();},
  canUse:()=>!!(ready&&store), consume:(item,id)=>{if(!ready||!store)throw Error('보관함 연결이 필요해요.');return store.apply({id,kind:'use',item});},
  nextStoneState,
  selectStone:({wave,runId,team,selected,effect})=>{
   if(!ready||!runId||selected?.wave===wave||(effect&&(effect.duration==='run'||effect.wave===wave)))return Promise.resolve(null);
   const rows=[];for(const [slug,type] of Object.entries(stoneTypes))for(const duration of ['wave','run']){const id=duration+'-'+slug;if(!stock(id))continue;for(const m of team){if(m.hp<=0||!m.types.includes(type))continue;rows.push({text:m.name+' · '+itemOf(id).name+' · '+(duration==='wave'?'한 전투':'이번 모험'),value:{item:id,monId:m.id,wave,runId}});}}
   if(rows.length)rows.push({text:'이번 전투에 쓰지 않기',value:null});
   return choose('속성돌 고르기','고른 포켓몬이 처음 맞는 타입의 기술을 쓰면 발동해요.',rows);
  },
  selectRevive:team=>choose('누구를 살릴까요?','HP 50%로 다시 싸울 수 있어요. 아이템을 쓰면 상대 차례가 돼요.',team.filter(m=>m.hp<=0).map(m=>({text:m.name,value:m.id})))
 };
}
