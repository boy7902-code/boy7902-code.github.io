export const stoneTypes=Object.freeze({normal:'노말',fire:'불꽃',water:'물',grass:'풀',electric:'전기',ice:'얼음',fighting:'격투',poison:'독',ground:'땅',flying:'비행',psychic:'에스퍼',bug:'벌레',rock:'바위',ghost:'고스트',dragon:'드래곤',dark:'악',steel:'강철',fairy:'페어리'});
const base=Object.freeze({potion:{name:'상처약',price:2},ball:{name:'몬스터볼',price:3},super:{name:'좋은상처약',price:5},revive:{name:'기력의조각',price:7},lump:{name:'부활의덩어리',price:12}});
const names={electric:'번개돌',fire:'불꽃돌',water:'물의돌'};
export function itemOf(id){
 if(typeof id!=='string')return null;
 if(Object.hasOwn(base,id))return {...base[id],id,art:id};
 const m=/^(wave|run)-([a-z]+)$/.exec(id);
 if(!m||!Object.hasOwn(stoneTypes,m[2]))return null;
 const [_,duration,art]=m,type=stoneTypes[art];return {name:names[art]||type+'돌',price:duration==='wave'?4:6,id,type,art,duration};
}
export const emptyWallet=()=>({balance:0,stock:{},revision:0,last:''});
export function transition(prev,op){
 if(!Number.isSafeInteger(prev?.balance)||prev.balance<0||!Number.isSafeInteger(prev?.revision)||prev.revision<0||typeof op?.id!=='string'||!op.id)throw Error('잘못된 보관함');
 const n={balance:prev.balance,stock:{...prev.stock},revision:prev.revision+1,last:op.id};
 if(op.kind==='earn'){ if(op.item!==''||!op.id.startsWith('E-'))throw Error('잘못된 미션 카드'); n.balance++;return n; }
 const item=itemOf(op.item);if(!item)throw Error('없는 아이템');
 const qty=n.stock[op.item]??0;if(!Number.isSafeInteger(qty)||qty<0)throw Error('잘못된 수량');
 if(op.kind==='buy'){if(n.balance<item.price)throw Error('카드가 부족해요.');n.balance-=item.price;n.stock[op.item]=qty+1;return n;}
 if(op.kind==='use'){if(qty<1)throw Error('보관함에 이 아이템이 없어요.');n.stock[op.item]=qty-1;return n;}
 throw Error('잘못된 보관함 작업');
}
export const shopDay=(ms=Date.now())=>new Date(ms+9*3600000+5*60000).toISOString().slice(0,10);
export const shopIsOpen=(policy,ms=Date.now())=>policy?.enabled===true&&Number.isSafeInteger(policy.startAfterMs)&&ms>=policy.startAfterMs;
export function eligibleCompletion(log,definition,policy,today=shopDay()){
 if(!shopIsOpen(policy)||typeof policy.startOn!=='string'||!log||!definition)return false;
 const created=log.createdAt?.toMillis?.();if(!Number.isFinite(created)||created<policy.startAfterMs)return false;
 return log.member==='m3'&&log.earned>0&&log.date>=policy.startOn&&log.date<=today&&
  log.mid!=='ms-gyeonggo'&&(!log.kind||log.kind==='mission')&&
  definition.special!==true&&definition.archived!==true&&[undefined,'','m3'].includes(definition.member);
}
export const eligibleMission=(l,m,p,today=shopDay())=>eligibleCompletion(l,m,p,today)&&l.date<today;
export const pendingMission=(l,m,p,today=shopDay())=>eligibleCompletion(l,m,p,today)&&l.date===today;
export function nextStoneState({selected,effect,monId,type,wave,runId}){
 const matches=x=>x&&x.runId===runId&&x.monId===monId&&x.type===type&&(x.duration==='run'||x.wave===wave);
 if(matches(effect))return {multiplier:1.2,activate:false};
 if(effect&&effect.runId===runId&&(effect.duration==='run'||effect.wave===wave))return {multiplier:1,activate:false};
 const item=itemOf(selected?.item);const s=selected&&item?{...selected,type:item.type,duration:item.duration}:null;
 if(!matches(s))return {multiplier:1,activate:false};
 return {multiplier:1.2,activate:true};
}
