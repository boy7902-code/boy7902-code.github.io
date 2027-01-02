/* 합체 성장 규칙 (프로토타입)
   - 같은 종을 다시 잡으면 도감에 개체가 늘지 않고 기존 개체가 강해진다.
   - 합체 1회 = 공격·HP +5%, 최대 3회(+15%).
   - 만렙(3회)이면 별 +1, 별이 오르면 +5% 추가. 5성은 별 대신 알파(α) +5%.
   - 개체 최대 +20%. 잡기 확률 계산은 원종 별 고정이라 여기 값과 무관. */
(function (root) {
  var MAX_MERGE = 3;
  var PER_MERGE = 0.05;
  var STAR_BONUS = 0.05;

  function mergeLevel(caughtTimes) {
    var n = Number(caughtTimes || 1);
    if (!isFinite(n) || n < 1) n = 1;
    return Math.max(0, Math.min(MAX_MERGE, Math.round(n) - 1));
  }
  function mergeBonus(caughtTimes) {
    return mergeLevel(caughtTimes) * PER_MERGE;
  }
  function isMaxed(caughtTimes) { return mergeLevel(caughtTimes) >= MAX_MERGE; }
  /* 별이 오른 개체인지: 만렙이면 true. 5성 원종은 별 대신 알파. */
  function starRaised(caughtTimes, baseStar) {
    return isMaxed(caughtTimes) && Number(baseStar || 0) < 5;
  }
  function isAlpha(caughtTimes, baseStar) {
    return isMaxed(caughtTimes) && Number(baseStar || 0) >= 5;
  }
  function totalBonus(caughtTimes, baseStar) {
    var b = mergeBonus(caughtTimes);
    if (isMaxed(caughtTimes)) b += STAR_BONUS;
    return Math.min(0.20, b);
  }
  function label(caughtTimes, baseStar) {
    var lv = mergeLevel(caughtTimes);
    if (!lv) return '';
    if (isAlpha(caughtTimes, baseStar)) return 'α +20%';
    if (starRaised(caughtTimes, baseStar)) return '+' + Math.round(totalBonus(caughtTimes, baseStar) * 100) + '% ★';
    return '+' + Math.round(totalBonus(caughtTimes, baseStar) * 100) + '%';
  }
  function applyStats(atk, max, caughtTimes, baseStar) {
    var f = 1 + totalBonus(caughtTimes, baseStar);
    return { atk: Math.round(atk * f), max: Math.round(max * f), factor: f };
  }
  var api = { MAX_MERGE: MAX_MERGE, PER_MERGE: PER_MERGE, STAR_BONUS: STAR_BONUS, mergeLevel: mergeLevel, mergeBonus: mergeBonus, isMaxed: isMaxed, starRaised: starRaised, isAlpha: isAlpha, totalBonus: totalBonus, label: label, applyStats: applyStats };
  root.MergeCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
