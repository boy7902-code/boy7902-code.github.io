(() => {
  'use strict';
  const q = id => document.getElementById(id);
  const open = q('childNextEggBtn'), picker = q('childEggPicker'), confirm = q('childEggConfirm');
  if (!open || !picker || !confirm || !window.FamilyTypeEgg || !window.PartnerGrowthCore) return;
  const { TYPES, pools, choose } = window.FamilyTypeEgg;
  const catalog = window.PokemonGrowthPaths || [];
  const species = window.PokemonEncyclopediaData?.species || {};
  const candidates = pools(catalog.map(p => ({key:'L'+p.ids.join('-'),stages:[{id:p.ids[0],artId:p.artIds?.[0]}]})), id => species[id] || {}, catalog);
  const typeGrid = q('childEggTypes'), note = q('childEggStatus');
  let selected = '', busy = false, epoch = 0, attempt = null, watched = false;
  const backend = () => window.FamilySyncBoot;
  const board = () => window.FamilyDashboard;
  const same = (a,b) => a.key === b.key && a.cycleId === b.cycleId && a.sinceXp === b.sinceXp;
  const round = n => Math.max(0, Math.round(Number(n) || 0));
  const partnerOf = p => ({key:String(p.partnerKey || '').toLowerCase(),cycleId:String(p.growth?.cycleId||''),sinceXp:round(p.sinceXp)});
  const isFresh = s => !s.metadata?.fromCache && !s.metadata?.hasPendingWrites;
  const label = text => { note.textContent=text; };
  function session() {
    const boot = backend(), uid = boot?.auth?.currentUser?.uid;
    return uid && boot.sync?.role === 'child' && boot.sync.uid === uid ? {boot,uid,epoch} : null;
  }
  function current(s) { const n=session(); return n?.boot === s.boot && n?.uid === s.uid && n?.epoch === s.epoch; }
  function eligible() { const p=board()?.pokemon();return !!session() && p?.xp>=200 && Object.values(candidates).some(x=>x.size); }
  function paint(){ const ready=eligible(); if(open.hidden===ready){open.hidden=!ready;q('evoMeter')?.classList.toggle('child-egg-ready',ready);} open.closest('.char-panel')?.classList.toggle('child-egg-view',!!session()&&!!q('charStage')?.querySelector(':scope > .partner-egg')); }
  function close(){ if(busy)return;picker.close();paint();if(!open.hidden)open.focus(); }
  function paintPicker(){ confirm.disabled=busy||!selected;for(const b of typeGrid.children){b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.type===selected));}q('childEggClose').disabled=busy; }
  function startWatch(){
    const b=backend();if(watched||!b?.auth||!b?.sdk?.onAuthStateChanged)return;
    watched=true;b.sdk.onAuthStateChanged(b.auth,()=>{epoch++;attempt=null;paint();if(picker.open&&!session()){picker.close();}});
  }
  function refresh(){startWatch();paint();}
  window.addEventListener('family-sync-ready',refresh);
  window.addEventListener('family-sync-data',()=>queueMicrotask(refresh));
  const stage=q('charStage'); if(stage)new MutationObserver(refresh).observe(stage,{childList:true});
  window.addEventListener('family-sync-error',()=>queueMicrotask(refresh));
  const bar=q('charBar'); if(bar)new MutationObserver(refresh).observe(bar,{attributes:true,attributeFilter:['style']});
  refresh();
  for(const type of TYPES.filter(t=>candidates[t].size)){
    const b=document.createElement('button');b.type='button';b.dataset.type=type;b.textContent=type;
    b.addEventListener('click',()=>{if(busy)return;selected=type;label('');paintPicker();});typeGrid.appendChild(b);
  }
  open.addEventListener('click',()=>{if(!eligible()||busy)return;selected='';label('');paintPicker();picker.showModal();typeGrid.firstElementChild?.focus();});
  q('childEggClose').addEventListener('click',close);
  picker.addEventListener('cancel',event=>{event.preventDefault();close();});
  confirm.addEventListener('click',async()=>{
    const s=session(), type=selected;if(!s||busy||!type||!eligible())return;
    if(!navigator.onLine){label('인터넷에 연결한 뒤 다시 눌러 주세요.');return;}
    if(board()?.refreshStatus()?.busy){label('기록을 저장한 뒤 다시 눌러 주세요.');return;}
    const {sdk,db,sync}=s.boot,core=window.FamilySync;
    if(!sdk?.getDocFromServer||!sdk?.getDocsFromServer||!core||!sync?.adoptPartner)return;
    const root=core.FAMILY_ROOT, doc=key=>sdk.doc(db,`${root}/${key}`), get=key=>sdk.getDocFromServer(doc(key));
    const filter=(field,op,value)=>sdk.getDocsFromServer(sdk.query(sdk.collection(db,`${root}/logs`),sdk.where(field,op,value)));
    const boardBefore=board().pokemon(), priorGrowth=board().state.pokemon.growth;
    const expected={key:String(boardBefore.key).toLowerCase(),cycleId:String(priorGrowth?.cycleId||''),sinceXp:null};
    const publish=p=>{
      if(!current(s))return;
      // Feed the normal partner listener only a committed response or a freshly verified server document.
      window.dispatchEvent(new CustomEvent('family-sync-data',{detail:{key:'partner',docs:[p]}}));
      attempt=null;busy=false;close();
    };
    busy=true;label('');paintPicker();
    try{
      const now=new Date();
      const [p,sum,dex,policy,calendar,month,carry]=await Promise.all([get('child_state/partner'),get('stats/summary'),get('child_state/dex'),get('child_state/mission_stars'),get('child_state/holiday_calendar'),filter('date','>=',core.kstMonthStart(now)),filter('settled','==',false)]);
      if(!current(s))return;
      if(![p,sum,dex,policy,calendar,month,carry].every(isFresh)){label('기록을 저장하는 중이에요. 잠시 뒤 다시 눌러 주세요.');return;}
      if(!p.exists()){label('파트너 기록을 확인한 뒤 다시 눌러 주세요.');return;}
      const before=p.data(), currentPartner=partnerOf(before);
      if(attempt?.epoch===epoch&&currentPartner.cycleId===attempt.growth.cycleId){publish(before);return;}
      if(currentPartner.key!==expected.key||currentPartner.cycleId!==expected.cycleId){label('파트너가 바뀌었어요. 새 기록을 확인해 주세요.');return;}
      expected.sinceXp=currentPartner.sinceXp;
      const logs=[...new Map([...month.docs,...carry.docs].map(d=>[d.id,{...d.data(),id:d.id}])).values()];
      const days=calendar.exists()&&window.FamilyHolidays?.valid(calendar.data().holidayData)?calendar.data().holidayData.years:null;
      const holidays=days?{covers:date=>!!days[date.slice(0,4)],isRest:date=>{const day=new Date(date+'T12:00:00Z').getUTCDay();return day===0||day===6||!!days[date.slice(0,4)]?.some(row=>row.date===date);}}:window.FamilyHolidays;
      const stats=core.computeScreenStats({summary:sum.exists()?sum.data():{},logs,partner:before,missionStars:policy.exists()?policy.data():{},holidays,now});
      if(stats.missionStars.started&&!stats.missionStars.covered){label('미션 기록을 모두 불러온 뒤 다시 눌러 주세요.');return;}
      if(!stats.atFinal||!eligible()){label('최종 진화를 마치면 알을 받을 수 있어요.');return;}
      if(!dex.exists()||!Object.keys(dex.data().dex||{}).some(key=>key.toLowerCase()===currentPartner.key)){label('최종 진화 기록이 도감에 저장된 뒤 다시 눌러 주세요.');return;}
      const fingerprint=JSON.stringify([currentPartner.key,currentPartner.cycleId,currentPartner.sinceXp,type]);
      if(attempt?.epoch!==epoch||attempt?.fingerprint!==fingerprint){
        const selectedKey=choose(candidates[type]).key.toLowerCase();
        attempt={epoch,fingerprint,key:selectedKey,growth:PartnerGrowthCore.adopt(`typeegg-${TYPES.indexOf(type)}-${crypto.randomUUID()}`)};
      }
      const a=attempt;
      const result=await sync.adoptPartner({key:a.key,growth:a.growth,sinceXp:stats.totalXp,expected});
      if(!current(s))return;
      if(result.ok){publish({partnerKey:a.key,sinceXp:stats.totalXp,growth:a.growth});return;}
      const fresh=await get('child_state/partner').catch(()=>null);
      if(!current(s))return;
      if(fresh&&isFresh(fresh)&&fresh.exists()){
        const actual=partnerOf(fresh.data());
        if(actual.cycleId===a.growth.cycleId){publish(fresh.data());return;}
        if(!same(actual,expected)){attempt=null;label('파트너가 바뀌었어요. 새 기록을 확인해 주세요.');return;}
      }
      label('알을 저장하지 못했어요. 연결을 확인한 뒤 다시 눌러 주세요.');
    }catch(_){if(current(s))label('가족 기록을 확인하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');}
    finally{busy=false;paintPicker();}
  });
})();
