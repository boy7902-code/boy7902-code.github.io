/* 합체의 돌 프로토타입 (실제 화면 위 오버레이)
   ?proto=merge 일 때만 동작. 흐름: 상점에서 사기 → 보관함에서 돌 누르기 → 내 포켓몬 선택 → 결과 팝업.
   저장은 이 브라우저의 프로토타입 전용 키만 쓴다(실제 상점/도감 데이터는 건드리지 않음). */
(function () {
  var CORE = window.MergeCore;
  if (!CORE) return;
  if (!/[?&]proto=merge\b/.test(location.search)) return;

  var PRICE = 20;                    /* 가격: 여기 숫자만 바꾸면 됨 */
  var WKEY = 'merge-proto:wallet';   /* {cards, stones, used:{id:count}} */

  function load() {
    try { var w = JSON.parse(localStorage.getItem(WKEY) || 'null'); if (w && typeof w === 'object') return w; } catch (e) {}
    return { cards: 40, stones: 0, used: {} };
  }
  function save(w) { try { localStorage.setItem(WKEY, JSON.stringify(w)); } catch (e) {} }
  var DEMO = /[?&]demo=1\b/.test(location.search) ? { '25': 4, '26': 3, '1': 2, '4': 4, '7': 3, '133': 2, '92': 4, '459': 3 } : null;
  function owned() {
    if (DEMO) {
      return Object.keys(DEMO).map(Number).sort(function (a, b) { return a - b; })
        .map(function (id) { return { id: id, merges: CORE.mergeLevel(DEMO[String(id)]) }; });
    }
    try {
      var s = JSON.parse(localStorage.getItem('family-dashboard:v1') || '{}');
      var p = (s && s.pokemon) || {};
      var caught = p.caught || {}, times = p.caughtTimes || {};
      return Object.keys(caught).map(Number).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; })
        .map(function (id) { return { id: id, merges: CORE.mergeLevel(times[String(id)]) }; });
    } catch (e) { return []; }
  }
  var MODE = (function () { var m = /[?&]badge=(step|pips|shield)\b/.exec(location.search); return m ? m[1] : 'step'; })();
  function markHTML(level, cls) {
    if (!level) return '';
    var maxed = level >= CORE.MAX_MERGE;
    if (MODE === 'shield') {
      var n2 = Math.min(level, 3);
      var p2 = { 1: ['#e2f2e6', '#7cba8c', '#2f7d3a'], 2: ['#e3edfa', '#7ba5d6', '#2d5f9e'], 3: ['#fbf0d4', '#d9b45a', '#9a7312'] }[n2];
      return '<span class="' + cls + ' mp-shield s' + n2 + '">'
        + '<svg viewBox="0 0 24 26" width="24" height="26" aria-hidden="true">'
        + '<path d="M12 1.6 22 5v9.4c0 5.6-4.2 8.9-10 11-5.8-2.1-10-5.4-10-11V5z" fill="' + p2[0] + '" stroke="' + p2[1] + '" stroke-width="1.8" stroke-linejoin="round"/>'
        + '<text x="12" y="16.6" text-anchor="middle" font-size="11.2" font-weight="900" fill="' + p2[2] + '">+' + n2 + '</text>'
        + '</svg></span>';
    }
    if (MODE === 'pips') {
      var dots = ''; for (var i = 0; i < Math.min(level, 3); i++) dots += '<i></i>';
      return '<span class="' + cls + ' mp-pips' + (maxed ? ' max' : '') + '">' + dots + (maxed ? '<b>★</b>' : '') + '</span>';
    }
    return '<span class="' + cls + (maxed ? ' max' : '') + '">' + (maxed ? '3단계 ★' : level + '단계') + '</span>';
  }
  function stepText(level) { return level >= 3 ? '3단계 ★' : level + '단계'; }
  function pctOf(level) { return Math.min(20, level * 5 + (level >= 3 ? 5 : 0)); }
  function labelOf(level) { var p = pctOf(level); if (!level) return ''; return '+' + p + '%' + (level >= 3 ? ' ★' : ''); }
  function shieldSvg(n, cls) {
    var pal = { 1: ['#e2f2e6', '#7cba8c', '#2f7d3a'], 2: ['#e3edfa', '#7ba5d6', '#2d5f9e'], 3: ['#fbf0d4', '#d9b45a', '#9a7312'] }[n] || ['#e2f2e6', '#7cba8c', '#2f7d3a'];
    return '<span class="' + (cls || 'msp-shield-mini') + '"><svg viewBox="0 0 24 26" width="17" height="19" aria-hidden="true">'
      + '<path d="M12 1.6 22 5v9.4c0 5.6-4.2 8.9-10 11-5.8-2.1-10-5.4-10-11V5z" fill="' + pal[0] + '" stroke="' + pal[1] + '" stroke-width="2" stroke-linejoin="round"/>'
      + '<text x="12" y="16.6" text-anchor="middle" font-size="11" font-weight="800" fill="' + pal[2] + '">+' + n + '</text>'
      + '</svg></span>';
  }
  function shieldSample() {
    if (MODE !== 'shield') return '';
    return '<span class="msp-sample">' + shieldSvg(1) + shieldSvg(2) + shieldSvg(3) + '</span>';
  }
  function sprite(id) { return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + id + '.png'; }

  var CSS = ''
    + '.msp-fab{position:fixed;left:10px;bottom:10px;z-index:9998;background:#2f7d3a;color:#fff;border:0;border-radius:12px;padding:9px 12px;font-size:12px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
    + '.msp-bg{position:fixed;inset:0;z-index:9999;background:rgba(20,18,15,.55);display:flex;align-items:center;justify-content:center;padding:14px}'
    + '.msp-card{background:#fffdf7;border-radius:16px;max-width:520px;width:100%;max-height:88vh;overflow:auto;padding:16px;box-shadow:0 8px 30px rgba(0,0,0,.3)}'
    + '.msp-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}'
    + '.msp-h b{font-size:15px}'
    + '.msp-x{border:0;background:#efe9dc;border-radius:8px;width:28px;height:28px;font-weight:900}'
    + '.msp-row{display:flex;gap:10px;align-items:center;border:1px solid #e6ddc9;border-radius:12px;padding:10px;margin-bottom:8px;background:#fff}'
    + '.msp-row img{width:44px;height:44px;object-fit:contain}'
    + '.msp-row .g{flex:1}'
    + '.msp-row b{display:block;font-size:13px}'
    + '.msp-row span{font-size:11px;color:#7a6f5c}'
    + '.msp-btn{border:0;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:800;background:#2f7d3a;color:#fff}'
    + '.msp-btn[disabled]{background:#cfc7b6;color:#fff}'
    + '.msp-btn.ghost{background:#efe9dc;color:#3a3327}'
    + '.msp-note{font-size:11px;color:#7a6f5c;margin:6px 0 10px}'
    + '.msp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}'
    + '.msp-cell{border:1px solid #e6ddc9;border-radius:12px;background:#fff;padding:6px;text-align:center;position:relative;overflow:visible}'
    + '.msp-cell img{width:48px;height:48px;object-fit:contain}'
    + '.msp-cell b{display:block;font-size:11px}'
    + '.msp-tag{position:absolute;top:2px;right:2px;background:#2f7d3a;color:#fff;font-size:9px;font-weight:900;border-radius:6px;padding:1px 4px}'
    + '.msp-tag.max{background:#c99a1e}'
    + '.msp-result{text-align:center;padding:8px 4px 2px}'
    + '.msp-result .em{font-size:34px}'
    + '.msp-result h3{margin:6px 0 4px;font-size:16px}'
    + '.msp-tag.mp-pips{display:inline-flex;gap:2px;align-items:center;line-height:0;padding:3px 5px;top:2px;right:2px;background:#eaf4ee;border:1px solid #b9dcc6}'
    + '.msp-tag.mp-shield{background:none;border:0;padding:0;width:24px;height:26px;line-height:0;top:4px;right:4px;display:block}'
    + '.msp-tag.mp-shield svg{display:block;filter:drop-shadow(0 0 1px rgba(255,255,255,.95)) drop-shadow(0 1px 2px rgba(0,0,0,.22))}'
    + '.msp-sample{display:inline-flex;gap:2px;vertical-align:middle;margin-left:4px}'
    + '.msp-shield-mini svg{display:block}'
    + '.msp-shield-inline{display:inline-flex;line-height:0}'
    + '.msp-shield-inline svg{display:block}'
    + '.msp-tag.mp-pips i{width:5px;height:5px;border-radius:50%;background:#5fa87c;display:block}'
    + '.msp-tag.mp-pips.max{background:#fbf1d6;border-color:#e3c473}'
    + '.msp-tag.mp-pips.max i{background:#c99a1e}'
    + '.msp-pill{display:inline-flex;align-items:center;gap:5px;background:#eaf4d9;color:#2f6b2a;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:800;margin-top:6px}';

  function style() {
    if (document.getElementById('msp-style')) return;
    var el = document.createElement('style'); el.id = 'msp-style'; el.textContent = CSS; document.head.appendChild(el);
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function close() { var b = document.querySelector('.msp-bg'); if (b) b.remove(); }

  function render(step, payload) {
    close();
    var w = load();
    var bg = el('<div class="msp-bg"></div>');
    var card = el('<div class="msp-card"></div>');
    bg.appendChild(card);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });

    if (step === 'shop') {
      card.appendChild(el('<div class="msp-h"><b>모험 상점</b><button class="msp-x" type="button">✕</button></div>'));
      card.appendChild(el('<div class="msp-note">카드 ' + w.cards + '장 · 돌 ' + w.stones + '개</div>'));
      var row = el('<div class="msp-row"><img src="' + sprite(133) + '" alt=""><div class="g"><b>합체의 돌 ' + shieldSample() + '</b><span>한 단계 강해져요 · ' + PRICE + '장</span></div><button class="msp-btn" type="button">구매</button></div>');
      row.querySelector('button').disabled = w.cards < PRICE;
      row.querySelector('button').addEventListener('click', function () {
        if (w.cards < PRICE) return;
        w.cards -= PRICE; w.stones += 1; save(w); render('shop');
      });
      card.appendChild(row);
      var inv = el('<div class="msp-row"><div class="g"><b>보관함</b><span>합체의 돌 ' + w.stones + '개</span></div><button class="msp-btn ghost" type="button">사용</button></div>');
      inv.querySelector('button').disabled = w.stones < 1;
      inv.querySelector('button').addEventListener('click', function () { render('pick'); });
      card.appendChild(inv);
    }

    if (step === 'pick') {
      card.appendChild(el('<div class="msp-h"><b>합체할 포켓몬 선택</b><button class="msp-x" type="button">✕</button></div>'));
      card.appendChild(el('<div class="msp-note">강화할 친구를 골라요</div>'));
      var grid = el('<div class="msp-grid"></div>');
      owned().forEach(function (m) {
        var lv = m.merges + (w.used[String(m.id)] || 0);
        var maxed = lv >= CORE.MAX_MERGE;
        var cell = el('<button class="msp-cell" type="button"' + (maxed ? ' disabled' : '') + '><img src="' + sprite(m.id) + '" alt=""><b>No.' + m.id + '</b>' + (lv ? markHTML(lv, 'msp-tag') : '') + '</button>');
        if (!maxed) cell.addEventListener('click', function () {
          var ww = load();
          if (ww.stones < 1) return;
          ww.stones -= 1;
          ww.used[String(m.id)] = (ww.used[String(m.id)] || 0) + 1;
          save(ww);
          var total = m.merges + ww.used[String(m.id)];
          render('result', { id: m.id, total: total });
        });
        grid.appendChild(cell);
      });
      card.appendChild(grid);
    }

    if (step === 'result') {
      var total = payload.total, maxed = total >= CORE.MAX_MERGE;
      var pct = pctOf(total);
      var title = maxed ? '만렙! 별이 올랐어요 ★' : '합체!';
      var body = maxed ? '3단계 · 더는 강해질 수 없어요' : stepText(total) + ' · 한 단계 강해졌어요 (' + Math.min(total, 3) + '/3)';
      card.appendChild(el('<div class="msp-h"><b>결과</b><button class="msp-x" type="button">✕</button></div>'));
      var res = el('<div class="msp-result"><div class="em">' + (maxed ? '⭐' : '✨') + '</div><h3>' + title + '</h3>'
        + '<img src="' + sprite(payload.id) + '" alt="" style="width:96px;height:96px;object-fit:contain">'
        + '<div class="msp-pill">' + (MODE === 'shield' ? shieldSvg(Math.min(total,3), 'msp-shield-inline') + '<span>' + body + '</span>' : body) + '</div></div>');
      card.appendChild(res);
      var again = el('<div style="text-align:center;margin-top:10px"><button class="msp-btn ghost" type="button">보관함으로</button></div>');
      again.querySelector('button').addEventListener('click', function () { render('shop'); });
      card.appendChild(again);
    }

    card.querySelectorAll('.msp-x').forEach(function (b) { b.addEventListener('click', close); });
    document.body.appendChild(bg);
  }

  function fab() {
    if (document.querySelector('.msp-fab')) return;
    var b = el('<button class="msp-fab" type="button">🧪 합체의 돌 (프로토타입)</button>');
    b.addEventListener('click', function () { render('shop'); });
    document.body.appendChild(b);
  }

  function start() { style(); fab(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
