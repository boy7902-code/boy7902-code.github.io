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

  /* ---------- 알 부화 연출 (2026-12-09, 그림 버전) ----------
     ① 알이 빛과 함께 돌 받침 위로 내려앉음 ② 톡톡 누르면 묵직하게 흔들림 ③ 금이 가며 안에서 금빛이 새어 나옴
     ④ 껍질이 위·아래로 갈라지며 금빛 폭발 + 빛줄기 + 떠오르는 빛 알갱이 ⑤ 포켓몬이 크게 떠오름 ⑥ 금색 별이 하나씩 채워짐.
     그림(hatch/*.webp)은 타입 배경(bg/*.webp)과 같은 판타지 콘셉트 아트 톤으로 새로 그렸습니다.
     별 = 배틀(battle/index.html)의 별 등급과 같은 규칙: 종족값 합계(HP+공격+방어+스피드)로 포켓몬마다 고정. */
  const STATS_SRC = 'battle/pokemon-stats.js?v=egg-20261209-1';
  const HATCH_ART = 'hatch/', HATCH_V = '?v=paint-20261209-1';
  const TAPS = 3, IDLE_MS = 2600;
  let statsPromise, audioCtx, hatchArtLoaded = false;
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
  function chime(freqs, gap, vol, type) {
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext; if (!Ctx) return;
      audioCtx = audioCtx || new Ctx(); if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + .02;
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = t0 + i * (gap || .09);
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(vol || .12, t + .02); g.gain.exponentialRampToValueAtTime(1e-4, t + .5);
        o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .52);
      });
    } catch (e) { /* 소리 없이 계속 */ }
  }
  function art(name, cls) {
    const img = node('img', cls); img.src = HATCH_ART + name + '.webp' + HATCH_V; img.alt = ''; img.decoding = 'async'; img.draggable = false;
    img.setAttribute('aria-hidden', 'true'); return img;
  }
  function preloadHatchArt() {
    if (hatchArtLoaded) return; hatchArtLoaded = true;
    ['stage', 'egg', 'crack1', 'crack2', 'crack3', 'shell-top', 'shell-bottom'].forEach(n => { const i = new Image(); i.src = HATCH_ART + n + '.webp' + HATCH_V; });
  }
  function motes(cls, count, seed) {
    // 떠다니는 빛 알갱이(금색·하늘색). 위치·속도는 고정 패턴이라 매번 같은 느낌으로 보입니다.
    const box = node('span', cls); box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const m = node('i'), k = (i * 7919 + seed * 104729) % 997;
      m.style.setProperty('--x', `${(k * 37) % 100}%`);
      m.style.setProperty('--y', `${18 + (k * 53) % 70}%`);
      m.style.setProperty('--s', `${2 + (k % 4)}px`);
      m.style.setProperty('--t', `${6 + (k % 7)}s`);
      m.style.setProperty('--d', `${-(k % 9)}s`);
      if (k % 4 === 0) m.className = 'cool';
      box.append(m);
    }
    return box;
  }
  function showHatch(data) {
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const name = data.to.name || '포켓몬';
    const stats = loadStats();
    preloadHatchArt();
    dialog = node('dialog', 'pe-dialog pe-hatch'); dialog.tabIndex = -1;
    dialog.setAttribute('aria-labelledby', 'pe-title');
    dialog.setAttribute('aria-describedby', 'pe-description');
    const current = dialog;
    const surface = node('div', 'pe-surface');
    const card = node('section', 'pe-stage-card ph-card');
    const scene = node('div', 'ph-scene');
    const backdrop = art('stage', 'ph-backdrop');
    const badge = node('span', 'pe-badge ph-badge', data.badge || '새 파트너의 첫 만남');
    const rays = node('span', 'ph-rays'); rays.setAttribute('aria-hidden', 'true');
    const aura = node('span', 'ph-aura'); aura.setAttribute('aria-hidden', 'true');
    const egg = node('button', 'ph-egg'); egg.type = 'button'; egg.setAttribute('aria-label', '알 톡톡 두드리기');
    const body = node('span', 'ph-body');
    const whole = art('egg', 'ph-shell ph-whole');
    const cracks = [1, 2, 3].map(i => art('crack' + i, 'ph-shell ph-crack ph-crack-' + i));
    const top = art('shell-top', 'ph-shell ph-half ph-top');
    const bottom = art('shell-bottom', 'ph-shell ph-half ph-bottom');
    body.append(bottom, top, whole, ...cracks); egg.append(body);
    const mon = picture(data.to, 'ph-mon'); if (data.to.shiny) mon.classList.add('pe-shiny');
    const monGlow = node('span', 'ph-mon-glow'); monGlow.setAttribute('aria-hidden', 'true');
    const burst = node('span', 'ph-burst'); burst.setAttribute('aria-hidden', 'true');
    const ambient = motes('ph-motes', 18, 1);
    const shade = node('span', 'ph-shade'); shade.setAttribute('aria-hidden', 'true');
    scene.append(backdrop, rays, aura, ambient, monGlow, egg, burst, mon, shade, badge);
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
      st.innerHTML = '<svg viewBox="0 0 48 46"><defs><linearGradient id="phStarG' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset=".45" stop-color="#f3c562"/><stop offset="1" stop-color="#b9802e"/></linearGradient></defs><path class="ph-star-bg" d="M24 3l6.2 13.4 14.6 1.7-10.8 10 2.9 14.4L24 35.3 11.1 42.5 14 28.1 3.2 18.1l14.6-1.7z"/><path class="ph-star-fill" fill="url(#phStarG' + i + ')" d="M24 3l6.2 13.4 14.6 1.7-10.8 10 2.9 14.4L24 35.3 11.1 42.5 14 28.1 3.2 18.1l14.6-1.7z"/></svg>';
      for (let k = 0; k < 6; k++) { const sp = node('i'); sp.style.setProperty('--k', String(k)); st.append(sp); }
      starEls.push(st); starRow.append(st);
    }
    const xpTxt = data.xp == null ? '' : `파트너 경험치 ${Math.max(0, Math.round(Number(data.xp) || 0))}P`;
    const description = node('p', 'pe-description ph-desc', xpTxt); description.id = 'pe-description';
    const actions = node('div', 'ph-actions');
    const info = node('button', 'pe-info', `${name} 정보 보기`); info.type = 'button';
    info.addEventListener('click', () => { const stage = data.to; close(); if (root.PokemonEncyclopedia) root.PokemonEncyclopedia.show(stage.id, {name: stage.name, art: ART + (stage.shiny ? 'shiny/' : '') + Number(stage.id) + '.png'}); });
    const button = node('button', 'pe-close', '계속하기'); button.type = 'button'; button.addEventListener('click', close);
    const skip = node('button', 'ph-skip', '바로 보기'); skip.type = 'button';
    actions.append(skip, info, button);
    const lower = node('div', 'ph-lower');
    const rule = node('span', 'ph-rule'); rule.setAttribute('aria-hidden', 'true');
    lower.append(rule, title, prompt, starRow, description, actions);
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
      body.style.setProperty('--wob', String(2.2 + taps * 1.3));
      body.classList.remove('ph-wobble'); void body.offsetWidth; body.classList.add('ph-wobble');
      cracks[taps - 1].classList.add('on');
      if (!auto) chime([196 + taps * 22, 392 + taps * 44], .03, .07, 'triangle');
      title.textContent = taps === 1 ? '어? 알이 움직였어요!' : taps === 2 ? '금이 가고 있어요!' : '빛이 새어 나와요!';
      if (taps >= TAPS) { clearTimeout(idle); egg.disabled = true; later(() => { if (alive()) set('glowing'); }, 620); later(split, 1650); }
      else armIdle();
    }
    egg.addEventListener('click', () => tap(false));
    scene.addEventListener('click', e => { if (!egg.contains(e.target)) tap(false); });
    function split() {
      if (!alive() || current.classList.contains('pe-revealed')) return;
      set('split'); current.classList.add('ph-split');
      chime([392, 523, 659, 784, 1046], .08, .09);
      scene.append(sparks());
      later(revealMon, 520);
    }
    function sparks() {
      // 껍질이 갈라질 때 튀어 오르는 빛 알갱이(색종이 대신 금빛 불꽃).
      const box = node('div', 'ph-sparks'); box.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 34; i++) {
        const a = -Math.PI / 2 + ((i * 2.399) % (Math.PI * 2)) * .62 - .62 * Math.PI, r = 70 + (i * 41) % 150;
        const s = node('i');
        s.style.setProperty('--dx', `${Math.round(Math.cos(a) * r)}px`);
        s.style.setProperty('--dy', `${Math.round(Math.sin(a) * r * .8 - 30)}px`);
        s.style.setProperty('--d', `${(i % 6) * .05}s`);
        s.style.setProperty('--z', String(.6 + (i % 5) * .2));
        if (i % 5 === 0) s.className = 'cool';
        box.append(s);
      }
      return box;
    }
    function revealMon() {
      if (!alive()) return;
      set('born'); current.classList.add('pe-revealed');
      title.textContent = `${name} 태어났어요!`;
      if (!current.contains(document.activeElement) || document.activeElement === egg) current.focus({preventScroll: true});
      later(fillStars, reduced ? 0 : 1500);
    }
    function fillStars() {
      if (!alive()) return;
      let done = false;
      const go = ok => {
        if (done || !alive()) return; done = true;
        if (!ok) { starRow.hidden = true; finish(); return; }
        const id = Number(data.to.id);
        const tier = root.FamilyPokemonTier ? root.FamilyPokemonTier.tierForTotal(id, bst(id)) : String(starCount(id));
        const rainbow = tier === 'rainbow', n = rainbow ? 1 : Number(tier);
        if (rainbow) {
          starEls.slice(1).forEach(star => { star.hidden = true; });
          const first = starEls[0], gradient = first.querySelector('linearGradient');
          gradient.replaceChildren(...['#d52169','#fb7c32','#ffc33d','#25b58f','#4281df','#824dbb'].map((color, i, colors) => {
            const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop.setAttribute('offset', String(i / (colors.length - 1)));
            stop.setAttribute('stop-color', color);
            return stop;
          }));
          gradient.setAttribute('x2', '1');
        }
        starRow.setAttribute('aria-label', rainbow ? '무지개 별' : `별 ${n}개`); starRow.dataset.count = String(n);
        description.textContent = (xpTxt ? xpTxt + ' · ' : '') + `전투력 ${bst(id)}`;
        set('stars');
        if (reduced) { starEls.slice(0, n).forEach(s => s.classList.add('on')); finish(); return; }
        starEls.slice(0, n).forEach((s, i) => later(() => { if (!alive()) return; s.classList.add('on', 'pop'); chime([784 * Math.pow(1.1225, i * 2)], .1, .08); if (i === n - 1) later(finish, 700); }, 500 + 430 * i));
      };
      stats.then(go);
      later(() => go(!!root.PokemonStats), 2500);
    }
    function finish() { if (!alive()) return; set('done'); later(close, 10000); }
    skip.addEventListener('click', () => {
      if (!alive()) return; clearTimers();
      for (let i = taps; i < TAPS; i++) { cracks[i].classList.add('on'); dots.children[i].classList.add('on'); }
      taps = TAPS; egg.disabled = true;
      current.classList.add('ph-instant', 'ph-split'); set('split');
      revealMon();
    });
    if (reduced) {
      current.classList.add('ph-instant', 'ph-split'); egg.disabled = true;
      cracks.forEach(g => g.classList.add('on')); revealMon();
      return;
    }
    set('arrive');
    later(() => { if (!alive()) return; set('ready'); armIdle(); }, 1700);
    later(() => { if (alive() && !current.classList.contains('ph-split')) split(); }, 20000);
  }
  root.PokemonEvolutionEffect = Object.freeze({show, close, mediaType, starCount});
})(window);
