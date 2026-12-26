/* Device-local village layout. Never writes captures, points, or unlock counters. */
(() => {
  'use strict';
  const KEY = 'family-dashboard:playroom-layout-v1';
  const slots = [8,22,36,50,64,78,15,43,70,88,29,57,4,92,82];
  const bounded = (n,lo=0,hi=1) => Math.max(lo, Math.min(hi, n));
  const idOK = v => Number.isSafeInteger(v) && v>0 && v<=100000;
  const propOK = i => Number.isInteger(i) && i>=0 && i<15;
  const posOK = v => Array.isArray(v) && v.length===2 && v.every(Number.isFinite);
  const cleanPos = v => [bounded(v[0]), bounded(v[1])];
  const normalize = raw => {
    const props = Object.create(null);
    for (const [room,record] of Object.entries(raw?.props || {})) {
      if (!/^[a-z]{2,16}$/.test(room) || !record || typeof record!=='object') continue;
      const p=Object.create(null);
      for (const [k,v] of Object.entries(record)) if (propOK(+k) && String(+k)===k && (v===null || posOK(v))) p[k]=v===null?null:cleanPos(v);
      props[room]=p;
    }
    return {out:[...new Set(Array.isArray(raw?.out)?raw.out.filter(idOK):[])],props};
  };
  let state;
  try { state=normalize(JSON.parse(localStorage.getItem(KEY)||'{}')); } catch (_) { state=normalize(null); }
  const out=new Set(state.out);
  const save=()=>{try { localStorage.setItem(KEY,JSON.stringify({out:[...out],props:state.props})); window.dispatchEvent(new Event('family-playroom-local-change')); return true; } catch (_) {return false;}};
  const entries=(room,legacy)=>{
    const stored=state.props[room]||{};
    const existing=new Map();
    (legacy||[]).forEach((id,index)=>{if(propOK(id)&&!existing.has(id)) existing.set(id,{id,legacy:true,left:slots[index%15],bottom:index%2?31:24});});
    for (const [k,v] of Object.entries(stored)) {
      const id=+k;
      if (v===null) existing.delete(id);
      else existing.set(id,{id,position:v});
    }
    return existing;
  };
  const writeProp=(room,id,pos)=>{
    if (!propOK(id) || (pos!==null&&!posOK(pos))) return false;
    (state.props[room] ||= Object.create(null))[id]=pos===null?null:cleanPos(pos);
    return save();
  };
  let current=null, selected=null, tab='props', drag=null, bound=false, suppressTill=0, search='', statusTimer=0;
  const $=s=>document.querySelector(s);
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
  const button=(txt,cls='')=>{const b=el('button',cls,txt);b.type='button';return b;};
  let picking=false,pickRoom=null,pickProp=null,unlockSignature="";
  let savedSignature='', propSignature='', ballSignature='';
  function announce(text) {
    clearTimeout(statusTimer);
    const note=$('#prlStatus'); if(note)note.textContent=text;
    statusTimer=setTimeout(()=>{const n=$('#prlStatus');if(n)n.textContent='';},2200);
  }
  function afterSave(ok,text) { announce(ok?text:text+' 이 기기에 저장할 수 없어요.'); }
  function sprite(i, small, sheet=current.sheet) {
    const icon=el('span','dc-sp'+(small?' dc-spm':'')); icon.setAttribute('aria-hidden','true');
    icon.style.backgroundImage=`url(${sheet})`;icon.style.backgroundPosition=`${i%5*25}% ${Math.floor(i/5)*50}%`;icon.style.backgroundSize='500% 300%';return icon;
  }
  function positioned(node,pos) {
    node.classList.remove('prl-legacy');node.style.removeProperty('bottom');
    node.style.setProperty('--px',pos[0]);node.style.setProperty('--py',pos[1]);
    node.style.removeProperty('left');
  }
  function selectedProp(i) { return current && (current.unlocked(i)||entries(current.key,current.legacy).has(i)); }
  function paintRoom() {
    if (!current) return;
    const map=entries(current.key,current.legacy), panel=$('#tabPlayPanel'), layers=$('#tabPlayProps'), yard=$('#tabPlayYard');
    paintUnlock();
    const editing=selected!==null && tab==='props'&&!picking;
    panel.classList.toggle('prl-editing',editing);layers.classList.toggle('prl-placeable',tab==='props'&&!picking);
    $('#prlPropsTab').setAttribute('aria-pressed',String(tab==='props'));$('#prlBallsTab').setAttribute('aria-pressed',String(tab==='balls'));
    $('#prlPropsPane').hidden=tab!=='props';$('#prlBallsPane').hidden=tab!=='balls';
    $('#prlEditBar').hidden=!editing;
    $('#prlRemove').hidden=!editing||!map.has(selected);
    $('#prlPlaceHint').textContent=editing?`${current.props[selected]}: 놓을 곳을 눌러요`:' ';
    $('#prlPlaceArea').tabIndex=editing?0:-1;
    $('#prlPlaceArea').disabled=!editing;
    yard.querySelectorAll('.dp-mon').forEach(mon=>mon.tabIndex=editing?-1:0);
    const signature=JSON.stringify([current.key,tab,selected,picking,[...map.values()]]);
    if(signature!==savedSignature&&!drag) {
      savedSignature=signature;
      const nodes=[...map.values()].map(v=>{
        const n=button('',`dc-prop prl-prop${v.id===selected?' prl-selected':''}`);n.dataset.prlProp=v.id;
        n.setAttribute('aria-label',`${current.props[v.id]} 옮기기`);n.title=current.props[v.id];n.tabIndex=tab==='props'&&!picking?0:-1;
        n.append(sprite(v.id,false));
        if (v.legacy) {n.classList.add('prl-legacy');n.style.left=v.left+'%';n.style.bottom=v.bottom+'%';}
        else positioned(n,v.position);
        return n;
      });
      const id=document.activeElement?.dataset.prlProp;
      layers.replaceChildren(...nodes);
      if(id!==undefined) layers.querySelector(`[data-prl-prop="${id}"]`)?.focus({preventScroll:true});
    }
    paintProps(map);
    paintBalls();
  }
  function paintUnlock() {
    if(tab!=='props')return;
    const box=$('#prlUnlock'), normal=$('#prlPlacement'), d=current.choice?.();
    if(!d){box.hidden=true;normal.hidden=false;return;}
    if(!d.available){picking=false;pickRoom=pickProp=null;}
    const r=picking?d.room(pickRoom):null;
    box.hidden=false;normal.hidden=!!r;
    const sig=JSON.stringify([d.available,d.remaining,d.nextIn,picking,pickRoom,pickProp,r?.items]);
    if(sig===unlockSignature)return;
    unlockSignature=sig;
    const old=document.activeElement, marker=old?.dataset, slot=old?.id;
    const badge=el('div',`pru-banner${d.available?' pru-ready':''}`);
    const title=!d.remaining?'일반 소품을 모두 열었어요':d.available?`새 소품 ${d.available}개를 고를 수 있어요`:`미션 ${d.nextIn}회 더 완료하면 소품 1개를 골라요`;
    badge.append(el('b','',title));
    if(d.available){badge.append(el('p','','미션카드와 포인트는 줄지 않아요.'));if(!r){const open=button('소품 고르기','pru-primary');open.id='pruStart';badge.append(open);}}
    box.replaceChildren(badge);
    if(!r)return;
    const nav=el('div','pru-villages'), label=el('label','','고를 마을'), list=el('select');
    label.htmlFor='pruRoom';list.id='pruRoom';
    for(const g of d.rooms){const o=el('option','',g.name);o.value=g.key;list.append(o);}
    list.value=pickRoom;
    const back=button('돌아가기');back.id='pruBack';nav.append(label,list,back);box.append(nav);
    const grid=el('div','pru-grid');
    const order=r.props.map((name,i)=>[i,name]).sort(([a],[b])=>Number(r.items[b].eligible)-Number(r.items[a].eligible));
    for(const [i,name] of order){
      const item=r.items[i], b=button('',`pru-tile${item.open?' pru-owned':''}${i===pickProp?' pru-active':''}`);
      b.disabled=!item.eligible;b.dataset.pruProp=i;b.setAttribute('aria-pressed',String(i===pickProp));
      const words=el('span');words.append(el('b','',name),el('small','',item.open?'이미 열렸어요':item.eligible?(i===pickProp?'선택했어요':'고를 수 있어요'):`특별 조건 · ${item.reason}`));
      b.append(sprite(i,true,r.sheet),words);grid.append(b);
    }
    const footer=el('div','pru-footer'), confirm=button('이 소품 열기','pru-primary');
    confirm.id='pruConfirm';confirm.disabled=pickProp===null||!r.items[pickProp]?.eligible;
    footer.append(el('b','',confirm.disabled?'소품을 골라요':`${r.name} · ${r.props[pickProp]}`),confirm);
    box.append(grid,el('p','pru-legend','지금 고르지 않은 소품도 다음에 고를 수 있어요.'),footer);
    if(slot==='pruRoom'||slot==='pruBack'||slot==='pruConfirm')$('#'+slot)?.focus({preventScroll:true});
    else if(marker?.pruProp!==undefined)box.querySelector(`[data-pru-prop="${marker.pruProp}"]`)?.focus({preventScroll:true});
  }
  function closePicking(){picking=false;pickRoom=pickProp=null;unlockSignature='';}
  function paintProps(map) {
    if(tab!=='props'||picking) return;
    const drawer=$('#tabPlayPrs');
    const lock=current.props.map((_,i)=>!current.unlocked(i)&&!map.has(i));
    const sig=JSON.stringify([current.key,current.props,selected,lock,[...map.keys()]]);
    if(sig===propSignature) return;
    propSignature=sig;
    const focus=document.activeElement?.dataset.prlPick;
    drawer.replaceChildren(...current.props.map((name,i)=>{
      const locked=lock[i], bonus=i===11||i===13;
      const b=button('',`dc-cell dc-pcell prl-pick${selected===i?' prl-current':''}${locked?' lock':''}${bonus?' prl-special':''}`);
      b.dataset.prlPick=i; b.setAttribute('aria-pressed',String(i===selected));
      const text=el('span','prl-pick-name');
      text.append(el('b','',(bonus?'★ ':'')+name),el('small','',locked?(current.choice&&i!==11&&i!==13?"아직 잠겼어요":`잠김 · ${current.reason(i)}`):i===selected?'배치 중':map.has(i)?'놓여 있어요':'놓기'));
      b.append(sprite(i,true),text);return b;
    }));
    if (focus!==undefined) drawer.querySelector(`[data-prl-pick="${focus}"]`)?.focus({preventScroll:true});
  }
  function paintBalls() {
    const roster=current.roster, active=roster.filter(m=>out.has(m.id)).length;
    const count=$('#prlCounts');count.textContent=`마당 ${active}마리 · 볼 ${roster.length-active}마리`;
    if(tab!=='balls') return;
    const box=$('#prlBallGrid'), searchBox=$('#prlSearch');
    searchBox.hidden=roster.length<13;
    const q=(searchBox.hidden?'':search).trim().toLowerCase();
    const sig=JSON.stringify([current.key,q,roster.map(m=>[m.id,m.name,out.has(m.id)])]);
    if(sig===ballSignature) return;
    ballSignature=sig;
    const focus=document.activeElement?.dataset.prlBall;
    const filtered=roster.filter(m=>!q||m.name.toLowerCase().includes(q)||String(m.id).includes(q));
    box.replaceChildren(...filtered.map(m=>{
      const active=out.has(m.id), card=el('div',`prl-ball-card${active?' prl-out':''}`), photo=el('div','prl-ball-picture');
      photo.innerHTML=current.photo(m); const name=el('strong','',m.name);
      const b=button(active?'볼에 넣기':'꺼내기','prl-ball-action');b.dataset.prlBall=m.id;
      b.setAttribute('aria-label',`${m.name} ${b.textContent}`);card.append(photo,name,b);return card;
    }));
    if(!filtered.length) box.append(el('p','prl-no-results',q?'찾는 친구가 없어요.':'이 마을 친구가 아직 없어요.'));
    if (focus!==undefined) box.querySelector(`[data-prl-ball="${focus}"]`)?.focus({preventScroll:true});
  }
  function select(i) { selected=i; paintRoom(); }
  const metrics=()=>$('#prlPlaceArea').getBoundingClientRect();
  function point(e,node) {
    const r=metrics(), size=node?.offsetWidth||bounded(innerWidth*.10,66,132), w=size/2;
    const edgeX=r.width?Math.min(.45,w/r.width):0;
    const edgeY=r.height?Math.min(.45,(node?.offsetHeight||size)/r.height):0;
    if(!r.width||!r.height) return null;
    return [bounded((e.clientX-r.left)/r.width,edgeX,1-edgeX),bounded((e.clientY-r.top)/r.height,edgeY,1)];
  }
  function completePlace(pos,id=selected) {
    if(!current||id===null||!pos||!selectedProp(id))return;
    const name=current.props[id];selected=null;
    afterSave(writeProp(current.key,id,pos),`${name}: 소품을 놓았어요.`);paintRoom();
    $(`#tabPlayProps [data-prl-prop="${id}"]`)?.focus({preventScroll:true});
  }
  function toggleBall(id) {
    const mon=current?.roster.find(m=>m.id===id);if(!mon)return;
    const active=out.has(id);if(active)out.delete(id);else out.add(id);
    const result=save(); current.refresh();
    afterSave(result,`${mon.name}${active?' 볼에 넣었어요.':' 마당에 나왔어요.'}`);
  }
  function connect() {
    const panel=$('#tabPlayPanel'),drawer=$('#prlDrawer'),layer=$('#tabPlayProps'),area=$('#prlPlaceArea');
    if(!panel||!drawer||!layer||!area) return;
    bound=true;
    drawer.addEventListener('click',e=>{
      const btn=e.target.closest('button');if(!btn||!current)return;
      if(btn.id==='prlPropsTab'||btn.id==='prlBallsTab'){tab=btn.id==='prlPropsTab'?'props':'balls';selected=null;closePicking();paintRoom();return;}
      if(btn.dataset.prlPick!==undefined){const i=+btn.dataset.prlPick;if(!selectedProp(i)){announce(`${current.reason(i)} 조건을 채우면 열려요.`);return;}select(i);return;}
      if(btn.dataset.prlBall!==undefined)toggleBall(+btn.dataset.prlBall);
    });
    $('#prlUnlock').addEventListener('click',e=>{
      const b=e.target.closest('button'); if(!b||!current||b.disabled)return;
      if(b.id==='pruStart'){selected=null;picking=true;pickRoom=current.key;pickProp=null;paintRoom();$('#pruRoom')?.focus({preventScroll:true});}
      else if(b.id==='pruBack'){closePicking();paintRoom();$('#pruStart')?.focus({preventScroll:true});}
      else if(b.dataset.pruProp!==undefined){pickProp=+b.dataset.pruProp;paintRoom();}
      else if(b.id==='pruConfirm'){
        const d=current.choice?.(), r=d?.room(pickRoom), name=r?.props[pickProp];
        if(!r||pickProp===null||!r.items[pickProp]?.eligible||!d.claim(pickRoom,pickProp)){announce('소품을 열지 못했어요. 다시 확인해 주세요.');return;}
        closePicking();paintRoom();announce(`${r.name} · ${name}을 열었어요!`);$('#prlPropsTab')?.focus({preventScroll:true});
      }
    });
    $('#prlUnlock').addEventListener('keydown',e=>{if(picking&&e.key==='Escape'){closePicking();paintRoom();$('#pruStart')?.focus({preventScroll:true});e.preventDefault();}});
    $('#prlUnlock').addEventListener('change',e=>{if(e.target.id==='pruRoom'){pickRoom=e.target.value;pickProp=null;paintRoom();}});
    $('#prlSearch').addEventListener('input',e=>{search=e.target.value;paintBalls();});
    $('#prlDone').addEventListener('click',()=>{const id=selected;select(null);$('#tabPlayPrs').querySelector(`[data-prl-pick="${id}"]`)?.focus({preventScroll:true});});
    $('#prlRemove').addEventListener('click',()=>{if(!current||selected===null)return;const i=selected;selected=null;afterSave(writeProp(current.key,i,null),`${current.props[i]}: 소품을 치웠어요.`);paintRoom();$('#tabPlayPrs').querySelector(`[data-prl-pick="${i}"]`)?.focus({preventScroll:true});});
    panel.addEventListener('click',e=>{
      if(!current||tab!=='props'||Date.now()<suppressTill||selected===null)return;
      const t=e.target, r=metrics();
      const within=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      if(t!==area&&(!(t===panel||t.id==='tabPlayGround')||e.detail===0||!within))return;
      const node=layer.querySelector(`[data-prl-prop="${selected}"]`);
      completePlace(e.detail===0?[.5,.72]:point(e,node));
    });
    panel.addEventListener('keydown',e=>{
      if(tab!=='props'||!current)return;
      if(picking&&e.key==='Escape'){closePicking();paintRoom();$('#pruStart')?.focus({preventScroll:true});e.preventDefault();return;}
      if(e.key==='Escape'&&selected!==null){const i=selected;select(null);$('#tabPlayPrs').querySelector(`[data-prl-pick="${i}"]`)?.focus({preventScroll:true});e.preventDefault();return;}
      const node=e.target.closest('[data-prl-prop]'); if(!node||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      const r=node.getBoundingClientRect(), gap=e.shiftKey?25:10;
      const xy=point({clientX:r.left+r.width/2+(e.key==='ArrowLeft'?-gap:e.key==='ArrowRight'?gap:0),clientY:r.bottom+(e.key==='ArrowUp'?-gap:e.key==='ArrowDown'?gap:0)},node);
      if(xy)completePlace(xy,+node.dataset.prlProp);e.preventDefault();
    });
    layer.addEventListener('pointerdown',e=>{
      const node=e.target.closest('[data-prl-prop]');if(!node||!current||tab!=='props'||picking||drag||(!e.isPrimary)||e.button!==0)return;
      const r=node.getBoundingClientRect();drag={node,id:+node.dataset.prlProp,pid:e.pointerId,x:e.clientX,y:e.clientY,dx:r.left+r.width/2-e.clientX,dy:r.bottom-e.clientY,moved:false};
      node.setPointerCapture(e.pointerId);
    });
    layer.addEventListener('pointermove',e=>{
      if(!drag||drag.pid!==e.pointerId)return;
      if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      const xy=point({clientX:e.clientX+drag.dx,clientY:e.clientY+drag.dy},drag.node);
      if(!xy)return;drag.moved=true;drag.pos=xy;drag.node.classList.add('prl-selected');positioned(drag.node,xy);
    });
    function finish(e,cancel) {
      if(!drag||drag.pid!==e.pointerId)return;
      const m=drag;drag=null;
      if(!m.moved)return;
      suppressTill=Date.now()+300;
      if(!cancel)completePlace(m.pos,m.id);else {savedSignature='';paintRoom();}
    }
    layer.addEventListener('pointerup',e=>finish(e,false));layer.addEventListener('pointercancel',e=>finish(e,true));
    layer.addEventListener('lostpointercapture',e=>finish(e,true));
    layer.addEventListener('click',e=>{const n=e.target.closest('[data-prl-prop]');if(n&&Date.now()>=suppressTill&&tab==='props'&&!picking)select(+n.dataset.prlProp);});
  }
  window.FamilyPlayroomLayout=Object.freeze({
    active:id=>out.has(id),
    placed:(key,id)=>posOK(state.props[key]?.[id]),
    exit(){current=null;selected=null;closePicking();search='';clearTimeout(statusTimer);if(bound){$('#prlSearch').value='';$('#prlStatus').textContent='';}savedSignature=propSignature=ballSignature='';},
    render(next){if(!bound)connect();if(!bound)return;if(current?.key!==next.key){closePicking();selected=null;search='';$('#prlSearch').value='';tab=next.roster.some(m=>out.has(m.id))?'props':'balls';}current=next;paintRoom();}
  });
})();
