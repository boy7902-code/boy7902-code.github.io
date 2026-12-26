/* No hardware ID or raw user agent leaves the browser. This reports fit, not permission. */
const phoneOS=new Set(['Android','iOS']);
export function classifyClient({authenticated,role,platform='',model='',ua='',mobile}={}) {
  if(!authenticated||(role!=='child'&&role!=='parent'))return 'unknown';
  const apk=/\bAndroid\b/i.test(ua), samsung=/\bSamsungBrowser\/\d/i.test(ua);
  const exact=/^SM-T870$/i.test(model.trim())||/\bSM-T870\b/i.test(ua);
  if(role==='child'&&exact&&samsung&&(apk||platform==='Android'))return 'tablet';
  if(exact||/\b(?:Tablet|iPad|SM-T\d{3,})\b/i.test(`${ua} ${model}`))return 'unknown';
  const phone=(phoneOS.has(platform)&&mobile===true&&model.trim().length>0)||(/\biPhone\b/i.test(ua)&&/\bMobile\//.test(ua))||(apk&&/\bMobile\b/i.test(ua)&&mobile===true&&Boolean(model.trim()));
  return phone?'phone':'unknown';
}
export function candidatePair(candidates) {
  const valid=candidates.filter(c=>c&&typeof c.install==='string'&&c.install.length>0&&(c.kind==='tablet'||c.kind==='phone'));
  const tablet=[...new Set(valid.filter(c=>c.kind==='tablet').map(c=>c.install))];
  const phone=[...new Set(valid.filter(c=>c.kind==='phone').map(c=>c.install))];
  if(tablet.length>1||phone.length>1||tablet.some(x=>phone.includes(x)))return {kind:'review-identity'};
  if(!tablet.length||!phone.length)return {kind:'waiting'};
  return {kind:'pair',tablet:tablet[0],phone:phone[0]};
}
