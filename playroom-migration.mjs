/* Pure, offline preview only. No storage reads/writes or network access. */
export const rooms = Object.freeze(['grass','fire','water','ice','electric','psychic','ghost','dark','dragon','fighting','rock','ground','flying','poison','bug','steel','normal','fairy']);
const roomSet = new Set(rooms);
const standards = Object.freeze([0,0,0,5,12,25,45,70,100,135,170,0,220,0,280]);
const oldNeeds = Object.freeze([0,0,0,0,0,5,10,20,30,40]);
const slots = Object.freeze([8,22,36,50,64,78,15,43,70,88,29,57,4,92,82]);
const special=(i)=>i===11||i===13;
const prop=i=>Number.isSafeInteger(i)&&i>=0&&i<standards.length;
const id=i=>Number.isSafeInteger(i)&&i>=1&&i<=100000;
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=10000000;
const dict=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
const coords=x=>Array.isArray(x)&&x.length===2&&x.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1);
const owned=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const key=(room,i)=>`${room}:${i}`;
function verify(test,text){if(!test)throw new TypeError(text);}
const pos=x=>x===null?null:x.slice();
const pickSnapshot=e=>JSON.parse(JSON.stringify(e));

export function normalizeExport(e) {
  verify(dict(e)&&e.version===1,'unsupported playroom export');
  verify(e.device==='tablet'||e.device==='phone','device selection required');
  const legacy=e.deco===null?{}:e.deco, layout=e.layout===null?{}:e.layout;
  verify(dict(legacy)&&dict(layout),'invalid playroom data');
  const done=legacy.done??0, mark=legacy.pick;
  verify(count(done),'invalid completion count');
  const baseline=mark?.base??done;
  verify(count(baseline),'invalid rollout baseline');
  verify(mark===undefined||(dict(mark)&&mark.v===1&&Array.isArray(mark.claims)&&mark.claims.length<=rooms.length*standards.length),'invalid choice history');
  const lo=legacy.lo??oldNeeds.map((n,i)=>done>=n?i:-1).filter(i=>i>=0);
  verify(Array.isArray(lo)&&lo.length<=15&&lo.every(prop),'invalid grandfathered props');
  const rawProps=legacy.props??{}, currentProps=layout.props??{}, outside=layout.out??[];
  verify(dict(rawProps)&&dict(currentProps)&&Object.keys(rawProps).every(k=>roomSet.has(k))&&Object.keys(currentProps).every(k=>roomSet.has(k)),'invalid village data');
  verify(Array.isArray(outside)&&outside.length<=1100&&outside.every(id),'invalid Pokémon playroom list');
  const placed={}, unlocked=new Set(), claims=new Set();
  for(const room of rooms){
    const antique=rawProps[room]??[], placedLocal=currentProps[room]??{};
    verify(Array.isArray(antique)&&antique.length<=15&&antique.every(prop)&&dict(placedLocal),'invalid saved props');
    antique.forEach((i,index)=>{if(!owned(placed,key(room,i)))placed[key(room,i)]={kind:'legacy',left:slots[index],bottom:index%2?31:24};unlocked.add(key(room,i));});
    for(const [p,v] of Object.entries(placedLocal)){
      const i=Number(p);verify(String(i)===p&&prop(i)&&(v===null||coords(v)), 'invalid prop position');
      placed[key(room,i)]=v===null?null:{kind:'placed',xy:pos(v)};
      if(v!==null)unlocked.add(key(room,i));
    }
    for(const [i,n] of standards.entries())if(lo.includes(i)||(!special(i)&&n<=baseline))unlocked.add(key(room,i));
  }
  for(const [index,rec] of (mark?.claims??[]).entries()){
    verify(Array.isArray(rec)&&rec.length===2&&roomSet.has(rec[0])&&prop(rec[1])&&!special(rec[1])&&standards[rec[1]]>baseline,`invalid choice record ${index+1}`);
    claims.add(key(...rec));unlocked.add(key(...rec));
  }
  const hits=Math.max(0,Math.floor((done-baseline-5)/12)+1), consumed=claims.size;
  const progress={done,baseline,consumed,available:Math.max(0,hits-consumed),remainingToNext:Math.max(0,baseline+5+12*Math.max(hits,consumed)-done)};
  return {device:e.device,original:pickSnapshot(e),placed,out:[...new Set(outside)].sort((a,b)=>a-b),unlocked:[...unlocked].sort(),claims:[...claims].sort(),progress};
}

export function previewMigration(tablet,phone) {
  const a=normalizeExport(tablet),b=normalizeExport(phone);
  verify(a.device==='tablet'&&b.device==='phone','both correctly labeled backups required');
  const positions={}, differences=[], importFromPhone=[];
  for(const k of new Set([...Object.keys(a.placed),...Object.keys(b.placed)])){
    const hasA=owned(a.placed,k),hasB=owned(b.placed,k),A=a.placed[k],B=b.placed[k];
    if(hasA&&hasB&&JSON.stringify(A)!==JSON.stringify(B)){
      const ambiguous=(A===null)!==(B===null);
      differences.push({item:k,type:ambiguous?'placement-vs-removal':'different-position',tablet:A,phone:B,requiresReview:ambiguous});
    }
    if(hasA)positions[k]=A;
    else {positions[k]=B;if(B!==null)importFromPhone.push(k);}
  }
  const newerPhone=b.progress.available>a.progress.available||b.progress.remainingToNext<a.progress.remainingToNext;
  const disputes=differences.filter(x=>x.requiresReview).length;
  return {
    state:'preview-only',backups:{tablet:a.original,phone:b.original},
    data:{positions,out:a.out,unlocked:[...new Set([...a.unlocked,...b.unlocked])].sort(),claims:[...new Set([...a.claims,...b.claims])].sort(),progress:{...a.progress}},
    differences,importFromPhone,
    phoneOnlyOutside:b.out.filter(i=>!a.out.includes(i)),
    progressReview:newerPhone?{tablet:a.progress,phone:b.progress}:null,
    readyForApproval:!newerPhone&&disputes===0
  };
}
