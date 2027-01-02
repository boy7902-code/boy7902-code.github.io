/* 합체 프로토타입 — 실제 화면 위에 강화/별/알파 표시를 덧그린다.
   주소에 ?proto=merge 가 있을 때만 동작한다(가족이 쓰는 화면은 그대로).
   데이터는 이미 저장된 caughtTimes(같은 종을 잡은 횟수)를 그대로 쓴다. */
(function () {
  var CORE = window.MergeCore;
  if (!CORE) return;
  var on = /[?&]proto=merge\b/.test(location.search) || localStorage.getItem('family-dashboard:mergeProto') === '1';
  if (!on) return;

  var DEMO = /[?&]demo=1\b/.test(location.search) ? { '25': 4, '26': 3, '1': 2, '4': 4, '7': 3, '133': 2, '92': 4, '459': 3 } : null;

  var MODE = (function () {
    var m = /[?&]badge=(step|pips)\b/.exec(location.search);
    return m ? m[1] : 'step';
  })();
  function badgeMarkup(level) {
    if (!level) return '';
    var maxed = level >= CORE.MAX_MERGE;
    if (MODE === 'pips') {
      var dots = '';
      for (var i = 0; i < Math.min(level, CORE.MAX_MERGE); i++) dots += '<i></i>';
      return '<span class="mp-badge mp-pips' + (maxed ? ' max' : '') + '">' + dots + (maxed ? '<b>★</b>' : '') + '</span>';
    }
    var label = maxed ? '3단계 ★' : level + '단계';
    return '<span class="mp-badge' + (maxed ? ' max' : '') + '">' + label + '</span>';
  }
  function times() {
    if (DEMO) return DEMO;
    try {
      var s = JSON.parse(localStorage.getItem('family-dashboard:v1') || '{}');
      var p = (s && s.pokemon) || {};
      return p.caughtTimes || {};
    } catch (e) { return {}; }
  }
  function badgeText(id) {
    var t = times()[String(id)];
    return badgeMarkup(CORE.mergeLevel(t));
  }
  var CSS = '.mp-badge{position:absolute;top:2px;right:2px;z-index:5;background:#2f7d3a;color:#fff;font-size:9px;font-weight:900;padding:1px 4px;border-radius:6px;line-height:1.25;box-shadow:0 1px 2px rgba(0,0,0,.25)}'
    + '.mp-badge.max{background:#c99a1e}'
    + '.mp-legend{position:fixed;right:10px;bottom:10px;z-index:9999;background:rgba(35,32,28,.86);color:#fff;font-size:11px;padding:6px 9px;border-radius:10px;max-width:210px;line-height:1.35}'
    + '.mp-badge-wrap{position:relative}'
    + '.mp-badge.mp-pips{display:inline-flex;gap:2px;align-items:center;background:#eaf4ee;border:1px solid #b9dcc6;padding:2px 4px}'
    + '.mp-badge.mp-pips i{width:5px;height:5px;border-radius:50%;background:#5fa87c;display:block}'
    + '.mp-badge.mp-pips.max{background:#fbf1d6;border-color:#e3c473}'
    + '.mp-badge.mp-pips.max i{background:#c99a1e}'
    + '.mp-badge.mp-pips b{font-size:9px;color:#c99a1e;line-height:1}'
 + '.msp-tag.mp-pips{line-height:0!important;padding:3px 5px!important;top:2px!important;right:2px!important;display:inline-flex!important}';
  function style() {
    if (document.getElementById('mp-style')) return;
    var el = document.createElement('style');
    el.id = 'mp-style';
    el.textContent = CSS;
    document.head.appendChild(el);
  }
  function decorate(root) {
    var scope = root || document;
    var cards = scope.querySelectorAll('[data-id],[data-dexid]');
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      var id = el.getAttribute('data-dexid') || el.getAttribute('data-id');
      if (!id || el.querySelector('.mp-badge')) continue;
      var txt = badgeText(id);
      if (!txt) continue;
      var host = el.querySelector('.dex-img-frame') || el;
      if (getComputedStyle(host).position === 'static') { host.classList.add('mp-badge-wrap'); host.style.position = 'relative'; }
      var wrap = document.createElement('span');
      wrap.innerHTML = txt;
      host.appendChild(wrap.firstElementChild);
    }
  }
  function legend() {
    if (document.querySelector('.mp-legend')) return;
    var d = document.createElement('div');
    d.className = 'mp-legend';
    d.textContent = '합체 프로토타입' + (DEMO ? ' (예시 데이터)' : '') + ' · 같은 종 재포획 = 강화 +5% (최대 3회) · 만렙이면 별/알파 +5% · 개체 최대 +20%';
    document.body.appendChild(d);
  }
  function start() {
    style();
    decorate(document);
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { decorate(document); }, 120);
    }).observe(document.body, { childList: true, subtree: true });
  }
  function loadStone() {
    if (document.querySelector('script[data-msp]')) return;
    var s = document.createElement('script');
    s.src = '/merge-stone-proto.js?v=20270102-3';
    s.setAttribute('data-msp', '1');
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(); loadStone(); });
  else { start(); loadStone(); }
})();
