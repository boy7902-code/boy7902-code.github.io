/* Presentation only. Called by the existing successful evolution path. */
(function (root) {
  'use strict';
  const ART = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
  let dialog, timers = [], previousFocus;
  const VIDEO = {노말:'normal',불꽃:'fire',물:'water',전기:'electric',풀:'grass',얼음:'ice',격투:'fighting',독:'poison',땅:'ground',비행:'flying',에스퍼:'psychic',벌레:'bug',바위:'rock',고스트:'ghost',드래곤:'dragon',악:'dark',강철:'steel',페어리:'fairy'};
  const AUDIO = {};
  function mediaType(data){
    if(data.hatch || data.from.egg || Number(data.from.id)===Number(data.to.id))return '';
    const info=root.PokemonEncyclopediaData?.species||{};
    const to=data.to.types||info[data.to.id]?.types||[];
    const from=data.from.types||info[data.from.id]?.types||[];
    return [...to,...from].find(t=>VIDEO[t])||'';
  }
  const later = (fn, delay) => { timers.push(setTimeout(fn, delay)); };
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function close() {
    clearTimers();
    if (dialog) { const v=dialog.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();} dialog.remove(); dialog = null; }
    if (previousFocus && previousFocus.isConnected) previousFocus.focus({preventScroll:true});
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag); if (cls) el.className = cls;
    if (text != null) el.textContent = text; return el;
  }
  function picture(stage, cls) {
    if(stage.egg){const egg=node('span','partner-egg '+cls);egg.setAttribute('role','img');egg.setAttribute('aria-label','새 파트너 알');return egg;}
    const img = node('img', cls); img.alt = stage.name || '포켓몬';
    img.src = ART + (stage.shiny ? 'shiny/' : '') + Number(stage.id) + '.png'; img.decoding = 'async';
    img.addEventListener('error', () => {
      img.hidden = true;
      const fallback = node('span', 'pe-fallback', '✦'); fallback.setAttribute('aria-hidden', 'true');
      img.after(fallback);
    }, {once:true});
    return img;
  }
  function show(data) {
    if (!data || !data.from || !data.to || !(Number(data.to.id) > 0)) return;
    close(); previousFocus = document.activeElement;
    if (data.hatch && data.from.egg) return showHatch(data);
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const type=mediaType(data), key=type?VIDEO[type]:'';
    // 진화 전용 배경 영상(evolution-*.js)이 있으면 그걸, 없으면 획득 배경 영상(catch-*.js)을 씁니다. 각 영상의 번쩍 타이밍에 맞춰 공개.
    const evoSrc=key&&root.TypeEvolutionMedia?root.TypeEvolutionMedia[key]:'', catchSrc=key&&root.TypeCatchMedia?root.TypeCatchMedia[key]:'';
    const src=evoSrc||catchSrc, have=!!src, cinematic=!!type&&!reduced&&have;
    const TIME=evoSrc?{sil:0.9,reveal:3.25,swap:true}:{sil:0.6,reveal:2.2,swap:false};
    if(type&&!reduced&&root.TypeMediaLazy){
      const L=root.TypeMediaLazy;
      if(!evoSrc&&(L.evolutionTypes||[]).includes(key))L.ensure(key).catch(()=>{});
      if(!have)L.ensureCatch(key).catch(()=>{});
    }
    dialog = node('dialog', 'pe-dialog');
    dialog.setAttribute('aria-labelledby', 'pe-title');
    dialog.setAttribute('aria-describedby', 'pe-description');
    const surface = node('div', 'pe-surface');
    const rays = node('div', 'pe-rays'); rays.setAttribute('aria-hidden', 'true');
    const card = node('section', 'pe-stage-card');
    const badge = node('span', 'pe-badge', data.hatch ? '새 파트너의 첫 만남' : data.final ? '파트너 성장 완료' : '진화의 순간');
    const title = node('h2', '', reduced ? `${data.to.name} ${data.hatch ? '부화했어요!' : data.final ? '완성!' : '진화 완료!'}` : `${data.from.name}, 빛이 모이고 있어요`); title.id = 'pe-title';
    const art = node('div', 'pe-art');
    const before = picture(data.from, 'pe-before');
    const after = picture(data.to, 'pe-after');
    if (data.to.shiny) after.classList.add('pe-shiny');
    art.append(before, after);
    const description = node('p', 'pe-description', `파트너 경험치 ${Math.max(0, Math.round(Number(data.xp) || 0))}P`); description.id = 'pe-description';
    const note = node('p', 'pe-note', data.final ? '완성한 파트너는 기존 도감에 남아요' : '함께 차곡차곡 자라고 있어요');
    const button = node('button', 'pe-close', '계속하기'); button.type = 'button'; button.addEventListener('click', close);
    const info=node('button','pe-info',`${data.to.name} 정보 보기`);info.type='button';
    info.addEventListener('click',()=>{const stage=data.to;close();if(root.PokemonEncyclopedia)root.PokemonEncyclopedia.show(stage.id,{name:stage.name,art:ART+(stage.shiny?'shiny/':'')+Number(stage.id)+'.png'});});
    card.append(badge, title, art, description, note, info, button);
    surface.append(rays, card); dialog.append(surface);
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    const current = dialog;
    let movie;
    if(cinematic){
      dialog.classList.add('pe-cinematic');if(type==='불꽃')dialog.classList.add('pe-fire');
      movie=node('video','pe-type-video');movie.src=src;movie.loop=true;movie.muted=true;movie.autoplay=true;movie.playsInline=true;movie.preload='auto';movie.setAttribute('aria-hidden','true');
      art.prepend(movie);
      const mute=node('button','pe-audio','소리 켜기');mute.type='button';mute.addEventListener('click',()=>{movie.muted=!movie.muted;mute.textContent=movie.muted?'소리 켜기':'소리 끄기';});
      const skip=node('button','pe-skip','건너뛰기');skip.type='button';skip.addEventListener('click',()=>{reveal();movie.pause();skip.hidden=true;});
      button.textContent='닫기';if(AUDIO[type])card.append(mute);card.append(skip);
      // 실루엣 연출: 영상 시간에 맞춰 (진화 전) 흰 실루엣 ↔ (진화 후) 흰 실루엣을 점점 빠르게 번갈아 보여 주고, 번쩍 순간에 공개.
      let lastAt=-1;
      const tick=()=>{
        if(dialog!==current||current.classList.contains('pe-revealed'))return;
        const at=movie.currentTime;
        if(at<lastAt-0.5||at>=TIME.reveal){reveal();return;}
        lastAt=at;
        current.classList.toggle('pe-charging',at>=TIME.reveal-0.85);
        const on=at>=TIME.sil;current.classList.toggle('pe-sil',on);
        if(on){
          const d=at-TIME.sil, span=TIME.reveal-TIME.sil;
          const ph=TIME.swap?Math.sin(2*Math.PI*(1.5*d+14*d*d*d/(3*span*span))):Math.sin(2*Math.PI*(1.2*d+2.2*d*d));
          current.classList.toggle(TIME.swap?'pe-sil-b':'pe-sil-warm',ph<=0);
        }
        requestAnimationFrame(tick);
      };
      movie.addEventListener('playing',()=>requestAnimationFrame(tick),{once:true});
      movie.addEventListener('ended',reveal,{once:true});movie.addEventListener('error',()=>{reveal();movie.hidden=true;},{once:true});
      movie.play().catch(()=>{reveal();movie.hidden=true;});
    }
    dialog.addEventListener('click', e => { if (e.target === current || e.target === surface) close(); });
    document.body.append(dialog); dialog.showModal(); button.focus();
    function reveal() {
      if (dialog !== current || dialog.classList.contains('pe-revealed')) return;
      dialog.classList.remove('pe-sil','pe-sil-b','pe-sil-warm','pe-charging');
      dialog.classList.add('pe-revealed');
      title.textContent = `${data.to.name} ${data.hatch ? '부화했어요!' : data.final ? '완성!' : '진화 완료!'}`;
      if (!reduced && !cinematic) {
        const confetti = node('div', 'pe-confetti'); confetti.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 24; i++) {
          const bit = node('i'); bit.style.setProperty('--x', `${(i * 43) % 100}%`);
          bit.style.setProperty('--delay', `${(i % 5) * .08}s`); bit.style.setProperty('--hue', String(i * 47)); confetti.append(bit);
        }
        surface.append(confetti);
      }
    }
    if (reduced) reveal(); else if(cinematic)later(reveal,7000);else later(reveal,1500);
    // Auto-return is bounded, with an always-available keyboard/touch exit.
    later(close, reduced ? 4500 : cinematic ? (type==='불꽃'?7000:12000) : 6000);
  }

  /* ---------- 알 부화 연출 (2026-12-09) ----------
     ① 알 도착 ② 탭하면 흔들림 ③ 금이 감 ④ 껍질이 갈라지며 포켓몬 등장 ⑤ 별이 하나씩 채워짐.
     알·둥지는 보드의 그린 알(EGG_SVG)처럼 부드러운 색 테두리 + 파스텔 무늬로 직접 그리고, 태어날 포켓몬의 타입 색으로 물들입니다.
     별 = 배틀(battle/index.html)의 별 등급과 같은 규칙: 종족값 합계(HP+공격+방어+스피드)로 포켓몬마다 고정. */
  const STATS_SRC = 'battle/pokemon-stats.js?v=egg-20261209-1';
  const TAPS = 3, IDLE_MS = 2600;
  // [껍질 바탕, 무늬1, 무늬2, 테두리, 빛]
  const PAL = {
    노말:['#fdf6e9','#f2c98f','#eeb2a4','#c9a477','#ffd978'], 불꽃:['#fff2e8','#ffaf86','#ffd47c','#e08f68','#ffab55'],
    물:['#eef6ff','#8fc6f3','#a9e2f1','#6f9fd6','#6fd0ff'], 전기:['#fffbe2','#ffdf6e','#ffc46a','#d4aa45','#ffe640'],
    풀:['#f1fbea','#a6db8c','#d6eea0','#77b366','#aef06c'], 얼음:['#f0fbff','#a3e2f0','#cdeffa','#7cb7cb','#9eeeff'],
    격투:['#fff0ea','#f2a48d','#f6cf9e','#c57e6b','#ff9a70'], 독:['#f8f0ff','#c8a0ec','#e6bcf1','#9a76c6','#cf92ff'],
    땅:['#fbf3e6','#e1bc84','#cca37a','#ae895b','#ffcd80'], 비행:['#f2f6ff','#b4c6f5','#d8e4ff','#899dd6','#b8ccff'],
    에스퍼:['#fff0f6','#f5a6c7','#f8cde0','#d280a5','#ff92c6'], 벌레:['#f6fbe5','#c4de7a','#e7ef9d','#96b157','#d4f070'],
    바위:['#f8f3ea','#d5c092','#bfae8a','#9f8c65','#ffd47e'], 고스트:['#f4f0ff','#b4a4e6','#d3c8f4','#8876c4','#bc9cff'],
    드래곤:['#f0f2ff','#9ea8f0','#c3b4f5','#7a80cf','#9fb0ff'], 악:['#f5f0f0','#ab979c','#cdb9b1','#7c6a6f','#ffc08e'],
    강철:['#f2f6f9','#b6cad6','#d8e3ea','#8ca1b0','#bfe8ff'], 페어리:['#fff1f8','#f6b3d5','#fbd4e8','#d68ab0','#ffaad8']
  };
  // 금·갈라짐 선 (알 그림 200×250 좌표). 마지막 단계의 지그재그가 껍질이 갈라지는 선과 같습니다.
  const ZIG = [[0,138],[22,122],[44,142],[66,118],[88,140],[110,116],[132,140],[154,118],[176,138],[200,124]];
  const CRACKS = [
    ['M110 116L132 140L154 118', 'M120 70L114 88L122 100L110 116'],
    ['M66 118L88 140L110 116', 'M154 118L176 138', 'M88 140L84 162', 'M66 118L60 98'],
    ['M0 138L22 122L44 142L66 118', 'M176 138L200 124', 'M44 142L48 166', 'M154 118L162 96L156 84']
  ];
  const EGG_PATH = 'M100 6C150 6 190 92 190 150C190 210 152 244 100 244C48 244 10 210 10 150C10 92 50 6 100 6Z';
  let statsPromise, audioCtx, hatchSeq = 0;
  function bst(id) {
    const b = root.PokemonStats && root.PokemonStats[id];
    const s = b && b.length === 4 ? b : [60, 60, 60, 60];
    return s[0] + s[1] + s[2] + s[3];
  }
  function starCount(id) { const t = bst(id); return t >= 400 ? 5 : t >= 360 ? 4 : t >= 320 ? 3 : t >= 241 ? 2 : 1; }
  function loadStats() {
    if (root.PokemonStats) return Promise.resolve(true);
    if (!statsPromise) statsPromise = new Promise(resolve => {
      const sc = document.createElement('script'); sc.src = STATS_SRC; sc.async = true;
      sc.onload = () => resolve(!!root.PokemonStats);
      sc.onerror = () => { statsPromise = null; resolve(false); };
      document.head.append(sc);
    });
    return statsPromise;
  }
  function chime(freqs, gap, vol) {
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext; if (!Ctx) return;
      audioCtx = audioCtx || new Ctx(); if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + .02;
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = t0 + i * (gap || .09);
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(vol || .12, t + .02); g.gain.exponentialRampToValueAtTime(1e-4, t + .34);
        o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .36);
      });
    } catch (e) { /* 소리 없이 계속 */ }
  }
  function typeOf(stage) {
    const info = root.PokemonEncyclopediaData?.species?.[stage.id];
    return (stage.types || info?.types || []).find(t => PAL[t]) || '노말';
  }
  function pts(list) { return list.map(p => p.join(' ')).join(' '); }
  function eggSvg(uid, c, half) {
    const zigRev = ZIG.slice().reverse().map(([x, y]) => [x, y + 2]);
    const clip = half === 'top' ? `0 -10 200 -10 ${pts(zigRev)}` : `${pts(ZIG)} 210 260 -10 260`;
    return `<svg class="ph-half-svg" viewBox="0 0 200 250" aria-hidden="true"><defs>
<clipPath id="${uid}-${half}"><polygon points="${clip}"/></clipPath>
<radialGradient id="${uid}-g" cx="38%" cy="32%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>
<clipPath id="${uid}-${half}-in"><path d="${EGG_PATH}"/></clipPath></defs>
<g clip-path="url(#${uid}-${half})">
<path d="${EGG_PATH}" fill="url(#${uid}-g)"/>
<g clip-path="url(#${uid}-${half}-in)" opacity=".92">
<path d="M-4 186C30 172 56 196 100 182C144 168 170 194 204 180L204 260L-4 260Z" fill="${c[1]}" opacity=".5"/>
<ellipse cx="62" cy="84" rx="17" ry="21" fill="${c[1]}"/><ellipse cx="138" cy="66" rx="10" ry="12" fill="${c[2]}"/>
<ellipse cx="146" cy="168" rx="20" ry="16" fill="${c[1]}"/><ellipse cx="54" cy="176" rx="9" ry="10" fill="${c[2]}"/>
<circle cx="104" cy="44" r="5" fill="${c[1]}"/><circle cx="96" cy="208" r="6" fill="${c[2]}"/><circle cx="168" cy="112" r="5" fill="${c[2]}"/><circle cx="30" cy="126" r="4" fill="${c[1]}"/>
<path d="M-4 222C40 238 160 238 204 222L204 260L-4 260Z" fill="${c[3]}" opacity=".18"/></g>
<ellipse cx="66" cy="54" rx="14" ry="25" transform="rotate(-22 66 54)" fill="#fff" opacity=".7"/>
<path d="${EGG_PATH}" fill="none" stroke="${c[3]}" stroke-width="6" stroke-linejoin="round"/></g></svg>`;
  }
  function nestSvg(part) {
    // 둥지 앞/뒤를 나눠 그려서 알이 둥지 안에 앉아 보이게 합니다.
    if (part === 'back') return `<svg viewBox="0 0 300 110" aria-hidden="true"><ellipse cx="150" cy="52" rx="138" ry="40" fill="#b98d5f"/><ellipse cx="150" cy="50" rx="118" ry="28" fill="#7f5d3d" opacity=".55"/>
<path d="M30 46C80 30 220 30 270 46" fill="none" stroke="#d8b383" stroke-width="5" stroke-linecap="round"/><path d="M44 38C100 24 200 24 256 38" fill="none" stroke="#c49a69" stroke-width="4" stroke-linecap="round"/></svg>`;
    return `<svg viewBox="0 0 300 110" aria-hidden="true">
<path d="M6 52C10 96 290 96 294 52C270 82 30 82 6 52Z" fill="#c99b68" stroke="#9c7347" stroke-width="4" stroke-linejoin="round"/>
<path d="M14 58C70 92 230 92 286 58" fill="none" stroke="#e6c491" stroke-width="5" stroke-linecap="round"/>
<path d="M24 70C80 98 220 98 276 70" fill="none" stroke="#b08156" stroke-width="4" stroke-linecap="round"/>
<path d="M40 60L70 84M96 72L120 92M180 92L206 70M236 84L262 62M140 94L158 74" stroke="#a87b4f" stroke-width="3.5" stroke-linecap="round"/>
<path d="M18 50C6 40 4 30 14 22C22 32 24 42 18 50Z" fill="#a9d68e" stroke="#7aad66" stroke-width="2.5"/>
<path d="M284 52C298 44 302 32 294 24C284 32 280 42 284 52Z" fill="#a9d68e" stroke="#7aad66" stroke-width="2.5"/>
<circle cx="64" cy="66" r="6" fill="#f6b8c8" stroke="#d98fa5" stroke-width="2"/><circle cx="232" cy="70" r="5" fill="#fff1a8" stroke="#dcc46a" stroke-width="2"/></svg>`;
  }
  function svgEl(tag, attrs) { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; }
  function showHatch(data) {
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const name = data.to.name || '포켓몬';
    const type = typeOf(data.to), c = PAL[type];
    const uid = 'phx' + (++hatchSeq);
    const stats = loadStats();
    dialog = node('dialog', 'pe-dialog pe-hatch'); dialog.tabIndex = -1;
    dialog.setAttribute('aria-labelledby', 'pe-title');
    dialog.setAttribute('aria-describedby', 'pe-description');
    ['--ph-base', '--ph-spot', '--ph-spot2', '--ph-line', '--ph-glow'].forEach((k, i) => dialog.style.setProperty(k, c[i]));
    const current = dialog;
    const surface = node('div', 'pe-surface');
    const card = node('section', 'pe-stage-card ph-card');
    const scene = node('div', 'ph-scene');
    const badge = node('span', 'pe-badge ph-badge', '새 파트너의 첫 만남');
    const bokeh = node('span', 'ph-bokeh'); bokeh.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 9; i++) { const d = node('i'); d.style.setProperty('--i', String(i)); bokeh.append(d); }
    const rays = node('span', 'ph-rays'); rays.setAttribute('aria-hidden', 'true');
    const aura = node('span', 'ph-aura'); aura.setAttribute('aria-hidden', 'true');
    const nestBack = node('span', 'ph-nest ph-nest-back'); nestBack.innerHTML = nestSvg('back');
    const nestFront = node('span', 'ph-nest ph-nest-front'); nestFront.innerHTML = nestSvg('front');
    const egg = node('button', 'ph-egg'); egg.type = 'button'; egg.setAttribute('aria-label', '알 톡톡 두드리기');
    const body = node('span', 'ph-body');
    const top = node('span', 'ph-half ph-top'); top.innerHTML = eggSvg(uid, c, 'top');
    const bottom = node('span', 'ph-half ph-bottom'); bottom.innerHTML = eggSvg(uid, c, 'bottom');
    const svg = svgEl('svg', {class: 'ph-cracks', viewBox: '0 0 200 250', 'aria-hidden': 'true'});
    const crackGroups = CRACKS.map((paths, i) => {
      const g = svgEl('g', {class: 'ph-crack ph-crack-' + (i + 1)});
      paths.forEach(d => { g.append(svgEl('path', {d, class: 'ph-crack-glow', pathLength: '1'}), svgEl('path', {d, class: 'ph-crack-core', pathLength: '1'}), svgEl('path', {d, class: 'ph-crack-line', pathLength: '1'})); });
      svg.append(g); return g;
    });
    body.append(bottom, top, svg); egg.append(body);
    const mon = picture(data.to, 'ph-mon'); if (data.to.shiny) mon.classList.add('pe-shiny');
    const burst = node('span', 'ph-burst'); burst.setAttribute('aria-hidden', 'true');
    const ring = node('span', 'ph-ring'); ring.setAttribute('aria-hidden', 'true');
    scene.append(bokeh, rays, aura, nestBack, egg, burst, ring, mon, nestFront, badge);
    const title = node('h2', 'ph-title', '새 파트너 알이 도착했어요!'); title.id = 'pe-title'; title.setAttribute('aria-live', 'polite');
    const prompt = node('p', 'ph-prompt');
    const promptText = node('span', 'ph-prompt-text', '톡톡 눌러 봐!');
    const dots = node('span', 'ph-dots'); dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < TAPS; i++) dots.append(node('i'));
    prompt.append(promptText, dots);
    const starRow = node('div', 'ph-stars'); starRow.setAttribute('role', 'img'); starRow.setAttribute('aria-label', '별 등급');
    const starEls = [];
    for (let i = 0; i < 5; i++) {
      const st = node('span', 'ph-star'); st.setAttribute('aria-hidden', 'true');
      st.innerHTML = '<svg viewBox="0 0 48 46"><path d="M24 3l6.2 13.4 14.6 1.7-10.8 10 2.9 14.4L24 35.3 11.1 42.5 14 28.1 3.2 18.1l14.6-1.7z"/></svg>';
      for (let k = 0; k < 6; k++) { const sp = node('i'); sp.style.setProperty('--k', String(k)); st.append(sp); }
      starEls.push(st); starRow.append(st);
    }
    const description = node('p', 'pe-description ph-desc', `파트너 경험치 ${Math.max(0, Math.round(Number(data.xp) || 0))}P`); description.id = 'pe-description';
    const actions = node('div', 'ph-actions');
    const info = node('button', 'pe-info', `${name} 정보 보기`); info.type = 'button';
    info.addEventListener('click', () => { const stage = data.to; close(); if (root.PokemonEncyclopedia) root.PokemonEncyclopedia.show(stage.id, {name: stage.name, art: ART + (stage.shiny ? 'shiny/' : '') + Number(stage.id) + '.png'}); });
    const button = node('button', 'pe-close', '계속하기'); button.type = 'button'; button.addEventListener('click', close);
    const skip = node('button', 'ph-skip', '바로 보기'); skip.type = 'button';
    actions.append(skip, info, button);
    const lower = node('div', 'ph-lower');
    lower.append(title, prompt, starRow, description, actions);
    card.append(scene, lower);
    surface.append(card); dialog.append(surface);
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.addEventListener('click', e => { if (e.target === current) close(); });
    document.body.append(dialog); dialog.showModal(); dialog.focus({preventScroll: true});
    const alive = () => dialog === current;
    let taps = 0, stage = 'arrive', idle = null;
    const set = s => { stage = s; current.dataset.stage = s; };
    function armIdle() { clearTimeout(idle); idle = setTimeout(() => { if (alive()) tap(true); }, IDLE_MS); timers.push(idle); }
    function tap(auto) {
      if (!alive() || (stage !== 'ready' && stage !== 'tapping')) return;
      if (stage === 'ready') set('tapping');
      taps++;
      current.dataset.taps = String(taps);
      dots.children[taps - 1].classList.add('on');
      body.classList.remove('ph-squash'); void body.offsetWidth; body.classList.add('ph-squash');
      body.style.setProperty('--wob', String(5 + taps * 3));
      crackGroups[taps - 1].classList.add('on');
      if (!auto) chime([523 + taps * 110], .1, .08);
      title.textContent = taps === 1 ? '어? 알이 움직였어요!' : taps === 2 ? '금이 가고 있어요!' : '빛이 새어 나와요!';
      if (taps >= TAPS) { clearTimeout(idle); set('glowing'); egg.disabled = true; later(split, 1000); }
      else armIdle();
    }
    egg.addEventListener('click', () => tap(false));
    scene.addEventListener('click', e => { if (!egg.contains(e.target)) tap(false); });
    function split() {
      if (!alive() || current.classList.contains('pe-revealed')) return;
      set('split'); current.classList.add('ph-split');
      chime([659, 784, 988, 1318], .07, .1);
      const confetti = node('div', 'ph-confetti'); confetti.setAttribute('aria-hidden', 'true');
      const cols = [c[1], c[2], c[4], '#ffd4e2', '#fff1a6', '#c8f0d8', '#d8ccff'];
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2 + (i % 3) * .21, r = 120 + (i * 37) % 110;
        const bit = node('i'); bit.style.setProperty('--dx', `${Math.round(Math.cos(a) * r)}px`); bit.style.setProperty('--dy', `${Math.round(Math.sin(a) * r * .75 - 40)}px`);
        bit.style.setProperty('--c', cols[i % cols.length]); bit.style.setProperty('--d', `${(i % 5) * .04}s`); bit.style.setProperty('--r', `${(i * 47) % 360}deg`);
        bit.className = i % 3 === 0 ? 'leaf' : i % 3 === 1 ? 'spark' : '';
        confetti.append(bit);
      }
      scene.append(confetti);
      later(revealMon, 420);
    }
    function revealMon() {
      if (!alive()) return;
      set('born'); current.classList.add('pe-revealed');
      title.textContent = `${name} 태어났어요!`;
      if (!current.contains(document.activeElement) || document.activeElement === egg) current.focus({preventScroll: true});
      later(fillStars, reduced ? 0 : 1150);
    }
    function fillStars() {
      if (!alive()) return;
      let done = false;
      const go = ok => {
        if (done || !alive()) return; done = true;
        if (!ok) { starRow.hidden = true; finish(); return; }
        const id = Number(data.to.id), n = starCount(id);
        starRow.setAttribute('aria-label', `별 ${n}개`); starRow.dataset.count = String(n);
        description.textContent = `파트너 경험치 ${Math.max(0, Math.round(Number(data.xp) || 0))}P · 전투력 ${bst(id)}`;
        set('stars');
        if (reduced) { starEls.slice(0, n).forEach(s => s.classList.add('on')); finish(); return; }
        starEls.slice(0, n).forEach((s, i) => later(() => { if (!alive()) return; s.classList.add('on', 'pop'); chime([784 * Math.pow(1.1225, i * 2)], .1, .09); if (i === n - 1) later(finish, 600); }, 450 + 420 * i));
      };
      stats.then(go);
      later(() => go(!!root.PokemonStats), 2500);
    }
    function finish() { if (!alive()) return; set('done'); later(close, 10000); }
    skip.addEventListener('click', () => {
      if (!alive()) return; clearTimers();
      for (let i = taps; i < TAPS; i++) { crackGroups[i].classList.add('on'); dots.children[i].classList.add('on'); }
      taps = TAPS; egg.disabled = true;
      current.classList.add('ph-instant', 'ph-split'); set('split');
      revealMon();
    });
    if (reduced) {
      current.classList.add('ph-instant', 'ph-split'); egg.disabled = true;
      crackGroups.forEach(g => g.classList.add('on')); revealMon();
      return;
    }
    set('arrive');
    later(() => { if (!alive()) return; set('ready'); armIdle(); }, 1250);
    later(() => { if (alive() && !current.classList.contains('ph-split')) split(); }, 20000);
  }
  root.PokemonEvolutionEffect = Object.freeze({show, close, mediaType, starCount});
})(window);
