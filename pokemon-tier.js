/* One Pokémon tier rule for adventure, egg selection and hatch display. */
(function (root) {
  'use strict';
  const legends = new Set([144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,716,717,718,719,720,721,772,773,785,786,787,788,789,790,791,792,793,794,795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,888,889,890,891,892,893,894,895,896,897,898,905,1001,1002,1003,1004,1007,1008,1014,1015,1016,1017,1024,1025]);
  const tiers = ['1', '2', '3', '4', '5', 'rainbow'];
  function baseTier(sum) { return sum >= 400 ? 5 : sum >= 360 ? 4 : sum >= 320 ? 3 : sum >= 241 ? 2 : 1; }
  function tierForTotal(id, sum) {
    const base = baseTier(sum);
    return legends.has(Number(id)) && base === 5 ? 'rainbow' : String(legends.has(Number(id)) && base === 4 ? 5 : base);
  }
  function tierForStats(id, stats) {
    const a = stats && stats[id];
    return tierForTotal(id, a && a.length === 4 ? a[0] + a[1] + a[2] + a[3] : 240);
  }
  function meetsTier(tier, minimum) { return tiers.includes(tier) && tiers.includes(minimum) && tiers.indexOf(tier) >= tiers.indexOf(minimum); }
  root.FamilyPokemonTier = Object.freeze({baseTier, tierForTotal, tierForStats, meetsTier});
})(globalThis);
/* Pure daily egg pool construction and selection. No side effects. */
(function(root){
  'use strict';
  const EGG_TIERS = ['4','5','rainbow'];
  function select(species, stats, owned, weights, random = Math.random) {
    const all = {4:[],5:[],rainbow:[]}, missing = {4:[],5:[],rainbow:[]};
    for (const key of Object.keys(species || {})) {
      const id = Number(key);
      if (!Number.isInteger(id) || id < 1 || id > 10000) continue;
      const tier = root.FamilyPokemonTier.tierForStats(id, stats);
      if (!EGG_TIERS.includes(tier)) continue;
      all[tier].push(id);
      if (!owned.has(id)) missing[tier].push(id);
    }
    const active = EGG_TIERS.filter(tier => Number(weights[tier]) > 0 && missing[tier].length);
    if (!active.length) {
      // The former completion fallback permits a duplicate. Only allowed grades qualify.
      const fallback = EGG_TIERS.filter(tier => Number(weights[tier]) > 0).flatMap(tier => all[tier]);
      if (!fallback.length) return null;
      const id = fallback[Math.floor(random() * fallback.length)];
      return {id, tier:root.FamilyPokemonTier.tierForStats(id, stats)};
    }
    let r = random() * active.reduce((sum,tier) => sum + Number(weights[tier]),0);
    let tier = active[active.length - 1];
    for (const t of active) {
      if (r < Number(weights[t])) { tier = t; break; }
      r -= Number(weights[t]);
    }
    return {id:missing[tier][Math.floor(random() * missing[tier].length)], tier};
  }
  root.FamilyDailyEggDraw = Object.freeze({select});
})(globalThis);
